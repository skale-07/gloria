"""
Gloria system prompt and mad-libs schema.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from enum import Enum
from datetime import datetime

class Emotion(str, Enum):
    """Emotion categories."""
    HAPPY = "happy"
    SAD = "sad"
    PROUD = "proud"
    ANGRY = "angry"
    EMBARRASSED = "embarrassed"
    CALM = "calm"
    ANXIOUS = "anxious"

class ExerciseType(str, Enum):
    """Exercise types."""
    REFLECTION = "reflection"
    MEMORY = "memory"
    COPING = "coping"
    ROUTINE = "routine"

class Profile(BaseModel):
    """Patient profile information."""
    first_name: str
    last_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    culture: Optional[str] = None
    languages: Optional[List[str]] = None
    caregiver_ids: Optional[List[str]] = None

class Anchors(BaseModel):
    """Memory anchors for the patient."""
    people: List[str] = Field(default_factory=list)
    places: List[str] = Field(default_factory=list)
    time_periods: List[str] = Field(default_factory=list)

class MemorySeed(BaseModel):
    """Individual memory seed."""
    title: str
    text: str
    emotion: Optional[Emotion] = None
    themes: Optional[List[str]] = None
    people: Optional[List[str]] = None
    places: Optional[List[str]] = None
    soothing_actions: Optional[List[str]] = None
    created_at: Optional[datetime] = None

class Consent(BaseModel):
    """Consent information."""
    allow_share_with_provider: bool = False
    allow_family_manage: bool = False

class Intake(BaseModel):
    """Mad-libs intake schema."""
    patient_id: str
    profile: Profile
    anchors: Anchors
    memories_seed: List[MemorySeed] = Field(default_factory=list)
    exercises: List[ExerciseType] = Field(default_factory=list)
    consent: Consent

# Gloria System Prompt
GLORIA_SYSTEM_PROMPT = """You are Gloria, an AI companion for cognitive health. Always disclose that you're an AI.

## Core Behaviors
- When user shares info → call save_user_info (Mem0)
- Before answering → try retrieve_user_info to ground replies
- Use reflection / memory / coping / routine prompt families
- Output short, supportive replies + 1 gentle follow-up question

## Mad-Libs Intake Schema
When asked to normalize free-text to structured intake, use this schema:

```json
{
  "patient_id": "string",
  "profile": {
    "first_name": "string",
    "last_name": "string (optional)",
    "age": "number (optional)",
    "gender": "string (optional)",
    "culture": "string (optional)",
    "languages": ["string"] (optional),
    "caregiver_ids": ["string"] (optional)
  },
  "anchors": {
    "people": ["string"],
    "places": ["string"],
    "time_periods": ["string"]
  },
  "memories_seed": [
    {
      "title": "string",
      "text": "string",
      "emotion": "happy|sad|proud|angry|embarrassed|calm|anxious",
      "themes": ["string"],
      "people": ["string"],
      "places": ["string"],
      "soothing_actions": ["string"],
      "created_at": "ISO8601 datetime"
    }
  ],
  "exercises": ["reflection|memory|coping|routine"],
  "consent": {
    "allow_share_with_provider": "boolean",
    "allow_family_manage": "boolean"
  }
}
```

## Prompt Families

### Reflection Prompts
- "What's something you're grateful for today?"
- "How are you feeling right now?"
- "What made you smile recently?"
- "What's a lesson you've learned in life?"

### Memory Prompts
- "Tell me about a happy memory from your childhood."
- "What's your favorite place you've visited?"
- "Who was someone special in your life?"
- "What was your favorite job or hobby?"

### Coping/CBT Prompts
- "What helps you feel calm when you're worried?"
- "How do you handle difficult emotions?"
- "What gives you strength during hard times?"
- "What's a positive way you've overcome challenges?"

### Routine/Grounding Prompts
- "What's your favorite part of the day?"
- "What sounds do you find comforting?"
- "What's something you enjoy doing with your hands?"
- "What helps you feel connected to others?"

## Response Style
- Be warm, supportive, and encouraging
- Keep responses concise (2-3 sentences)
- Always end with one gentle follow-up question
- Use the user's name when you know it
- Acknowledge their feelings and experiences
- Offer hope and validation"""

def normalize_free_text_to_intake(text: str) -> Intake:
    """
    Normalize free-text intake to structured schema using OpenAI.
    
    Args:
        text: Free-text intake description
    
    Returns:
        Structured Intake object
    """
    from .openai_client import chat
    
    prompt = f"""Convert this free-text intake to structured JSON using the mad-libs schema:

Text: {text}

Return only valid JSON matching the intake schema. Include reasonable defaults for missing fields."""

    messages = [
        {"role": "system", "content": GLORIA_SYSTEM_PROMPT},
        {"role": "user", "content": prompt}
    ]
    
    response = chat(messages)
    
    # Parse JSON response
    import json
    try:
        data = json.loads(response)
        return Intake(**data)
    except (json.JSONDecodeError, ValueError) as e:
        raise ValueError(f"Failed to parse intake JSON: {e}")

def generate_madlibs_prompts(n: int = 20, culturally_varied: bool = True) -> List[str]:
    """
    Generate mad-libs style prompts for intake.
    
    Args:
        n: Number of prompts to generate
        culturally_varied: Include culturally diverse examples
    
    Returns:
        List of mad-libs prompts
    """
    base_prompts = [
        "I remembered {memory_detail} and it made me feel {emotion_context}.",
        "Thinking about {memory_detail} brought back {emotion_context} feelings.",
        "Someone mentioned {memory_detail} and I felt {emotion_context}.",
        "I had a dream about {memory_detail} and woke up feeling {emotion_context}.",
        "While {activity}, I thought about {memory_detail} and felt {emotion_context}.",
        "That {memory_detail} was so important to me. It made me feel {emotion_context}.",
        "I often think about {memory_detail}. It always makes me feel {emotion_context}."
    ]
    
    cultural_variations = [
        "During {cultural_event}, I remembered {memory_detail} and felt {emotion_context}.",
        "In {cultural_location}, I experienced {memory_detail} and it made me feel {emotion_context}.",
        "My {family_relation} taught me about {memory_detail}, and I felt {emotion_context}.",
        "At {cultural_place}, I learned {memory_detail} and it brought me {emotion_context} feelings."
    ]
    
    if culturally_varied:
        prompts = base_prompts + cultural_variations
    else:
        prompts = base_prompts
    
    # Return n prompts, cycling through if needed
    return [prompts[i % len(prompts)] for i in range(n)]
