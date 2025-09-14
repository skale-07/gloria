"""
Test Pinecone connection and initialization.
"""
import os
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent / 'backend'))

from dotenv import load_dotenv
load_dotenv()

def test_pinecone_connection():
    """Test Pinecone connection and initialization."""
    print("=== PINECONE CONNECTION TEST ===")
    print()
    
    # Check environment variables
    api_key = os.getenv('PINECONE_API_KEY')
    index_name = os.getenv('PINECONE_INDEX_NAME')
    
    print(f"API Key: {'✅ Set' if api_key else '❌ Missing'}")
    print(f"Index Name: {index_name}")
    print()
    
    if not api_key:
        print("❌ PINECONE_API_KEY not found in environment")
        return False
    
    try:
        # Test Pinecone import and initialization
        from pinecone import Pinecone
        print("✅ Pinecone client imported successfully")
        
        # Initialize client
        pc = Pinecone(api_key=api_key)
        print("✅ Pinecone client initialized")
        
        # List indexes
        indexes = pc.list_indexes()
        print(f"✅ Found {len(indexes)} indexes")
        
        # Check if our index exists
        index_names = [idx.name for idx in indexes]
        if index_name in index_names:
            print(f"✅ Index '{index_name}' found")
            
            # Get index details
            index = pc.Index(index_name)
            stats = index.describe_index_stats()
            print(f"✅ Index stats: {stats.total_vector_count} vectors")
            
            return True
        else:
            print(f"❌ Index '{index_name}' not found")
            print(f"Available indexes: {index_names}")
            return False
            
    except Exception as e:
        print(f"❌ Pinecone connection failed: {e}")
        return False

if __name__ == "__main__":
    success = test_pinecone_connection()
    if success:
        print("\n🎉 Pinecone connection successful!")
    else:
        print("\n💥 Pinecone connection failed!")
        sys.exit(1)
