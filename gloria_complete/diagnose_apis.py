#!/usr/bin/env python3
"""
Diagnostic script to check Gloria API status
This will help identify why APIs aren't being called
"""

import os
import sys
import requests
from dotenv import load_dotenv

def check_environment():
    """Check environment configuration"""
    print("🔍 Environment Configuration Check")
    print("=" * 50)
    
    # Load environment variables
    env_path = os.path.join('backend', '.env')
    if os.path.exists(env_path):
        load_dotenv(env_path)
        print(f"✅ Found .env file at {env_path}")
    else:
        print(f"❌ No .env file found at {env_path}")
        print("   This is why APIs aren't working!")
        return False
    
    # Check API keys
    api_keys = {
        'OPENAI_API_KEY': os.getenv('OPENAI_API_KEY'),
        'PINECONE_API_KEY': os.getenv('PINECONE_API_KEY'),
        'MEMO_API_KEY': os.getenv('MEMO_API_KEY'),
        'NEO4J_PASSWORD': os.getenv('NEO4J_PASSWORD')
    }
    
    print("\nAPI Key Status:")
    all_configured = True
    for key, value in api_keys.items():
        if value and not value.startswith('your_'):
            print(f"  ✅ {key}: Configured")
        else:
            print(f"  ❌ {key}: Missing or placeholder")
            all_configured = False
    
    return all_configured

def check_backend_status():
    """Check if backend is running and what services are available"""
    print("\n🌐 Backend Service Check")
    print("=" * 50)
    
    try:
        # Test basic connectivity
        response = requests.get('http://localhost:5000/api/patients', timeout=5)
        if response.status_code == 200:
            print("✅ Backend server is running")
        else:
            print(f"⚠️  Backend responded with status {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Backend server is not running: {e}")
        print("   Start it with: python backend/app.py")
        return False
    
    # Test AI API endpoints
    print("\nTesting AI API endpoints:")
    
    # Test anchor extraction
    try:
        test_data = {
            "text": "I remember my grandfather's kitchen on Sunday mornings. He would make pancakes while listening to classical music.",
            "patient_id": "test_patient"
        }
        
        response = requests.post(
            'http://localhost:5000/api/ai/extract-anchors',
            json=test_data,
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            print("  ✅ Anchor extraction working")
            print(f"     Found {len(data.get('anchors', {}))} anchor categories")
        else:
            print(f"  ❌ Anchor extraction failed: {response.status_code}")
            print(f"     Error: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"  ❌ Anchor extraction request failed: {e}")
    
    # Test follow-up generation
    try:
        test_data = {
            "anchor": {"type": "place", "value": "kitchen"},
            "patient_id": "test_patient"
        }
        
        response = requests.post(
            'http://localhost:5000/api/ai/followup',
            json=test_data,
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            print("  ✅ Follow-up generation working")
            print(f"     Generated: {data.get('question', 'N/A')[:50]}...")
        else:
            print(f"  ❌ Follow-up generation failed: {response.status_code}")
            print(f"     Error: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"  ❌ Follow-up generation request failed: {e}")
    
    return True

def check_service_logs():
    """Check what the backend logs show about service initialization"""
    print("\n📋 Service Initialization Check")
    print("=" * 50)
    
    print("When you start the backend server, you should see messages like:")
    print("  ✅ OpenAI client initialized for AI API")
    print("  ✅ Mem0 service initialized")
    print("  ✅ Pinecone service initialized")
    print("  ✅ Neo4j service initialized")
    print()
    print("If you see warnings like:")
    print("  ⚠️  OpenAI API key not found - AI API endpoints will be disabled")
    print("  ⚠️  Mem0 API key not found - memory storage will be disabled")
    print()
    print("Then the APIs won't work because the keys are missing!")

def main():
    """Main diagnostic function"""
    print("🔧 Gloria API Diagnostic Tool")
    print("=" * 60)
    
    # Check if we're in the right directory
    if not os.path.exists('backend'):
        print("❌ Please run this script from the gloria_complete directory")
        sys.exit(1)
    
    # Run diagnostics
    env_ok = check_environment()
    backend_ok = check_backend_status()
    check_service_logs()
    
    print("\n🎯 Diagnosis Summary")
    print("=" * 50)
    
    if not env_ok:
        print("❌ PROBLEM: Missing API keys in .env file")
        print("   SOLUTION: Run 'python setup_api_keys.py' and add your API keys")
    elif not backend_ok:
        print("❌ PROBLEM: Backend server not running")
        print("   SOLUTION: Start backend with 'python backend/app.py'")
    else:
        print("✅ Backend is running and configured")
        print("   If APIs still aren't working, check the backend logs for errors")
    
    print("\n💡 Quick Fix:")
    print("1. Run: python setup_api_keys.py")
    print("2. Edit backend/.env with your real API keys")
    print("3. Restart: python backend/app.py")
    print("4. Test: python test_caregiver_dashboard.py")

if __name__ == "__main__":
    main()
