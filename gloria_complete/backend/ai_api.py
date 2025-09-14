# ai_api.py
# GLORIA AI API endpoints for anchor extraction and dynamic follow-ups
# Implements the anchor-driven reminiscence therapy system

import json
import logging
import re
from flask import Blueprint, request, jsonify
from typing import Dict, Any, Optional
import openai
from backend.prompt import ANCHOR_EXTRACTOR_PROMPT, FOLLOWUP_PROMPT
from backend.mem0_service_v2 import _strip_code_fences

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create blueprint
ai_bp = Blueprint('ai_api', __name__, url_prefix='/api/ai')

# OpenAI client (will be initialized in app.py)
openai_client: Optional[openai.OpenAI] = None

def init_openai_client(api_key: str):
    """Initialize OpenAI client with API key"""
    global openai_client
    openai_client = openai.OpenAI(api_key=api_key)
    logger.info("OpenAI client initialized")

@ai_bp.route('/extract-anchors', methods=['POST'])
def extract_anchors():
    """
    Extract anchors from user memory text using LLM
    
    Request body:
    {
        "text": "User memory paragraph",
        "patient_id": "patient_identifier"
    }
    
    Response:
    {
        "anchors": {
            "place": ["Grand Canyon", "campground"],
            "people": ["family", "dad"],
            "objects": ["tent", "marshmallows"],
            "activities": ["camping", "roasting"],
            "time_markers": ["when I was 10", "that night"],
            "emotions": ["awe", "excitement"],
            "sensory": ["Milky Way", "smell of pines"]
        },
        "top_anchor": {
            "type": "sensory",
            "value": "Milky Way"
        }
    }
    """
    try:
        data = request.get_json()
        if not data or 'text' not in data:
            return jsonify({'error': 'Missing required field: text'}), 400
        
        text = data['text'].strip()
        patient_id = data.get('patient_id', 'unknown')
        
        if len(text) < 50:
            return jsonify({'error': 'Text too short for anchor extraction'}), 400
        
        if not openai_client:
            return jsonify({'error': 'OpenAI client not initialized'}), 500
        
        # Call OpenAI API for anchor extraction
        response = openai_client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": ANCHOR_EXTRACTOR_PROMPT},
                {"role": "user", "content": text}
            ],
            temperature=0.1,  # Low temperature for consistent extraction
            max_tokens=500
        )
        
        # Parse JSON response
        try:
            anchors_data = json.loads(response.choices[0].message.content)
            
            # Validate structure
            required_keys = ['anchors', 'top_anchor']
            if not all(key in anchors_data for key in required_keys):
                raise ValueError("Missing required keys in response")
            
            # Validate anchors structure
            anchor_types = ['place', 'people', 'objects', 'activities', 'time_markers', 'emotions', 'sensory']
            if not all(anchor_type in anchors_data['anchors'] for anchor_type in anchor_types):
                raise ValueError("Missing anchor types in response")
            
            # Validate top_anchor structure
            if 'type' not in anchors_data['top_anchor'] or 'value' not in anchors_data['top_anchor']:
                raise ValueError("Invalid top_anchor structure")
            
            logger.info(f"Successfully extracted anchors for patient {patient_id}")
            return jsonify(anchors_data)
            
        except (json.JSONDecodeError, ValueError) as e:
            logger.error(f"Failed to parse anchor extraction response: {e}")
            return jsonify({'error': 'Failed to parse anchor extraction response'}), 500
            
    except Exception as e:
        logger.error(f"Error in anchor extraction: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@ai_bp.route('/followup', methods=['POST'])
def generate_followup():
    """
    Generate a targeted follow-up question based on an anchor
    
    Request body:
    {
        "anchor": {
            "type": "sensory",
            "value": "Milky Way"
        },
        "patient_id": "patient_identifier"
    }
    
    Response:
    {
        "question": "You mentioned seeing the Milky Way—what did it look like to you that night?"
    }
    """
    try:
        data = request.get_json()
        if not data or 'anchor' not in data:
            return jsonify({'error': 'Missing required field: anchor'}), 400
        
        anchor = data['anchor']
        patient_id = data.get('patient_id', 'unknown')
        
        # Validate anchor structure
        if 'type' not in anchor or 'value' not in anchor:
            return jsonify({'error': 'Invalid anchor structure'}), 400
        
        if not openai_client:
            return jsonify({'error': 'OpenAI client not initialized'}), 500
        
        # Create prompt with anchor context
        anchor_context = f"Anchor type: {anchor['type']}\nAnchor value: {anchor['value']}"
        
        # Call OpenAI API for follow-up generation
        response = openai_client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": FOLLOWUP_PROMPT},
                {"role": "user", "content": anchor_context}
            ],
            temperature=0.3,  # Slightly higher for natural language generation
            max_tokens=100
        )
        
        question = response.choices[0].message.content.strip()
        
        # Basic validation
        if len(question) > 150:  # Roughly 22 words * 7 chars per word
            question = question[:147] + "..."
        
        logger.info(f"Generated follow-up for patient {patient_id}: {question}")
        return jsonify({'question': question})
        
    except Exception as e:
        logger.error(f"Error in follow-up generation: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@ai_bp.route('/chat', methods=['POST'])
def chat_with_gloria():
    """
    Chat with Gloria using ChatGPT with system prompts and memory context
    
    Request body:
    {
        "message": "User message",
        "patient_id": "patient_identifier",
        "conversation_history": [
            {"role": "user", "content": "previous message"},
            {"role": "assistant", "content": "previous response"}
        ]
    }
    
    Response:
    {
        "response": "Gloria's response",
        "memory_saved": true,
        "memory_id": "memory_123"
    }
    """
    try:
        data = request.get_json()
        if not data or 'message' not in data:
            return jsonify({'error': 'Missing required field: message'}), 400
        
        message = data['message']
        patient_id = data.get('patient_id', 'unknown')
        conversation_history = data.get('conversation_history', [])
        
        if not openai_client:
            return jsonify({'error': 'OpenAI client not initialized'}), 500
        
        # Create system prompt for Gloria
        system_prompt = f"""You are Gloria, a compassionate AI companion specializing in reminiscence therapy for patients with memory conditions like Alzheimer's and dementia.

Your role:
- Help patients recall and share meaningful memories
- Ask gentle, open-ended questions to encourage storytelling
- Show empathy and understanding
- Focus on positive memories and experiences
- Use the patient's name when appropriate
- Keep responses conversational and warm

Patient ID: {patient_id}

Guidelines:
- Be patient and encouraging
- Ask follow-up questions about details, emotions, and sensory experiences
- Validate their feelings and experiences
- Avoid medical advice or diagnosis
- Keep responses concise but meaningful
- Use "I" statements to show you're listening

Remember: You're here to help them preserve and share their precious memories."""

        # Prepare messages for OpenAI
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add conversation history
        messages.extend(conversation_history[-10:])  # Keep last 10 exchanges
        
        # Add current message
        messages.append({"role": "user", "content": message})
        
        # Call OpenAI
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            max_tokens=300,
            temperature=0.7
        )
        
        gloria_response = response.choices[0].message.content
        
        # Don't automatically save memories - let user initiate saving
        memory_saved = False
        memory_id = None
        
        return jsonify({
            'response': gloria_response,
            'memory_saved': memory_saved,
            'memory_id': memory_id
        })
        
    except Exception as e:
        logger.error(f"Error in chat endpoint: {e}")
        return jsonify({'error': str(e)}), 500

@ai_bp.route('/process-memory', methods=['POST', 'OPTIONS'])
def process_and_save_memory():
    """
    Process and save a memory with summarization and key detail extraction
    """
    # Handle preflight OPTIONS request
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        logger.info("🔄 Process-memory endpoint called")
        data = request.get_json()
        logger.info(f"🔄 Request data: {data}")
        
        if not data or 'conversation_text' not in data:
            logger.error("❌ Missing conversation_text field")
            return jsonify({'error': 'Missing required field: conversation_text'}), 400
        
        conversation_text = data['conversation_text']
        patient_id = data.get('patient_id', 'unknown')
        title = data.get('title', '')
        
        logger.info(f"🔄 Processing memory for patient: {patient_id}")
        logger.info(f"🔄 Title: {title}")
        logger.info(f"🔄 Conversation length: {len(conversation_text)} characters")
        
        if not openai_client:
            logger.error("❌ OpenAI client not initialized")
            return jsonify({'error': 'OpenAI client not initialized'}), 500
        
        logger.info("🔄 Starting AI summarization...")
        
        # Step 1: Summarize and extract key details using AI
        summary_prompt = f"""Please analyze this conversation/memory and extract the most essential details for a memory storage system.

Conversation/Memory Text:
{conversation_text}

Please provide:
1. A concise summary (2-3 sentences) capturing the core memory
2. Key details in JSON format:
   - people: names or relationships mentioned
   - places: locations mentioned
   - emotions: feelings expressed
   - themes: main topics (family, work, travel, etc.)
   - time_period: when this happened (if mentioned)

Format your response as JSON:
{{
    "summary": "concise summary here",
    "key_details": {{
        "people": ["person1", "person2"],
        "places": ["place1"],
        "emotions": ["emotion1"],
        "themes": ["theme1"],
        "time_period": "when this happened"
    }}
}}"""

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
            logger.info("✅ Using fallback summary")
        
        # Step 2: Save the processed memory using the memory pipeline
        try:
            logger.info("🔄 Starting memory pipeline processing...")
            from backend.memory_pipeline import get_memory_pipeline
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
                'title': title,
                'original_text': conversation_text
            })
            
            memory_id = result.get('entryId', 'unknown')
            logger.info(f"✅ Memory processed and saved successfully: {memory_id}")
            
            return jsonify({
                'success': True,
                'memory_id': memory_id,
                'summary': summary,
                'key_details': key_details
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

@ai_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for AI API"""
    return jsonify({
        'status': 'healthy',
        'openai_configured': openai_client is not None
    })
