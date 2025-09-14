"""
Test script to verify .env file is being loaded correctly.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

print("=== .ENV FILE VERIFICATION ===")
print()

# Check current directory
current_dir = Path.cwd()
print(f"Current directory: {current_dir}")
print(f"Expected .env location: {current_dir / '.env'}")
print()

# Check if .env file exists
env_file = current_dir / '.env'
if env_file.exists():
    print("✅ .env file found!")
    print(f"   Location: {env_file}")
    print(f"   Size: {env_file.stat().st_size} bytes")
else:
    print("❌ .env file NOT found!")
    print("   Looking for: .env")
    print("   Current directory: " + str(current_dir))
    exit(1)

print()

# Load .env file
print("Loading .env file...")
load_dotenv()

print()
print("=== ENVIRONMENT VARIABLES ===")

# Check key variables
key_vars = [
    'OPENAI_API_KEY',
    'PINECONE_API_KEY', 
    'VECTOR_DB_TYPE',
    'EMBEDDING_MODEL',
    'EMBEDDING_DIMENSIONS',
    'MEMO_API_KEY'
]

for var in key_vars:
    value = os.getenv(var)
    if value:
        # Mask sensitive keys
        if 'API_KEY' in var:
            masked_value = value[:8] + '...' + value[-4:] if len(value) > 12 else '***'
            print(f"✅ {var}: {masked_value}")
        else:
            print(f"✅ {var}: {value}")
    else:
        print(f"❌ {var}: Not set")

print()
print("=== RECOMMENDATIONS ===")

# Check for missing embedding config
if not os.getenv('EMBEDDING_MODEL'):
    print("⚠️  EMBEDDING_MODEL not set - add to .env:")
    print("   EMBEDDING_MODEL=text-embedding-ada-002")

if not os.getenv('EMBEDDING_DIMENSIONS'):
    print("⚠️  EMBEDDING_DIMENSIONS not set - add to .env:")
    print("   EMBEDDING_DIMENSIONS=512")

if os.getenv('EMBEDDING_MODEL') and os.getenv('EMBEDDING_DIMENSIONS'):
    print("✅ Embedding configuration looks good!")

print()
print("=== NEXT STEPS ===")
print("1. If any variables are missing, add them to your .env file")
print("2. Restart Gloria to load the new environment variables")
print("3. Run: scripts\\quick_start.bat")
