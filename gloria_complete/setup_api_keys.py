#!/usr/bin/env python3
"""
Setup script for Gloria API keys
This script helps you configure the required API keys for Gloria to work properly
"""

import os
import sys

def create_env_file():
    """Create a .env file with placeholder values"""
    env_content = """# Gloria Backend Environment Configuration
# Fill in your actual API keys below

# OpenAI Configuration (REQUIRED)
OPENAI_API_KEY=your_openai_api_key_here
CHAT_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small

# Pinecone Configuration (REQUIRED for vector search)
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_INDEX_NAME=gloria-memories
PINECONE_DIMENSIONS=1536

# Neo4j Configuration (REQUIRED for graph features)
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_neo4j_password_here
NEO4J_DATABASE=neo4j

# Mem0 Configuration (REQUIRED for memory storage)
MEMO_API_KEY=your_mem0_api_key_here

# Optional Configuration
VECTOR_DB_TYPE=pinecone
PINECONE_ENVIRONMENT=us-east1-gcp
EMBEDDING_DIMENSIONS=1536
MOCK_EXTERNAL_APIS=False

# Development Settings
FLASK_ENV=development
FLASK_DEBUG=True
"""
    
    env_path = os.path.join('backend', '.env')
    
    if os.path.exists(env_path):
        print(f"⚠️  .env file already exists at {env_path}")
        response = input("Do you want to overwrite it? (y/N): ")
        if response.lower() != 'y':
            print("Keeping existing .env file")
            return
    
    try:
        with open(env_path, 'w') as f:
            f.write(env_content)
        print(f"✅ Created .env file at {env_path}")
        print("\n📝 Next steps:")
        print("1. Edit the .env file and replace the placeholder values with your actual API keys")
        print("2. Restart the backend server")
        print("3. The APIs should now be working!")
    except Exception as e:
        print(f"❌ Failed to create .env file: {e}")

def check_api_keys():
    """Check if API keys are configured"""
    print("\n🔍 Checking API Key Configuration")
    print("=" * 50)
    
    # Load environment variables
    from dotenv import load_dotenv
    load_dotenv(os.path.join('backend', '.env'))
    
    required_keys = {
        'OPENAI_API_KEY': 'OpenAI API key for LLM calls',
        'PINECONE_API_KEY': 'Pinecone API key for vector search',
        'MEMO_API_KEY': 'Mem0 API key for memory storage',
        'NEO4J_PASSWORD': 'Neo4j password for graph database'
    }
    
    missing_keys = []
    configured_keys = []
    
    for key, description in required_keys.items():
        value = os.getenv(key)
        if value and value != f'your_{key.lower()}_here':
            configured_keys.append(f"✅ {key}: {description}")
        else:
            missing_keys.append(f"❌ {key}: {description}")
    
    if configured_keys:
        print("Configured API Keys:")
        for key in configured_keys:
            print(f"  {key}")
    
    if missing_keys:
        print("\nMissing API Keys:")
        for key in missing_keys:
            print(f"  {key}")
        
        print("\n🚨 These APIs are not working because the keys are missing!")
        print("\nTo fix this:")
        print("1. Get API keys from the respective services")
        print("2. Edit backend/.env file")
        print("3. Replace placeholder values with real keys")
        print("4. Restart the backend server")
        
        return False
    else:
        print("\n🎉 All required API keys are configured!")
        return True

def show_api_setup_instructions():
    """Show instructions for getting API keys"""
    print("\n📚 API Key Setup Instructions")
    print("=" * 50)
    
    print("\n1. OpenAI API Key:")
    print("   - Go to https://platform.openai.com/api-keys")
    print("   - Create a new API key")
    print("   - Add it to OPENAI_API_KEY in .env")
    
    print("\n2. Pinecone API Key:")
    print("   - Go to https://app.pinecone.io/")
    print("   - Sign up/login and create a project")
    print("   - Get your API key from the dashboard")
    print("   - Add it to PINECONE_API_KEY in .env")
    
    print("\n3. Mem0 API Key:")
    print("   - Go to https://mem0.ai/")
    print("   - Sign up and get your API key")
    print("   - Add it to MEMO_API_KEY in .env")
    
    print("\n4. Neo4j Database:")
    print("   - Install Neo4j locally or use Neo4j AuraDB")
    print("   - Default local setup: bolt://localhost:7687")
    print("   - Username: neo4j, Password: your_neo4j_password_here")
    print("   - Update NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD in .env")

def main():
    """Main setup function"""
    print("🔧 Gloria API Setup Helper")
    print("=" * 50)
    
    # Check if we're in the right directory
    if not os.path.exists('backend'):
        print("❌ Please run this script from the gloria_complete directory")
        sys.exit(1)
    
    print("This script will help you set up the API keys needed for Gloria to work.")
    print("Without these keys, the AI features, memory storage, and vector search won't work.")
    
    # Create .env file
    create_env_file()
    
    # Check current configuration
    check_api_keys()
    
    # Show setup instructions
    show_api_setup_instructions()
    
    print("\n🎯 Summary:")
    print("The reason your APIs aren't being called is because the API keys are missing.")
    print("Once you add the real API keys to backend/.env, restart the server and everything should work!")

if __name__ == "__main__":
    main()
