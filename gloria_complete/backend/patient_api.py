# patient_api.py
# GLORIA Patient Management API endpoints
# Handles CRUD operations for patient profiles and memory exercises

import json
import logging
from datetime import datetime
from flask import Blueprint, request, jsonify
from typing import Dict, Any, List, Optional
import uuid
from backend.demo_presets import create_demo_patient, get_demo_memories_for_patient, get_theme_map_data

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create blueprint
patient_bp = Blueprint('patient_api', __name__, url_prefix='/api')

# In-memory storage for demo (replace with database in production)
patients_db: Dict[str, Dict[str, Any]] = {}
exercises_db: Dict[str, Dict[str, Any]] = {}
memories_db: Dict[str, List[Dict[str, Any]]] = {}

@patient_bp.route('/patients', methods=['POST'])
def create_patient():
    """
    Create a new patient profile
    
    Request body:
    {
        "name": "Patient Name",
        "dateOfBirth": "1950-01-01",
        "pronouns": "she/her",
        "primaryLanguage": "English",
        "conditions": ["Alzheimer's (early)"],
        "preferences": ["music", "nature"],
        "triggers": ["loud noises"],
        "tags": ["family", "childhood"],
        "notes": "Optional notes"
    }
    
    Response:
    {
        "id": "patient_uuid",
        "name": "Patient Name",
        "dateOfBirth": "1950-01-01",
        "pronouns": "she/her",
        "primaryLanguage": "English",
        "conditions": ["Alzheimer's (early)"],
        "preferences": ["music", "nature"],
        "triggers": ["loud noises"],
        "tags": ["family", "childhood"],
        "notes": "Optional notes",
        "createdAt": "2025-01-13T10:00:00Z",
        "updatedAt": "2025-01-13T10:00:00Z",
        "memoryCount": 0
    }
    """
    try:
        data = request.get_json()
        if not data or 'name' not in data:
            return jsonify({'error': 'Missing required field: name'}), 400
        
        patient_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat() + 'Z'
        
        # Calculate age from dateOfBirth if provided
        age = None
        if data.get('dateOfBirth'):
            try:
                birth_date = datetime.fromisoformat(data['dateOfBirth'])
                age = (datetime.now() - birth_date).days // 365
            except ValueError:
                pass
        
        patient = {
            'id': patient_id,
            'caregiverId': 'demo_caregiver',  # TODO: Get from auth context
            'createdAt': now,
            'updatedAt': now,
            'name': data['name'].strip(),
            'dateOfBirth': data.get('dateOfBirth'),
            'pronouns': data.get('pronouns'),
            'primaryLanguage': data.get('primaryLanguage'),
            'conditions': data.get('conditions', []),
            'preferences': data.get('preferences', []),
            'triggers': data.get('triggers', []),
            'tags': data.get('tags', []),
            'notes': data.get('notes', ''),
            'archived': False,
            'age': age,
            'lastUpdated': now,
            'memoryCount': 0,
            'status': 'active'
        }
        
        patients_db[patient_id] = patient
        memories_db[patient_id] = []
        
        logger.info(f"Created patient: {patient_id}")
        return jsonify(patient), 201
        
    except Exception as e:
        logger.error(f"Error creating patient: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/demo', methods=['POST'])
def create_demo_patient_endpoint():
    """
    Create a demo patient with seeded memories
    
    Response:
    {
        "patient": { ... patient data ... },
        "memories": [ ... seeded memories ... ],
        "themeMap": { ... graph data ... }
    }
    """
    try:
        caregiver_id = 'demo_caregiver'  # TODO: Get from auth context
        
        # Create demo patient and memories
        patient, memory_data = create_demo_patient(caregiver_id)
        patient_id = patient['id']
        
        # Store patient
        patients_db[patient_id] = patient
        
        # Create and store memories
        memories = get_demo_memories_for_patient(patient_id)
        memories_db[patient_id] = memories
        
        # Generate theme map data
        theme_map = get_theme_map_data(patient_id, memories)
        
        logger.info(f"Created demo patient: {patient_id} with {len(memories)} memories")
        
        return jsonify({
            'patient': patient,
            'memories': memories,
            'themeMap': theme_map
        }), 201
        
    except Exception as e:
        logger.error(f"Error creating demo patient: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients', methods=['GET'])
def list_patients():
    """
    List all patients
    
    Response:
    {
        "patients": [
            {
                "id": "patient_uuid",
                "name": "Patient Name",
                "age": 75,
                "tags": ["family", "childhood"],
                "status": "active",
                "notes": "Optional notes",
                "lastUpdated": "2025-01-13T10:00:00Z",
                "memoryCount": 5
            }
        ]
    }
    """
    try:
        patients = list(patients_db.values())
        return jsonify({'patients': patients}), 200
        
    except Exception as e:
        logger.error(f"Error listing patients: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>', methods=['GET'])
def get_patient(patient_id: str):
    """
    Get a specific patient by ID
    
    Response:
    {
        "id": "patient_uuid",
        "name": "Patient Name",
        "age": 75,
        "tags": ["family", "childhood"],
        "status": "active",
        "notes": "Optional notes",
        "lastUpdated": "2025-01-13T10:00:00Z",
        "memoryCount": 5
    }
    """
    try:
        # Skip theme-map requests - they should be handled by theme_map.py
        if '/theme-map' in patient_id:
            return jsonify({'error': 'Route not found'}), 404
            
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient = patients_db[patient_id]
        return jsonify(patient), 200
        
    except Exception as e:
        logger.error(f"Error getting patient: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>', methods=['PATCH'])
def update_patient(patient_id: str):
    """
    Update a patient profile
    
    Request body:
    {
        "name": "Updated Name",
        "age": 76,
        "tags": ["family", "childhood", "travel"],
        "status": "active",
        "notes": "Updated notes"
    }
    
    Response:
    {
        "id": "patient_uuid",
        "name": "Updated Name",
        "age": 76,
        "tags": ["family", "childhood", "travel"],
        "status": "active",
        "notes": "Updated notes",
        "lastUpdated": "2025-01-13T10:00:00Z",
        "memoryCount": 5
    }
    """
    try:
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No update data provided'}), 400
        
        patient = patients_db[patient_id]
        now = datetime.utcnow().isoformat() + 'Z'
        
        # Update fields
        if 'name' in data:
            patient['name'] = data['name'].strip()
        if 'age' in data:
            patient['age'] = data['age']
        if 'tags' in data:
            patient['tags'] = data['tags']
        if 'status' in data:
            patient['status'] = data['status']
        if 'notes' in data:
            patient['notes'] = data['notes']
        
        patient['lastUpdated'] = now
        
        logger.info(f"Updated patient: {patient_id}")
        return jsonify(patient), 200
        
    except Exception as e:
        logger.error(f"Error updating patient: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>', methods=['DELETE'])
def delete_patient(patient_id: str):
    """
    Soft delete a patient (mark as inactive)
    
    Response:
    {
        "message": "Patient deleted successfully"
    }
    """
    try:
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        # Soft delete by marking as inactive
        patients_db[patient_id]['status'] = 'inactive'
        patients_db[patient_id]['lastUpdated'] = datetime.utcnow().isoformat() + 'Z'
        
        logger.info(f"Soft deleted patient: {patient_id}")
        return jsonify({'message': 'Patient deleted successfully'}), 200
        
    except Exception as e:
        logger.error(f"Error deleting patient: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>/exercises', methods=['POST'])
def create_exercise(patient_id: str):
    """
    Create a new memory exercise for a patient
    
    Request body:
    {
        "template": {
            "id": "template_id",
            "title": "Exercise Title",
            "openingPrompt": "Tell me about...",
            "followUps": ["What else?", "Tell me more"],
            "tagsSeed": ["family", "childhood"]
        }
    }
    
    Response:
    {
        "exerciseId": "exercise_uuid",
        "patientId": "patient_uuid",
        "template": {...},
        "state": "prompted",
        "createdAt": "2025-01-13T10:00:00Z"
    }
    """
    try:
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        data = request.get_json()
        if not data or 'template' not in data:
            return jsonify({'error': 'Missing required field: template'}), 400
        
        exercise_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat() + 'Z'
        
        exercise = {
            'exerciseId': exercise_id,
            'patientId': patient_id,
            'template': data['template'],
            'state': 'prompted',
            'drafts': [],
            'interactionLog': [],
            'finalText': None,
            'tags': [],
            'emotions': [],
            'importance': 0,
            'createdAt': now,
            'updatedAt': now
        }
        
        exercises_db[exercise_id] = exercise
        
        logger.info(f"Created exercise: {exercise_id} for patient: {patient_id}")
        return jsonify({
            'exerciseId': exercise_id,
            'patientId': patient_id,
            'template': data['template'],
            'state': 'prompted',
            'createdAt': now
        }), 201
        
    except Exception as e:
        logger.error(f"Error creating exercise: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>/exercises', methods=['GET'])
def list_exercises(patient_id: str):
    """
    List all exercises for a patient
    
    Response:
    {
        "exercises": [
            {
                "exerciseId": "exercise_uuid",
                "patientId": "patient_uuid",
                "template": {...},
                "state": "finalized",
                "createdAt": "2025-01-13T10:00:00Z",
                "updatedAt": "2025-01-13T10:30:00Z"
            }
        ]
    }
    """
    try:
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        exercises = [
            {
                'exerciseId': ex['exerciseId'],
                'patientId': ex['patientId'],
                'template': ex['template'],
                'state': ex['state'],
                'createdAt': ex['createdAt'],
                'updatedAt': ex['updatedAt']
            }
            for ex in exercises_db.values()
            if ex['patientId'] == patient_id
        ]
        
        return jsonify({'exercises': exercises}), 200
        
    except Exception as e:
        logger.error(f"Error listing exercises: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/exercises/<exercise_id>', methods=['GET'])
def get_exercise(exercise_id: str):
    """
    Get a specific exercise by ID
    
    Response:
    {
        "exerciseId": "exercise_uuid",
        "patientId": "patient_uuid",
        "template": {...},
        "state": "drafting",
        "drafts": [...],
        "interactionLog": [...],
        "finalText": null,
        "tags": [],
        "emotions": [],
        "importance": 0,
        "createdAt": "2025-01-13T10:00:00Z",
        "updatedAt": "2025-01-13T10:30:00Z"
    }
    """
    try:
        if exercise_id not in exercises_db:
            return jsonify({'error': 'Exercise not found'}), 404
        
        exercise = exercises_db[exercise_id]
        return jsonify(exercise), 200
        
    except Exception as e:
        logger.error(f"Error getting exercise: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/exercises/<exercise_id>', methods=['PATCH'])
def update_exercise(exercise_id: str):
    """
    Update an exercise (state, drafts, interaction log, etc.)
    
    Request body:
    {
        "state": "drafting",
        "drafts": [...],
        "interactionLog": [...],
        "finalText": "Final memory text",
        "tags": ["family", "childhood"],
        "emotions": ["happy", "nostalgic"],
        "importance": 8
    }
    
    Response:
    {
        "exerciseId": "exercise_uuid",
        "state": "drafting",
        "updatedAt": "2025-01-13T10:30:00Z"
    }
    """
    try:
        if exercise_id not in exercises_db:
            return jsonify({'error': 'Exercise not found'}), 404
        
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No update data provided'}), 400
        
        exercise = exercises_db[exercise_id]
        now = datetime.utcnow().isoformat() + 'Z'
        
        # Update fields
        if 'state' in data:
            exercise['state'] = data['state']
        if 'drafts' in data:
            exercise['drafts'] = data['drafts']
        if 'interactionLog' in data:
            exercise['interactionLog'] = data['interactionLog']
        if 'finalText' in data:
            exercise['finalText'] = data['finalText']
        if 'tags' in data:
            exercise['tags'] = data['tags']
        if 'emotions' in data:
            exercise['emotions'] = data['emotions']
        if 'importance' in data:
            exercise['importance'] = data['importance']
        
        exercise['updatedAt'] = now
        
        # If finalized, create memory entry
        if data.get('state') == 'finalized' and data.get('finalText'):
            memory = {
                'id': str(uuid.uuid4()),
                'text': data['finalText'],
                'tags': data.get('tags', []),
                'emotions': data.get('emotions', []),
                'importance': data.get('importance', 0),
                'createdAt': now,
                'exerciseId': exercise_id
            }
            
            patient_id = exercise['patientId']
            if patient_id not in memories_db:
                memories_db[patient_id] = []
            memories_db[patient_id].append(memory)
            
            # Update patient memory count
            if patient_id in patients_db:
                patients_db[patient_id]['memoryCount'] = len(memories_db[patient_id])
                patients_db[patient_id]['lastUpdated'] = now
        
        logger.info(f"Updated exercise: {exercise_id}")
        return jsonify({
            'exerciseId': exercise_id,
            'state': exercise['state'],
            'updatedAt': now
        }), 200
        
    except Exception as e:
        logger.error(f"Error updating exercise: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@patient_bp.route('/patients/<patient_id>/search', methods=['POST'])
def search_memories(patient_id: str):
    """
    Search memories for a specific patient using Pinecone similarity search
    
    Request body:
    {
        "query": "search text",
        "limit": 10
    }
    
    Response:
    {
        "memories": [
            {
                "id": "memory_uuid",
                "text": "Memory text",
                "tags": ["tag1", "tag2"],
                "emotions": ["emotion1"],
                "createdAt": "2025-01-13T10:00:00Z",
                "importance": 8,
                "similarity": 0.95
            }
        ]
    }
    """
    try:
        data = request.get_json()
        if not data or 'query' not in data:
            return jsonify({'error': 'Missing required field: query'}), 400
        
        query = data['query'].strip()
        limit = data.get('limit', 10)
        
        if patient_id not in memories_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        # Simple text search for demo (replace with Pinecone in production)
        memories = memories_db[patient_id]
        matching_memories = []
        
        for memory in memories:
            if query.lower() in memory['text'].lower():
                matching_memories.append({
                    **memory,
                    'similarity': 0.9  # Mock similarity score
                })
        
        # Sort by importance and limit results
        matching_memories.sort(key=lambda x: x['importance'], reverse=True)
        matching_memories = matching_memories[:limit]
        
        logger.info(f"Found {len(matching_memories)} memories for patient {patient_id}")
        return jsonify({'memories': matching_memories})
        
    except Exception as e:
        logger.error(f"Error searching memories: {e}")
        return jsonify({'error': 'Internal server error'}), 500

# Theme map route moved to api/theme_map.py for Neo4j integration

@patient_bp.route('/patients/<patient_id>/timeline', methods=['GET'])
def get_timeline(patient_id: str):
    """
    Get finalized memories for a patient (timeline view)
    
    Query parameters:
    - tags: comma-separated tags to filter by
    - emotions: comma-separated emotions to filter by
    - limit: maximum number of memories to return (default: 50)
    
    Response:
    {
        "memories": [
            {
                "id": "memory_uuid",
                "text": "Memory text",
                "tags": ["family", "childhood"],
                "emotions": ["happy", "nostalgic"],
                "importance": 8,
                "createdAt": "2025-01-13T10:30:00Z",
                "exerciseId": "exercise_uuid"
            }
        ]
    }
    """
    try:
        if patient_id not in patients_db:
            return jsonify({'error': 'Patient not found'}), 404
        
        memories = memories_db.get(patient_id, [])
        
        # Apply filters
        tags_filter = request.args.get('tags', '').split(',') if request.args.get('tags') else []
        emotions_filter = request.args.get('emotions', '').split(',') if request.args.get('emotions') else []
        limit = int(request.args.get('limit', 50))
        
        filtered_memories = memories
        
        if tags_filter:
            filtered_memories = [
                m for m in filtered_memories
                if any(tag.strip() in m['tags'] for tag in tags_filter if tag.strip())
            ]
        
        if emotions_filter:
            filtered_memories = [
                m for m in filtered_memories
                if any(emotion.strip() in m['emotions'] for emotion in emotions_filter if emotion.strip())
            ]
        
        # Sort by creation date (newest first) and limit
        filtered_memories.sort(key=lambda x: x['createdAt'], reverse=True)
        filtered_memories = filtered_memories[:limit]
        
        return jsonify({'memories': filtered_memories}), 200
        
    except Exception as e:
        logger.error(f"Error getting timeline: {e}")
        return jsonify({'error': 'Internal server error'}), 500
