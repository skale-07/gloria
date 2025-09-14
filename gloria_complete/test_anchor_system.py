#!/usr/bin/env python3
"""
Test script for anchor-based follow-up system
Tests the AI API endpoints for anchor extraction and follow-up generation
"""

import json
import requests
import time
import sys
import os

# Test data
TEST_INPUTS = [
    "I remember cooking with my grandmother in her kitchen. The pressure cooker was whistling, and she was adding cardamom to the rice. There was a cricket match playing on the radio in the background.",
    "We went camping at Yellowstone when I was 12. The Milky Way was so bright that night, and we could hear wolves howling in the distance.",
    "My first day at college was overwhelming. The campus was huge, and I got lost trying to find my dormitory building."
]

def test_anchor_extraction(text, patient_id="test_patient"):
    """Test the anchor extraction endpoint"""
    print(f"\n🔍 Testing anchor extraction for: '{text[:50]}...'")
    
    try:
        response = requests.post(
            'http://localhost:5000/api/ai/extract-anchors',
            json={
                'text': text,
                'patient_id': patient_id
            },
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Anchor extraction successful!")
            print(f"   Top anchor: {data['top_anchor']['type']} - '{data['top_anchor']['value']}'")
            print(f"   Found anchors: {len([a for anchors in data['anchors'].values() for a in anchors])} total")
            return data['top_anchor']
        else:
            print(f"❌ Anchor extraction failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return None
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return None

def test_followup_generation(anchor, patient_id="test_patient"):
    """Test the follow-up generation endpoint"""
    print(f"\n💬 Testing follow-up generation for anchor: {anchor['type']} - '{anchor['value']}'")
    
    try:
        response = requests.post(
            'http://localhost:5000/api/ai/followup',
            json={
                'anchor': anchor,
                'patient_id': patient_id
            },
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Follow-up generation successful!")
            print(f"   Question: '{data['question']}'")
            return data['question']
        else:
            print(f"❌ Follow-up generation failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return None
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return None

def test_health_check():
    """Test the health check endpoint"""
    print("\n🏥 Testing health check...")
    
    try:
        response = requests.get('http://localhost:5000/api/ai/health', timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Health check successful!")
            print(f"   Status: {data['status']}")
            print(f"   OpenAI configured: {data['openai_configured']}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Health check request failed: {e}")
        return False

def main():
    """Main test function"""
    print("🧪 Testing Anchor-Based Follow-up System")
    print("=" * 50)
    
    # Test health check first
    if not test_health_check():
        print("\n❌ Backend not available. Please start the backend server first.")
        print("   Run: python backend/app.py")
        return False
    
    print("\n" + "=" * 50)
    print("Testing anchor extraction and follow-up generation...")
    
    success_count = 0
    total_tests = len(TEST_INPUTS)
    
    for i, test_input in enumerate(TEST_INPUTS, 1):
        print(f"\n--- Test {i}/{total_tests} ---")
        
        # Test anchor extraction
        anchor = test_anchor_extraction(test_input)
        
        if anchor:
            # Test follow-up generation
            followup = test_followup_generation(anchor)
            
            if followup:
                success_count += 1
                print(f"✅ Test {i} completed successfully!")
            else:
                print(f"❌ Test {i} failed at follow-up generation")
        else:
            print(f"❌ Test {i} failed at anchor extraction")
        
        # Small delay between tests
        time.sleep(1)
    
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {success_count}/{total_tests} tests passed")
    
    if success_count == total_tests:
        print("🎉 All tests passed! The anchor-based follow-up system is working correctly.")
        return True
    else:
        print("⚠️  Some tests failed. Check the backend logs for details.")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
