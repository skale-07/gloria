#!/usr/bin/env python3
"""
Test script for the enhanced patient profiles system
Tests the new patient CRUD operations and demo preset functionality
"""

import json
import requests
import time
import sys

# Test data
TEST_PATIENT = {
    "name": "Test Patient",
    "dateOfBirth": "1950-01-01",
    "pronouns": "she/her",
    "primaryLanguage": "English",
    "conditions": ["Alzheimer's (early stage)"],
    "preferences": ["classical music", "nature"],
    "triggers": ["loud noises"],
    "tags": ["family", "test"],
    "notes": "Test patient for validation"
}

def test_patient_crud():
    """Test basic patient CRUD operations"""
    print("\n🧪 Testing Patient CRUD Operations")
    print("=" * 50)
    
    # Test 1: Create patient
    print("\n1. Creating test patient...")
    try:
        response = requests.post(
            'http://localhost:5000/api/patients',
            json=TEST_PATIENT,
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 201:
            patient = response.json()
            patient_id = patient['id']
            print(f"✅ Patient created successfully: {patient_id}")
            print(f"   Name: {patient['name']}")
            print(f"   Age: {patient.get('age', 'N/A')}")
            print(f"   Tags: {patient.get('tags', [])}")
        else:
            print(f"❌ Failed to create patient: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    # Test 2: List patients
    print("\n2. Listing patients...")
    try:
        response = requests.get('http://localhost:5000/api/patients', timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            patients = data.get('patients', [])
            print(f"✅ Found {len(patients)} patients")
            for p in patients:
                print(f"   - {p['name']} (ID: {p['id'][:8]}...)")
        else:
            print(f"❌ Failed to list patients: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    # Test 3: Get specific patient
    print(f"\n3. Getting patient {patient_id[:8]}...")
    try:
        response = requests.get(f'http://localhost:5000/api/patients/{patient_id}', timeout=10)
        
        if response.status_code == 200:
            patient = response.json()
            print(f"✅ Patient retrieved successfully")
            print(f"   Name: {patient['name']}")
            print(f"   Created: {patient.get('createdAt', 'N/A')}")
        else:
            print(f"❌ Failed to get patient: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    # Test 4: Update patient
    print(f"\n4. Updating patient {patient_id[:8]}...")
    try:
        updates = {
            "notes": "Updated test notes",
            "tags": ["family", "test", "updated"]
        }
        
        response = requests.patch(
            f'http://localhost:5000/api/patients/{patient_id}',
            json=updates,
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            patient = response.json()
            print(f"✅ Patient updated successfully")
            print(f"   Notes: {patient.get('notes', 'N/A')}")
            print(f"   Tags: {patient.get('tags', [])}")
        else:
            print(f"❌ Failed to update patient: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    return True

def test_demo_patient():
    """Test demo patient creation"""
    print("\n🎭 Testing Demo Patient Creation")
    print("=" * 50)
    
    try:
        response = requests.post(
            'http://localhost:5000/api/patients/demo',
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        if response.status_code == 201:
            data = response.json()
            patient = data['patient']
            memories = data['memories']
            theme_map = data['themeMap']
            
            print(f"✅ Demo patient created successfully")
            print(f"   Patient: {patient['name']} (ID: {patient['id'][:8]}...)")
            print(f"   Memories: {len(memories)} seeded")
            print(f"   Theme Map: {len(theme_map['nodes'])} nodes, {len(theme_map['edges'])} edges")
            
            # Show sample memory
            if memories:
                sample_memory = memories[0]
                print(f"\n   Sample Memory:")
                print(f"   - Text: {sample_memory['text'][:100]}...")
                print(f"   - Tags: {sample_memory.get('tags', [])}")
                print(f"   - Emotions: {sample_memory.get('emotions', [])}")
            
            return True
        else:
            print(f"❌ Failed to create demo patient: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False

def test_theme_map():
    """Test theme map generation"""
    print("\n🗺️  Testing Theme Map Generation")
    print("=" * 50)
    
    # First create a demo patient to get theme map data
    try:
        response = requests.post(
            'http://localhost:5000/api/patients/demo',
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        if response.status_code == 201:
            data = response.json()
            patient_id = data['patient']['id']
            
            # Test theme map endpoint
            theme_response = requests.get(
                f'http://localhost:5000/api/patients/{patient_id}/theme-map',
                timeout=10
            )
            
            if theme_response.status_code == 200:
                theme_map = theme_response.json()
                print(f"✅ Theme map generated successfully")
                print(f"   Nodes: {len(theme_map['nodes'])}")
                print(f"   Edges: {len(theme_map['edges'])}")
                
                # Show node types
                node_types = {}
                for node in theme_map['nodes']:
                    node_type = node['type']
                    node_types[node_type] = node_types.get(node_type, 0) + 1
                
                print(f"   Node Types:")
                for node_type, count in node_types.items():
                    print(f"     - {node_type}: {count}")
                
                return True
            else:
                print(f"❌ Failed to get theme map: {theme_response.status_code}")
                return False
        else:
            print(f"❌ Failed to create demo patient for theme map test")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False

def test_memory_search():
    """Test memory search functionality"""
    print("\n🔍 Testing Memory Search")
    print("=" * 50)
    
    # First create a demo patient
    try:
        response = requests.post(
            'http://localhost:5000/api/patients/demo',
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        if response.status_code == 201:
            data = response.json()
            patient_id = data['patient']['id']
            
            # Test search
            search_response = requests.post(
                f'http://localhost:5000/api/patients/{patient_id}/search',
                json={"query": "grandfather", "limit": 5},
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if search_response.status_code == 200:
                search_data = search_response.json()
                memories = search_data['memories']
                print(f"✅ Memory search successful")
                print(f"   Query: 'grandfather'")
                print(f"   Results: {len(memories)} memories found")
                
                if memories:
                    sample = memories[0]
                    print(f"   Sample result: {sample['text'][:100]}...")
                
                return True
            else:
                print(f"❌ Failed to search memories: {search_response.status_code}")
                return False
        else:
            print(f"❌ Failed to create demo patient for search test")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False

def main():
    """Main test function"""
    print("🧪 Testing Enhanced Patient Profiles System")
    print("=" * 60)
    
    # Test health check first
    try:
        response = requests.get('http://localhost:5000/api/patients', timeout=5)
        if response.status_code != 200:
            print("❌ Backend not available. Please start the backend server first.")
            print("   Run: python backend/app.py")
            return False
    except requests.exceptions.RequestException:
        print("❌ Backend not available. Please start the backend server first.")
        print("   Run: python backend/app.py")
        return False
    
    print("✅ Backend is available")
    
    # Run tests
    tests = [
        ("Patient CRUD", test_patient_crud),
        ("Demo Patient", test_demo_patient),
        ("Theme Map", test_theme_map),
        ("Memory Search", test_memory_search)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        print(f"\n{'='*60}")
        print(f"Running: {test_name}")
        print('='*60)
        
        try:
            if test_func():
                passed += 1
                print(f"✅ {test_name} PASSED")
            else:
                print(f"❌ {test_name} FAILED")
        except Exception as e:
            print(f"❌ {test_name} FAILED with exception: {e}")
        
        time.sleep(1)  # Small delay between tests
    
    print(f"\n{'='*60}")
    print(f"📊 Test Results: {passed}/{total} tests passed")
    print('='*60)
    
    if passed == total:
        print("🎉 All tests passed! The enhanced patient profiles system is working correctly.")
        print("\n✨ Features verified:")
        print("   - Patient CRUD operations")
        print("   - Demo patient creation with seeded memories")
        print("   - Theme map generation")
        print("   - Memory search functionality")
        return True
    else:
        print("⚠️  Some tests failed. Check the backend logs for details.")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
