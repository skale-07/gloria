"""
Fix the embedding model mismatch for your Pinecone setup.
Your Pinecone index: 512 dimensions
Your embedding model: text-embedding-3-small (1536 dimensions)
"""
import os
import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

def fix_embedding_mismatch():
    """Fix the embedding model mismatch."""
    print("=== EMBEDDING MODEL MISMATCH FIX ===")
    print()
    print("Your Pinecone Index:")
    print("  Dimensions: 512")
    print("  Metric: cosine")
    print("  Host: https://gloria-memories-jsmj8el.svc.aped-4627-b74a.pinecone.io")
    print()
    print("Your Embedding Model:")
    print("  Model: text-embedding-3-small")
    print("  Dimensions: 1536")
    print()
    print("PROBLEM: Dimension mismatch (512 vs 1536)")
    print()
    
    if not os.getenv('OPENAI_API_KEY'):
        print("ERROR: OPENAI_API_KEY is required")
        return
    
    if not os.getenv('PINECONE_API_KEY'):
        print("ERROR: PINECONE_API_KEY is required")
        return
    
    print("SOLUTIONS:")
    print()
    print("Option 1: Use text-embedding-ada-002 (512 dimensions)")
    print("  - This matches your Pinecone index")
    print("  - Update your .env file:")
    print("    EMBEDDING_MODEL=text-embedding-ada-002")
    print()
    print("Option 2: Recreate Pinecone index with 1536 dimensions")
    print("  - Keep text-embedding-3-small")
    print("  - Delete and recreate Pinecone index")
    print()
    
    # Test both models
    try:
        from backend.openai_client import embed
        
        print("Testing both embedding models...")
        
        # Test text-embedding-ada-002
        print("\n1. Testing text-embedding-ada-002:")
        os.environ['EMBEDDING_MODEL'] = 'text-embedding-ada-002'
        embeddings_ada = embed(["test sentence"])
        if embeddings_ada:
            ada_dims = len(embeddings_ada[0])
            print(f"   Dimensions: {ada_dims}")
            if ada_dims == 512:
                print("   ✅ MATCHES your Pinecone index!")
            else:
                print("   ❌ Does not match Pinecone index")
        
        # Test text-embedding-3-small
        print("\n2. Testing text-embedding-3-small:")
        os.environ['EMBEDDING_MODEL'] = 'text-embedding-3-small'
        embeddings_small = embed(["test sentence"])
        if embeddings_small:
            small_dims = len(embeddings_small[0])
            print(f"   Dimensions: {small_dims}")
            if small_dims == 1536:
                print("   ❌ Does not match Pinecone index (1536 vs 512)")
            else:
                print("   ❌ Unexpected dimensions")
        
        print("\nRECOMMENDATION:")
        print("Use text-embedding-ada-002 with your current Pinecone index")
        print("Add to your .env file:")
        print("EMBEDDING_MODEL=text-embedding-ada-002")
        
    except Exception as e:
        print(f"ERROR testing embeddings: {e}")

if __name__ == "__main__":
    fix_embedding_mismatch()
