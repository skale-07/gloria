"""
Script to fix Pinecone index dimension mismatch.
Run this if you want to use Pinecone instead of FAISS.
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "gloria-memories")

if not PINECONE_API_KEY:
    print("❌ PINECONE_API_KEY not found in environment")
    exit(1)

try:
    from pinecone import Pinecone
    pc = Pinecone(api_key=PINECONE_API_KEY)
    
    print(f"🔍 Checking Pinecone index: {PINECONE_INDEX_NAME}")
    
    # List all indexes
    indexes = pc.list_indexes()
    index_names = [idx.name for idx in indexes]
    
    if PINECONE_INDEX_NAME in index_names:
        print(f"⚠️  Found existing index: {PINECONE_INDEX_NAME}")
        
        # Get index info
        index_info = pc.describe_index(PINECONE_INDEX_NAME)
        current_dimensions = index_info.dimension
        
        print(f"📊 Current dimensions: {current_dimensions}")
        print(f"🎯 Required dimensions: 1536")
        
        if current_dimensions != 1536:
            print(f"❌ Dimension mismatch! Current: {current_dimensions}, Required: 1536")
            print("\n🔧 To fix this, you have two options:")
            print("1. Delete and recreate the index (RECOMMENDED)")
            print("2. Use FAISS instead (FASTER)")
            print("\nTo delete and recreate:")
            print(f"   pc.delete_index('{PINECONE_INDEX_NAME}')")
            print(f"   pc.create_index(name='{PINECONE_INDEX_NAME}', dimension=1536, metric='cosine')")
        else:
            print("✅ Dimensions are correct!")
    else:
        print(f"✅ Index {PINECONE_INDEX_NAME} not found - will be created with correct dimensions")
        
except ImportError:
    print("❌ pinecone-client not installed. Install with: pip install pinecone-client")
except Exception as e:
    print(f"❌ Error: {e}")

print("\n💡 RECOMMENDATION: Use FAISS for faster local development")
print("   Set VECTOR_DB_TYPE=faiss in your environment")
