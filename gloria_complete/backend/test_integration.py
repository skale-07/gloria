#!/usr/bin/env python3
"""
Quick test script to verify the test kit integration works.
"""

import requests
import json
import time

def test_testkit_api():
    """Test the test kit API endpoints."""
    base_url = "http://localhost:5000/api/testkit"
    
    print("🧪 Testing Gloria Test Kit API Integration")
    print("=" * 50)
    
    # Test 1: Check status
    print("1. Checking API status...")
    try:
        response = requests.get(f"{base_url}/status")
        if response.status_code == 200:
            status = response.json()
            print(f"   ✅ Neo4j: {status['neo4j']}")
            print(f"   ✅ OpenAI: {status['openai']}")
            print(f"   ✅ Vector DB: {status['vector_db']}")
        else:
            print(f"   ❌ Status check failed: {response.status_code}")
            return
    except Exception as e:
        print(f"   ❌ Connection failed: {str(e)}")
        print("   Make sure the backend is running: python routes.py")
        return
    
    # Test 2: Generate data
    print("\n2. Generating synthetic data...")
    try:
        response = requests.post(f"{base_url}/generate", json={
            "patients": 2,
            "memories_per_patient": 3,
            "seed": 42
        })
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Generated {len(data['patients'])} patients")
            print(f"   ✅ Generated {len(data['memories'])} memories")
            print(f"   ✅ Generated {len(data['caregivers'])} caregivers")
        else:
            print(f"   ❌ Data generation failed: {response.status_code}")
            return
    except Exception as e:
        print(f"   ❌ Data generation error: {str(e)}")
        return
    
    # Test 3: Seed Neo4j
    print("\n3. Seeding Neo4j database...")
    try:
        response = requests.post(f"{base_url}/seed-neo4j")
        if response.status_code == 200:
            print("   ✅ Neo4j seeding completed")
        else:
            print(f"   ❌ Neo4j seeding failed: {response.status_code}")
            return
    except Exception as e:
        print(f"   ❌ Neo4j seeding error: {str(e)}")
        return
    
    # Test 4: Seed vectors
    print("\n4. Seeding vector database...")
    try:
        response = requests.post(f"{base_url}/seed-vectors")
        if response.status_code == 200:
            print("   ✅ Vector seeding completed")
        else:
            print(f"   ❌ Vector seeding failed: {response.status_code}")
            return
    except Exception as e:
        print(f"   ❌ Vector seeding error: {str(e)}")
        return
    
    # Test 5: Run evaluation
    print("\n5. Running evaluation...")
    try:
        response = requests.post(f"{base_url}/evaluate")
        if response.status_code == 200:
            metrics = response.json()
            print("   ✅ Evaluation completed")
            print(f"   📊 Precision@5: {metrics['precision_at_5']:.3f}")
            print(f"   📊 Emotion Accuracy: {metrics['emotion_accuracy']:.3f}")
        else:
            print(f"   ❌ Evaluation failed: {response.status_code}")
            return
    except Exception as e:
        print(f"   ❌ Evaluation error: {str(e)}")
        return
    
    # Test 6: Cleanup
    print("\n6. Cleaning up...")
    try:
        response = requests.post(f"{base_url}/cleanup")
        if response.status_code == 200:
            print("   ✅ Cleanup completed")
        else:
            print(f"   ❌ Cleanup failed: {response.status_code}")
    except Exception as e:
        print(f"   ❌ Cleanup error: {str(e)}")
    
    print("\n🎉 All tests completed successfully!")
    print("\nYou can now test the frontend integration:")
    print("1. Start the backend: python routes.py")
    print("2. Start the frontend: npm start")
    print("3. Navigate to the 'Test Kit Demo' tab")

if __name__ == "__main__":
    test_testkit_api()
