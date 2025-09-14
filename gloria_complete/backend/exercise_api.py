from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
import time
from datetime import datetime
from typing import Dict, List, Optional
import hashlib

app = Flask(__name__)
CORS(app)

# In-memory storage for demo (replace with database in production)
exercise_sessions: Dict[str, Dict] = {}
idempotency_keys: Dict[str, float] = {}

# Valid state transitions
VALID_TRANSITIONS = {
    "prompted": ["drafting"],
    "drafting": ["refining", "finalized"],
    "refining": ["finalized"],
    "finalized": []
}

def validate_state_transition(from_state: str, to_state: str) -> bool:
    """Validate if a state transition is allowed"""
    return to_state in VALID_TRANSITIONS.get(from_state, [])

def check_idempotency(key: str) -> bool:
    """Check if request is duplicate based on idempotency key"""
    current_time = time.time()
    
    # Clean old keys (older than 2 minutes)
    expired_keys = [k for k, t in idempotency_keys.items() if current_time - t > 120]
    for k in expired_keys:
        del idempotency_keys[k]
    
    # Check if key exists
    if key in idempotency_keys:
        return False  # Duplicate request
    
    # Store new key
    idempotency_keys[key] = current_time
    return True  # New request

@app.route('/api/exercises/<exercise_id>', methods=['PATCH'])
def update_exercise_state(exercise_id: str):
    """Update exercise state with idempotency"""
    try:
        data = request.get_json()
        
        # Check idempotency
        idempotency_key = request.headers.get('Idempotency-Key')
        if not idempotency_key:
            return jsonify({'error': 'Idempotency-Key header required'}), 400
        
        if not check_idempotency(idempotency_key):
            return jsonify({'error': 'Duplicate request'}), 409
        
        # Validate required fields
        if 'state' not in data:
            return jsonify({'error': 'State is required'}), 400
        
        new_state = data['state']
        
        # Get current exercise session
        current_session = exercise_sessions.get(exercise_id, {
            'state': 'prompted',
            'drafts': [],
            'interactionLog': [],
            'createdAt': datetime.now().isoformat()
        })
        
        # Validate state transition
        if not validate_state_transition(current_session['state'], new_state):
            return jsonify({
                'error': f'Invalid transition from {current_session["state"]} to {new_state}'
            }), 400
        
        # Update session
        current_session['state'] = new_state
        current_session['updatedAt'] = datetime.now().isoformat()
        
        # Update drafts if provided
        if 'drafts' in data:
            current_session['drafts'] = data['drafts']
        
        # Append to interaction log if provided
        if 'interactionLog' in data:
            current_session['interactionLog'].extend(data['interactionLog'])
        
        # Store updated session
        exercise_sessions[exercise_id] = current_session
        
        return jsonify({
            'success': True,
            'exerciseId': exercise_id,
            'state': new_state,
            'session': current_session
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/exercises/<exercise_id>/finalize', methods=['POST'])
def finalize_exercise(exercise_id: str):
    """Finalize exercise and prepare for embedding"""
    try:
        data = request.get_json()
        
        # Check idempotency
        idempotency_key = request.headers.get('Idempotency-Key')
        if not idempotency_key:
            return jsonify({'error': 'Idempotency-Key header required'}), 400
        
        if not check_idempotency(idempotency_key):
            return jsonify({'error': 'Duplicate request'}), 409
        
        # Get current session
        current_session = exercise_sessions.get(exercise_id)
        if not current_session:
            return jsonify({'error': 'Exercise session not found'}), 404
        
        # Validate state
        if current_session['state'] not in ['refining', 'drafting']:
            return jsonify({'error': 'Exercise must be in refining or drafting state'}), 400
        
        # Extract final text
        final_text = data.get('finalText', '')
        if not final_text.strip():
            return jsonify({'error': 'Final text is required'}), 400
        
        # Extract tags and emotions
        tags = data.get('tags', [])
        emotions = data.get('emotions', [])
        importance = data.get('importance', 'medium')
        
        # Update session to finalized
        current_session['state'] = 'finalized'
        current_session['finalText'] = final_text
        current_session['tags'] = tags
        current_session['emotions'] = emotions
        current_session['importance'] = importance
        current_session['finalizedAt'] = datetime.now().isoformat()
        
        exercise_sessions[exercise_id] = current_session
        
        return jsonify({
            'success': True,
            'exerciseId': exercise_id,
            'finalText': final_text,
            'tags': tags,
            'emotions': emotions,
            'importance': importance
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/exercises/<exercise_id>/embed', methods=['POST'])
def embed_exercise(exercise_id: str):
    """Create embeddings and upsert to Pinecone"""
    try:
        data = request.get_json()
        
        # Get session
        current_session = exercise_sessions.get(exercise_id)
        if not current_session:
            return jsonify({'error': 'Exercise session not found'}), 404
        
        if current_session['state'] != 'finalized':
            return jsonify({'error': 'Exercise must be finalized before embedding'}), 400
        
        # Extract data for embedding
        final_text = current_session['finalText']
        patient_id = data.get('patientId')
        tags = current_session.get('tags', [])
        emotions = current_session.get('emotions', [])
        
        if not patient_id:
            return jsonify({'error': 'Patient ID is required'}), 400
        
        # Simulate embedding creation (replace with actual OpenAI embedding)
        embedding_id = f"embed_{exercise_id}_{int(time.time())}"
        
        # Prepare metadata for Pinecone
        metadata = {
            'patientId': patient_id,
            'exerciseId': exercise_id,
            'text': final_text,
            'tags': tags,
            'emotions': emotions,
            'importance': current_session.get('importance', 'medium'),
            'createdAt': current_session['finalizedAt']
        }
        
        # Simulate Pinecone upsert (replace with actual Pinecone API call)
        pinecone_result = {
            'id': embedding_id,
            'metadata': metadata,
            'status': 'upserted'
        }
        
        return jsonify({
            'success': True,
            'embeddingId': embedding_id,
            'pineconeResult': pinecone_result
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/transcribe', methods=['POST'])
def transcribe_audio():
    """Transcribe audio using Whisper API"""
    try:
        # Check if audio file is provided
        if 'audio' not in request.files:
            return jsonify({'error': 'Audio file is required'}), 400
        
        audio_file = request.files['audio']
        
        if audio_file.filename == '':
            return jsonify({'error': 'No audio file selected'}), 400
        
        # Simulate Whisper transcription (replace with actual OpenAI Whisper API)
        # In production, you would:
        # 1. Save the audio file temporarily
        # 2. Call OpenAI Whisper API
        # 3. Return the transcription result
        
        # For demo purposes, return a mock transcription
        mock_transcription = {
            'text': 'This is a mock transcription of the audio file.',
            'confidence': 0.95,
            'language': 'en',
            'duration': 5.2
        }
        
        return jsonify({
            'success': True,
            'transcription': mock_transcription
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/exercises/<exercise_id>', methods=['GET'])
def get_exercise(exercise_id: str):
    """Get exercise session details"""
    try:
        current_session = exercise_sessions.get(exercise_id)
        if not current_session:
            return jsonify({'error': 'Exercise session not found'}), 404
        
        return jsonify({
            'success': True,
            'exerciseId': exercise_id,
            'session': current_session
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/exercises', methods=['GET'])
def list_exercises():
    """List all exercise sessions"""
    try:
        # Return summary of all sessions
        sessions_summary = []
        for exercise_id, session in exercise_sessions.items():
            sessions_summary.append({
                'exerciseId': exercise_id,
                'state': session['state'],
                'createdAt': session['createdAt'],
                'updatedAt': session.get('updatedAt'),
                'draftCount': len(session.get('drafts', [])),
                'interactionCount': len(session.get('interactionLog', []))
            })
        
        return jsonify({
            'success': True,
            'sessions': sessions_summary
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'activeSessions': len(exercise_sessions)
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
