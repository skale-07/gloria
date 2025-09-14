"""
Check what dimensions your embedding model actually produces.
"""
import os
import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

def check_embedding_dimensions():
    """Check actual embedding dimensions."""
    print("=== EMBEDDING DIMENSION CHECK ===")
    
    if not os.getenv('OPENAI_API_KEY'):
        print("ERROR: OPENAI_API_KEY is required")
        return
    
    try:
        from backend.openai_client import embed
        
        # Test with a simple text
        test_text = "This is a test sentence for embedding."
        print(f"Testing with text: '{test_text}'")
        
        embeddings = embed([test_text])
        if embeddings:
            actual_dimensions = len(embeddings[0])
            print(f"Actual embedding dimensions: {actual_dimensions}")
            
            if actual_dimensions == 1536:
                print("Using text-embedding-3-small (1536 dimensions)")
            elif actual_dimensions == 512:
                print("Using text-embedding-ada-002 (512 dimensions)")
            elif actual_dimensions == 1536:
                print("Using text-embedding-3-small (1536 dimensions)")
            else:
                print(f"Unknown embedding model ({actual_dimensions} dimensions)")
            
            print(f"\nYour Pinecone index: 512 dimensions")
            print(f"Your embedding model: {actual_dimensions} dimensions")
            
            if actual_dimensions != 512:
                print("\nDIMENSION MISMATCH!")
                print("Solutions:")
                print("1. Update Pinecone index to match embedding model:")
                print(f"   pc.delete_index('gloria-memories')")
                print(f"   pc.create_index(name='gloria-memories', dimension={actual_dimensions}, metric='cosine')")
                print("2. Or use FAISS (automatically handles dimensions)")
        else:
            print("ERROR: Failed to generate embeddings")
            
    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    check_embedding_dimensions()
