"""
Hi, I'm Goku!
"""
import os
import uuid
import asyncio
import threading
import contextvars
import pprint

from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename

from mem0 import MemoryClient, Memory
# import firebase_admin
# from firebase_admin import credentials, storage

# Gloria imports - using local modules
from backend.openai_client import chat, embed
from backend.prompts import GLORIA_SYSTEM_PROMPT, normalize_free_text_to_intake, generate_madlibs_prompts
from backend.synth_data import SyntheticDataGenerator
from backend.seeders import seed_all
from backend.eval_pipeline import EvaluationPipeline
from backend.memory_pipeline import get_memory_pipeline
from backend.firebase_service import get_firebase_service

# Import AI API blueprint
from backend.enhanced_ai_api import ai_bp, init_openai_client

# Import new service blueprints
from backend.patient_api import patient_bp
from backend.pinecone_service import get_pinecone_service
from backend.neo4j_service import get_neo4j_service
from backend.mem0_service import get_mem0_service

# Import graph API blueprints
from backend.api.graph_hooks import bp as graph_hooks_bp
from backend.api.theme_map import bp as theme_map_bp
from backend.api.neo4j_summary import bp as neo4j_summary_bp

# Import auth functions
try:
    from backend.auth import (
        create_user, authenticate_user, generate_token, require_auth, 
        require_caregiver, require_patient, get_caregiver_patients,
        get_patient_memories, add_patient_memory, get_patient_themes,
        get_patient_progress, get_caregiver_insights, get_caregiver_flags,
        assign_patient_to_caregiver
    )
except ImportError:
    # Fallback if auth module not available
    def require_caregiver(f):
        return f
    def require_patient(f):
        return f
    def create_user(*args, **kwargs):
        return None
    def authenticate_user(*args, **kwargs):
        return None
    def generate_token(*args, **kwargs):
        return "dummy_token"
    def get_caregiver_patients(*args, **kwargs):
        return []
    def get_patient_memories(*args, **kwargs):
        return []
    def add_patient_memory(*args, **kwargs):
        return None
    def get_patient_themes(*args, **kwargs):
        return []
    def get_patient_progress(*args, **kwargs):
        return {}
    def get_caregiver_insights(*args, **kwargs):
        return {}
    def get_caregiver_flags(*args, **kwargs):
        return []
    def assign_patient_to_caregiver(*args, **kwargs):
        return False

# ----------------------------- ENV & BASIC SETUP -----------------------------
load_dotenv()

google_api_key = os.getenv("GOOGLE_API_KEY")
memo_api_key   = os.getenv("MEMO_API_KEY")
openai_api_key = os.getenv("OPENAI_API_KEY")

# Model configuration
CHAT_MODEL = os.getenv("CHAT_MODEL", "gpt-4o-mini")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")

mem0_client = MemoryClient(api_key=memo_api_key)

app_name = "memory_alzheimers_assistant_app"

current_user_id_var = contextvars.ContextVar("current_user_id", default=None)
thread_local        = threading.local()

# ----------------------------- FIREBASE SETUP --------------------------------
# TODO: Add Firebase credentials file to enable Firebase functionality
# cred = credentials.Certificate("./docs-3315a-firebase-adminsdk-lw73m-c27400fd79.json")
# firebase_admin.initialize_app(
#     cred,
#     {"storageBucket": os.getenv("NEXT_PUBLIC_FIREBASE_STORAGEBUCKET")}
# )

# ----------------------------- MEMORY HELPERS --------------------------------
memory_cache = {}

def get_memory_from_user(user_id: str) -> Memory:
    """
    Build (or fetch cached) Mem0 Memory object for this user.
    All Neo4j graph-store settings have been removed.
    """
    if user_id in memory_cache:
        return memory_cache[user_id]

    user_config = {
        "embedding_model": {
            "provider": "google",
            "config": {
                "model": "models/embedding-001",
                "api_key": google_api_key,
            },
        },
        "llm": {
            "provider": "gemini",
            "config": {
                "model": CHAT_MODEL,
                "temperature": 0.2,
                "api_key": google_api_key,
                "max_tokens": 2000,
                "top_p": 1.0,
            },
        },
        # ---------------------------------------------------------------------
        # Neo4j graph-store block REMOVED – comment back in if you restore Neo4j
        "graph_store": {
            "provider": "neo4j",
            "config": {
                "url": os.getenv("NEO4JURL"),
                "username": os.getenv("NEO4JUSERNAME"),
                "password": os.getenv("NEO4JPASSWORD"),
                "database": os.getenv("NEO4JDB"),
                "default_node_properties": {"userId": user_id},
            },
            "llm": {
                "provider": "gemini",
                "config": {"model": CHAT_MODEL, "temperature": 0.0, "api_key": google_api_key},
            },
        },
        # ---------------------------------------------------------------------
    }

    pprint.pprint(user_config)  # optional: comment out to silence console noise
    mem = Memory.from_config(config_dict=user_config)
    memory_cache[user_id] = mem
    return mem

def test_neo4j_connection(user_id: str):
    try:
        memory = get_memory_from_user(user_id=user_id)

        # Test with a simple message
        test_result = memory.add(
            messages=[{"role": "user", "content": "Test message for Neo4j connection"}],
            user_id=user_id
        )
        print(f"[DEBUG] Neo4j test successful: {test_result}")
        return True
    except Exception as e:
        print(f"[ERROR] Neo4j test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

# ----------------------- TOOL FUNCTIONS FOR THE AGENT ------------------------
# def save_user_info(information: str, **kwargs) -> dict:
#     user_id = kwargs.get("user_id") or current_user_id_var.get() or getattr(thread_local, "user_id", None)
#     if not user_id:
#         return {"status": "error", "message": "user_id is missing"}

#     try:
#         print(f"[DEBUG] SAVE_USER_INFO called for user_id={user_id}: {information}")
#         response = mem0_client.add(
#             messages=[{"role": "user", "content": information}],
#             user_id=user_id,
#             metadata={"type": "client_information", "app": app_name, "userId": user_id},
#             output_format="v1.1"
#         )

#         memory = get_memory_from_user(user_id=user_id)
#         memory.save(information)

#         return {"status": "saved", "details": response, "message": f"Successfully saved: {information}"}
#     except Exception as e:
#         print(f"[ERROR] Exception in save_user_info: {e}")
#         return {"status": "error", "message": f"Failed to save: {str(e)}"}

def save_user_info(information: str, **kwargs) -> dict:
    user_id = kwargs.get("user_id") or current_user_id_var.get() or getattr(thread_local, "user_id", None)
    if not user_id:
        return {"status": "error", "message": "user_id is missing"}

    try:
        print(f"[DEBUG] SAVE_USER_INFO called for user_id={user_id}: {information}")

        # Save to Mem0 cloud
        response = mem0_client.add(
            messages=[{"role": "user", "content": information}],
            user_id=user_id,
            metadata={"type": "client_information", "app": app_name, "userId": user_id},
            output_format="v1.1"
        )

        # Save to local Neo4j
        try:
            memory = get_memory_from_user(user_id=user_id)
            neo4j_result = memory.save(information)
            print(f"[DEBUG] Neo4j save result: {neo4j_result}")
        except Exception as neo4j_error:
            print(f"[ERROR] Neo4j save failed: {neo4j_error}")
            # Continue execution - don't fail the whole function

        return {"status": "saved", "details": response, "message": f"Successfully saved: {information}"}
    except Exception as e:
        print(f"[ERROR] Exception in save_user_info: {e}")
        return {"status": "error", "message": f"Failed to save: {str(e)}"}

request_memory_results = {}

def retrieve_user_info(query: str, **kwargs) -> dict:
    user_id = kwargs.get("user_id") or current_user_id_var.get() or getattr(thread_local, "user_id", None)
    if not user_id:
        return {"status": "error", "message": "user_id is missing"}

    try:
        print(f"[DEBUG] RETRIEVE_USER_INFO called for user_id={user_id}, query='{query}'")
        results = mem0_client.search(query=query, user_id=user_id, limit=10, output_format="v1.1")

        if results and results.get("results"):
            memories = [m["memory"] for m in results["results"]]
            request_memory_results[user_id] = memories
            return {"status": "success", "memories": memories, "count": len(memories)}
        else:
            return {"status": "no_results", "memories": [], "count": 0}
    except Exception as e:
        print(f"[ERROR] Exception in retrieve_user_info: {e}")
        return {"status": "error", "message": f"Failed to retrieve: {str(e)}"}

def delete_user_info(query: str, **kwargs) -> dict:
    user_id = kwargs.get("user_id") or current_user_id_var.get() or getattr(thread_local, "user_id", None)
    if not user_id:
        return {"status": "error", "message": "user_id is missing"}
    try:
        print(f"[DEBUG] DELETE_USER_INFO called for user_id={user_id}: {query}")
        response = mem0_client.delete(
            messages=[{"role": "user", "content": query}],
            user_id=user_id,
            output_format="v1.1"
        )
        return {"status": "deleted", "details": response, "message": f"Successfully deleted: {query}"}
    except Exception as e:
        print(f"[ERROR] Exception in delete_user_info: {e}")
        return {"status": "error", "message": f"Failed to delete: {str(e)}"}

# ------------------------------- GLORIA CHAT -----------------------------------
def gloria_chat(messages: list, user_id: str) -> str:
    """
    Gloria chat function using OpenAI.
    
    Args:
        messages: List of message dicts with 'role' and 'content'
        user_id: User ID for context
    
    Returns:
        Response from Gloria
    """
    # Prepend Gloria system prompt
    gloria_messages = [{"role": "system", "content": GLORIA_SYSTEM_PROMPT}] + messages
    
    try:
        response = chat(gloria_messages)
        return response
    except Exception as e:
        print(f"[ERROR] Gloria chat failed: {e}")
        return "I'm here to help you with your memories. How are you feeling today?"

# ---------------------------- SESSION & RUNNER -------------------------------
def process_query_sync(messages, user_id: str):
    """
    Process query synchronously using Gloria.
    
    Args:
        messages: Message data
        user_id: User ID
    
    Returns:
        Tuple of (response, session_id, memories)
    """
    current_user_id_var.set(user_id)
    thread_local.user_id = user_id
    
    session_id = f"session_{uuid.uuid4().hex[:8]}"
    print(f"[DEBUG] Processing query for user_id: {user_id}")
    
    try:
        # Retrieve existing memories first
        memories = []
        try:
            retrieve_result = retrieve_user_info("", user_id=user_id)
            if retrieve_result.get("status") == "success":
                memories = retrieve_result.get("memories", [])
        except Exception as e:
            print(f"[DEBUG] Could not retrieve memories: {e}")
        
        # Normalize input
        if isinstance(messages, str):
            user_message = messages
        elif isinstance(messages, list) and messages:
            latest = messages[-1]
            user_message = latest.get("text", "") if isinstance(latest, dict) else str(latest)
        else:
            user_message = str(messages)
        
        # Prepare messages for Gloria
        gloria_messages = [{"role": "user", "content": user_message}]
        
        # Get response from Gloria
        response = gloria_chat(gloria_messages, user_id)
        
        # Save user input to memory
        try:
            save_user_info(user_message, user_id=user_id)
        except Exception as e:
            print(f"[DEBUG] Could not save user input: {e}")
        
        return response, session_id, memories
        
    except Exception as e:
        print(f"[ERROR] Error processing query: {e}")
        return "I'm here to help you with your memories. How are you feeling today?", session_id, []

# ------------------------------- FLASK API -----------------------------------
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:3000"}}, supports_credentials=True, allow_headers=["Content-Type", "Authorization"], methods=["GET", "POST", "OPTIONS", "PUT", "DELETE"])

# CORS is handled by Flask-CORS above

# Register AI API blueprint
app.register_blueprint(ai_bp)

# Register new service blueprints
app.register_blueprint(patient_bp)

# Register graph API blueprints
app.register_blueprint(graph_hooks_bp)
app.register_blueprint(theme_map_bp)
app.register_blueprint(neo4j_summary_bp)

@app.route("/api/graph/bootstrap", methods=["POST"])
def graph_bootstrap():
    from backend.graph_bootstrap import bootstrap
    bootstrap()
    return jsonify({"ok": True})

# Initialize OpenAI client
if openai_api_key:
    init_openai_client(openai_api_key)
    print("✅ OpenAI client initialized for AI API")
else:
    print("⚠️ OpenAI API key not found - AI API endpoints will be disabled")

# Initialize services
pinecone_service = get_pinecone_service()
neo4j_service = get_neo4j_service()
mem0_service = get_mem0_service()

# Graph hook endpoint for Neo4j integration
@app.route('/api/hooks/graph/memory-finalized', methods=['POST'])
def memory_finalized_hook():
    """
    Hook called when a memory is finalized to create Neo4j graph nodes
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['exerciseId', 'patientId', 'finalText']
        if not all(field in data for field in required_fields):
            return jsonify({'error': f'Missing required fields: {required_fields}'}), 400
        
        # Extract data
        exercise_id = data['exerciseId']
        patient_id = data['patientId']
        final_text = data['finalText']
        themes = data.get('tags', []) or data.get('themes', [])
        
        # Call the new graph hooks endpoint
        import requests
        BASE_URL = request.host_url.rstrip('/')
        
        hook_data = {
            'patientId': patient_id,
            'memoryId': exercise_id,
            'finalText': final_text,
            'themes': themes
        }
        
        try:
            response = requests.post(
                f"{BASE_URL}/api/hooks/graph/memory-themes",
                json=hook_data,
                timeout=10
            )
            if response.status_code == 200:
                return jsonify({
                    'status': 'success',
                    'exerciseId': exercise_id,
                    'graph_created': response.json()
                }), 200
            else:
                logger.warning(f"Graph hook failed: {response.status_code} - {response.text}")
                return jsonify({
                    'status': 'partial_success',
                    'exerciseId': exercise_id,
                    'warning': 'Graph creation failed but memory was saved'
                }), 200
        except Exception as hook_error:
            logger.warning(f"Graph hook call failed: {hook_error}")
            return jsonify({
                'status': 'partial_success',
                'exerciseId': exercise_id,
                'warning': 'Graph creation failed but memory was saved'
            }), 200
        
    except Exception as e:
        logger.error(f"Error in memory finalized hook: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route("/query", methods=["POST"])
def handle_query():
    data = request.json
    if not data:
        return jsonify({"status": "error", "message": "No JSON data provided"}), 400

    query    = data.get("query")
    messages = data.get("messages")
    user_id  = data.get("user_id")

    if not user_id or (not messages and not query):
        return jsonify({"status": "error", "message": "Missing messages or user_id"}), 400

    try:
        result, session_id, memories = process_query_sync(messages or query, user_id)
        response_text = result or "I'm here to help you with your memories."
        return jsonify({
            "status": "success",
            "result_return": response_text,
            "session_id": session_id,
            "user_id": user_id,
            "memories": memories,
        })
    except Exception as e:
        print(f"[ERROR] Error in handle_query: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "No file uploaded"}), 400

    file    = request.files["file"]
    user_id = request.form.get("user_id")
    if not file or not user_id:
        return jsonify({"status": "error", "message": "File and user_id are required"}), 400

    filename     = secure_filename(file.filename)
    upload_dir   = os.path.join("uploads", user_id)
    os.makedirs(upload_dir, exist_ok=True)

    saved_name = f"{uuid.uuid4().hex}_{filename}"
    file_path  = os.path.join(upload_dir, saved_name)
    file.save(file_path)

    NGROK_URL  = "https://ed58f759da7e.ngrok-free.app"
    public_url = f"{NGROK_URL}/uploads/{user_id}/{saved_name}"

    prompt_text = f"I have uploaded an image here: {public_url}. Please describe this image."

    # Use Gloria chat for image analysis
    messages = [{"role": "user", "content": prompt_text}]
    summary = gloria_chat(messages, user_id)
    
    print(f"File '{filename}' uploaded and analyzed.")
    return jsonify({
        "status": "success",
        "message": f"File '{filename}' uploaded and analyzed.",
        "summary": summary,
        "local_path": file_path,
        "url": public_url,
    })

@app.route("/uploads/<user_id>/<filename>")
def serve_uploaded_file(user_id, filename):
    return send_from_directory(os.path.join("uploads", user_id), filename)


memory_cache = {}

neo4jUrl = os.getenv("NEO4J_URL", "neo4j+s://ba91be75.databases.neo4j.io")
neo4jUsername = os.getenv("NEO4J_USERNAME", "neo4j")
neo4jPassword = os.getenv("NEO4J_PASSWORD", "BTawsLNEOdzmHNyZY0I52GL6cekh08irgeFemNU0eng")
neo4jDb = os.getenv("NEO4J_DATABASE", "neo4j")

@app.route("/test_neo4j/<user_id>", methods=["GET"])
def test_neo4j(user_id: str):
    text = "me park today see dog with red collar"
    memory = get_memory_from_user(user_id)
    #memory = Memory(user_id)
    memory.add(text=text)
    return jsonify({"message": "Memory added for user", "user_id": user_id})

@app.route("/user/<user_id>/test_graph", methods=["POST"])
def test_get_user_graph(user_id: str):
    from neo4j import GraphDatabase

    driver = GraphDatabase.driver(
        neo4jUrl,
        auth=(neo4jUsername, neo4jPassword)
    )

    query = """
    MATCH (m:Memory {userId: $user_id})
    RETURN m LIMIT 50
    """

    results = []
    with driver.session(database=neo4jDb) as session:
        data = session.run(query, user_id=user_id)
        for record in data:
            node = record["m"]
            results.append(dict(node))

        return jsonify({"status": "success", "user_id": user_id, "nodes": results})

def safe_dict(items):
    result = {}
    for k, v in items:
        if isinstance(v, (str, int, float, bool)) or v is None:
            result[k] = v
        else:
            result[k] = str(v)

    return result

@app.route("/user/<user_id>/graph", methods=["GET"])
def get_user_graph(user_id: str):
    from neo4j import GraphDatabase

    try:
        print(f"[DEBUG] Fetching graph for user_id: {user_id}")
        with GraphDatabase.driver(uri=neo4jUrl, auth=(neo4jUsername, neo4jPassword)) as driver:
            with driver.session(database=neo4jDb) as session:
                query = """
                MATCH (u:User {userId: $user_id})-[:HAS_MEMORY]->(m:Memory)
                RETURN u, m
                """
                result = session.run(query, user_id=user_id)
                records = list(result)
                print(f"[DEBUG] Found {len(records)} graph records for {user_id}")

                graph = {"nodes": [], "links": []}
                seen_nodes = set()

                for record in records:
                    user_node = record["u"]
                    mem_node = record["m"]

                    user_id_str = str(user_node.id)
                    mem_id_str = str(mem_node.id)

                    if user_id_str not in seen_nodes:
                        graph["nodes"].append({
                            "id": user_id_str,
                            "label": user_node.get("name", "User"),
                            "properties": safe_dict(user_node.items())
                        })
                        seen_nodes.add(user_id_str)

                    if mem_id_str not in seen_nodes:
                        graph["nodes"].append({
                            "id": mem_id_str,
                            "label": mem_node.get("summary", mem_node.get("content", "Memory"))[:20],
                            "properties": safe_dict(mem_node.items())
                        })
                        seen_nodes.add(mem_id_str)

                    graph["links"].append({
                        "source": user_id_str,
                        "target": mem_id_str,
                        "type": "HAS_MEMORY"
                    })

                return jsonify(graph)

    except Exception as e:
        print(f"[ERROR] in /graph: {e}")
        return jsonify({"error": str(e)}), 500

@app.route("/api/ai/generate", methods=["POST"])
def novel_ai_generate():
    try:
        data = request.json
        if not data:
            return jsonify({"status": "error", "error": "No data was given"}), 500

        query = data.get("query")

        if not query:
            return jsonify({"status": "error", "error": "No query was given"}), 400

        # Use OpenAI for text generation
        messages = [{
            "role": "system", 
            "content": "You are a direct text editor. When asked to improve, fix, or modify text, return ONLY the improved text without explanations, options, or additional commentary. Be concise and direct. If asked to fix grammar in 'Hello my name is Aarnav', return only 'Hello, my name is Aarnav.' Do not provide multiple options or explanations."
        }, {
            "role": "user", 
            "content": query
        }]

        response = chat(messages)

        if not response:
            return jsonify({"status": "error", "error": "There was an error in our model, please try again"})

        return jsonify({"status": "success", "message": response})

    except Exception as error:
        print(f"[ERROR] in /api/ai/generate: {error}")
        return jsonify({"status": "error", "error": str(error)}), 500

@app.route("/user/<user_id>/populate_graph", methods=["POST"])
def populate_graph_from_mem0(user_id):
    from neo4j import GraphDatabase
    import json

    driver = GraphDatabase.driver(
        neo4jUrl,
        auth=(neo4jUsername, neo4jPassword)
    )

    try:
        # Get all memories for the user
        results = mem0_client.get_all(user_id=user_id, output_format="v1.1")
        print(f"[DEBUG] Raw response from mem0_client.get_all(): {results}")

        # Handle the paginated response structure
        if isinstance(results, dict) and "results" in results:
            memories = results["results"]
        elif isinstance(results, list):
            memories = results
        else:
            print(f"[ERROR] Unexpected response format: {type(results)}")
            return jsonify({"status": "error", "message": "Unexpected response format from Mem0"}), 500

        print(f"[DEBUG] Found {len(memories)} memories to process")

        with driver.session(database=neo4jDb) as session:
            # Ensure user node exists
            session.run("MERGE (u:User {userId: $user_id})", user_id=user_id)

            count = 0
            for mem in memories:
                print(f"[DEBUG] Processing memory: {mem}")

                # Extract memory content
                if isinstance(mem, dict):
                    memory_content = mem.get("memory")
                    memory_id = mem.get("id")
                    metadata = mem.get("metadata", {})
                    created_at = mem.get("created_at")


                    # Create summary (first 50 chars)
                    summary = memory_content[:50] + "..." if len(memory_content) > 50 else memory_content

                    # Convert metadata to JSON string (Neo4j can store strings)
                    metadata_json = json.dumps(metadata) if metadata else "{}"

                    # Extract individual metadata fields as separate properties
                    metadata_type = metadata.get("type", "") if isinstance(metadata, dict) else ""
                    metadata_app = metadata.get("app", "") if isinstance(metadata, dict) else ""

                    exists_result = session.run(
                        "MATCH (m:Memory {id: $memory_id}) RETURN m LIMIT 1",
                        memory_id=memory_id
                    )

                    if exists_result.single():
                        print(f"[DEBUG] Memory {memory_id} already exists, skipping")
                        continue

                    # Insert into Neo4j with proper data types
                    session.run("""
                        MERGE (u:User {userId: $user_id})
                        CREATE (m:Memory {
                            id: $memory_id,
                            content: $content,
                            summary: $summary,
                            userId: $user_id,
                            createdAt: $created_at,
                            metadataJson: $metadata_json,
                            metadataType: $metadata_type,
                            metadataApp: $metadata_app
                        })
                        MERGE (u)-[:HAS_MEMORY]->(m)
                    """,
                    user_id=user_id,
                    memory_id=memory_id,
                    content=memory_content,
                    summary=summary,
                    created_at=created_at,
                    metadata_json=metadata_json,
                    metadata_type=metadata_type,
                    metadata_app=metadata_app
                    )

                    count += 1
                    print(f"[DEBUG] Successfully inserted memory {count}: {memory_id}")

                else:
                    print(f"[DEBUG] Skipping non-dict memory: {mem}")

        driver.close()

        if count == 0:
            return jsonify({
                "status": "complete",
                "message": "No new memories left to add. All are appened to neo4j",
                "total_found": len(memories),
                "total_inserted": count
            })

        return jsonify({
            "status": "success",
            "message": f"{count} memories written to Neo4j for {user_id}",
            "total_found": len(memories),
            "total_inserted": count
        })

    except Exception as e:
        print(f"[ERROR] Failed to populate Neo4j: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/", methods=["GET"])
def root():
    return jsonify({
        "message": "Gloria Memory Assistant API",
        "version": "1.1",
        "endpoints": {
            "health": "/health",
            "query": "/query",
            "madlibs_normalize": "/intake/madlibs/normalize",
            "madlibs_generate": "/intake/madlibs/generate",
            "synthetic_build": "/data/synthetic/build",
            "seed_data": "/data/seed",
            "evaluation": "/eval/run"
        }
    })

@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({"status": "healthy", "service": "memory_assistant", "version": "1.1"})

@app.route("/user/<user_id>/memories", methods=["GET"])
def get_user_memories(user_id):
    try:
        results = mem0_client.get_all(user_id=user_id)
        memories = [m.get("memory", str(m)) for m in results] if results else []
        return jsonify({"status": "success", "memories": memories, "count": len(memories)})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/memories", methods=["POST"])
def save_chatbot_memory():
    """Save memory from chatbot conversation using the new memory pipeline."""
    try:
        data = request.json
        if not data:
            return jsonify({"status": "error", "message": "No data provided"}), 400
        
        # Extract data from chatbot
        patient_uid = data.get("patientUid")
        memory_text = data.get("memory", "")
        metadata = data.get("metadata", {})
        
        if not memory_text:
            return jsonify({"status": "error", "message": "Memory text is required"}), 400
        
        if not patient_uid:
            return jsonify({"status": "error", "message": "Patient UID is required"}), 400
        
        # Use the new memory pipeline
        memory_pipeline = get_memory_pipeline()
        result = memory_pipeline.process_memory(patient_uid, memory_text, metadata)
        
        return jsonify({
            "status": "success",
            "message": "Memory processed successfully",
            "result": result
        })
        
    except Exception as e:
        print(f"❌ Error saving chatbot memory: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/memories/legacy", methods=["POST"])
def save_chatbot_memory_legacy():
    """Legacy memory saving endpoint for backward compatibility."""
    try:
        data = request.json
        if not data:
            return jsonify({"status": "error", "message": "No data provided"}), 400
        
        # Extract data from chatbot
        patient = data.get("patient", {})
        memory_text = data.get("memory", "")
        details = data.get("details", {})
        emotions = data.get("emotions", [])
        themes = data.get("themes", [])
        
        if not memory_text:
            return jsonify({"status": "error", "message": "Memory text is required"}), 400
        
        # Generate unique patient ID if not provided
        patient_id = patient.get("id") or f"patient_{uuid.uuid4().hex[:8]}"
        
        # Prepare memory data for storage
        memory_data = {
            "id": f"memory_{uuid.uuid4().hex[:8]}",
            "patient_id": patient_id,
            "text": memory_text,
            "emotion": emotions[0] if emotions else "neutral",
            "themes": themes,
            "people": details.get("people", []),
            "places": details.get("places", []),
            "created_at": data.get("timestamp", ""),
            "source": "chatbot"
        }
        
        # Store in Mem0
        try:
            mem0_response = mem0_client.add(
                messages=[{"role": "user", "content": memory_text}],
                user_id=patient_id,
                metadata={
                    "memory_id": memory_data["id"],
                    "patient_id": patient_id,
                    "emotion": memory_data["emotion"],
                    "themes": themes,
                    "people": memory_data["people"],
                    "places": memory_data["places"],
                    "created_at": memory_data["created_at"],
                    "source": "chatbot",
                    "category": data.get("category", "🟦 Memories & Reflections"),
                    "sentiment": data.get("sentiment", "😐")
                },
                output_format="v1.1"
            )
            print(f"✅ Mem0 storage successful: {mem0_response}")
        except Exception as e:
            print(f"⚠️ Mem0 storage failed: {e}")
            # Don't fail the entire request if Mem0 fails
        
        # Store in Pinecone (vector store)
        try:
            from backend.vector_store import get_vector_store
            vector_store = get_vector_store()
            
            if vector_store:
                # Generate embedding
                embedding = embed(memory_text, model=EMBEDDING_MODEL)
                
                # Prepare vector data
                vector_data = {
                    "id": memory_data["id"],
                    "vector": embedding,
                    "metadata": {
                        "memory_id": memory_data["id"],
                        "patient_id": patient_id,
                        "emotion": memory_data["emotion"],
                        "themes": themes,
                        "people": memory_data["people"],
                        "places": memory_data["places"],
                        "created_at": memory_data["created_at"],
                        "source": "chatbot"
                    }
                }
                
                # Upsert to vector store
                vector_store.upsert([vector_data], namespace=patient_id)
                print(f"✅ Vector storage successful")
            else:
                print(f"⚠️ Vector store not available")
        except Exception as e:
            print(f"⚠️ Vector storage failed: {e}")
        
        return jsonify({
            "status": "success",
            "message": "Memory saved successfully",
            "memory_id": memory_data["id"],
            "patient_id": patient_id
        })
        
    except Exception as e:
        print(f"❌ Error saving chatbot memory: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/memories/update-patient", methods=["POST"])
def update_temporary_patient():
    """Update temporary patient ID with real patient name."""
    try:
        data = request.json
        temporary_id = data.get("temporaryId")
        patient_name = data.get("patientName")
        
        if not temporary_id or not patient_name:
            return jsonify({"status": "error", "message": "Missing temporaryId or patientName"}), 400
        
        new_patient_id = f"patient_{patient_name.lower().replace(' ', '_')}_{int(time.time())}"
        
        # Update Mem0 memories
        try:
            # Get all memories for temporary patient
            memories = mem0_client.get_all(user_id=temporary_id)
            
            # Update each memory with new patient ID
            for memory in memories:
                memory_id = memory.get("id")
                if memory_id:
                    # Update the memory with new patient ID
                    mem0_client.update(
                        memory_id=memory_id,
                        user_id=new_patient_id,
                        metadata={
                            **memory.get("metadata", {}),
                            "patient_id": new_patient_id,
                            "updated_from_temp": True
                        }
                    )
            
            print(f"✅ Updated {len(memories)} memories from {temporary_id} to {new_patient_id}")
            
        except Exception as e:
            print(f"⚠️ Mem0 update failed: {e}")
        
        # Update Pinecone memories
        try:
            from backend.vector_store import get_vector_store
            vector_store = get_vector_store()
            
            if vector_store:
                # Query memories with temporary ID
                temp_memories = vector_store.query(
                    vector=[0.0] * 1536,  # Dummy vector for namespace query
                    top_k=1000,
                    namespace=temporary_id
                )
                
                # Update each memory with new patient ID
                for memory in temp_memories:
                    memory["metadata"]["patient_id"] = new_patient_id
                    memory["metadata"]["updated_from_temp"] = True
                
                # Upsert updated memories to new namespace
                if temp_memories:
                    vector_store.upsert(temp_memories, namespace=new_patient_id)
                    print(f"✅ Updated {len(temp_memories)} Pinecone memories")
            
        except Exception as e:
            print(f"⚠️ Pinecone update failed: {e}")
        
        return jsonify({
            "status": "success",
            "message": "Patient ID updated successfully",
            "new_patient_id": new_patient_id
        })
        
    except Exception as e:
        print(f"❌ Error updating patient ID: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

# ------------------------------- AUTHENTICATION ROUTES -----------------------------------

@app.route("/api/auth/signup", methods=["POST"])
def signup():
    """User signup endpoint"""
    try:
        data = request.json
        email = data.get("email")
        password = data.get("password")
        name = data.get("name")
        user_type = data.get("userType", "patient")
        
        if not all([email, password, name]):
            return jsonify({"status": "error", "message": "Missing required fields"}), 400
        
        # Check if user already exists
        for user_id, user_data in users_db.items():
            if user_data['email'] == email:
                return jsonify({"status": "error", "message": "User already exists"}), 400
        
        # Create user
        user = create_user(email, password, name, user_type)
        token = generate_token(user['id'], user_type)
        
        return jsonify({
            "status": "success",
            "message": "User created successfully",
            "user": {
                "id": user['id'],
                "email": user['email'],
                "name": user['name'],
                "userType": user_type
            },
            "token": token
        })
        
    except Exception as e:
        print(f"❌ Error in signup: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/auth/login", methods=["POST"])
def login():
    """User login endpoint"""
    try:
        data = request.json
        email = data.get("email")
        password = data.get("password")
        user_type = data.get("userType", "patient")
        
        if not all([email, password]):
            return jsonify({"status": "error", "message": "Missing email or password"}), 400
        
        # Authenticate user
        user = authenticate_user(email, password, user_type)
        if not user:
            return jsonify({"status": "error", "message": "Invalid credentials"}), 401
        
        token = generate_token(user['id'], user_type)
        
        return jsonify({
            "status": "success",
            "message": "Login successful",
            "user": {
                "id": user['id'],
                "email": user['email'],
                "name": user['name'],
                "userType": user_type
            },
            "token": token
        })
        
    except Exception as e:
        print(f"❌ Error in login: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/caregiver/<caregiver_id>/patients", methods=["GET"])
@require_caregiver
def get_caregiver_patients_endpoint(caregiver_id):
    """Get patients for a caregiver"""
    try:
        patients = get_caregiver_patients(caregiver_id)
        return jsonify({
            "status": "success",
            "patients": patients
        })
    except Exception as e:
        print(f"❌ Error getting caregiver patients: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/patient/<patient_id>/memories", methods=["GET"])
@require_patient
def get_patient_memories_endpoint(patient_id):
    """Get memories for a patient"""
    try:
        memories = get_patient_memories(patient_id)
        return jsonify({
            "status": "success",
            "memories": memories
        })
    except Exception as e:
        print(f"❌ Error getting patient memories: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/patient/<patient_id>/themes", methods=["GET"])
@require_patient
def get_patient_themes_endpoint(patient_id):
    """Get themes for a patient"""
    try:
        themes = get_patient_themes(patient_id)
        return jsonify({
            "status": "success",
            "themes": themes
        })
    except Exception as e:
        print(f"❌ Error getting patient themes: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/patient/<patient_id>/progress", methods=["GET"])
@require_patient
def get_patient_progress_endpoint(patient_id):
    """Get progress data for a patient"""
    try:
        progress = get_patient_progress(patient_id)
        return jsonify({
            "status": "success",
            **progress
        })
    except Exception as e:
        print(f"❌ Error getting patient progress: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/caregiver/<caregiver_id>/insights", methods=["GET"])
@require_caregiver
def get_caregiver_insights_endpoint(caregiver_id):
    """Get insights for a caregiver"""
    try:
        insights = get_caregiver_insights(caregiver_id)
        return jsonify({
            "status": "success",
            **insights
        })
    except Exception as e:
        print(f"❌ Error getting caregiver insights: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/caregiver/<caregiver_id>/flags", methods=["GET"])
@require_caregiver
def get_caregiver_flags_endpoint(caregiver_id):
    """Get flags for a caregiver"""
    try:
        flags = get_caregiver_flags(caregiver_id)
        return jsonify({
            "status": "success",
            "flags": flags
        })
    except Exception as e:
        print(f"❌ Error getting caregiver flags: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/caregiver/patient/<patient_id>/interactions", methods=["GET"])
@require_caregiver
def get_patient_interactions_endpoint(patient_id):
    """Get interactions for a patient (caregiver view)"""
    try:
        memories = get_patient_memories(patient_id)
        return jsonify({
            "status": "success",
            "interactions": memories
        })
    except Exception as e:
        print(f"❌ Error getting patient interactions: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/caregiver/assignments", methods=["POST"])
@require_caregiver
def create_assignment():
    """Create assignment for a patient"""
    try:
        data = request.json
        patient_id = data.get("patientId")
        assignment_type = data.get("type")
        prompt = data.get("prompt")
        due_date = data.get("dueDate")
        
        if not all([patient_id, assignment_type, prompt]):
            return jsonify({"status": "error", "message": "Missing required fields"}), 400
        
        # Create assignment (simplified - in production, store in database)
        assignment = {
            "id": f"assignment_{int(time.time())}",
            "patient_id": patient_id,
            "type": assignment_type,
            "prompt": prompt,
            "due_date": due_date,
            "created_at": datetime.utcnow().isoformat(),
            "status": "pending"
        }
        
        return jsonify({
            "status": "success",
            "message": "Assignment created successfully",
            "assignment": assignment
        })
        
    except Exception as e:
        print(f"❌ Error creating assignment: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

# New Memory Pipeline Endpoints
@app.route("/api/memories/search", methods=["POST"])
def search_memories():
    """Search for similar memories using vector similarity."""
    try:
        data = request.json
        patient_uid = data.get("patientUid")
        query = data.get("query", "")
        limit = data.get("limit", 5)
        
        if not patient_uid:
            return jsonify({"status": "error", "message": "Patient UID is required"}), 400
        
        memory_pipeline = get_memory_pipeline()
        results = memory_pipeline.search_similar_memories(patient_uid, query, limit)
        
        return jsonify({
            "status": "success",
            "results": results,
            "count": len(results)
        })
        
    except Exception as e:
        print(f"❌ Error searching memories: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/patient/<patient_uid>/insights", methods=["GET"])
def get_patient_insights(patient_uid):
    """Get insights about a patient's memories."""
    try:
        memory_pipeline = get_memory_pipeline()
        insights = memory_pipeline.get_patient_insights(patient_uid)
        
        return jsonify({
            "status": "success",
            "insights": insights
        })
        
    except Exception as e:
        print(f"❌ Error getting patient insights: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/api/memories/update-provisional", methods=["POST"])
def update_provisional_memories():
    """Update provisional memories with patient name."""
    try:
        data = request.json
        patient_uid = data.get("patientUid")
        patient_name = data.get("patientName")
        
        if not patient_uid or not patient_name:
            return jsonify({"status": "error", "message": "Patient UID and name are required"}), 400
        
        firebase_service = get_firebase_service()
        if not firebase_service.is_available():
            return jsonify({"status": "error", "message": "Firebase not available"}), 500
        
        updated_count = firebase_service.update_provisional_entries(patient_uid, patient_name)
        
        return jsonify({
            "status": "success",
            "message": f"Updated {updated_count} provisional entries",
            "updatedCount": updated_count
        })
        
    except Exception as e:
        print(f"❌ Error updating provisional memories: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

# ------------------------------- GLORIA ROUTES -----------------------------------

@app.route("/intake/madlibs/normalize", methods=["POST"])
def normalize_madlibs():
    """Normalize free-text intake to structured schema."""
    try:
        data = request.json
        if not data:
            return jsonify({"status": "error", "message": "No JSON data provided"}), 400
        
        text = data.get("text")
        user_id = data.get("user_id")
        
        if not text:
            return jsonify({"status": "error", "message": "No text provided"}), 400
        
        # Normalize using OpenAI
        intake = normalize_free_text_to_intake(text)
        
        return jsonify({
            "status": "success",
            "intake": intake.dict()
        })
        
    except Exception as e:
        print(f"[ERROR] Error normalizing madlibs: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/intake/madlibs/generate", methods=["POST"])
def generate_madlibs():
    """Generate mad-libs prompts."""
    try:
        data = request.json or {}
        n = data.get("n", 20)
        culturally_varied = data.get("culturally_varied", True)
        
        prompts = generate_madlibs_prompts(n=n, culturally_varied=culturally_varied)
        
        return jsonify({
            "status": "success",
            "prompts": prompts,
            "count": len(prompts)
        })
        
    except Exception as e:
        print(f"[ERROR] Error generating madlibs: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/data/synthetic/build", methods=["POST"])
def build_synthetic_data():
    """Build synthetic test dataset."""
    try:
        data = request.json or {}
        seed = data.get("seed", 42)
        output_dir = data.get("output_dir", "test_data")
        
        generator = SyntheticDataGenerator(seed=seed)
        generator.save_data(output_dir)
        
        return jsonify({
            "status": "success",
            "message": f"Synthetic data built with seed {seed}",
            "output_dir": output_dir
        })
        
    except Exception as e:
        print(f"[ERROR] Error building synthetic data: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/data/seed", methods=["POST"])
def seed_data():
    """Seed data stores - OPTIMIZED VERSION."""
    try:
        data = request.json or {}
        vector = data.get("vector", True)
        mem0 = data.get("mem0", True)
        memories_file = data.get("memories_file", "test_data/memories.jsonl")
        
        # OPTION 1: Skip seeding entirely for demo purposes
        skip_seeding = data.get("skip_seeding", False)
        if skip_seeding:
            return jsonify({
                "status": "success",
                "message": "Seeding skipped for faster demo",
                "results": {"vector": 0, "mem0": 0},
                "note": "Use skip_seeding=false to enable actual seeding"
            })
        
        # OPTION 2: Limit data for faster seeding
        limit_memories = data.get("limit_memories", None)
        if limit_memories:
            # Create a temporary limited file
            import json
            import tempfile
            import os
            
            memories = []
            with open(memories_file, 'r') as f:
                for i, line in enumerate(f):
                    if i >= limit_memories:
                        break
                    memories.append(json.loads(line))
            
            # Write limited data to temp file
            temp_file = tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False)
            for memory in memories:
                temp_file.write(json.dumps(memory) + '\n')
            temp_file.close()
            
            memories_file = temp_file.name
            print(f"Limited seeding to {len(memories)} memories")
        
        results = seed_all(memories_file, vector=vector, mem0=mem0)
        
        # Clean up temp file if created
        if limit_memories and memories_file != data.get("memories_file", "test_data/memories.jsonl"):
            os.unlink(memories_file)
        
        return jsonify({
            "status": "success",
            "message": "Data seeding completed",
            "results": results
        })
        
    except Exception as e:
        print(f"[ERROR] Error seeding data: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/eval/run", methods=["GET"])
def run_evaluation():
    """Run evaluation pipeline."""
    try:
        k_values = request.args.getlist("k", type=int)
        if not k_values:
            k_values = [3, 5]
        
        include_llm = request.args.get("llm", "true").lower() == "true"
        data_dir = request.args.get("data_dir", "test_data")
        
        # Initialize pipeline
        pipeline = EvaluationPipeline()
        pipeline.load_test_data(data_dir)
        
        # Run evaluation
        results = pipeline.run_evaluation(
            k_values=k_values,
            include_classification=include_llm
        )
        
        # Save report
        report_file = pipeline.save_report(results)
        
        return jsonify({
            "status": "success",
            "message": "Evaluation completed",
            "results": results,
            "report_file": report_file
        })
        
    except Exception as e:
        print(f"[ERROR] Error running evaluation: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

# --------------------------- MAIN ENTRY POINT --------------------------------
if __name__ == "__main__":
    for var in ["OPENAI_API_KEY", "MEMO_API_KEY"]:
        if not os.getenv(var):
            print(f"Warning: missing env var {var}")

    print("Starting Gloria Memory Assistant API server on http://127.0.0.1:5000 …")
    app.run(debug=True, host="127.0.0.1", port=5000, use_reloader=False)
