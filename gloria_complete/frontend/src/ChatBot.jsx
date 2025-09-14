import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  Fade,
  CircularProgress,
  Chip,
  Divider
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';

const ChatBot = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentStep, setCurrentStep] = useState('greeting');
  const [patientInfo, setPatientInfo] = useState({});
  const [currentMemory, setCurrentMemory] = useState({});
  const [temporaryPatientId, setTemporaryPatientId] = useState(`temp_patient_${Date.now()}`);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Initialize with greeting and sample conversation
    const initialMessages = [
      {
        id: 1,
        text: "👋 Hi, I'm Gloria, your memory companion. I'd love to hear a story from your past.",
        sender: 'bot',
        timestamp: new Date()
      },
      {
        id: 2,
        text: "For example, Maria told me about her grandmother teaching her to make paella in their family kitchen in Valencia. The smell of saffron and the sound of her grandmother's voice guiding her through each step created such warm memories.",
        sender: 'bot',
        timestamp: new Date(),
        isExample: true
      },
      {
        id: 3,
        text: "What memory would you like to share with me today?",
        sender: 'bot',
        timestamp: new Date()
      }
    ];
    setMessages(initialMessages);
  }, []);

  const simulateTyping = (text, delay = 1000) => {
    setIsTyping(true);
    return new Promise((resolve) => {
      setTimeout(() => {
        setIsTyping(false);
        resolve(text);
      }, delay);
    });
  };

  const addMessage = async (text, sender = 'bot', isExample = false) => {
    const newMessage = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text,
      sender,
      timestamp: new Date(),
      isExample
    };
    
    if (sender === 'bot') {
      await simulateTyping(text);
    }
    
    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text: inputValue,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    const userInput = inputValue.trim();
    setInputValue('');

    // Process the conversation flow
    await processConversation(userInput);
  };

  const processConversation = async (userInput) => {
    switch (currentStep) {
      case 'greeting':
        await handleGreeting(userInput);
        break;
      case 'patient_info':
        await handlePatientInfo(userInput);
        break;
      case 'memory_intake':
        await handleMemoryIntake(userInput);
        break;
      case 'memory_details':
        await handleMemoryDetails(userInput);
        break;
      case 'memory_complete':
        await handleMemoryComplete(userInput);
        break;
      default:
        await addMessage("I'm not sure how to respond to that. Could you tell me your name?");
    }
  };

  const handleGreeting = async (userInput) => {
    // Extract name from user input
    const name = extractName(userInput);
    if (name) {
      setPatientInfo(prev => ({ ...prev, name }));
      await addMessage(`Nice to meet you, ${name}! I'm so glad you're here.`);
      await addMessage("Could you tell me a bit about yourself? Your age and maybe where you're from?");
      setCurrentStep('patient_info');
    } else {
      await addMessage("I'd love to know your name! What should I call you?");
    }
  };

  const handlePatientInfo = async (userInput) => {
    const info = extractPatientInfo(userInput);
    setPatientInfo(prev => ({ ...prev, ...info }));
    
    await addMessage("Thank you for sharing that with me!");
    await addMessage("Now, I'd love to hear a memory from your past. It could be about family, friends, a special place, or any moment that's meaningful to you.");
    await addMessage("What memory would you like to share?");
    setCurrentStep('memory_intake');
  };

  const handleMemoryIntake = async (userInput) => {
    setCurrentMemory({ text: userInput });
    await addMessage("That's a beautiful memory! I can feel the emotion in your words.");
    await addMessage("Tell me more about this memory. Who else was there? What was the setting like?");
    setCurrentStep('memory_details');
  };

  const handleMemoryDetails = async (userInput) => {
    const details = extractMemoryDetails(userInput);
    setCurrentMemory(prev => ({ ...prev, ...details }));
    
    await addMessage("Thank you for sharing those details with me.");
    await addMessage("Let me save this memory for you...");
    
    // Simulate processing
    await simulateTyping("Processing your memory...", 2000);
    
    // Save memory (this would call your backend)
    await saveMemory();
    
    await addMessage("Your memory has been saved! I've captured the emotions and themes from your story.");
    await addMessage("Would you like to share another memory, or is there anything else you'd like to tell me?");
    setCurrentStep('memory_complete');
  };

  const handleMemoryComplete = async (userInput) => {
    if (userInput.toLowerCase().includes('another') || userInput.toLowerCase().includes('more')) {
      await addMessage("I'd love to hear another memory! What story would you like to share?");
      setCurrentStep('memory_intake');
      setCurrentMemory({});
    } else {
      await addMessage("Thank you for sharing your memories with me today. It's been wonderful getting to know you through your stories.");
      await addMessage("Feel free to come back anytime to share more memories. Take care! 💙");
    }
  };

  const extractName = (text) => {
    // Simple name extraction - look for "I'm", "My name is", etc.
    const patterns = [
      /(?:I'm|I am)\s+([A-Za-z\s]+)/i,
      /(?:my name is|call me)\s+([A-Za-z\s]+)/i,
      /^([A-Za-z\s]+)$/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1].trim().split(' ')[0]; // Return first name only
      }
    }
    return null;
  };

  const extractPatientInfo = (text) => {
    const info = {};
    
    // Extract age
    const ageMatch = text.match(/(\d+)/);
    if (ageMatch) {
      info.age = parseInt(ageMatch[1]);
    }
    
    // Extract location
    const locationPatterns = [
      /(?:from|live in|born in)\s+([A-Za-z\s,]+)/i,
      /(?:I'm from|I live in)\s+([A-Za-z\s,]+)/i
    ];
    
    for (const pattern of locationPatterns) {
      const match = text.match(pattern);
      if (match) {
        info.location = match[1].trim();
        break;
      }
    }
    
    return info;
  };

  const extractMemoryDetails = (text) => {
    const details = {};
    
    // Extract people mentioned
    const peoplePatterns = [
      /(?:with|together with|alongside)\s+([A-Za-z\s,]+)/i,
      /(?:my|the)\s+(mother|father|grandmother|grandfather|sister|brother|friend|teacher|neighbor)/i
    ];
    
    const people = [];
    for (const pattern of peoplePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        people.push(matches[1] || matches[0]);
      }
    }
    if (people.length > 0) {
      details.people = people;
    }
    
    // Extract places
    const placePatterns = [
      /(?:in|at|near)\s+([A-Za-z\s,]+?)(?:\s|$|,|\.)/i,
      /(?:the|our)\s+(kitchen|garden|house|school|park|beach|mountains)/i
    ];
    
    const places = [];
    for (const pattern of placePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        places.push(matches[1] || matches[0]);
      }
    }
    if (places.length > 0) {
      details.places = places;
    }
    
    return details;
  };

  const saveMemory = async () => {
    const memoryData = {
      patient: {
        ...patientInfo,
        id: patientInfo.name ? `patient_${patientInfo.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}` : temporaryPatientId
      },
      memory: currentMemory.text,
      details: currentMemory,
      timestamp: new Date().toISOString(),
      emotions: extractEmotions(currentMemory.text),
      themes: extractThemes(currentMemory.text),
      category: categorizeMemory(currentMemory.text),
      sentiment: extractSentiment(currentMemory.text)
    };
    
    try {
      console.log('Saving memory:', memoryData);
      const response = await fetch('/api/memories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(memoryData),
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('Memory saved successfully:', result);
        
        // If this is the first memory with a real name, update temporary ID
        if (patientInfo.name && !isAuthenticated) {
          await updateTemporaryMemories(patientInfo.name);
          setIsAuthenticated(true);
        }
      } else {
        console.error('Failed to save memory:', response.statusText);
      }
    } catch (error) {
      console.error('Error saving memory:', error);
    }
  };

  const extractEmotions = (text) => {
    // Simple emotion extraction
    const emotions = [];
    const emotionWords = {
      happy: ['happy', 'joy', 'excited', 'cheerful', 'delighted'],
      sad: ['sad', 'melancholy', 'grief', 'sorrow'],
      nostalgic: ['nostalgic', 'memories', 'remember', 'miss'],
      peaceful: ['peaceful', 'calm', 'serene', 'tranquil'],
      excited: ['excited', 'thrilled', 'energetic', 'enthusiastic']
    };
    
    const lowerText = text.toLowerCase();
    for (const [emotion, words] of Object.entries(emotionWords)) {
      if (words.some(word => lowerText.includes(word))) {
        emotions.push(emotion);
      }
    }
    
    return emotions.length > 0 ? emotions : ['neutral'];
  };

  const extractThemes = (text) => {
    // Enhanced theme extraction
    const themes = [];
    const themeWords = {
      family: ['family', 'mother', 'father', 'grandmother', 'grandfather', 'sister', 'brother', 'mom', 'dad', 'parent'],
      food: ['cooking', 'recipe', 'food', 'meal', 'kitchen', 'dinner', 'lunch', 'dish', 'cook', 'bake'],
      childhood: ['child', 'young', 'kid', 'school', 'play', 'toy', 'childhood', 'growing up'],
      nature: ['garden', 'tree', 'flower', 'mountain', 'beach', 'sky', 'outdoor', 'park'],
      tradition: ['tradition', 'custom', 'ceremony', 'ritual', 'celebration', 'holiday'],
      joy: ['happy', 'joy', 'laugh', 'smile', 'fun', 'enjoy', 'love'],
      stress: ['stress', 'worried', 'anxious', 'difficult', 'hard', 'struggle'],
      travel: ['travel', 'trip', 'vacation', 'journey', 'visit', 'place']
    };
    
    const lowerText = text.toLowerCase();
    for (const [theme, words] of Object.entries(themeWords)) {
      if (words.some(word => lowerText.includes(word))) {
        themes.push(theme);
      }
    }
    
    return themes.length > 0 ? themes : ['general'];
  };

  const categorizeMemory = (text) => {
    // Categorize into one of four core categories
    const lowerText = text.toLowerCase();
    
    // Check for medication-related content
    if (lowerText.includes('medication') || lowerText.includes('pill') || lowerText.includes('medicine') || lowerText.includes('drug')) {
      return '🟨 Medication Logs';
    }
    
    // Check for mood/sleep content
    if (lowerText.includes('mood') || lowerText.includes('sleep') || lowerText.includes('tired') || lowerText.includes('energy') || lowerText.includes('feeling')) {
      return '🟩 Mood & Sleep';
    }
    
    // Check for doctor suggestions
    if (lowerText.includes('doctor') || lowerText.includes('exercise') || lowerText.includes('assignment') || lowerText.includes('suggestion')) {
      return '🟧 Doctor Suggestions';
    }
    
    // Default to memories & reflections
    return '🟦 Memories & Reflections';
  };

  const extractSentiment = (text) => {
    // Simple sentiment analysis
    const lowerText = text.toLowerCase();
    
    const positiveWords = ['happy', 'joy', 'love', 'wonderful', 'amazing', 'great', 'beautiful', 'good', 'nice'];
    const negativeWords = ['sad', 'bad', 'terrible', 'awful', 'hate', 'angry', 'upset', 'worried'];
    
    const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
    
    if (positiveCount > negativeCount) return '🙂';
    if (negativeCount > positiveCount) return '☹️';
    return '😐';
  };

  const updateTemporaryMemories = async (patientName) => {
    // Update all temporary memories with real patient name
    try {
      const response = await fetch('/api/memories/update-patient', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          temporaryId: temporaryPatientId,
          patientName: patientName
        }),
      });
      
      if (response.ok) {
        console.log('Temporary memories updated successfully');
      }
    } catch (error) {
      console.error('Error updating temporary memories:', error);
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper elevation={1} sx={{ p: 2, backgroundColor: '#f5f5f5' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.main' }}>
            <SmartToyIcon />
          </Avatar>
          <Box>
            <Typography variant="h6">Gloria</Typography>
            <Typography variant="body2" color="text.secondary">
              Your Memory Companion
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Messages */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2, backgroundColor: '#fafafa' }}>
        {messages.map((message) => (
          <Fade in={true} key={message.id}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                mb: 2,
                alignItems: 'flex-start',
                gap: 1
              }}
            >
              {message.sender === 'bot' && (
                <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                  <SmartToyIcon fontSize="small" />
                </Avatar>
              )}
              
              <Paper
                elevation={2}
                sx={{
                  p: 2,
                  maxWidth: '70%',
                  backgroundColor: message.sender === 'user' ? 'primary.main' : 'white',
                  color: message.sender === 'user' ? 'white' : 'text.primary',
                  borderRadius: message.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  border: message.isExample ? '2px dashed #1976d2' : 'none',
                  backgroundColor: message.isExample ? '#e3f2fd' : message.sender === 'user' ? 'primary.main' : 'white'
                }}
              >
                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                  {message.text}
                </Typography>
                
                {message.isExample && (
                  <Box sx={{ mt: 1 }}>
                    <Chip 
                      label="Example" 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                    />
                  </Box>
                )}
                
                <Typography 
                  variant="caption" 
                  sx={{ 
                    display: 'block', 
                    mt: 1, 
                    opacity: 0.7,
                    fontSize: '0.7rem'
                  }}
                >
                  {message.timestamp.toLocaleTimeString()}
                </Typography>
              </Paper>
              
              {message.sender === 'user' && (
                <Avatar sx={{ bgcolor: 'secondary.main', width: 32, height: 32 }}>
                  <PersonIcon fontSize="small" />
                </Avatar>
              )}
            </Box>
          </Fade>
        ))}
        
        {isTyping && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
              <SmartToyIcon fontSize="small" />
            </Avatar>
            <Paper elevation={2} sx={{ p: 2, borderRadius: '18px 18px 18px 4px' }}>
              <CircularProgress size={16} />
            </Paper>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      {/* Input */}
      <Paper elevation={3} sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isTyping}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '20px',
              }
            }}
          />
          <IconButton
            color="primary"
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            sx={{
              backgroundColor: 'primary.main',
              color: 'white',
              '&:hover': {
                backgroundColor: 'primary.dark',
              },
              '&:disabled': {
                backgroundColor: 'grey.300',
                color: 'grey.500',
              }
            }}
          >
            <SendIcon />
          </IconButton>
        </Box>
      </Paper>
    </Box>
  );
};

export default ChatBot;
