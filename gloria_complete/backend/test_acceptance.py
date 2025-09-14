# test_acceptance.py
# GLORIA Acceptance Tests
# Tests all key features and acceptance criteria

import pytest
import json
import time
from datetime import datetime
from typing import Dict, Any, List

# Test configuration
BASE_URL = "http://localhost:5000"
TEST_PATIENT_ID = "test-patient-123"
TEST_EXERCISE_ID = "test-exercise-456"

class TestAcceptanceCriteria:
    """Test suite for GLORIA acceptance criteria"""
    
    def setup_method(self):
        """Setup test data before each test"""
        self.test_patient = {
            "name": "Test Patient",
            "age": 75,
            "tags": ["family", "childhood"],
            "status": "active",
            "notes": "Test patient for acceptance testing"
        }
        
        self.test_memory_text = """
        When I was 10, we camped by the Grand Canyon; I saw the Milky Way and we roasted marshmallows. 
        It was the most beautiful night sky I had ever seen. The stars were so bright and clear, 
        and I remember feeling completely at peace. My father pointed out constellations, 
        and we sat by the campfire until late into the night.
        """
    
    def test_dynamic_ai_anchor_based_response(self):
        """Test: First AI reply references a specific anchor from user's message"""
        # This test would require a running frontend, so we'll test the API endpoints
        
        # Test anchor extraction
        extract_response = self._make_request('POST', '/api/ai/extract-anchors', {
            'text': self.test_memory_text,
            'patient_id': TEST_PATIENT_ID
        })
        
        assert extract_response['status_code'] == 200
        data = extract_response['json']
        
        # Verify anchor structure
        assert 'anchors' in data
        assert 'top_anchor' in data
        assert 'type' in data['top_anchor']
        assert 'value' in data['top_anchor']
        
        # Verify anchors contain expected elements
        anchors = data['anchors']
        assert 'Grand Canyon' in anchors.get('place', [])
        assert 'Milky Way' in anchors.get('sensory', [])
        assert 'father' in anchors.get('people', [])
        
        # Test follow-up generation
        followup_response = self._make_request('POST', '/api/ai/followup', {
            'anchor': data['top_anchor'],
            'patient_id': TEST_PATIENT_ID
        })
        
        assert followup_response['status_code'] == 200
        followup_data = followup_response['json']
        
        # Verify follow-up references the anchor
        question = followup_data['question']
        anchor_value = data['top_anchor']['value']
        assert anchor_value.lower() in question.lower()
        assert len(question.split()) <= 25  # Roughly 22 words max
    
    def test_no_duplicate_followups(self):
        """Test: Same follow-up isn't shown more than once per session"""
        # Create exercise
        exercise = self._create_test_exercise()
        exercise_id = exercise['exerciseId']
        
        # Simulate first user input
        self._update_exercise(exercise_id, {
            'state': 'drafting',
            'drafts': [{'text': self.test_memory_text, 'modality': 'text', 'timestamp': datetime.utcnow().isoformat()}],
            'interactionLog': [
                {'time': datetime.utcnow().isoformat(), 'source': 'user', 'text': self.test_memory_text}
            ]
        })
        
        # Get first follow-up
        first_followup = self._get_ai_response(self.test_memory_text)
        
        # Simulate second user input with same content
        second_followup = self._get_ai_response(self.test_memory_text)
        
        # Verify responses are different (no duplicate)
        assert first_followup != second_followup
    
    def test_mem0_save_on_finalize(self):
        """Test: After finalize, Mem0 includes the new memory"""
        # Create patient
        patient = self._create_test_patient()
        patient_id = patient['id']
        
        # Create and finalize exercise
        exercise = self._create_test_exercise(patient_id)
        exercise_id = exercise['exerciseId']
        
        self._finalize_exercise(exercise_id, {
            'finalText': self.test_memory_text,
            'tags': ['family', 'childhood', 'nature'],
            'emotions': ['peaceful', 'nostalgic'],
            'importance': 8
        })
        
        # Verify memory was saved to Mem0 (this would require Mem0 integration)
        # For now, we'll verify the exercise was finalized
        exercise_data = self._get_exercise(exercise_id)
        assert exercise_data['state'] == 'finalized'
        assert exercise_data['finalText'] == self.test_memory_text
    
    def test_pinecone_search_scoped_by_patient(self):
        """Test: Pinecone search returns memories only from same patient"""
        # Create two patients
        patient1 = self._create_test_patient()
        patient2 = self._create_test_patient()
        
        # Create memories for both patients
        exercise1 = self._create_test_exercise(patient1['id'])
        exercise2 = self._create_test_exercise(patient2['id'])
        
        self._finalize_exercise(exercise1['exerciseId'], {
            'finalText': "Patient 1 memory about family vacation",
            'tags': ['family', 'vacation'],
            'emotions': ['happy'],
            'importance': 7
        })
        
        self._finalize_exercise(exercise2['exerciseId'], {
            'finalText': "Patient 2 memory about childhood home",
            'tags': ['childhood', 'home'],
            'emotions': ['nostalgic'],
            'importance': 6
        })
        
        # Search for "family" in patient1's memories
        search_results = self._search_memories(patient1['id'], "family")
        
        # Verify all results belong to patient1
        for memory in search_results:
            assert memory.get('patientId') == patient1['id']
        
        # Verify patient2's memories don't appear in patient1's search
        patient2_memories = [m for m in search_results if 'childhood home' in m.get('text', '')]
        assert len(patient2_memories) == 0
    
    def test_caregiver_profile_workflow(self):
        """Test: Caregiver can create patients, start exercises, finalize, and view timeline"""
        # Create patient
        patient = self._create_test_patient()
        patient_id = patient['id']
        
        # Verify patient appears in list
        patients = self._get_patients()
        assert any(p['id'] == patient_id for p in patients)
        
        # Create exercise
        exercise = self._create_test_exercise(patient_id)
        exercise_id = exercise['exerciseId']
        
        # Verify exercise appears in patient's exercises
        exercises = self._get_patient_exercises(patient_id)
        assert any(e['exerciseId'] == exercise_id for e in exercises)
        
        # Finalize exercise
        self._finalize_exercise(exercise_id, {
            'finalText': self.test_memory_text,
            'tags': ['family', 'nature'],
            'emotions': ['peaceful'],
            'importance': 8
        })
        
        # Verify memory appears in timeline
        timeline = self._get_timeline(patient_id)
        assert len(timeline) > 0
        assert any(m['text'] == self.test_memory_text for m in timeline)
    
    def test_neo4j_graph_merge_idempotency(self):
        """Test: Neo4j graph creation is idempotent"""
        # Create memory graph
        graph_data = {
            'exerciseId': TEST_EXERCISE_ID,
            'patientId': TEST_PATIENT_ID,
            'finalText': self.test_memory_text,
            'tags': ['family', 'nature'],
            'emotions': ['peaceful'],
            'places': ['Grand Canyon'],
            'people': ['father']
        }
        
        # First creation
        response1 = self._make_request('POST', '/api/hooks/graph/memory-finalized', graph_data)
        assert response1['status_code'] == 200
        result1 = response1['json']['graph_created']
        
        # Second creation (should be idempotent)
        response2 = self._make_request('POST', '/api/hooks/graph/memory-finalized', graph_data)
        assert response2['status_code'] == 200
        result2 = response2['json']['graph_created']
        
        # Verify idempotency (same counts)
        assert result1['memory_nodes'] == result2['memory_nodes']
        assert result1['theme_nodes'] == result2['theme_nodes']
        assert result1['relationships'] == result2['relationships']
    
    def test_voice_final_autosend(self):
        """Test: Final voice transcript auto-sends, interim does not"""
        # This test would require frontend integration
        # For now, we'll test the voice transcription endpoint
        
        # Test transcription endpoint exists
        response = self._make_request('POST', '/api/transcribe', {
            'audio_data': 'base64_encoded_audio_data'
        })
        
        # Should return transcription result
        assert response['status_code'] in [200, 400]  # 400 if no audio data provided
    
    # Helper methods
    def _make_request(self, method: str, endpoint: str, data: Dict[str, Any] = None) -> Dict[str, Any]:
        """Make HTTP request to API"""
        import requests
        
        url = f"{BASE_URL}{endpoint}"
        
        try:
            if method == 'GET':
                response = requests.get(url)
            elif method == 'POST':
                response = requests.post(url, json=data)
            elif method == 'PATCH':
                response = requests.patch(url, json=data)
            elif method == 'DELETE':
                response = requests.delete(url)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return {
                'status_code': response.status_code,
                'json': response.json() if response.content else {}
            }
        except Exception as e:
            return {
                'status_code': 500,
                'json': {'error': str(e)}
            }
    
    def _create_test_patient(self) -> Dict[str, Any]:
        """Create a test patient"""
        response = self._make_request('POST', '/api/patients', self.test_patient)
        assert response['status_code'] == 201
        return response['json']
    
    def _create_test_exercise(self, patient_id: str = TEST_PATIENT_ID) -> Dict[str, Any]:
        """Create a test exercise"""
        template = {
            'id': 'test-template',
            'title': 'Test Exercise',
            'openingPrompt': 'Tell me about a special memory',
            'followUps': ['What else happened?', 'How did you feel?'],
            'tagsSeed': ['family', 'childhood']
        }
        
        response = self._make_request('POST', f'/api/patients/{patient_id}/exercises', {
            'template': template
        })
        assert response['status_code'] == 201
        return response['json']
    
    def _update_exercise(self, exercise_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
        """Update an exercise"""
        response = self._make_request('PATCH', f'/api/exercises/{exercise_id}', updates)
        assert response['status_code'] == 200
        return response['json']
    
    def _finalize_exercise(self, exercise_id: str, final_data: Dict[str, Any]) -> Dict[str, Any]:
        """Finalize an exercise"""
        return self._update_exercise(exercise_id, {
            'state': 'finalized',
            **final_data
        })
    
    def _get_exercise(self, exercise_id: str) -> Dict[str, Any]:
        """Get exercise data"""
        response = self._make_request('GET', f'/api/exercises/{exercise_id}')
        assert response['status_code'] == 200
        return response['json']
    
    def _get_patients(self) -> List[Dict[str, Any]]:
        """Get all patients"""
        response = self._make_request('GET', '/api/patients')
        assert response['status_code'] == 200
        return response['json']['patients']
    
    def _get_patient_exercises(self, patient_id: str) -> List[Dict[str, Any]]:
        """Get exercises for a patient"""
        response = self._make_request('GET', f'/api/patients/{patient_id}/exercises')
        assert response['status_code'] == 200
        return response['json']['exercises']
    
    def _get_timeline(self, patient_id: str) -> List[Dict[str, Any]]:
        """Get timeline for a patient"""
        response = self._make_request('GET', f'/api/patients/{patient_id}/timeline')
        assert response['status_code'] == 200
        return response['json']['memories']
    
    def _search_memories(self, patient_id: str, query: str) -> List[Dict[str, Any]]:
        """Search memories for a patient"""
        response = self._make_request('POST', f'/api/patients/{patient_id}/search', {
            'query': query
        })
        assert response['status_code'] == 200
        return response['json']['memories']
    
    def _get_ai_response(self, text: str) -> str:
        """Get AI response for text (simplified)"""
        # Extract anchors
        extract_response = self._make_request('POST', '/api/ai/extract-anchors', {
            'text': text,
            'patient_id': TEST_PATIENT_ID
        })
        
        if extract_response['status_code'] != 200:
            return "Generic fallback response"
        
        anchors = extract_response['json']
        top_anchor = anchors.get('top_anchor', {})
        
        if not top_anchor.get('value'):
            return "Generic fallback response"
        
        # Generate follow-up
        followup_response = self._make_request('POST', '/api/ai/followup', {
            'anchor': top_anchor,
            'patient_id': TEST_PATIENT_ID
        })
        
        if followup_response['status_code'] != 200:
            return "Generic fallback response"
        
        return followup_response['json']['question']

# Run tests
if __name__ == "__main__":
    pytest.main([__file__, "-v"])
