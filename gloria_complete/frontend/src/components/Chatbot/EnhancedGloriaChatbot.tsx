// Enhanced Gloria Chatbot with 4-Phase Conversation System
// Phase 1: Remind what they talked about last time
// Phase 2: Generate suggested questions + free input
// Phase 3: Caregiver-suggested questions with media
// Phase 4: Routine checkups (mood, medication, symptoms)

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Chip,
  IconButton,
  Tooltip,
  Badge,
  Avatar,
  Divider,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import MemoryIcon from '@mui/icons-material/Memory';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ImageIcon from '@mui/icons-material/Image';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import { secureApiClient } from '../../lib/secure-api-client';

interface Interaction {
  time: string;
  source: 'user' | 'gloria' | 'system';
  text: string;
  category?: string;
  themes?: string[];
  responseTime?: number;
  media?: MediaAttachment;
  cognitiveMetrics?: {
    responseTime: number;
    wordCount: number;
    complexity: number;
  };
}

interface MediaAttachment {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
  relatedQuestion?: string;
}

interface GloriaChatbotProps {
  patientUid: string;
  patientName: string;
  caregiverName: string;
  isFirstTimeUser: boolean;
  conversationPhase: 'intro' | 'phase1' | 'phase2' | 'phase3' | 'phase4';
  onMemorySaved?: (memory: any) => void;
  onPhaseChange?: (phase: 'intro' | 'phase1' | 'phase2' | 'phase3' | 'phase4') => void;
}

const GloriaChatbot: React.FC<GloriaChatbotProps> = ({
  patientUid,
  patientName,
  caregiverName,
  isFirstTimeUser,
  conversationPhase,
  onMemorySaved,
  onPhaseChange
}) => {
  const [interactionLog, setInteractionLog] = useState<Interaction[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingMemory, setIsSavingMemory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [caregiverQuestions, setCaregiverQuestions] = useState<Array<{
    question: string;
    media?: MediaAttachment;
  }>>([]);
  const [currentPhase, setCurrentPhase] = useState<'intro' | 'phase1' | 'phase2' | 'phase3' | 'phase4'>('intro');
  const phaseStartedRef = useRef<Set<string>>(new Set());
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaAttachment | null>(null);
  const [responseStartTime, setResponseStartTime] = useState<number | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [interactionLog]);

  useEffect(() => {
    setCurrentPhase(conversationPhase);
    initializeConversation();
  }, [conversationPhase, isFirstTimeUser]);

  const initializeConversation = async () => {
    if (isFirstTimeUser && currentPhase === 'intro' && !phaseStartedRef.current.has('intro')) {
      phaseStartedRef.current.add('intro');
      
      // First-time user introduction
      const introMessage = `Hi ${patientName.split(' ')[0]}. My name is Gloria! I'll be your rightful companion when ${caregiverName} is not here :) I just got to know you through the deep memories, conversations, and thoughts that ${caregiverName} had about you, and I think that's really special.`;
      
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: introMessage
      });
      
      // Move to Phase 1 after introduction
      setTimeout(() => {
        setCurrentPhase('phase1');
        onPhaseChange?.('phase1');
        startPhase1();
      }, 2000);
    } else if (currentPhase === 'phase1') {
      startPhase1();
    } else if (currentPhase === 'phase2') {
      startPhase2();
    } else if (currentPhase === 'phase3') {
      startPhase3();
    } else if (currentPhase === 'phase4') {
      startPhase4();
    }
  };

  const startPhase1 = async () => {
    if (phaseStartedRef.current.has('phase1')) return; // Prevent duplicate calls
    phaseStartedRef.current.add('phase1');
    
    // Phase 1: Remind what they talked about last time
    try {
      const data = await secureApiClient.getLastConversation(patientUid);
      const reminderText = data.lastTopic 
        ? `Last time we talked about ${data.lastTopic}. How has that been going?`
        : "I'd love to hear about your day. What's been on your mind?";
      
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: reminderText
      });
    } catch (error) {
      console.error('Error getting last conversation:', error);
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: "Let's start fresh today. What's on your mind?"
      });
    }
  };

  const startPhase2 = async () => {
    if (phaseStartedRef.current.has('phase2')) return;
    phaseStartedRef.current.add('phase2');
    
    // Phase 2: Generate suggested questions
    try {
      const data = await secureApiClient.generateQuestions(patientUid, 'phase2');
      setSuggestedQuestions(data.questions || []);
      
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: "I have some questions I'd love to explore with you. You can choose one of these, or tell me anything else that's on your mind:"
      });
    } catch (error) {
      console.error('Error generating questions:', error);
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: "I'm here to chat! What's on your mind today?"
      });
    }
  };

  const startPhase3 = async () => {
    if (phaseStartedRef.current.has('phase3')) return;
    phaseStartedRef.current.add('phase3');
    
    // Phase 3: Caregiver-suggested questions with media
    try {
      const data = await secureApiClient.getCaregiverQuestions(patientUid);
      setCaregiverQuestions((data.questions || []).map(q => ({ question: q })));
      
      if (data.questions && data.questions.length > 0) {
        addInteraction({
          time: new Date().toISOString(),
          source: 'gloria',
          text: `${caregiverName} has some questions for you today. Let me ask them:`
        });
        
        // Ask first caregiver question
        setTimeout(() => {
          askCaregiverQuestion(data.questions[0]);
        }, 1000);
      } else {
        // Move to Phase 4 if no caregiver questions
        setCurrentPhase('phase4');
        onPhaseChange?.('phase4');
        startPhase4();
      }
    } catch (error) {
      // Move to Phase 4 on error
      setCurrentPhase('phase4');
      onPhaseChange?.('phase4');
      startPhase4();
    }
  };

  const startPhase4 = () => {
    if (phaseStartedRef.current.has('phase4')) return;
    phaseStartedRef.current.add('phase4');
    
    // Phase 4: Routine checkups
    addInteraction({
      time: new Date().toISOString(),
      source: 'gloria',
      text: "Now let me ask you a few quick questions about how you're feeling today:"
    });
    
    setTimeout(() => {
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: "How has your mood been today? Have you felt happy, sad, anxious, or something else?"
      });
    }, 1000);
  };

  const askCaregiverQuestion = (questionData: any) => {
    addInteraction({
      time: new Date().toISOString(),
      source: 'gloria',
      text: questionData.question
    });
    
    if (questionData.media) {
      setTimeout(() => {
        addInteraction({
          time: new Date().toISOString(),
          source: 'gloria',
          text: `I have a ${questionData.media.type} to show you related to this question. Would you like to see it?`,
          media: questionData.media
        });
      }, 1000);
    }
  };

  const addInteraction = (interaction: Interaction) => {
    setInteractionLog(prev => [...prev, interaction]);
  };

  const handleSuggestedQuestion = (question: string) => {
    setCurrentInput(question);
    handleUserMessage(question, 'text');
  };

  const handleUserMessage = async (text: string, modality: 'text' | 'voice') => {
    if (!text.trim()) return;

    // Record response time for cognitive metrics
    const responseTime = responseStartTime ? Date.now() - responseStartTime : 0;
    setResponseStartTime(null);

    // Calculate cognitive metrics
    const cognitiveMetrics = {
      responseTime,
      wordCount: text.split(' ').length,
      complexity: calculateComplexity(text)
    };

    // Add user message
    addInteraction({
      time: new Date().toISOString(),
      source: 'user',
      text,
      cognitiveMetrics
    });

    setCurrentInput('');
    setIsLoading(true);
    setError(null);

    try {
      const data = await secureApiClient.chat({
        patient_id: patientUid,
        message: text,
        conversation_history: interactionLog.map(log => ({
          role: log.source === 'user' ? 'user' : 'assistant',
          content: log.text
        })),
        phase: currentPhase,
        cognitive_metrics: cognitiveMetrics
      });
      
      // Add Gloria's response
      addInteraction({
        time: new Date().toISOString(),
        source: 'gloria',
        text: data.response
      });

      // Check if we should move to next phase
      checkPhaseTransition();

    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateComplexity = (text: string): number => {
    // Simple complexity calculation based on sentence length and vocabulary
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = sentences.reduce((sum, sentence) => sum + sentence.split(' ').length, 0) / sentences.length;
    const uniqueWords = new Set(text.toLowerCase().split(/\W+/)).size;
    return Math.min(10, (avgSentenceLength + uniqueWords) / 2);
  };

  const checkPhaseTransition = () => {
    // Simple phase transition logic based on conversation length
    const userMessages = interactionLog.filter(log => log.source === 'user').length;
    
    if (currentPhase === 'phase1' && userMessages >= 2) {
      setCurrentPhase('phase2');
      onPhaseChange?.('phase2');
      setTimeout(() => startPhase2(), 1000);
    } else if (currentPhase === 'phase2' && userMessages >= 4) {
      setCurrentPhase('phase3');
      onPhaseChange?.('phase3');
      setTimeout(() => startPhase3(), 1000);
    } else if (currentPhase === 'phase3' && userMessages >= 6) {
      setCurrentPhase('phase4');
      onPhaseChange?.('phase4');
      setTimeout(() => startPhase4(), 1000);
    }
  };

  const handleSaveMemory = async () => {
    if (interactionLog.length === 0) {
      setError('No conversation to save');
      return;
    }

    try {
      setIsSavingMemory(true);
      setError(null);

      const conversationText = interactionLog
        .filter(log => log.source === 'user')
        .map(log => log.text)
        .join(' ');

      if (!conversationText.trim()) {
        setError('No user messages to save');
        return;
      }

      const data = await secureApiClient.processMemory({
        patient_id: patientUid,
        conversation_text: conversationText,
        title: `Memory from ${new Date().toLocaleDateString()}`,
        phase: currentPhase,
        cognitive_metrics: interactionLog
          .filter(log => log.cognitiveMetrics)
          .map(log => log.cognitiveMetrics)
      });

      if (data.success) {
        addInteraction({
          time: new Date().toISOString(),
          source: 'system',
          text: `✅ Memory saved successfully! Summary: ${data.summary}`
        });

        if (onMemorySaved) {
          await onMemorySaved({
            entryId: data.memory_id,
            text: data.summary,
            themes: data.key_details.themes || [],
            status: 'saved',
            phase: currentPhase,
            cognitiveMetrics: data.cognitive_metrics
          });
        }
      } else {
        throw new Error(data.error || 'Failed to save memory');
      }

    } catch (error) {
      console.error('Error saving memory:', error);
      setError(`Failed to save memory: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSavingMemory(false);
    }
  };

  const getPhaseIcon = (phase: string) => {
    switch (phase) {
      case 'intro': return <MemoryIcon />;
      case 'phase1': return <QuestionAnswerIcon />;
      case 'phase2': return <QuestionAnswerIcon />;
      case 'phase3': return <MemoryIcon />;
      case 'phase4': return <HealthAndSafetyIcon />;
      default: return <QuestionAnswerIcon />;
    }
  };

  const getPhaseTitle = (phase: string) => {
    switch (phase) {
      case 'intro': return 'Introduction';
      case 'phase1': return 'Catch Up';
      case 'phase2': return 'Explore';
      case 'phase3': return 'Caregiver Questions';
      case 'phase4': return 'Health Check';
      default: return 'Chat';
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Phase Indicator */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ backgroundColor: 'primary.main' }}>
            {getPhaseIcon(currentPhase)}
          </Avatar>
          <Typography variant="h6">
            {getPhaseTitle(currentPhase)}
          </Typography>
          <Chip 
            label={currentPhase.toUpperCase()} 
            size="small" 
            color="primary" 
            variant="outlined"
          />
        </Box>
      </Box>

      {/* Chat Messages */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {interactionLog.map((interaction, index) => (
          <Box
            key={index}
            sx={{
              display: 'flex',
              justifyContent: interaction.source === 'user' ? 'flex-end' : 'flex-start',
              mb: 2
            }}
          >
            <Paper
              sx={{
                p: 2,
                maxWidth: '70%',
                backgroundColor: interaction.source === 'user' ? 'primary.light' : 'grey.100',
                color: interaction.source === 'user' ? 'primary.contrastText' : 'text.primary'
              }}
            >
              <Typography variant="body1">{interaction.text}</Typography>
              
              {/* Media Attachment */}
              {interaction.media && (
                <Box sx={{ mt: 1 }}>
                  <Button
                    startIcon={interaction.media.type === 'image' ? <ImageIcon /> : <VideoLibraryIcon />}
                    onClick={() => {
                      if (interaction.media) {
                        setSelectedMedia(interaction.media);
                        setMediaDialogOpen(true);
                      }
                    }}
                    variant="outlined"
                    size="small"
                  >
                    View {interaction.media.type}
                  </Button>
                </Box>
              )}
              
              {/* Cognitive Metrics */}
              {interaction.cognitiveMetrics && (
                <Box sx={{ mt: 1, fontSize: '0.75rem', opacity: 0.7 }}>
                  Response time: {interaction.cognitiveMetrics.responseTime}ms
                </Box>
              )}
            </Paper>
          </Box>
        ))}
        
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
            <Paper sx={{ p: 2 }}>
              <CircularProgress size={20} />
              <Typography variant="body2" sx={{ ml: 1 }}>
                Gloria is thinking...
              </Typography>
            </Paper>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      {/* Suggested Questions */}
      {suggestedQuestions.length > 0 && currentPhase === 'phase2' && (
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" gutterBottom>
            Suggested Questions:
          </Typography>
          <Grid container spacing={1}>
            {suggestedQuestions.map((question, index) => (
              <Grid item key={index}>
                <Chip
                  label={question}
                  onClick={() => handleSuggestedQuestion(question)}
                  variant="outlined"
                  clickable
                />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ m: 2 }}>
          {error}
        </Alert>
      )}

      {/* Input Area */}
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleUserMessage(currentInput, 'text');
              }
            }}
            placeholder="Type your message..."
            disabled={isLoading}
            onFocus={() => setResponseStartTime(Date.now())}
          />
          <IconButton
            color={isRecording ? 'error' : 'primary'}
            onClick={() => setIsRecording(!isRecording)}
            disabled={isLoading}
          >
            {isRecording ? <MicOffIcon /> : <MicIcon />}
          </IconButton>
          <Button
            variant="contained"
            onClick={() => handleUserMessage(currentInput, 'text')}
            disabled={isLoading || !currentInput.trim()}
            startIcon={<SendIcon />}
          >
            Send
          </Button>
        </Box>
        
        {/* Save Memory Button */}
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
          <Button
            variant="outlined"
            onClick={handleSaveMemory}
            disabled={isSavingMemory || interactionLog.length === 0}
            startIcon={isSavingMemory ? <CircularProgress size={20} /> : <MemoryIcon />}
          >
            {isSavingMemory ? 'Saving Memory...' : 'Save This Conversation'}
          </Button>
        </Box>
      </Box>

      {/* Media Dialog */}
      <Dialog 
        open={mediaDialogOpen} 
        onClose={() => setMediaDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Media Attachment</DialogTitle>
        <DialogContent>
          {selectedMedia && (
            <Box>
              {selectedMedia.type === 'image' ? (
                <img 
                  src={selectedMedia.url} 
                  alt={selectedMedia.caption || 'Media attachment'}
                  style={{ width: '100%', height: 'auto' }}
                />
              ) : (
                <video 
                  src={selectedMedia.url} 
                  controls 
                  style={{ width: '100%', height: 'auto' }}
                />
              )}
              {selectedMedia.caption && (
                <Typography variant="body2" sx={{ mt: 2 }}>
                  {selectedMedia.caption}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMediaDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GloriaChatbot;
