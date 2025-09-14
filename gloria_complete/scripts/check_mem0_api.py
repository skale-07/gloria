"""
Help with Mem0 API key issues.
"""
import os
from dotenv import load_dotenv

load_dotenv()

def check_mem0_api_key():
    """Check Mem0 API key status and provide guidance."""
    print("🧠 MEM0 API KEY CHECK")
    print("=" * 40)
    print()
    
    api_key = os.getenv('MEMO_API_KEY')
    
    if not api_key:
        print("❌ MEMO_API_KEY not found in .env file")
        print()
        print("📝 To get a Mem0 API key:")
        print("1. Go to: https://mem0.ai/")
        print("2. Sign up for an account")
        print("3. Get your API key from the dashboard")
        print("4. Add to your .env file:")
        print("   MEMO_API_KEY=your_api_key_here")
        return False
    
    print(f"✅ MEMO_API_KEY found: {api_key[:8]}...{api_key[-4:]}")
    print()
    
    # Test the API key
    try:
        import requests
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        print("🔍 Testing API key...")
        response = requests.get(
            "https://api.mem0.ai/v1/memories",
            headers=headers,
            timeout=10
        )
        
        if response.status_code == 200:
            print("✅ API key is valid and working!")
            memories = response.json()
            print(f"📊 Found {len(memories.get('results', []))} existing memories")
            return True
        elif response.status_code == 401:
            print("❌ API key is invalid or expired")
            print()
            print("🔧 Solutions:")
            print("1. Check if the API key is correct")
            print("2. Generate a new API key from Mem0 dashboard")
            print("3. Update your .env file with the new key")
            return False
        else:
            print(f"⚠️  Unexpected response: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Error testing API key: {e}")
        return False

def show_alternative_options():
    """Show alternative options if Mem0 is not working."""
    print("\n" + "=" * 40)
    print("🔄 ALTERNATIVE OPTIONS")
    print("=" * 40)
    print()
    print("If Mem0 is not working, you can:")
    print()
    print("1. 🚀 Skip Mem0 for now:")
    print("   - Use only Pinecone for vector storage")
    print("   - Mem0 features will be disabled")
    print("   - Gloria will still work for basic functionality")
    print()
    print("2. 🔧 Fix Mem0 later:")
    print("   - Get a new API key from mem0.ai")
    print("   - Update your .env file")
    print("   - Restart Gloria")
    print()
    print("3. 🧪 Test without Mem0:")
    print("   - Run: scripts\\debug_pinecone.bat")
    print("   - This tests only Pinecone (which is working!)")

if __name__ == "__main__":
    print("🔍 MEM0 API KEY DIAGNOSTIC")
    print("=" * 50)
    print()
    
    success = check_mem0_api_key()
    
    if not success:
        show_alternative_options()
    
    print("\n" + "=" * 50)
    print("✅ Diagnostic complete!")
