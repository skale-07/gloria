# GLORIA: AI-Powered Memory Companion

GLORIA is a sophisticated reminiscence therapy system that transforms static intake forms into dynamic, conversational memory collection. Built for caregivers and patients, it uses AI to provide personalized, anchor-driven follow-ups and maintains comprehensive memory catalogs.

## 🌟 Features

### Dynamic Memory Exercises
- **Anchor-Based AI Responses**: AI extracts specific elements (places, people, objects, emotions) from user input and generates targeted follow-ups
- **State Machine Flow**: `prompted → drafting → refining → finalized` with proper transitions
- **Debounced Follow-ups**: Prevents repeated prompts and ensures natural conversation flow
- **Voice Integration**: Auto-send final voice transcripts, interim text for UI only

### Persistent Memory Storage
- **Mem0 Integration**: Truth store for memory fragments with semantic search
- **Pinecone Vector Store**: Patient-scoped embeddings for similarity search
- **Neo4j Theme Mapping**: Graph database for memory relationships and insights
- **Firebase Firestore**: User profiles and exercise data

### Caregiver Dashboard
- **Patient Management**: Create, edit, and manage patient profiles
- **Memory Timeline**: View finalized memories with filtering and search
- **Exercise Templates**: Predefined prompts for different memory types
- **Analytics**: Theme maps, emotion tracking, and memory insights

## 🏗️ Architecture

### Frontend (React + TypeScript)
```
src/
├── components/
│   ├── CaregiverDashboard/     # Patient management interface
│   ├── Exercise/               # Memory exercise runner
│   └── Voice/                  # Voice recognition components
├── hooks/
│   ├── useRunnerStateMachine.ts # Exercise state management
│   └── useVoiceCapture.ts      # Voice recognition
└── data/
    └── exerciseTemplates.ts    # Predefined exercise prompts
```

### Backend (Python Flask)
```
backend/
├── ai_api.py              # Anchor extraction & follow-up generation
├── patient_api.py         # Patient CRUD operations
├── pinecone_service.py    # Vector embeddings & search
├── neo4j_service.py       # Graph database operations
├── mem0_service.py        # Memory storage & retrieval
├── prompt.py              # AI system prompts
└── app.py                 # Main Flask application
```

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- OpenAI API key
- Pinecone API key
- Mem0 API key
- Neo4j database (optional)

### Backend Setup
```bash
cd gloria_complete/backend
pip install -r requirements.txt

# Set environment variables
export OPENAI_API_KEY="your-openai-key"
export PINECONE_API_KEY="your-pinecone-key"
export PINECONE_INDEX_NAME="gloria"
export MEMO_API_KEY="your-memo-key"
export NEO4J_URI="bolt://localhost:7687"
export NEO4J_USERNAME="neo4j"
export NEO4J_PASSWORD="password"

# Start the server
python -m backend.app
```

### Frontend Setup
```bash
cd gloria_complete/frontend
npm install

# Set environment variables
export REACT_APP_API_URL="http://localhost:5000"

# Start the development server
npm start
```

### System Test
```bash
cd gloria_complete
python test_system.py
```

## 📋 API Endpoints

### Patient Management
- `POST /api/patients` - Create patient
- `GET /api/patients` - List patients
- `GET /api/patients/:id` - Get patient details
- `PATCH /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient

### Memory Exercises
- `POST /api/patients/:id/exercises` - Create exercise
- `GET /api/patients/:id/exercises` - List exercises
- `GET /api/exercises/:id` - Get exercise details
- `PATCH /api/exercises/:id` - Update exercise state

### AI Services
- `POST /api/ai/extract-anchors` - Extract memory anchors
- `POST /api/ai/followup` - Generate targeted follow-up
- `POST /api/ai/health` - AI service health check

### Memory Operations
- `GET /api/patients/:id/timeline` - Get memory timeline
- `POST /api/patients/:id/search` - Search memories
- `POST /api/hooks/graph/memory-finalized` - Neo4j graph creation

## 🎯 Acceptance Criteria

### ✅ Dynamic AI Responses
- First AI reply references a specific anchor from user's message
- No generic "tell me more" prompts
- Follow-ups are unique and contextual

### ✅ No Duplicate Follow-ups
- Same follow-up never shown twice in one session
- Debouncing prevents rapid-fire responses
- State machine enforces proper transitions

### ✅ Persistent Storage
- Mem0 saves memory fragments on every detail
- Pinecone embeddings scoped by patient ID
- Neo4j creates theme relationships on finalize

### ✅ Caregiver Workflow
- Create patients from dashboard
- Start exercises with templates
- Finalize memories and view timeline
- Search and filter memories

### ✅ Voice Integration
- Final voice transcripts auto-send
- Interim text doesn't trigger saves
- Web Speech API with Whisper fallback

## 🔧 Configuration

### Environment Variables
```bash
# Required
OPENAI_API_KEY=sk-...
PINECONE_API_KEY=...
MEMO_API_KEY=...

# Optional
PINECONE_INDEX_NAME=gloria
PINECONE_ENVIRONMENT=us-east-1
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=512

# Neo4j (optional)
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password
NEO4J_DATABASE=neo4j
```

### Exercise Templates
Templates are defined in `frontend/src/data/exerciseTemplates.ts`:
```typescript
{
  id: "first-family-holiday",
  title: "First Family Holiday",
  openingPrompt: "Tell me about your first family holiday...",
  followUps: ["What made it special?", "Who was there?"],
  tagsSeed: ["family", "holiday", "childhood"]
}
```

## 🧪 Testing

### Unit Tests
```bash
# Frontend tests
cd frontend
npm test

# Backend tests
cd backend
pytest test_acceptance.py -v
```

### System Tests
```bash
# Run comprehensive system test
python test_system.py
```

### Manual Testing
1. Start backend: `python -m backend.app`
2. Start frontend: `npm start`
3. Navigate to `http://localhost:3000/dashboard`
4. Create a patient and start an exercise
5. Test voice input and anchor-based follow-ups

## 🔍 Troubleshooting

### Common Issues

**Backend won't start**
- Check environment variables are set
- Verify API keys are valid
- Ensure ports 5000 is available

**Frontend build errors**
- Run `npm install` to update dependencies
- Check Node.js version (16+ required)
- Verify environment variables

**AI responses not working**
- Verify OpenAI API key is valid
- Check API rate limits
- Ensure backend is running on port 5000

**Voice recognition issues**
- Check browser permissions for microphone
- Verify Web Speech API support
- Test with different browsers

### Logs
- Backend logs: Console output from Flask app
- Frontend logs: Browser developer console
- System test logs: `python test_system.py`

## 📈 Performance

### Optimization Tips
- Use Pinecone for large-scale vector search
- Implement caching for frequent queries
- Batch Neo4j operations for better performance
- Use Mem0's built-in deduplication

### Scaling
- Deploy backend with Gunicorn + Nginx
- Use Redis for session management
- Implement database connection pooling
- Consider CDN for frontend assets

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement changes with tests
4. Run system tests: `python test_system.py`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- OpenAI for GPT-4 and embedding models
- Pinecone for vector database services
- Mem0 for memory management
- Neo4j for graph database
- Material-UI for React components
- Web Speech API for voice recognition

---

**GLORIA** - Transforming memory collection through AI-powered conversations 🧠✨