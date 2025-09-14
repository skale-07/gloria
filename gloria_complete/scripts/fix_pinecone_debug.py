"""
Fix Pinecone dimension mismatch and test seeding.
"""
import os
import sys
from pathlib import Path

# Load .env file first
from dotenv import load_dotenv
load_dotenv()

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

def fix_pinecone_and_test():
    """Fix Pinecone index and test seeding."""
    print("=== PINECONE SEEDING DEBUG ===")
    
    # Set environment for Pinecone
    os.environ['VECTOR_DB_TYPE'] = 'pinecone'
    # Don't override EMBEDDING_DIMENSIONS - use what's in .env file
    
    print(f"VECTOR_DB_TYPE: {os.environ['VECTOR_DB_TYPE']}")
    print(f"EMBEDDING_DIMENSIONS: {os.environ['EMBEDDING_DIMENSIONS']}")
    print(f"OPENAI_API_KEY: {'Set' if os.getenv('OPENAI_API_KEY') else 'Missing'}")
    print(f"PINECONE_API_KEY: {'Set' if os.getenv('PINECONE_API_KEY') else 'Missing'}")
    
    if not os.getenv('OPENAI_API_KEY'):
        print("ERROR: OPENAI_API_KEY is required for embeddings")
        return
    
    if not os.getenv('PINECONE_API_KEY'):
        print("ERROR: PINECONE_API_KEY is required for Pinecone")
        return
    
    try:
        from pinecone import Pinecone
        pc = Pinecone(api_key=os.getenv('PINECONE_API_KEY'))
        
        index_name = os.getenv('PINECONE_INDEX_NAME', 'gloria-memories')
        print(f"Checking Pinecone index: {index_name}")
        
        # List indexes
        indexes = pc.list_indexes()
        index_names = [idx.name for idx in indexes]
        
        if index_name in index_names:
            print(f"Found existing index: {index_name}")
            index_info = pc.describe_index(index_name)
            current_dim = index_info.dimension
            required_dim = int(os.getenv('EMBEDDING_DIMENSIONS', '1536'))
            print(f"Current dimensions: {current_dim}")
            print(f"Required dimensions: {required_dim}")
            
            if current_dim != required_dim:
                print("DIMENSION MISMATCH! This is why seeding is slow/failing.")
                print("Solutions:")
                print("1. Delete and recreate the index:")
                print(f"   pc.delete_index('{index_name}')")
                print(f"   pc.create_index(name='{index_name}', dimension={required_dim}, metric='cosine')")
                print("2. Or use FAISS instead (faster):")
                print("   Set VECTOR_DB_TYPE=faiss")
                return
            else:
                print("Dimensions are correct!")
        else:
            print(f"Index {index_name} not found - will be created")
        
        # Test seeding with limited data
        print("\nTesting seeding with 5 memories...")
        from backend.seeders import seed_all
        
        # Create a temporary limited file
        import json
        import tempfile
        
        memories_file = "test_data/memories.jsonl"
        if not Path(memories_file).exists():
            print(f"ERROR: {memories_file} not found")
            return
        
        # Load first 5 memories
        limited_memories = []
        with open(memories_file, 'r') as f:
            for i, line in enumerate(f):
                if i >= 5:
                    break
                limited_memories.append(json.loads(line))
        
        # Write to temp file
        temp_file = tempfile.NamedTemporaryFile(mode='w', suffix='.jsonl', delete=False)
        for memory in limited_memories:
            temp_file.write(json.dumps(memory) + '\n')
        temp_file.close()
        
        print(f"Testing with {len(limited_memories)} memories...")
        results = seed_all(temp_file.name, vector=True, mem0=False)  # Skip Mem0 for now
        print(f"Results: {results}")
        
        # Clean up
        os.unlink(temp_file.name)
        
    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    fix_pinecone_and_test()
