"""
Script to recreate Pinecone index with correct dimensions.
"""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

def recreate_pinecone_index():
    """Recreate Pinecone index with 1536 dimensions."""
    print("=== RECREATING PINECONE INDEX ===")
    print()
    
    api_key = os.getenv('PINECONE_API_KEY')
    index_name = os.getenv('PINECONE_INDEX_NAME', 'gloria-memories')
    
    if not api_key:
        print("❌ PINECONE_API_KEY not found in environment")
        return False
    
    try:
        from pinecone import Pinecone
        pc = Pinecone(api_key=api_key)
        
        print(f"Current index: {index_name}")
        print("Target dimensions: 1536 (for text-embedding-3-small)")
        print()
        
        # Check if index exists
        indexes = pc.list_indexes()
        index_names = [idx.name for idx in indexes]
        
        if index_name in index_names:
            print(f"⚠️  Index '{index_name}' exists with wrong dimensions")
            print("🗑️  Deleting existing index...")
            pc.delete_index(index_name)
            print("✅ Index deleted")
        
        print("🆕 Creating new index with 1536 dimensions...")
        pc.create_index(
            name=index_name,
            dimension=1536,  # Correct dimensions for text-embedding-3-small
            metric="cosine"
        )
        
        print("✅ Index created successfully!")
        print()
        print("=== NEXT STEPS ===")
        print("1. Update your .env file:")
        print("   EMBEDDING_MODEL=text-embedding-3-small")
        print("   EMBEDDING_DIMENSIONS=1536")
        print("2. Restart Gloria")
        print("3. Test seeding")
        
        return True
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    print("⚠️  WARNING: This will DELETE your existing Pinecone index!")
    print("All data in the current index will be lost.")
    print()
    
    response = input("Do you want to continue? (yes/no): ").lower().strip()
    
    if response in ['yes', 'y']:
        recreate_pinecone_index()
    else:
        print("Operation cancelled.")
