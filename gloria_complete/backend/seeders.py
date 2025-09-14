"""
Seeding module for Gloria (Mem0 and vector stores).
"""
import json
import logging
import tiktoken
import time
from typing import List, Dict, Any, Optional
from pathlib import Path
from .config import TEST_DATA_DIR, CHUNK_SIZE, CHUNK_OVERLAP, MEMO_API_KEY
from .vector_store import get_vector_store
from .openai_client import embed

# Set up detailed logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def log_timing(func_name: str, start_time: float, end_time: float = None):
    """Log timing information for debugging."""
    if end_time is None:
        end_time = time.time()
    duration = end_time - start_time
    logger.info(f"TIMING: {func_name} took {duration:.2f} seconds")
    return end_time

def load_jsonl(file_path: str) -> List[Dict[str, Any]]:
    """Load data from JSONL file with detailed logging."""
    start_time = time.time()
    logger.info(f"📂 Loading JSONL file: {file_path}")
    
    data = []
    line_count = 0
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            for line in f:
                line_count += 1
                if line.strip():
                    data.append(json.loads(line))
        
        logger.info(f"✅ Loaded {len(data)} memories from {line_count} lines")
        log_timing("load_jsonl", start_time)
        return data
    except Exception as e:
        logger.error(f"❌ Failed to load JSONL file: {e}")
        raise

def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[str]:
    """Chunk text into overlapping segments."""
    # Use tiktoken for accurate token counting
    encoding = tiktoken.get_encoding("cl100k_base")
    tokens = encoding.encode(text)
    
    chunks = []
    start = 0
    
    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        chunk_tokens = tokens[start:end]
        chunk_text = encoding.decode(chunk_tokens)
        chunks.append(chunk_text)
        
        if end == len(tokens):
            break
        
        start = end - overlap
    
    return chunks

def seed_mem0(memories_file: str, user_id_prefix: str = "test") -> int:
    """Seed Mem0 with memories from JSONL file - DEBUGGED VERSION."""
    start_time = time.time()
    logger.info(f"🚀 Starting Mem0 seeding from: {memories_file}")
    
    if not MEMO_API_KEY:
        logger.warning("⚠️  MEMO_API_KEY not configured. Skipping Mem0 seeding.")
        return 0
    
    try:
        logger.info("🔌 Initializing Mem0 client...")
        init_start = time.time()
        from mem0 import MemoryClient
        mem0_client = MemoryClient(api_key=MEMO_API_KEY)
        log_timing("Mem0 client initialization", init_start)
    except ImportError:
        logger.warning("⚠️  mem0 not installed. Skipping Mem0 seeding.")
        return 0
    except Exception as e:
        logger.error(f"❌ Failed to initialize Mem0 client: {e}")
        return 0
    
    logger.info("📂 Loading memories...")
    load_start = time.time()
    memories = load_jsonl(memories_file)
    log_timing("Memory loading", load_start)
    
    count = 0
    failed_count = 0
    
    # OPTIMIZATION: Process in smaller batches to avoid API limits
    batch_size = 20  # Smaller batches for Mem0 API
    total_memories = len(memories)
    
    logger.info(f"📊 Processing {total_memories} memories for Mem0 in batches of {batch_size}")
    
    for batch_start in range(0, total_memories, batch_size):
        batch_start_time = time.time()
        batch_end = min(batch_start + batch_size, total_memories)
        batch_memories = memories[batch_start:batch_end]
        batch_num = batch_start//batch_size + 1
        
        logger.info(f"🔄 Processing Mem0 batch {batch_num}: memories {batch_start+1}-{batch_end}")
        
        for i, memory in enumerate(batch_memories):
            memory_start = time.time()
            try:
                user_id = f"{user_id_prefix}_{memory['patient_id']}"
                
                logger.debug(f"📝 Adding memory {memory['id']} to Mem0 for user {user_id}")
                
                # Add memory to Mem0
                response = mem0_client.add(
                    messages=[{"role": "user", "content": memory['text']}],
                    user_id=user_id,
                    metadata={
                        "memory_id": memory['id'],
                        "patient_id": memory['patient_id'],
                        "emotion": memory['emotion'],
                        "themes": memory['themes'],
                        "people": memory['people'],
                        "places": memory['places'],
                        "created_at": memory['created_at']
                    },
                    output_format="v1.1"
                )
                
                count += 1
                memory_duration = time.time() - memory_start
                logger.debug(f"✅ Added memory {memory['id']} in {memory_duration:.2f}s")
                
            except Exception as e:
                failed_count += 1
                memory_duration = time.time() - memory_start
                logger.error(f"❌ Failed to add memory {memory['id']} after {memory_duration:.2f}s: {e}")
        
        batch_duration = time.time() - batch_start_time
        logger.info(f"✅ Completed Mem0 batch {batch_num} in {batch_duration:.2f}s ({count} successful, {failed_count} failed)")
    
    total_duration = time.time() - start_time
    logger.info(f"🎉 Mem0 seeding completed: {count} memories in {total_duration:.2f}s")
    return count

def seed_vector_store(memories_file: str, vector_store_type: str = "faiss") -> int:
    """Seed vector store with memories from JSONL file - DEBUGGED VERSION."""
    start_time = time.time()
    logger.info(f"🚀 Starting vector store seeding from: {memories_file}")
    
    logger.info("🔌 Initializing vector store...")
    init_start = time.time()
    vector_store = get_vector_store()
    log_timing("Vector store initialization", init_start)
    
    if not vector_store:
        logger.warning("⚠️  No vector store configured. Skipping vector seeding.")
        return 0
    
    logger.info(f"✅ Vector store type: {type(vector_store).__name__}")
    
    logger.info("📂 Loading memories...")
    load_start = time.time()
    memories = load_jsonl(memories_file)
    log_timing("Memory loading", load_start)
    
    count = 0
    failed_count = 0
    
    # OPTIMIZATION 1: Process in batches for better performance
    batch_size = 100  # Process 100 memories at a time for maximum speed
    total_memories = len(memories)
    
    logger.info(f"📊 Processing {total_memories} memories in batches of {batch_size}")
    
    for batch_start in range(0, total_memories, batch_size):
        batch_start_time = time.time()
        batch_end = min(batch_start + batch_size, total_memories)
        batch_memories = memories[batch_start:batch_end]
        batch_num = batch_start//batch_size + 1
        
        logger.info(f"🔄 Processing vector batch {batch_num}: memories {batch_start+1}-{batch_end}")
        
        # Collect all chunks from this batch
        chunk_start = time.time()
        all_chunks = []
        chunk_metadata = []
        
        for memory in batch_memories:
            try:
                # ULTRA OPTIMIZATION: Skip chunking for very short memories
                if len(memory['text']) < 200:  # Skip chunking for short memories
                    chunks = [memory['text']]
                    logger.debug(f"📝 Skipped chunking for short memory {memory['id']} ({len(memory['text'])} chars)")
                else:
                    # Chunk the memory text
                    chunks = chunk_text(memory['text'])
                    logger.debug(f"✂️  Chunked memory {memory['id']} into {len(chunks)} pieces")
                
                for i, chunk in enumerate(chunks):
                    all_chunks.append(chunk)
                    chunk_metadata.append({
                        "memory_id": memory['id'],
                        "patient_id": memory['patient_id'],
                        "chunk_index": i,
                        "emotion": memory['emotion'],
                        "themes": memory['themes'],
                        "people": memory['people'],
                        "places": memory['places'],
                        "created_at": memory['created_at'],
                        "text": chunk
                    })
                    
            except Exception as e:
                failed_count += 1
                logger.error(f"❌ Failed to chunk memory {memory['id']}: {e}")
                continue
        
        chunk_duration = time.time() - chunk_start
        logger.info(f"✂️  Chunking completed: {len(all_chunks)} chunks in {chunk_duration:.2f}s")
        
        if not all_chunks:
            logger.warning("⚠️  No chunks to process in this batch")
            continue
            
        # OPTIMIZATION 2: Batch embedding generation
        try:
            logger.info(f"🧠 Generating embeddings for {len(all_chunks)} chunks...")
            embed_start = time.time()
            embeddings = embed(all_chunks)  # Batch embed all chunks at once
            embed_duration = time.time() - embed_start
            log_timing(f"Embedding generation ({len(all_chunks)} chunks)", embed_start)
            
            if not embeddings:
                logger.warning("⚠️  No embeddings generated for this batch")
                continue
            
            logger.info(f"✅ Generated {len(embeddings)} embeddings")
            
            # OPTIMIZATION 3: Batch upsert to vector store
            upsert_start = time.time()
            items = []
            for i, (chunk, metadata, vector) in enumerate(zip(all_chunks, chunk_metadata, embeddings)):
                item = {
                    "id": f"{metadata['memory_id']}_chunk_{metadata['chunk_index']}",
                    "vector": vector,
                    "metadata": metadata
                }
                items.append(item)
            
            logger.info(f"📦 Prepared {len(items)} items for upsert")
            
            # Group items by patient_id for namespace organization
            items_by_namespace = {}
            for item in items:
                namespace = item['metadata']['patient_id']
                if namespace not in items_by_namespace:
                    items_by_namespace[namespace] = []
                items_by_namespace[namespace].append(item)
            
            logger.info(f"🏷️  Grouped items into {len(items_by_namespace)} namespaces")
            
            # Upsert each namespace batch
            for namespace, namespace_items in items_by_namespace.items():
                try:
                    logger.debug(f"⬆️  Upserting {len(namespace_items)} items to namespace '{namespace}'")
                    vector_store.upsert(namespace_items, namespace=namespace)
                    count += len(namespace_items)
                    logger.debug(f"✅ Successfully upserted {len(namespace_items)} items to '{namespace}'")
                except Exception as upsert_error:
                    failed_count += len(namespace_items)
                    logger.error(f"❌ Failed to upsert {len(namespace_items)} items for namespace '{namespace}': {upsert_error}")
                    continue
            
            upsert_duration = time.time() - upsert_start
            log_timing(f"Vector store upsert ({len(items)} items)", upsert_start)
                    
        except Exception as embed_error:
            failed_count += len(all_chunks)
            logger.error(f"❌ Failed to generate embeddings for batch: {embed_error}")
            continue
        
        batch_duration = time.time() - batch_start_time
        logger.info(f"✅ Completed vector batch {batch_num} in {batch_duration:.2f}s ({count} successful, {failed_count} failed)")
    
    total_duration = time.time() - start_time
    logger.info(f"🎉 Vector store seeding completed: {count} chunks in {total_duration:.2f}s")
    return count

def seed_all(memories_file: str, vector: bool = True, mem0: bool = True) -> Dict[str, int]:
    """Seed both Mem0 and vector store with comprehensive debugging."""
    start_time = time.time()
    logger.info(f"🚀 Starting complete seeding process")
    logger.info(f"📁 Source file: {memories_file}")
    logger.info(f"🔧 Vector seeding: {'✅ Enabled' if vector else '❌ Disabled'}")
    logger.info(f"🔧 Mem0 seeding: {'✅ Enabled' if mem0 else '❌ Disabled'}")
    
    results = {}
    
    if mem0:
        logger.info("=" * 60)
        logger.info("🧠 STARTING MEM0 SEEDING")
        logger.info("=" * 60)
        mem0_start = time.time()
        results['mem0'] = seed_mem0(memories_file)
        mem0_duration = time.time() - mem0_start
        logger.info(f"🎉 Mem0 seeding completed in {mem0_duration:.2f}s")
    else:
        logger.info("⏭️  Skipping Mem0 seeding")
    
    if vector:
        logger.info("=" * 60)
        logger.info("🗃️  STARTING VECTOR STORE SEEDING")
        logger.info("=" * 60)
        vector_start = time.time()
        results['vector'] = seed_vector_store(memories_file)
        vector_duration = time.time() - vector_start
        logger.info(f"🎉 Vector store seeding completed in {vector_duration:.2f}s")
    else:
        logger.info("⏭️  Skipping vector store seeding")
    
    total_duration = time.time() - start_time
    logger.info("=" * 60)
    logger.info("🎊 SEEDING PROCESS COMPLETED")
    logger.info("=" * 60)
    logger.info(f"⏱️  Total time: {total_duration:.2f}s")
    logger.info(f"📊 Results: {results}")
    
    return results

def main():
    """CLI for seeding operations."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Seed Gloria data stores')
    parser.add_argument('--source', required=True, help='Source memories JSONL file')
    parser.add_argument('--vector', action='store_true', help='Seed vector store')
    parser.add_argument('--mem0', action='store_true', help='Seed Mem0')
    parser.add_argument('--user-id-prefix', default='test', help='User ID prefix for Mem0')
    
    args = parser.parse_args()
    
    if not args.vector and not args.mem0:
        parser.error("Must specify at least one of --vector or --mem0")
    
    # Check if source file exists
    if not Path(args.source).exists():
        logger.error(f"Source file not found: {args.source}")
        return
    
    # Seed stores
    results = seed_all(args.source, vector=args.vector, mem0=args.mem0)
    
    print("Seeding completed:")
    for store, count in results.items():
        print(f"  {store}: {count} items")

if __name__ == "__main__":
    main()
