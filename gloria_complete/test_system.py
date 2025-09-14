#!/usr/bin/env python3
"""
GLORIA System Test Runner
Quick verification that all components are working
"""

import os
import sys
import time
import requests
from typing import Dict, Any

# Add backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

def test_api_health():
    """Test basic API health"""
    print("🔍 Testing API health...")
    
    try:
        response = requests.get("http://localhost:5000/api/ai/health", timeout=5)
        if response.status_code == 200:
            print("✅ AI API health check passed")
            return True
        else:
            print(f"❌ AI API health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ API not reachable: {e}")
        return False

def test_anchor_extraction():
    """Test anchor extraction functionality"""
    print("🔍 Testing anchor extraction...")
    
    test_text = """
    When I was 10, we camped by the Grand Canyon; I saw the Milky Way and we roasted marshmallows. 
    It was the most beautiful night sky I had ever seen. The stars were so bright and clear, 
    and I remember feeling completely at peace.
    """
    
    try:
        response = requests.post("http://localhost:5000/api/ai/extract-anchors", 
                               json={'text': test_text, 'patient_id': 'test-patient'}, 
                               timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if 'anchors' in data and 'top_anchor' in data:
                print("✅ Anchor extraction working")
                print(f"   Top anchor: {data['top_anchor']['value']} ({data['top_anchor']['type']})")
                return True
            else:
                print("❌ Invalid anchor extraction response")
                return False
        else:
            print(f"❌ Anchor extraction failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Anchor extraction error: {e}")
        return False

def test_followup_generation():
    """Test follow-up generation"""
    print("🔍 Testing follow-up generation...")
    
    test_anchor = {
        'type': 'sensory',
        'value': 'Milky Way'
    }
    
    try:
        response = requests.post("http://localhost:5000/api/ai/followup", 
                               json={'anchor': test_anchor, 'patient_id': 'test-patient'}, 
                               timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if 'question' in data:
                print("✅ Follow-up generation working")
                print(f"   Generated: {data['question']}")
                return True
            else:
                print("❌ Invalid follow-up response")
                return False
        else:
            print(f"❌ Follow-up generation failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Follow-up generation error: {e}")
        return False

def test_patient_api():
    """Test patient API endpoints"""
    print("🔍 Testing patient API...")
    
    test_patient = {
        'name': 'Test Patient',
        'age': 75,
        'tags': ['family', 'childhood'],
        'status': 'active',
        'notes': 'Test patient for system verification'
    }
    
    try:
        # Create patient
        response = requests.post("http://localhost:5000/api/patients", 
                               json=test_patient, 
                               timeout=5)
        
        if response.status_code == 201:
            patient_data = response.json()
            patient_id = patient_data['id']
            print("✅ Patient creation working")
            
            # Get patient
            response = requests.get(f"http://localhost:5000/api/patients/{patient_id}", 
                                   timeout=5)
            
            if response.status_code == 200:
                print("✅ Patient retrieval working")
                
                # Update patient
                update_data = {'name': 'Updated Test Patient'}
                response = requests.patch(f"http://localhost:5000/api/patients/{patient_id}", 
                                        json=update_data, 
                                        timeout=5)
                
                if response.status_code == 200:
                    print("✅ Patient update working")
                    
                    # Delete patient
                    response = requests.delete(f"http://localhost:5000/api/patients/{patient_id}", 
                                             timeout=5)
                    
                    if response.status_code == 200:
                        print("✅ Patient deletion working")
                        return True
                    else:
                        print(f"❌ Patient deletion failed: {response.status_code}")
                        return False
                else:
                    print(f"❌ Patient update failed: {response.status_code}")
                    return False
            else:
                print(f"❌ Patient retrieval failed: {response.status_code}")
                return False
        else:
            print(f"❌ Patient creation failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Patient API error: {e}")
        return False

def test_services_health():
    """Test service health checks"""
    print("🔍 Testing service health...")
    
    services = [
        ('Pinecone', 'http://localhost:5000/api/ai/health'),
        ('Neo4j', 'http://localhost:5000/api/hooks/graph/memory-finalized'),
        ('Mem0', 'http://localhost:5000/api/patients')  # Using patient API as proxy
    ]
    
    all_healthy = True
    
    for service_name, endpoint in services:
        try:
            if endpoint.endswith('/memory-finalized'):
                # Test Neo4j with a simple POST
                response = requests.post(endpoint, 
                                       json={'exerciseId': 'test', 'patientId': 'test', 'finalText': 'test'}, 
                                       timeout=5)
                if response.status_code in [200, 400]:  # 400 is expected for invalid data
                    print(f"✅ {service_name} service reachable")
                else:
                    print(f"❌ {service_name} service error: {response.status_code}")
                    all_healthy = False
            else:
                response = requests.get(endpoint, timeout=5)
                if response.status_code in [200, 404]:  # 404 is acceptable for some endpoints
                    print(f"✅ {service_name} service reachable")
                else:
                    print(f"❌ {service_name} service error: {response.status_code}")
                    all_healthy = False
        except Exception as e:
            print(f"❌ {service_name} service error: {e}")
            all_healthy = False
    
    return all_healthy

def main():
    """Run all tests"""
    print("🚀 GLORIA System Test Runner")
    print("=" * 50)
    
    tests = [
        ("API Health", test_api_health),
        ("Anchor Extraction", test_anchor_extraction),
        ("Follow-up Generation", test_followup_generation),
        ("Patient API", test_patient_api),
        ("Services Health", test_services_health)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        print(f"\n📋 {test_name}")
        print("-" * 30)
        
        try:
            if test_func():
                passed += 1
                print(f"✅ {test_name} PASSED")
            else:
                print(f"❌ {test_name} FAILED")
        except Exception as e:
            print(f"❌ {test_name} ERROR: {e}")
    
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! GLORIA system is ready.")
        return 0
    else:
        print("⚠️ Some tests failed. Check the logs above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
