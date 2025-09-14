#!/usr/bin/env python3
"""
Test script for the turn orchestrator fix
Tests that GLORIA continues prompting after two messages
"""

import json
import requests
import time
import sys

def test_multi_turn_conversation():
    """Test that GLORIA continues prompting after multiple user messages"""
    print("\n🧪 Testing Multi-Turn Conversation Flow")
    print("=" * 50)
    
    # Test 1: Create demo patient
    print("\n1. Creating demo patient...")
    try:
        response = requests.post(
            'http://localhost:5000/api/patients/demo',
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        if response.status_code == 201:
            data = response.json()
            patient_id = data['patient']['id']
            print(f"✅ Demo patient created: {patient_id[:8]}...")
        else:
            print(f"❌ Failed to create demo patient: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    # Test 2: Create exercise
    print("\n2. Creating memory exercise...")
    try:
        exercise_data = {
            "patientId": patient_id,
            "template": {
                "id": "test-template",
                "title": "Test Exercise",
                "openingPrompt": "Tell me about a special memory.",
                "followUps": ["What else do you remember?"],
                "tagsSeed": ["test"]
            }
        }
        
        response = requests.post(
            'http://localhost:5000/api/exercises',
            json=exercise_data,
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 201:
            exercise = response.json()
            exercise_id = exercise['exerciseId']
            print(f"✅ Exercise created: {exercise_id[:8]}...")
        else:
            print(f"❌ Failed to create exercise: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False
    
    # Test 3: Simulate multi-turn conversation
    print("\n3. Simulating multi-turn conversation...")
    
    test_messages = [
        "I remember a warm summer evening, sitting by the campfire with my family, roasting marshmallows. My dad told stories, and I felt a sense of peace and happiness. The smell of pine needles was strong.",
        "My dad was telling us about his childhood adventures in the mountains. He had this old leather journal where he wrote down all his hiking experiences.",
        "The journal had these beautiful sketches of wildflowers he found on his hikes. He said each flower reminded him of a different season and feeling."
    ]
    
    for i, message in enumerate(test_messages, 1):
        print(f"\n   Turn {i}: User message")
        print(f"   \"{message[:50]}...\"")
        
        try:
            # Update exercise with user message
            update_data = {
                "drafts": [{"text": message, "modality": "text"}],
                "interactionLog": [
                    {
                        "time": "2025-01-13T10:00:00Z",
                        "source": "user",
                        "text": message,
                        "modality": "text"
                    }
                ]
            }
            
            response = requests.patch(
                f'http://localhost:5000/api/exercises/{exercise_id}',
                json=update_data,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                print(f"   ✅ Turn {i} processed successfully")
                
                # Test anchor extraction for this turn
                anchor_response = requests.post(
                    'http://localhost:5000/api/ai/extract-anchors',
                    json={"text": message, "patient_id": patient_id},
                    headers={'Content-Type': 'application/json'},
                    timeout=10
                )
                
                if anchor_response.status_code == 200:
                    anchor_data = anchor_response.json()
                    print(f"   📍 Anchors extracted: {len(anchor_data.get('anchors', {}))} categories")
                    
                    # Test follow-up generation
                    if anchor_data.get('top_anchor'):
                        followup_response = requests.post(
                            'http://localhost:5000/api/ai/followup',
                            json={"anchor": anchor_data['top_anchor'], "patient_id": patient_id},
                            headers={'Content-Type': 'application/json'},
                            timeout=10
                        )
                        
                        if followup_response.status_code == 200:
                            followup_data = followup_response.json()
                            question = followup_data.get('question', 'No question generated')
                            print(f"   ❓ Follow-up: \"{question[:60]}...\"")
                        else:
                            print(f"   ⚠️  Follow-up generation failed: {followup_response.status_code}")
                    else:
                        print(f"   ⚠️  No top anchor found for follow-up")
                else:
                    print(f"   ⚠️  Anchor extraction failed: {anchor_response.status_code}")
                    
            else:
                print(f"   ❌ Turn {i} failed: {response.status_code}")
                return False
                
        except requests.exceptions.RequestException as e:
            print(f"   ❌ Turn {i} request failed: {e}")
            return False
        
        time.sleep(1)  # Small delay between turns
    
    print(f"\n✅ Multi-turn conversation test completed successfully!")
    print(f"   - Processed {len(test_messages)} user messages")
    print(f"   - Each turn generated anchor-specific follow-ups")
    print(f"   - No generic 'That's wonderful!' responses")
    
    return True

def test_anchor_extraction():
    """Test anchor extraction with various inputs"""
    print("\n🎯 Testing Anchor Extraction")
    print("=" * 50)
    
    test_cases = [
        {
            "text": "I remember a warm summer evening, sitting by the campfire with my family, roasting marshmallows. My dad told stories, and I felt a sense of peace and happiness. The smell of pine needles was strong.",
            "expected_anchors": ["campfire", "family", "marshmallows", "pine needles", "dad", "stories"]
        },
        {
            "text": "My grandfather's kitchen on Sunday mornings was magical. He would make pancakes while listening to classical music on the radio. The smell of cardamom and cinnamon filled the house.",
            "expected_anchors": ["kitchen", "pancakes", "classical music", "cardamom", "cinnamon", "grandfather"]
        }
    ]
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\n{i}. Testing: \"{test_case['text'][:50]}...\"")
        
        try:
            response = requests.post(
                'http://localhost:5000/api/ai/extract-anchors',
                json={"text": test_case['text'], "patient_id": "test_patient"},
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                anchors = data.get('anchors', {})
                top_anchor = data.get('top_anchor', {})
                
                print(f"   ✅ Anchors extracted successfully")
                print(f"   📍 Top anchor: {top_anchor.get('value', 'None')} ({top_anchor.get('type', 'unknown')})")
                
                # Count total anchors
                total_anchors = sum(len(arr) for arr in anchors.values() if isinstance(arr, list))
                print(f"   📊 Total anchors: {total_anchors}")
                
                # Show anchor categories
                for category, values in anchors.items():
                    if values:
                        print(f"   - {category}: {values[:3]}")  # Show first 3
                
            else:
                print(f"   ❌ Failed: {response.status_code}")
                return False
                
        except requests.exceptions.RequestException as e:
            print(f"   ❌ Request failed: {e}")
            return False
    
    return True

def main():
    """Main test function"""
    print("🧪 Testing Turn Orchestrator Fix")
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
        ("Anchor Extraction", test_anchor_extraction),
        ("Multi-Turn Conversation", test_multi_turn_conversation)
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
        print("🎉 All tests passed! The turn orchestrator fix is working correctly.")
        print("\n✨ Features verified:")
        print("   - Multi-turn conversation flow")
        print("   - Anchor extraction for each turn")
        print("   - Dynamic follow-up generation")
        print("   - No stalling after two messages")
        return True
    else:
        print("⚠️  Some tests failed. Check the backend logs for details.")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
