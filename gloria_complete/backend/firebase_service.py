"""
Firebase integration for Gloria backend.
Handles Firestore operations for patient data and memory entries.
"""
import os
import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv
import uuid

load_dotenv()

logger = logging.getLogger(__name__)

class FirebaseError(Exception):
    """Custom exception for Firebase errors."""
    pass

class MockFirestore:
    """Mock Firestore for testing when Firebase is not available."""
    
    def __init__(self):
        self.data = {}
        logger.info("✅ Mock Firestore initialized for testing")
    
    def collection(self, collection_name: str):
        return MockCollection(self.data, collection_name)

class MockCollection:
    """Mock Firestore collection."""
    
    def __init__(self, data: dict, collection_name: str):
        self.data = data
        self.collection_name = collection_name
        if collection_name not in self.data:
            self.data[collection_name] = {}
    
    def document(self, doc_id: str):
        return MockDocument(self.data[self.collection_name], doc_id)
    
    def add(self, data: dict):
        doc_id = str(uuid.uuid4())
        self.data[self.collection_name][doc_id] = data
        return MockDocument(self.data[self.collection_name], doc_id)

class MockDocument:
    """Mock Firestore document."""
    
    def __init__(self, collection_data: dict, doc_id: str):
        self.collection_data = collection_data
        self.doc_id = doc_id
    
    def set(self, data: dict):
        self.collection_data[self.doc_id] = data
        return self
    
    def get(self):
        return MockDocumentSnapshot(self.collection_data.get(self.doc_id, {}))
    
    def collection(self, subcollection_name: str):
        # Ensure the document exists first
        if self.doc_id not in self.collection_data:
            self.collection_data[self.doc_id] = {}
        
        if 'subcollections' not in self.collection_data[self.doc_id]:
            self.collection_data[self.doc_id]['subcollections'] = {}
        if subcollection_name not in self.collection_data[self.doc_id]['subcollections']:
            self.collection_data[self.doc_id]['subcollections'][subcollection_name] = {}
        return MockCollection(self.collection_data[self.doc_id]['subcollections'], subcollection_name)

class MockDocumentSnapshot:
    """Mock Firestore document snapshot."""
    
    def __init__(self, data: dict):
        self.data = data
    
    def to_dict(self):
        return self.data
    
    def exists(self):
        return bool(self.data)

class FirebaseService:
    """Firebase Firestore service for Gloria."""
    
    def __init__(self):
        self.db = None
        self._initialize_firebase()
    
    def _initialize_firebase(self):
        """Initialize Firebase Admin SDK."""
        try:
            # Check for service account key file
            service_account_path = os.path.join(os.path.dirname(__file__), "firebase-service-account.json")
            if not os.path.exists(service_account_path):
                logger.warning(f"Firebase service account key not found at {service_account_path}")
                logger.warning("Using mock Firebase for testing - memories will be stored locally")
                # Create a mock database for testing
                self.db = MockFirestore()
                return
            
            # Initialize Firebase Admin SDK
            cred = credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred)
            self.db = firestore.client()
            logger.info("✅ Firebase Admin SDK initialized successfully")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize Firebase: {e}")
            logger.warning("Using mock Firebase for testing - memories will be stored locally")
            self.db = MockFirestore()
    
    def is_available(self) -> bool:
        """Check if Firebase is available."""
        return self.db is not None
    
    def save_memory_entry(self, patient_uid: str, entry_data: Dict[str, Any]) -> str:
        """Save a memory entry to Firestore."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            # Generate entry ID
            entry_id = f"entry_{int(datetime.now().timestamp() * 1000)}_{patient_uid[:8]}"
            
            # Prepare entry data
            entry = {
                "id": entry_id,
                "patientUid": patient_uid,
                "type": entry_data.get("type", "memory"),
                "text": entry_data.get("text", ""),
                "themes": entry_data.get("themes", []),
                "sentiment": entry_data.get("sentiment", "😐"),
                "emotion": entry_data.get("emotion", "neutral"),
                "createdAt": datetime.now().isoformat(),
                "updatedAt": datetime.now().isoformat(),
                "source": entry_data.get("source", "chat"),
                "provisionalLabel": entry_data.get("provisionalLabel", False),
                "metadata": entry_data.get("metadata", {})
            }
            
            # Save to Firestore
            doc_ref = self.db.collection("patients").document(patient_uid).collection("entries").document(entry_id)
            doc_ref.set(entry)
            
            logger.info(f"✅ Saved memory entry {entry_id} for patient {patient_uid}")
            return entry_id
            
        except Exception as e:
            logger.error(f"❌ Failed to save memory entry: {e}")
            raise FirebaseError(f"Failed to save memory entry: {e}")
    
    def get_patient_entries(self, patient_uid: str, limit: int = 100) -> List[Dict[str, Any]]:
        """Get memory entries for a patient."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            entries_ref = self.db.collection("patients").document(patient_uid).collection("entries")
            docs = entries_ref.order_by("createdAt", direction=firestore.Query.DESCENDING).limit(limit).stream()
            
            entries = []
            for doc in docs:
                entry_data = doc.to_dict()
                entry_data["id"] = doc.id
                entries.append(entry_data)
            
            logger.info(f"✅ Retrieved {len(entries)} entries for patient {patient_uid}")
            return entries
            
        except Exception as e:
            logger.error(f"❌ Failed to get patient entries: {e}")
            raise FirebaseError(f"Failed to get patient entries: {e}")
    
    def update_provisional_entries(self, patient_uid: str, patient_name: str) -> int:
        """Update provisional entries with patient name."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            entries_ref = self.db.collection("patients").document(patient_uid).collection("entries")
            docs = entries_ref.where("provisionalLabel", "==", True).stream()
            
            updated_count = 0
            batch = self.db.batch()
            
            for doc in docs:
                batch.update(doc.reference, {
                    "provisionalLabel": False,
                    "patientName": patient_name,
                    "updatedAt": datetime.now().isoformat()
                })
                updated_count += 1
            
            if updated_count > 0:
                batch.commit()
                logger.info(f"✅ Updated {updated_count} provisional entries for patient {patient_uid}")
            
            return updated_count
            
        except Exception as e:
            logger.error(f"❌ Failed to update provisional entries: {e}")
            raise FirebaseError(f"Failed to update provisional entries: {e}")
    
    def create_patient_profile(self, patient_data: Dict[str, Any]) -> str:
        """Create a patient profile in Firestore."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            patient_uid = patient_data.get("uid")
            if not patient_uid:
                raise ValueError("Patient UID is required")
            
            profile = {
                "uid": patient_uid,
                "email": patient_data.get("email"),
                "displayName": patient_data.get("displayName"),
                "role": "patient",
                "caregiverId": patient_data.get("caregiverId"),
                "createdAt": datetime.now().isoformat(),
                "status": "active"
            }
            
            # Save patient profile
            self.db.collection("patients").document(patient_uid).set(profile)
            
            # Also save to users collection for auth
            self.db.collection("users").document(patient_uid).set(profile)
            
            logger.info(f"✅ Created patient profile for {patient_uid}")
            return patient_uid
            
        except Exception as e:
            logger.error(f"❌ Failed to create patient profile: {e}")
            raise FirebaseError(f"Failed to create patient profile: {e}")
    
    def get_caregiver_patients(self, caregiver_uid: str) -> List[Dict[str, Any]]:
        """Get all patients for a caregiver."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            patients_ref = self.db.collection("patients")
            docs = patients_ref.where("caregiverId", "==", caregiver_uid).stream()
            
            patients = []
            for doc in docs:
                patient_data = doc.to_dict()
                patient_data["uid"] = doc.id
                patients.append(patient_data)
            
            logger.info(f"✅ Retrieved {len(patients)} patients for caregiver {caregiver_uid}")
            return patients
            
        except Exception as e:
            logger.error(f"❌ Failed to get caregiver patients: {e}")
            raise FirebaseError(f"Failed to get caregiver patients: {e}")
    
    def search_memories(self, patient_uid: str, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Search memories for a patient using text search."""
        if not self.is_available():
            raise FirebaseError("Firebase not available")
        
        try:
            entries_ref = self.db.collection("patients").document(patient_uid).collection("entries")
            
            # Simple text search - in production, consider using Algolia or similar
            docs = entries_ref.stream()
            
            results = []
            query_lower = query.lower()
            
            for doc in docs:
                entry_data = doc.to_dict()
                entry_text = entry_data.get("text", "").lower()
                
                if query_lower in entry_text:
                    entry_data["id"] = doc.id
                    results.append(entry_data)
                    
                    if len(results) >= limit:
                        break
            
            logger.info(f"✅ Found {len(results)} memories matching '{query}' for patient {patient_uid}")
            return results
            
        except Exception as e:
            logger.error(f"❌ Failed to search memories: {e}")
            raise FirebaseError(f"Failed to search memories: {e}")

# Global Firebase service instance
firebase_service = FirebaseService()

def get_firebase_service() -> FirebaseService:
    """Get the global Firebase service instance."""
    return firebase_service
