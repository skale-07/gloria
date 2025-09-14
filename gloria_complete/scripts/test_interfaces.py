"""
Test Pinecone and Mem0 interfaces with real-time monitoring.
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

def test_pinecone_interface():
    """Test Pinecone interface with detailed monitoring."""
    print("=" * 60)
    print("🌲 PINECONE INTERFACE TEST")
    print("=" * 60)
    print()
    
    try:
        from pinecone import Pinecone
        
        # Initialize Pinecone
        api_key = os.getenv('PINECONE_API_KEY')
        index_name = os.getenv('PINECONE_INDEX_NAME', 'gloria')
        
        print(f"🔑 API Key: {'✅ Set' if api_key else '❌ Missing'}")
        print(f"📊 Index Name: {index_name}")
        print()
        
        if not api_key:
            print("❌ PINECONE_API_KEY not found")
            return False
        
        # Connect to Pinecone
        print("🔌 Connecting to Pinecone...")
        pc = Pinecone(api_key=api_key)
        
        # List indexes
        print("📋 Listing indexes...")
        indexes = pc.list_indexes()
        index_names = [idx.name for idx in indexes]
        print(f"   Found {len(indexes)} indexes: {index_names}")
        
        if index_name not in index_names:
            print(f"❌ Index '{index_name}' not found!")
            return False
        
        # Connect to index
        print(f"🔗 Connecting to index '{index_name}'...")
        index = pc.Index(index_name)
        
        # Get index stats
        print("📊 Getting index statistics...")
        stats = index.describe_index_stats()
        print(f"   Total vectors: {stats.total_vector_count}")
        print(f"   Namespaces: {len(stats.namespaces)}")
        
        # Test upsert (add a test vector)
        print("\n🧪 Testing upsert operation...")
        test_vector = [0.1] * 1536  # 1536 dimensions
        test_id = f"test_vector_{int(time.time())}"
        
        upsert_start = time.time()
        index.upsert([
            {
                "id": test_id,
                "values": test_vector,
                "metadata": {
                    "test": True,
                    "timestamp": time.time(),
                    "source": "interface_test"
                }
            }
        ])
        upsert_time = time.time() - upsert_start
        
        print(f"   ✅ Upsert successful in {upsert_time:.3f}s")
        
        # Test query
        print("\n🔍 Testing query operation...")
        query_start = time.time()
        query_response = index.query(
            vector=test_vector,
            top_k=3,
            include_metadata=True
        )
        query_time = time.time() - query_start
        
        print(f"   ✅ Query successful in {query_time:.3f}s")
        print(f"   📊 Found {len(query_response.matches)} matches")
        
        # Show query results
        for i, match in enumerate(query_response.matches):
            print(f"      {i+1}. ID: {match.id}, Score: {match.score:.4f}")
            if match.metadata:
                print(f"         Metadata: {match.metadata}")
        
        # Clean up test vector
        print(f"\n🧹 Cleaning up test vector '{test_id}'...")
        index.delete(ids=[test_id])
        print("   ✅ Test vector deleted")
        
        print("\n🎉 Pinecone interface test completed successfully!")
        return True
        
    except Exception as e:
        print(f"❌ Pinecone test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_mem0_interface():
    """Test Mem0 interface with detailed monitoring."""
    print("\n" + "=" * 60)
    print("🧠 MEM0 INTERFACE TEST")
    print("=" * 60)
    print()
    
    try:
        import requests
        
        api_key = os.getenv('MEMO_API_KEY')
        base_url = "https://api.mem0.ai/v1"
        
        print(f"🔑 API Key: {'✅ Set' if api_key else '❌ Missing'}")
        print(f"🌐 Base URL: {base_url}")
        print()
        
        if not api_key:
            print("❌ MEMO_API_KEY not found")
            return False
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        # Test 1: Create a memory
        print("📝 Testing memory creation...")
        test_memory = {
            "messages": [
                {
                    "role": "user",
                    "content": "I love hiking in the mountains during autumn. The colors are beautiful and the air is crisp."
                }
            ]
        }
        
        create_start = time.time()
        response = requests.post(
            f"{base_url}/memories",
            headers=headers,
            json=test_memory
        )
        create_time = time.time() - create_start
        
        if response.status_code == 200:
            memory_data = response.json()
            memory_id = memory_data.get('id')
            print(f"   ✅ Memory created in {create_time:.3f}s")
            print(f"   🆔 Memory ID: {memory_id}")
            print(f"   📄 Content: {memory_data.get('memory', 'N/A')}")
        else:
            print(f"   ❌ Memory creation failed: {response.status_code}")
            print(f"   📄 Response: {response.text}")
            return False
        
        # Test 2: List memories
        print("\n📋 Testing memory listing...")
        list_start = time.time()
        response = requests.get(
            f"{base_url}/memories",
            headers=headers
        )
        list_time = time.time() - list_start
        
        if response.status_code == 200:
            memories = response.json()
            print(f"   ✅ Memory list retrieved in {list_time:.3f}s")
            print(f"   📊 Total memories: {len(memories.get('results', []))}")
        else:
            print(f"   ❌ Memory listing failed: {response.status_code}")
        
        # Test 3: Search memories
        print("\n🔍 Testing memory search...")
        search_query = {
            "query": "hiking mountains autumn",
            "limit": 5
        }
        
        search_start = time.time()
        response = requests.post(
            f"{base_url}/memories/search",
            headers=headers,
            json=search_query
        )
        search_time = time.time() - search_start
        
        if response.status_code == 200:
            search_results = response.json()
            print(f"   ✅ Memory search completed in {search_time:.3f}s")
            print(f"   📊 Found {len(search_results.get('results', []))} results")
            
            for i, result in enumerate(search_results.get('results', [])[:3]):
                print(f"      {i+1}. Score: {result.get('score', 0):.4f}")
                print(f"         Memory: {result.get('memory', 'N/A')[:100]}...")
        else:
            print(f"   ❌ Memory search failed: {response.status_code}")
        
        # Test 4: Delete test memory
        if memory_id:
            print(f"\n🧹 Cleaning up test memory '{memory_id}'...")
            delete_start = time.time()
            response = requests.delete(
                f"{base_url}/memories/{memory_id}",
                headers=headers
            )
            delete_time = time.time() - delete_start
            
            if response.status_code == 200:
                print(f"   ✅ Memory deleted in {delete_time:.3f}s")
            else:
                print(f"   ❌ Memory deletion failed: {response.status_code}")
        
        print("\n🎉 Mem0 interface test completed successfully!")
        return True
        
    except Exception as e:
        print(f"❌ Mem0 test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_integrated_seeding():
    """Test integrated seeding with both Pinecone and Mem0."""
    print("\n" + "=" * 60)
    print("🔄 INTEGRATED SEEDING TEST")
    print("=" * 60)
    print()
    
    try:
        # Add backend to path for this function
        import sys
        from pathlib import Path
        backend_path = Path(__file__).parent.parent / "backend"
        if str(backend_path) not in sys.path:
            sys.path.insert(0, str(backend_path))
        
        from backend.seeders import seed_all
        
        # Create a small test file
        test_memories = [
            {
                "id": "test_1",
                "patient_id": "patient_001",
                "memory": "I remember my grandmother's apple pie recipe from when I was a child.",
                "emotion": "nostalgic",
                "timestamp": "2023-01-01T10:00:00Z"
            },
            {
                "id": "test_2", 
                "patient_id": "patient_001",
                "memory": "The smell of fresh bread baking always reminds me of home.",
                "emotion": "comfortable",
                "timestamp": "2023-01-02T14:30:00Z"
            }
        ]
        
        # Write test file
        test_file = "test_memories.jsonl"
        with open(test_file, 'w') as f:
            for memory in test_memories:
                f.write(json.dumps(memory) + '\n')
        
        print(f"📝 Created test file: {test_file}")
        print(f"📊 Test memories: {len(test_memories)}")
        print()
        
        # Test seeding
        print("🌱 Starting integrated seeding test...")
        seeding_start = time.time()
        
        results = seed_all(
            test_file,
            vector=True,  # Test Pinecone
            mem0=True     # Test Mem0
        )
        
        seeding_time = time.time() - seeding_start
        
        print(f"\n⏱️  Seeding completed in {seeding_time:.3f}s")
        print(f"📊 Results: {results}")
        
        # Clean up test file
        os.remove(test_file)
        print(f"🧹 Cleaned up test file: {test_file}")
        
        print("\n🎉 Integrated seeding test completed!")
        return True
        
    except Exception as e:
        print(f"❌ Integrated seeding test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

def main():
    """Run all interface tests."""
    print("🚀 GLORIA INTERFACE MONITORING TEST")
    print("=" * 60)
    print()
    
    # Check environment
    print("🔧 Environment Check:")
    print(f"   VECTOR_DB_TYPE: {os.getenv('VECTOR_DB_TYPE', 'Not set')}")
    print(f"   EMBEDDING_MODEL: {os.getenv('EMBEDDING_MODEL', 'Not set')}")
    print(f"   EMBEDDING_DIMENSIONS: {os.getenv('EMBEDDING_DIMENSIONS', 'Not set')}")
    print(f"   PINECONE_API_KEY: {'✅ Set' if os.getenv('PINECONE_API_KEY') else '❌ Missing'}")
    print(f"   MEMO_API_KEY: {'✅ Set' if os.getenv('MEMO_API_KEY') else '❌ Missing'}")
    print()
    
    # Run tests
    pinecone_success = test_pinecone_interface()
    mem0_success = test_mem0_interface()
    integrated_success = test_integrated_seeding()
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"🌲 Pinecone Interface: {'✅ PASSED' if pinecone_success else '❌ FAILED'}")
    print(f"🧠 Mem0 Interface: {'✅ PASSED' if mem0_success else '❌ FAILED'}")
    print(f"🔄 Integrated Seeding: {'✅ PASSED' if integrated_success else '❌ FAILED'}")
    print()
    
    if all([pinecone_success, mem0_success, integrated_success]):
        print("🎉 ALL TESTS PASSED! Your Gloria system is ready!")
    else:
        print("⚠️  Some tests failed. Check the output above for details.")

if __name__ == "__main__":
    main()
