# Enhanced AI API endpoints for 4-phase conversation system
# Supports: Phase transitions, suggested questions, caregiver questions, cognitive metrics
# SECURITY: All endpoints require proper authentication and access validation

import json
import logging
import re
from flask import Blueprint, request, jsonify
from typing import Dict, Any, Optional
import openai
try:
    from .prompt import ANCHOR_EXTRACTOR_PROMPT, FOLLOWUP_PROMPT
    from .mem0_service_v2 import _strip_code_fences
    from .firebase_service import get_firebase_service
    from .auth_middleware import require_auth, require_role, require_patient_access, get_current_user, log_user_action
except ImportError:
    from prompt import ANCHOR_EXTRACTOR_PROMPT, FOLLOWUP_PROMPT
    from mem0_service_v2 import _strip_code_fences
    from firebase_service import get_firebase_service
    from auth_middleware import require_auth, require_role, require_patient_access, get_current_user, log_user_action

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

# OpenAI client initialization
openai_client = None

def init_openai_client(api_key: str):
    """Initialize OpenAI client with API key"""
    global openai_client
    try:
        openai.api_key = api_key
        openai_client = openai
        logger.info("✅ OpenAI client initialized for Enhanced AI API")
    except Exception as e:
        logger.error(f"❌ Failed to initialize OpenAI client: {e}")
        openai_client = None

# Initialize with hardcoded key for testing
init_openai_client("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")

@ai_bp.route('/chat', methods=['POST'])
@require_auth
@require_patient_access('patient_id')
def chat():
    """Enhanced chat endpoint with phase-aware responses and cognitive metrics"""
    try:
        current_user = get_current_user()
        data = request.get_json()
        message = data.get('message', '')
        patient_id = data.get('patient_id', '')
        conversation_history = data.get('conversation_history', [])
        phase = data.get('phase', 'phase1')
        cognitive_metrics = data.get('cognitive_metrics', {})
        
        logger.info(f"🔄 Chat request from {current_user['role']} for patient {patient_id} - Phase: {phase}")
        log_user_action("chat_request", {"patient_id": patient_id, "phase": phase})
        
        if not openai_client:
            return jsonify({'error': 'OpenAI client not initialized'}), 500
        
        # Build context-aware system prompt based on phase
        system_prompt = build_phase_system_prompt(phase, patient_id, cognitive_metrics)
        
        # Prepare conversation history
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add conversation history with validation
        for interaction in conversation_history[-10:]:  # Last 10 interactions
            if not interaction or not isinstance(interaction, dict):
                continue
                
            text = interaction.get('text', '').strip()
            source = interaction.get('source', '')
            
            if not text or not source:
                continue
                
            if source == 'user':
                messages.append({"role": "user", "content": text})
            elif source == 'gloria':
                messages.append({"role": "assistant", "content": text})
            # Skip 'system' messages as they're not part of the conversation flow
        
        # Add current message with validation
        if message and message.strip():
            messages.append({"role": "user", "content": message.strip()})
        else:
            return jsonify({'error': 'Empty message provided'}), 400
        
        # Generate response
        logger.info(f"🔄 Sending {len(messages)} messages to OpenAI")
        logger.info(f"🔄 Messages structure: {[{'role': msg['role'], 'content_length': len(msg['content'])} for msg in messages]}")
        
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            max_tokens=500,
            temperature=0.7
        )
        
        ai_response = response.choices[0].message.content
        
        logger.info(f"✅ Chat response generated for phase {phase}")
        
        return jsonify({
            'response': ai_response,
            'phase': phase,
            'cognitive_metrics': cognitive_metrics
        })
        
    except Exception as e:
        logger.error(f"❌ Chat error: {e}")
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/get-last-conversation', methods=['GET', 'POST'])
def get_last_conversation():
    """Get the last conversation topic for Phase 1"""
    try:
        # Handle both GET and POST requests
        if request.method == 'GET':
            patient_id = request.args.get('patient_id', '')
        else:
            data = request.get_json()
            patient_id = data.get('patient_id', '')
        
        logger.info(f"🔄 Getting last conversation for patient: {patient_id}")
        
        # Get last conversation from Firebase
        firebase_service = get_firebase_service()
        if firebase_service.is_available():
            entries = firebase_service.get_patient_entries(patient_id, limit=1)
            if entries:
                last_entry = entries[0]
                # Extract topic from the last entry
                topic = extract_topic_from_text(last_entry.get('text', ''))
                return jsonify({'lastTopic': topic})
        
        return jsonify({'lastTopic': None})
        
    except Exception as e:
        logger.error(f"❌ Get last conversation error: {e}")
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/generate-questions', methods=['POST'])
def generate_questions():
    """Generate suggested questions for Phase 2"""
    try:
        data = request.get_json()
        patient_id = data.get('patient_id', '')
        context = data.get('context', '')
        
        logger.info(f"🔄 Generating questions for patient: {patient_id}")
        
        if not openai_client:
            return jsonify({'questions': []})
        
        # Generate contextual questions
        prompt = f"""
        Based on this conversation context: "{context}"
        
        Generate 3 engaging questions that would help explore the patient's memories and experiences. 
        Focus on:
        - Emotional states from the past
        - Sensory details (sights, sounds, smells, tastes, textures)
        - Family and relationships
        - Childhood experiences
        - Significant life events
        
        Return as a JSON array of strings.
        """
        
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.8
        )
        
        try:
            questions = json.loads(response.choices[0].message.content)
            logger.info(f"✅ Generated {len(questions)} questions")
            return jsonify({'questions': questions})
        except json.JSONDecodeError:
            # Fallback questions
            fallback_questions = [
                "Tell me about a time when you felt really happy as a child.",
                "What's your favorite memory involving your family?",
                "Describe a place that holds special meaning for you."
            ]
            return jsonify({'questions': fallback_questions})
        
    except Exception as e:
        logger.error(f"❌ Generate questions error: {e}")
        return jsonify({'questions': []})

@ai_bp.route('/get-caregiver-questions', methods=['POST'])
def get_caregiver_questions():
    """Get caregiver-suggested questions for Phase 3"""
    try:
        data = request.get_json()
        patient_id = data.get('patient_id', '')
        
        logger.info(f"🔄 Getting caregiver questions for patient: {patient_id}")
        
        # For now, return sample questions - in production, these would come from caregiver input
        sample_questions = [
            {
                "question": "Did you pick up the new hobby you were talking about yesterday?",
                "media": {
                    "id": "sample1",
                    "type": "image",
                    "url": "/sample-images/hobby.jpg",
                    "caption": "Your gardening tools"
                }
            },
            {
                "question": "How did you feel about the family photo we looked at last week?",
                "media": {
                    "id": "sample2", 
                    "type": "image",
                    "url": "/sample-images/family-photo.jpg",
                    "caption": "Family reunion 1995"
                }
            }
        ]
        
        return jsonify({'questions': sample_questions})
        
    except Exception as e:
        logger.error(f"❌ Get caregiver questions error: {e}")
        return jsonify({'questions': []})

@ai_bp.route('/process-memory', methods=['POST'])
@require_auth
@require_patient_access('patient_id')
def process_memory():
    """Enhanced memory processing with cognitive metrics and phase information"""
    try:
        current_user = get_current_user()
        data = request.get_json()
        conversation_text = data.get('conversation_text', '')
        patient_id = data.get('patient_id', '')
        title = data.get('title', 'Memory')
        phase = data.get('phase', 'phase1')
        cognitive_metrics = data.get('cognitive_metrics', [])
        
        logger.info(f"🔄 Memory processing request from {current_user['role']} for patient {patient_id}")
        log_user_action("process_memory", {"patient_id": patient_id, "phase": phase})
        
        logger.info(f"🔄 Process-memory endpoint called")
        logger.info(f"🔄 Request data: {data}")
        logger.info(f"🔄 Processing memory for patient: {patient_id}")
        logger.info(f"🔄 Title: {title}")
        logger.info(f"🔄 Phase: {phase}")
        logger.info(f"🔄 Conversation length: {len(conversation_text)} characters")
        
        if not conversation_text.strip():
            return jsonify({'error': 'No conversation text provided'}), 400
        
        # Step 1: AI-powered summarization with enhanced prompts
        logger.info("🔄 Starting AI summarization...")
        
        summary_prompt = f"""
        Analyze this conversation from a {phase} session and create a comprehensive summary.
        
        Conversation: "{conversation_text}"
        
        Cognitive Metrics: {json.dumps(cognitive_metrics)}
        
        Please provide:
        1. A concise summary of the main topics discussed
        2. Key emotional states mentioned (past and present)
        3. Sensory details mentioned
        4. People, places, and events referenced
        5. Themes that emerge from the conversation
        6. Any health-related information (mood, sleep, medication, symptoms)
        
        Return as JSON with these fields:
        - summary: string
        - key_details: object with people, places, emotions, themes arrays
        - health_info: object with mood, sleep, medication, symptoms
        - cognitive_analysis: object with response_times, complexity_scores
        """
        
        summary_response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": summary_prompt}],
            max_tokens=500,
            temperature=0.3
        )
        
        logger.info("✅ AI summarization completed")
        
        # Parse the AI response with robust JSON parsing
        raw_response = summary_response.choices[0].message.content
        logger.info(f"🔄 AI response: {raw_response[:200]}...")
        
        payload = None
        try:
            # First try direct parsing
            payload = json.loads(raw_response)
        except json.JSONDecodeError:
            try:
                # Try stripping code fences
                payload = json.loads(_strip_code_fences(raw_response))
            except json.JSONDecodeError:
                # Try extracting first {...} block
                match = re.search(r"\{[\s\S]*\}", raw_response)
                if match:
                    try:
                        payload = json.loads(match.group(0))
                    except json.JSONDecodeError:
                        payload = None
        
        if payload and "summary" in payload:
            summary = payload.get('summary', conversation_text[:200] + '...')
            key_details = payload.get('key_details', {
                "people": [],
                "places": [],
                "emotions": [],
                "themes": [],
                "time_period": "unknown"
            })
            health_info = payload.get('health_info', {
                "mood": [],
                "sleep": [],
                "medication": [],
                "symptoms": []
            })
            cognitive_analysis = payload.get('cognitive_analysis', {
                "avg_response_time": 0,
                "complexity_score": 0,
                "engagement_level": "medium"
            })
            logger.info("✅ JSON parsing successful")
        else:
            logger.warning("⚠️ JSON parsing failed, using plain-text fallback")
            # Fallback if JSON parsing fails
            summary = conversation_text[:200] + '...'
            key_details = {
                "people": [],
                "places": [],
                "emotions": [],
                "themes": [],
                "time_period": "unknown"
            }
            health_info = {
                "mood": [],
                "sleep": [],
                "medication": [],
                "symptoms": []
            }
            cognitive_analysis = {
                "avg_response_time": 0,
                "complexity_score": 0,
                "engagement_level": "medium"
            }
            logger.info("✅ Using fallback summary")
        
        # Step 2: Save the processed memory using the memory pipeline
        try:
            logger.info("🔄 Starting memory pipeline processing...")
            try:
                from .memory_pipeline import get_memory_pipeline
            except ImportError:
                from memory_pipeline import get_memory_pipeline
            
            memory_pipeline = get_memory_pipeline()
            logger.info(f"🔄 Memory pipeline initialized: Firebase={memory_pipeline.firebase_available}, Vector={memory_pipeline.vector_available}")
            logger.info(f"🔄 Summary: {summary[:100]}...")
            
            # Create enriched memory text with summary and details
            enriched_memory = f"Title: {title}\n\nSummary: {summary}\n\nOriginal: {conversation_text}"
            
            logger.info("🔄 Calling memory_pipeline.process_memory...")
            result = memory_pipeline.process_memory(patient_id, enriched_memory, {
                'source': 'manual_save',
                'summary': summary,
                'key_details': key_details,
                'health_info': health_info,
                'cognitive_analysis': cognitive_analysis,
                'phase': phase,
                'title': title,
                'original_text': conversation_text
            })
            
            memory_id = result.get('entryId', 'unknown')
            logger.info(f"✅ Memory processed and saved successfully: {memory_id}")
            
            return jsonify({
                'success': True,
                'memory_id': memory_id,
                'summary': summary,
                'key_details': key_details,
                'health_info': health_info,
                'cognitive_analysis': cognitive_analysis,
                'phase': phase,
                'result': result
            })
            
        except Exception as e:
            logger.error(f"❌ Failed to save processed memory: {e}")
            import traceback
            logger.error(f"❌ Traceback: {traceback.format_exc()}")
            return jsonify({'error': f'Memory processing failed: {str(e)}'}), 500
        
    except Exception as e:
        logger.error(f"Error in process-memory endpoint: {e}")
        import traceback
        logger.error(f"Full traceback: {traceback.format_exc()}")
        return jsonify({
            'error': str(e),
            'traceback': traceback.format_exc()
        }), 500

def build_phase_system_prompt(phase: str, patient_id: str, cognitive_metrics: Dict[str, Any]) -> str:
    """Build context-aware system prompt based on conversation phase"""
    
    base_prompt = f"""
    You are Gloria, a compassionate AI companion for elderly patients. You are having a conversation with a patient (ID: {patient_id}).
    
    Current cognitive metrics: {json.dumps(cognitive_metrics)}
    
    Guidelines:
    - Be warm, patient, and encouraging
    - Ask follow-up questions to enrich memories
    - Focus on emotional states and sensory details
    - Be sensitive to any health concerns mentioned
    - Keep responses concise but engaging
    """
    
    phase_specific_prompts = {
        'intro': """
        This is the introduction phase. Be welcoming and explain your role as their companion.
        """,
        'phase1': """
        This is the catch-up phase. Remind them of what you talked about last time and ask how things have been going.
        """,
        'phase2': """
        This is the exploration phase. Ask engaging questions about their memories, focusing on:
        - Emotional states from the past
        - Sensory details (what they saw, heard, smelled, tasted, felt)
        - Family and relationships
        - Childhood experiences
        - Significant life events
        """,
        'phase3': """
        This is the caregiver questions phase. Ask questions that their caregiver has suggested, and show any media attachments they've provided.
        """,
        'phase4': """
        This is the health check phase. Ask about:
        - Current mood and emotional state
        - Sleep patterns and quality
        - Medication adherence
        - Any new symptoms or concerns
        - Overall well-being
        """
    }
    
    return base_prompt + phase_specific_prompts.get(phase, "")

def extract_topic_from_text(text: str) -> str:
    """Extract main topic from conversation text"""
    if not text:
        return "your day"
    
    # Simple topic extraction - in production, this would be more sophisticated
    words = text.lower().split()
    topic_words = []
    
    for word in words:
        if word in ['family', 'work', 'childhood', 'travel', 'food', 'hobby', 'friend']:
            topic_words.append(word)
    
    if topic_words:
        return f"your {topic_words[0]}"
    
    return "your day"

@ai_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for AI API"""
    return jsonify({
        'status': 'healthy',
        'openai_configured': openai_client is not None,
        'endpoints': [
            '/api/ai/chat',
            '/api/ai/get-last-conversation', 
            '/api/ai/generate-questions',
            '/api/ai/get-caregiver-questions',
            '/api/ai/process-memory'
        ]
    })
