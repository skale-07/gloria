"""
Test Mem0 with correct data format.
"""
import os
import sys
import time
import json
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

def test_mem0_with_correct_format():
    """Test Mem0 with the correct data format."""
    print("🧠 MEM0 CORRECT FORMAT TEST")
    print("=" * 50)
    print()
    
    try:
        from backend.seeders import seed_mem0
        
        # Create test data with CORRECT format
        test_memories = [
            {
                "id": "test_correct_1",
                "patient_id": "patient_001",
                "text": "I remember my grandmother's apple pie recipe from when I was a child.",  # CORRECT: 'text' not 'memory'
                "emotion": "nostalgic",
                "themes": ["family", "food"],
                "people": ["grandmother"],
                "places": ["home"],
                "created_at": "2023-01-01T10:00:00Z"
            },
            {
                "id": "test_correct_2", 
                "patient_id": "patient_001",
                "text": "The smell of fresh bread baking always reminds me of home.",  # CORRECT: 'text' not 'memory'
                "emotion": "comfortable",
                "themes": ["home", "comfort"],
                "people": [],
                "places": ["home"],
                "created_at": "2023-01-02T14:30:00Z"
            }
        ]
        
        # Write test file with correct format
        test_file = "test_memories_correct.jsonl"
        with open(test_file, 'w') as f:
            for memory in test_memories:
                f.write(json.dumps(memory) + '\n')
        
        print(f"📝 Created test file: {test_file}")
        print(f"📊 Test memories: {len(test_memories)}")
        print("✅ Using CORRECT format: 'text' field")
        print()
        
        # Test Mem0 seeding
        print("🌱 Starting Mem0 seeding test...")
        seeding_start = time.time()
        
        result = seed_mem0(test_file, user_id_prefix="test_correct")
        
        seeding_time = time.time() - seeding_start
        
        print(f"\n⏱️  Mem0 seeding completed in {seeding_time:.3f}s")
        print(f"📊 Result: {result} memories added")
        
        # Clean up test file
        os.remove(test_file)
        print(f"🧹 Cleaned up test file: {test_file}")
        
        if result > 0:
            print("\n🎉 Mem0 test with correct format SUCCESSFUL!")
            return True
        else:
            print("\n❌ Mem0 test failed - no memories added")
            return False
        
    except Exception as e:
        print(f"❌ Mem0 test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_pinecone_with_correct_format():
    """Test Pinecone with the correct data format."""
    print("\n🌲 PINECONE CORRECT FORMAT TEST")
    print("=" * 50)
    print()
    
    try:
        from backend.seeders import seed_vector_store
        
        # Create test data with CORRECT format
        test_memories = [
            {
                "id": "test_pinecone_1",
                "patient_id": "patient_001",
                "text": "I remember my grandmother's apple pie recipe from when I was a child.",
                "emotion": "nostalgic",
                "themes": ["family", "food"],
                "people": ["grandmother"],
                "places": ["home"],
                "created_at": "2023-01-01T10:00:00Z"
            },
            {
                "id": "test_pinecone_2", 
                "patient_id": "patient_001",
                "text": "The smell of fresh bread baking always reminds me of home.",
                "emotion": "comfortable",
                "themes": ["home", "comfort"],
                "people": [],
                "places": ["home"],
                "created_at": "2023-01-02T14:30:00Z"
            }
        ]
        
        # Write test file with correct format
        test_file = "test_pinecone_correct.jsonl"
        with open(test_file, 'w') as f:
            for memory in test_memories:
                f.write(json.dumps(memory) + '\n')
        
        print(f"📝 Created test file: {test_file}")
        print(f"📊 Test memories: {len(test_memories)}")
        print("✅ Using CORRECT format: 'text' field")
        print()
        
        # Test Pinecone seeding
        print("🌱 Starting Pinecone seeding test...")
        seeding_start = time.time()
        
        result = seed_vector_store(test_file)
        
        seeding_time = time.time() - seeding_start
        
        print(f"\n⏱️  Pinecone seeding completed in {seeding_time:.3f}s")
        print(f"📊 Result: {result} chunks added")
        
        # Clean up test file
        os.remove(test_file)
        print(f"🧹 Cleaned up test file: {test_file}")
        
        if result > 0:
            print("\n🎉 Pinecone test with correct format SUCCESSFUL!")
            return True
        else:
            print("\n❌ Pinecone test failed - no chunks added")
            return False
        
    except Exception as e:
        print(f"❌ Pinecone test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    print("🔧 CORRECT FORMAT TESTING")
    print("=" * 60)
    print()
    
    mem0_success = test_mem0_with_correct_format()
    pinecone_success = test_pinecone_with_correct_format()
    
    print("\n" + "=" * 60)
    print("📊 CORRECT FORMAT TEST SUMMARY")
    print("=" * 60)
    print(f"🧠 Mem0 with correct format: {'✅ PASSED' if mem0_success else '❌ FAILED'}")
    print(f"🌲 Pinecone with correct format: {'✅ PASSED' if pinecone_success else '❌ FAILED'}")
    print()
    
    if mem0_success and pinecone_success:
        print("🎉 BOTH INTERFACES WORKING WITH CORRECT FORMAT!")
        print("✅ Your API keys are valid!")
        print("✅ The issue was just data format!")
    else:
        print("⚠️  Some tests still failed. Check the output above.")
