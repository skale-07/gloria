from flask import Blueprint, request, jsonify
import openai
import os
from datetime import datetime

bp = Blueprint("neo4j_summary", __name__, url_prefix="/api/ai")

@bp.post("/neo4j-summary")
def generate_neo4j_summary():
    """
    Analyze Neo4j graph data and generate an AI summary in the format:
    [personName] really values [theme1] [theme2] [theme3] and cares for these people [person1] [person2]...
    """
    try:
        data = request.get_json()
        
        patient_id = data.get('patientId')
        patient_name = data.get('patientName', 'This person')
        themes = data.get('themes', [])
        memories = data.get('memories', [])
        co_occurrences = data.get('coOccurrences', [])
        
        # Prepare the data for OpenAI analysis
        themes_text = ', '.join(themes) if themes else 'No themes identified'
        
        # Count theme frequencies
        theme_counts = {}
        for memory in memories:
            for theme in memory.get('themes', []):
                theme_counts[theme] = theme_counts.get(theme, 0) + 1
        
        # Sort themes by frequency
        sorted_themes = sorted(theme_counts.items(), key=lambda x: x[1], reverse=True)
        top_themes = [theme for theme, count in sorted_themes[:10]]
        
        # Find strong co-occurrences
        strong_connections = [co for co in co_occurrences if co.get('weight', 0) > 1]
        
        # Create the prompt for OpenAI
        prompt = f"""
Analyze the following memory and theme data for {patient_name} and create a personalized summary.

Memory Data:
- Total themes: {len(themes)}
- Total memories: {len(memories)}
- Most frequent themes: {', '.join(top_themes[:5])}
- Theme co-occurrences: {len(co_occurrences)} connections
- Strong theme relationships: {len(strong_connections)} pairs

Please create a summary in this EXACT format:
"[{patient_name}] really values [theme1] [theme2] [theme3] [theme4] and cares for these people [person1] [person2] [person3]."

Rules:
1. Use exactly 4 themes that are most important/recurring
2. Identify 2-3 people who appear to be important based on theme patterns (look for family, friend, relationship themes)
3. Use the person's actual name: {patient_name}
4. Make the summary warm, personal, and insightful
5. Base themes on frequency and co-occurrence strength
6. Infer people from themes like "family", "grandmother", "father", "friends", "partner", etc.

Additional context:
- Theme frequencies: {dict(sorted_themes[:8])}
- Strong theme pairs: {[(co['source'], co['target']) for co in strong_connections[:5]]}

Generate ONLY the summary sentence, nothing else.
"""

        # Call OpenAI using the new 1.0+ API
        from openai import OpenAI
        
        api_key = os.getenv('OPENAI_API_KEY')
        if not api_key:
            return jsonify({"error": "OpenAI API key not configured"}), 500
        
        client = OpenAI(api_key=api_key)
        
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "system", 
                    "content": "You are a compassionate therapist analyzing memory patterns to understand what people value most. Create warm, insightful summaries."
                },
                {"role": "user", "content": prompt}
            ],
            max_tokens=150,
            temperature=0.7
        )
        
        summary_text = response.choices[0].message.content.strip()
        
        # Extract themes and people from the summary for structured data
        import re
        
        # Extract themes (words after "really values")
        themes_match = re.search(r'really values\s+(.+?)\s+and cares', summary_text)
        extracted_themes = []
        if themes_match:
            theme_text = themes_match.group(1)
            extracted_themes = [theme.strip() for theme in theme_text.split() if theme.strip()]
        
        # Extract people (words after "these people")
        people_match = re.search(r'these people\s+(.+)', summary_text)
        extracted_people = []
        if people_match:
            people_text = people_match.group(1).rstrip('.')
            extracted_people = [person.strip() for person in people_text.split() if person.strip()]
        
        # Extract values (themes that represent values)
        extracted_values = [theme for theme in extracted_themes if theme in top_themes]
        
        result = {
            "summary": summary_text,
            "themes": extracted_themes,
            "people": extracted_people,
            "values": extracted_values,
            "generatedAt": datetime.now().isoformat(),
            "metadata": {
                "patientId": patient_id,
                "totalThemes": len(themes),
                "totalMemories": len(memories),
                "analysisDate": datetime.now().strftime("%Y-%m-%d")
            }
        }
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Error generating Neo4j summary: {e}")
        return jsonify({"error": f"Failed to generate summary: {str(e)}"}), 500
