#!/usr/bin/env python3
"""
Test script for Neo4j Theme Map functionality
Run this after starting the backend server to test the theme map integration
"""

import requests
import json
import time

BASE_URL = "http://localhost:5000"

def test_bootstrap():
    """Test the Neo4j bootstrap endpoint"""
    print("🔧 Testing Neo4j bootstrap...")
    try:
        response = requests.post(f"{BASE_URL}/api/graph/bootstrap")
        if response.status_code == 200:
            print("✅ Bootstrap successful")
            return True
        else:
            print(f"❌ Bootstrap failed: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"❌ Bootstrap error: {e}")
        return False

def test_memory_themes_hook():
    """Test the memory-themes graph hook"""
    print("🔗 Testing memory-themes graph hook...")
    
    test_data = {
        "patientId": "test-patient-001",
        "memoryId": "mem-001",
        "finalText": "We camped by Old Faithful; mom's pancakes were amazing; saw bison grazing.",
        "themes": ["holiday", "family", "nature", "food"]
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/hooks/graph/memory-themes",
            json=test_data
        )
        if response.status_code == 200:
            print("✅ Memory-themes hook successful")
            print(f"   Response: {response.json()}")
            return True
        else:
            print(f"❌ Memory-themes hook failed: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"❌ Memory-themes hook error: {e}")
        return False

def test_theme_map_api():
    """Test the theme map API endpoint"""
    print("🗺️ Testing theme map API...")
    
    try:
        response = requests.get(f"{BASE_URL}/api/patients/test-patient-001/theme-map?topThemes=10&minWeight=1&includeMemories=true")
        if response.status_code == 200:
            data = response.json()
            print("✅ Theme map API successful")
            print(f"   Nodes: {len(data.get('nodes', []))}")
            print(f"   Edges: {len(data.get('edges', []))}")
            print(f"   Meta: {data.get('meta', {})}")
            
            # Print some sample data
            nodes = data.get('nodes', [])
            if nodes:
                print("   Sample nodes:")
                for node in nodes[:3]:
                    print(f"     - {node.get('type')}: {node.get('label')}")
            
            edges = data.get('edges', [])
            if edges:
                print("   Sample edges:")
                for edge in edges[:3]:
                    print(f"     - {edge.get('source')} -> {edge.get('target')} (weight: {edge.get('weight')})")
            
            return True
        else:
            print(f"❌ Theme map API failed: {response.status_code} - {response.text}")
            return False
    except Exception as e:
        print(f"❌ Theme map API error: {e}")
        return False

def add_more_test_data():
    """Add more test data to build co-occurrence relationships"""
    print("📝 Adding more test memories...")
    
    test_memories = [
        {
            "patientId": "test-patient-001",
            "memoryId": "mem-002",
            "finalText": "Grandma's cooking during family holidays was always special.",
            "themes": ["family", "holiday", "food", "cooking"]
        },
        {
            "patientId": "test-patient-001",
            "memoryId": "mem-003",
            "finalText": "Hiking in Yellowstone with the whole family was unforgettable.",
            "themes": ["nature", "family", "holiday", "outdoor"]
        },
        {
            "patientId": "test-patient-001",
            "memoryId": "mem-004",
            "finalText": "Mom's pancake recipe has been passed down for generations.",
            "themes": ["family", "food", "cooking", "tradition"]
        }
    ]
    
    success_count = 0
    for memory in test_memories:
        try:
            response = requests.post(
                f"{BASE_URL}/api/hooks/graph/memory-themes",
                json=memory
            )
            if response.status_code == 200:
                success_count += 1
                print(f"   ✅ Added memory: {memory['memoryId']}")
            else:
                print(f"   ❌ Failed to add memory: {memory['memoryId']}")
        except Exception as e:
            print(f"   ❌ Error adding memory {memory['memoryId']}: {e}")
    
    print(f"📊 Successfully added {success_count}/{len(test_memories)} memories")
    return success_count > 0

def main():
    """Run all tests"""
    print("🚀 Starting Neo4j Theme Map Integration Tests")
    print("=" * 50)
    
    # Test 1: Bootstrap
    if not test_bootstrap():
        print("❌ Bootstrap failed, stopping tests")
        return
    
    print()
    
    # Test 2: Add test memories
    test_memory_themes_hook()
    add_more_test_data()
    
    print()
    
    # Wait a moment for Neo4j to process
    print("⏳ Waiting for Neo4j to process...")
    time.sleep(2)
    
    # Test 3: Theme map API
    test_theme_map_api()
    
    print()
    print("=" * 50)
    print("🎉 Theme Map Integration Tests Complete!")
    print()
    print("Next steps:")
    print("1. Start the frontend: cd frontend && npm start")
    print("2. Navigate to a patient's Theme Map tab")
    print("3. You should see the graph visualization with themes and memories")

if __name__ == "__main__":
    main()
