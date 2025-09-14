import os
import jwt
import hashlib
import time
from datetime import datetime, timedelta
from functools import wraps
from flask import request, jsonify, current_app

# Simple in-memory storage for demo (replace with database in production)
users_db = {}
patients_db = {}
caregivers_db = {}

SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-change-this-in-production')
JWT_EXPIRATION_HOURS = 24

def hash_password(password):
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password, hashed):
    """Verify password against hash"""
    return hash_password(password) == hashed

def generate_token(user_id, user_type):
    """Generate JWT token"""
    payload = {
        'user_id': user_id,
        'user_type': user_type,
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS),
        'iat': datetime.utcnow()
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def verify_token(token):
    """Verify JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def require_auth(f):
    """Decorator to require authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'No token provided'}), 401
        
        if token.startswith('Bearer '):
            token = token[7:]
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Invalid token'}), 401
        
        request.current_user = payload
        return f(*args, **kwargs)
    return decorated_function

def require_caregiver(f):
    """Decorator to require caregiver authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'No token provided'}), 401
        
        if token.startswith('Bearer '):
            token = token[7:]
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Invalid token'}), 401
        
        if payload['user_type'] != 'caregiver':
            return jsonify({'error': 'Caregiver access required'}), 403
        
        request.current_user = payload
        return f(*args, **kwargs)
    return decorated_function

def require_patient(f):
    """Decorator to require patient authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'No token provided'}), 401
        
        if token.startswith('Bearer '):
            token = token[7:]
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Invalid token'}), 401
        
        if payload['user_type'] != 'patient':
            return jsonify({'error': 'Patient access required'}), 403
        
        request.current_user = payload
        return f(*args, **kwargs)
    return decorated_function

def create_user(email, password, name, user_type):
    """Create a new user"""
    user_id = f"{user_type}_{int(time.time())}"
    
    user_data = {
        'id': user_id,
        'email': email,
        'password': hash_password(password),
        'name': name,
        'user_type': user_type,
        'created_at': datetime.utcnow().isoformat()
    }
    
    users_db[user_id] = user_data
    
    if user_type == 'caregiver':
        caregivers_db[user_id] = {
            **user_data,
            'patients': []
        }
    elif user_type == 'patient':
        patients_db[user_id] = {
            **user_data,
            'caregiver_id': None,
            'memories': []
        }
    
    return user_data

def authenticate_user(email, password, user_type):
    """Authenticate user"""
    for user_id, user_data in users_db.items():
        if (user_data['email'] == email and 
            user_data['user_type'] == user_type and 
            verify_password(password, user_data['password'])):
            return user_data
    return None

def get_user_by_id(user_id):
    """Get user by ID"""
    return users_db.get(user_id)

def get_caregiver_patients(caregiver_id):
    """Get patients for a caregiver"""
    caregiver = caregivers_db.get(caregiver_id)
    if not caregiver:
        return []
    
    patient_ids = caregiver.get('patients', [])
    return [patients_db[pid] for pid in patient_ids if pid in patients_db]

def assign_patient_to_caregiver(patient_id, caregiver_id):
    """Assign patient to caregiver"""
    if patient_id in patients_db and caregiver_id in caregivers_db:
        patients_db[patient_id]['caregiver_id'] = caregiver_id
        if 'patients' not in caregivers_db[caregiver_id]:
            caregivers_db[caregiver_id]['patients'] = []
        if patient_id not in caregivers_db[caregiver_id]['patients']:
            caregivers_db[caregiver_id]['patients'].append(patient_id)
        return True
    return False

def get_patient_memories(patient_id):
    """Get memories for a patient"""
    patient = patients_db.get(patient_id)
    if not patient:
        return []
    return patient.get('memories', [])

def add_patient_memory(patient_id, memory_data):
    """Add memory to patient"""
    if patient_id in patients_db:
        if 'memories' not in patients_db[patient_id]:
            patients_db[patient_id]['memories'] = []
        patients_db[patient_id]['memories'].append(memory_data)
        return True
    return False

def get_patient_themes(patient_id):
    """Get themes for a patient"""
    memories = get_patient_memories(patient_id)
    theme_counts = {}
    
    for memory in memories:
        themes = memory.get('themes', [])
        for theme in themes:
            theme_counts[theme] = theme_counts.get(theme, 0) + 1
    
    return [{'name': theme, 'count': count} for theme, count in theme_counts.items()]

def get_patient_progress(patient_id):
    """Get progress data for a patient"""
    memories = get_patient_memories(patient_id)
    
    # Calculate streak (simplified)
    streak = 0
    today_checkins = 0
    
    # Count today's check-ins
    today = datetime.now().date()
    for memory in memories:
        memory_date = datetime.fromisoformat(memory.get('created_at', '')).date()
        if memory_date == today:
            today_checkins += 1
    
    return {
        'streak': streak,
        'todayCheckins': today_checkins
    }

def get_caregiver_insights(caregiver_id):
    """Get insights for a caregiver"""
    patients = get_caregiver_patients(caregiver_id)
    
    all_themes = {}
    mood_scores = []
    stress_mentions = 0
    
    for patient in patients:
        memories = get_patient_memories(patient['id'])
        
        for memory in memories:
            # Collect themes
            themes = memory.get('themes', [])
            for theme in themes:
                all_themes[theme] = all_themes.get(theme, 0) + 1
            
            # Count stress mentions
            if 'stress' in memory.get('text', '').lower():
                stress_mentions += 1
            
            # Collect mood data (simplified)
            sentiment = memory.get('sentiment', '😐')
            if sentiment == '🙂':
                mood_scores.append(1)
            elif sentiment == '☹️':
                mood_scores.append(-1)
            else:
                mood_scores.append(0)
    
    return {
        'themes': [{'name': theme, 'count': count} for theme, count in all_themes.items()],
        'moodAverage': sum(mood_scores) / len(mood_scores) if mood_scores else 0,
        'stressMentions': stress_mentions
    }

def get_caregiver_flags(caregiver_id):
    """Get flags for a caregiver"""
    patients = get_caregiver_patients(caregiver_id)
    flags = []
    
    for patient in patients:
        memories = get_patient_memories(patient['id'])
        
        # Check for stress patterns
        recent_memories = [m for m in memories if 
                          datetime.fromisoformat(m.get('created_at', '')) > 
                          datetime.now() - timedelta(days=7)]
        
        stress_count = sum(1 for m in recent_memories if 'stress' in m.get('text', '').lower())
        
        if stress_count >= 3:
            flags.append({
                'severity': 'high',
                'message': f"{patient['name']}: High stress mentions in past week ({stress_count})"
            })
        elif stress_count >= 2:
            flags.append({
                'severity': 'medium',
                'message': f"{patient['name']}: Moderate stress mentions in past week ({stress_count})"
            })
    
    return flags
