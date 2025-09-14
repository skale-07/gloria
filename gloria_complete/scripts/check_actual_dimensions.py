"""
Check actual dimensions of OpenAI embedding models.
"""
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

def check_embedding_dimensions():
    """Check the actual dimensions produced by different embedding models."""
    client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
    
    test_text = "This is a test sentence for checking embedding dimensions."
    
    models_to_test = [
        "text-embedding-3-small",
        "text-embedding-ada-002", 
        "text-embedding-3-large"
    ]
    
    print("=== EMBEDDING MODEL DIMENSIONS ===")
    print()
    
    for model in models_to_test:
        try:
            response = client.embeddings.create(
                model=model,
                input=test_text
            )
            
            dimensions = len(response.data[0].embedding)
            print(f"✅ {model}: {dimensions} dimensions")
            
        except Exception as e:
            print(f"❌ {model}: Error - {e}")
    
    print()
    print("=== RECOMMENDATIONS ===")
    print("For Pinecone index with 512 dimensions:")
    print("✅ Use: text-embedding-ada-002 (1536 dims) - but this won't work!")
    print("❌ Problem: No OpenAI model produces exactly 512 dimensions")
    print()
    print("SOLUTIONS:")
    print("1. Recreate Pinecone index with 1536 dimensions")
    print("2. Use FAISS instead (handles any dimensions)")
    print("3. Truncate embeddings to 512 dimensions (not recommended)")

if __name__ == "__main__":
    check_embedding_dimensions()
