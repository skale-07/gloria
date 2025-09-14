"""
OpenAI client adapter for Gloria.
"""
import time
import logging
from typing import List, Dict, Any, Optional
import openai
from .config import OPENAI_API_KEY, CHAT_MODEL, EMBEDDING_MODEL, BATCH_SIZE

logger = logging.getLogger(__name__)

class OpenAIError(Exception):
    """Custom exception for OpenAI errors."""
    pass

def _retry_with_backoff(func, max_retries=3, base_delay=1):
    """Retry function with exponential backoff."""
    for attempt in range(max_retries):
        try:
            return func()
        except Exception as e:
            if attempt == max_retries - 1:
                raise OpenAIError(f"Failed after {max_retries} attempts: {e}")
            
            delay = base_delay * (2 ** attempt)
            logger.warning(f"Attempt {attempt + 1} failed: {e}. Retrying in {delay}s...")
            time.sleep(delay)

def chat(messages: List[Dict[str, str]], model: Optional[str] = None) -> str:
    """
    Send chat messages to OpenAI and return response.
    
    Args:
        messages: List of message dicts with 'role' and 'content'
        model: Model to use (defaults to CHAT_MODEL)
    
    Returns:
        Response text from the model
    """
    if not OPENAI_API_KEY:
        raise OpenAIError("OPENAI_API_KEY not configured")
    
    model = model or CHAT_MODEL
    
    def _call():
        client = openai.OpenAI(api_key=OPENAI_API_KEY)
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.2,
            max_tokens=2000
        )
        return response.choices[0].message.content
    
    return _retry_with_backoff(_call)

def embed(texts: List[str], model: Optional[str] = None) -> List[List[float]]:
    """
    Generate embeddings for texts.
    
    Args:
        texts: List of texts to embed
        model: Model to use (defaults to EMBEDDING_MODEL)
    
    Returns:
        List of embedding vectors
    """
    if not OPENAI_API_KEY:
        raise OpenAIError("OPENAI_API_KEY not configured")
    
    model = model or EMBEDDING_MODEL
    embeddings = []
    
    # Process in batches
    for i in range(0, len(texts), BATCH_SIZE):
        batch = texts[i:i + BATCH_SIZE]
        
        def _call():
            client = openai.OpenAI(api_key=OPENAI_API_KEY)
            response = client.embeddings.create(
                model=model,
                input=batch
            )
            return [data.embedding for data in response.data]
        
        batch_embeddings = _retry_with_backoff(_call)
        embeddings.extend(batch_embeddings)
    
    return embeddings

def generate_text(prompt: str, model: Optional[str] = None, **kwargs) -> str:
    """
    Generate text from a prompt.
    
    Args:
        prompt: Text prompt
        model: Model to use (defaults to CHAT_MODEL)
        **kwargs: Additional parameters for generation
    
    Returns:
        Generated text
    """
    messages = [{"role": "user", "content": prompt}]
    return chat(messages, model)
