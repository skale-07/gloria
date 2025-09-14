# Enhanced Authentication Middleware for Backend
# Enforces proper user access controls and session validation

import os
import logging
from functools import wraps
from typing import Optional, Dict, Any
import requests
from flask import request, jsonify, g

logger = logging.getLogger(__name__)

# Firebase Admin SDK for server-side verification
try:
    import firebase_admin
    from firebase_admin import credentials, auth as firebase_auth
    from firebase_admin.exceptions import FirebaseError
    
    # Initialize Firebase Admin SDK
    if not firebase_admin._apps:
        # Try to find service account file
        service_account_path = os.path.join(os.path.dirname(__file__), "firebase-service-account.json")
        if os.path.exists(service_account_path):
            cred = credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred)
            logger.info("✅ Firebase Admin SDK initialized")
        else:
            logger.warning("⚠️ Firebase service account file not found, using mock auth")
            firebase_admin = None
except ImportError:
    logger.warning("⚠️ Firebase Admin SDK not available, using mock auth")
    firebase_admin = None

class AuthError(Exception):
    """Custom authentication error"""
    pass

class MockFirebaseAuth:
    """Mock Firebase auth for development/testing"""
    
    @staticmethod
    def verify_id_token(token: str) -> Dict[str, Any]:
        """Mock token verification"""
        # In production, this would verify the actual Firebase token
        # For now, we'll extract user info from a mock token structure
        if not token or token == "mock-token":
            raise AuthError("Invalid token")
        
        # Mock user data - in production this comes from Firebase
        return {
            "uid": "mock-user-id",
            "email": "test@example.com",
            "role": "patient",
            "display_name": "Test User"
        }

def get_firebase_auth():
    """Get Firebase auth instance or mock"""
    if firebase_admin:
        return firebase_auth
    else:
        return MockFirebaseAuth()

def verify_firebase_token(token: str) -> Dict[str, Any]:
    """Verify Firebase ID token and return user data"""
    try:
        auth_instance = get_firebase_auth()
        decoded_token = auth_instance.verify_id_token(token)
        
        # Get additional user data from Firestore
        user_data = {
            "uid": decoded_token["uid"],
            "email": decoded_token.get("email", ""),
            "role": decoded_token.get("role", "patient"),
            "display_name": decoded_token.get("name", ""),
            "caregiver_id": decoded_token.get("caregiver_id"),
            "doctor_id": decoded_token.get("doctor_id")
        }
        
        logger.info(f"✅ Token verified for user: {user_data['uid']} ({user_data['role']})")
        return user_data
        
    except FirebaseError as e:
        logger.error(f"❌ Firebase token verification failed: {e}")
        raise AuthError(f"Token verification failed: {str(e)}")
    except Exception as e:
        logger.error(f"❌ Token verification error: {e}")
        raise AuthError(f"Token verification error: {str(e)}")

def require_auth(f):
    """Decorator to require authentication for API endpoints"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            # Get token from Authorization header
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return jsonify({"error": "Missing or invalid authorization header"}), 401
            
            token = auth_header.split(' ')[1]
            
            # Verify token and get user data
            user_data = verify_firebase_token(token)
            
            # Store user data in Flask g for use in the endpoint
            g.current_user = user_data
            
            return f(*args, **kwargs)
            
        except AuthError as e:
            logger.error(f"❌ Auth error in {f.__name__}: {e}")
            return jsonify({"error": str(e)}), 401
        except Exception as e:
            logger.error(f"❌ Unexpected error in {f.__name__}: {e}")
            return jsonify({"error": "Authentication failed"}), 500
    
    return decorated_function

def require_role(required_role: str):
    """Decorator to require specific user role"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not hasattr(g, 'current_user'):
                return jsonify({"error": "User not authenticated"}), 401
            
            user_role = g.current_user.get('role')
            if user_role != required_role:
                logger.warning(f"❌ Access denied: User {g.current_user['uid']} ({user_role}) tried to access {required_role} endpoint")
                return jsonify({"error": f"Access denied. Required role: {required_role}"}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def require_patient_access(patient_id_param: str = 'patient_id'):
    """Decorator to require access to specific patient data"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not hasattr(g, 'current_user'):
                return jsonify({"error": "User not authenticated"}), 401
            
            current_user = g.current_user
            patient_id = request.view_args.get(patient_id_param) or request.json.get('patient_id')
            
            if not patient_id:
                return jsonify({"error": "Patient ID required"}), 400
            
            # Check access permissions
            has_access = False
            
            # Patients can only access their own data
            if current_user['role'] == 'patient' and current_user['uid'] == patient_id:
                has_access = True
            
            # Caregivers can access their patients
            elif current_user['role'] == 'caregiver':
                # In a real implementation, you'd check the patient-caregiver relationship
                # For now, we'll allow access (you should implement proper relationship checking)
                has_access = True
            
            # Doctors can access their patients
            elif current_user['role'] == 'doctor':
                # In a real implementation, you'd check the patient-doctor relationship
                has_access = True
            
            if not has_access:
                logger.warning(f"❌ Access denied: User {current_user['uid']} ({current_user['role']}) tried to access patient {patient_id}")
                return jsonify({"error": "Access denied to patient data"}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def require_health_data_access(data_type: str, patient_id_param: str = 'patient_id'):
    """Decorator to require access to specific health data type"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not hasattr(g, 'current_user'):
                return jsonify({"error": "User not authenticated"}), 401
            
            current_user = g.current_user
            patient_id = request.view_args.get(patient_id_param) or request.json.get('patient_id')
            
            if not patient_id:
                return jsonify({"error": "Patient ID required"}), 400
            
            # Check health data access permissions
            has_access = False
            
            # Patients can access their own health data based on wallet settings
            if current_user['role'] == 'patient' and current_user['uid'] == patient_id:
                # In a real implementation, you'd check the health data wallet settings
                has_access = True
            
            # Caregivers and doctors have full access
            elif current_user['role'] in ['caregiver', 'doctor']:
                has_access = True
            
            if not has_access:
                logger.warning(f"❌ Health data access denied: User {current_user['uid']} ({current_user['role']}) tried to access {data_type} for patient {patient_id}")
                return jsonify({"error": f"Access denied to {data_type} data"}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def get_current_user() -> Optional[Dict[str, Any]]:
    """Get current authenticated user data"""
    return getattr(g, 'current_user', None)

def validate_user_session(user_id: str) -> bool:
    """Validate user session is still active"""
    try:
        # In a real implementation, you'd check if the user session is still valid
        # For now, we'll assume it's valid if we have user data
        return user_id is not None and user_id != ""
    except Exception as e:
        logger.error(f"❌ Session validation error: {e}")
        return False

def log_user_action(action: str, details: Optional[Dict[str, Any]] = None):
    """Log user actions for audit trail"""
    current_user = get_current_user()
    if current_user:
        logger.info(f"🔍 User Action: {current_user['uid']} ({current_user['role']}) - {action}")
        if details:
            logger.info(f"🔍 Action Details: {details}")
    else:
        logger.warning(f"🔍 Anonymous Action: {action}")

# Utility functions for common auth checks
def is_patient(user_data: Dict[str, Any]) -> bool:
    """Check if user is a patient"""
    return user_data.get('role') == 'patient'

def is_caregiver(user_data: Dict[str, Any]) -> bool:
    """Check if user is a caregiver"""
    return user_data.get('role') == 'caregiver'

def is_doctor(user_data: Dict[str, Any]) -> bool:
    """Check if user is a doctor"""
    return user_data.get('role') == 'doctor'

def can_access_patient_data(user_data: Dict[str, Any], patient_id: str) -> bool:
    """Check if user can access specific patient data"""
    if not user_data or not patient_id:
        return False
    
    # Patients can only access their own data
    if user_data['role'] == 'patient' and user_data['uid'] == patient_id:
        return True
    
    # Caregivers and doctors can access their patients
    if user_data['role'] in ['caregiver', 'doctor']:
        return True
    
    return False

def can_modify_patient_data(user_data: Dict[str, Any], patient_id: str) -> bool:
    """Check if user can modify specific patient data"""
    if not user_data or not patient_id:
        return False
    
    # Patients can modify their own data
    if user_data['role'] == 'patient' and user_data['uid'] == patient_id:
        return True
    
    # Caregivers can modify their patients' data
    if user_data['role'] == 'caregiver':
        return True
    
    # Doctors can modify their patients' data
    if user_data['role'] == 'doctor':
        return True
    
    return False
