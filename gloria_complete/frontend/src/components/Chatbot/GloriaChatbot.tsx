import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  TextField,
  Button,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  Send as SendIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Mic as MicIcon,
  Stop as StopIcon
} from '@mui/icons-material';
import { useRunnerStateMachine, ExerciseState } from '../../hooks/useRunnerStateMachine';
import { useVoiceCapture } from '../../hooks/useVoiceCapture';
import MicButton from '../Voice/MicButton';
import { uid } from '../../utils/uid';

// Types
interface MemoryDraft {
  entryId?: string;
  text: string;
  people: string[];
  place: string;
  emotions: string[];
  themes: string[];
  status: 'draft' | 'saved';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isDraft?: boolean;
}

interface ConversationState {
  exerciseStage: 'initial' | 'followup_sent' | 'memory_complete';
  lastAssistantMessage: string;
  followupCount: number;
  isProcessing: boolean;
}

interface GloriaChatbotProps {
  patientUid: string;
  patientName: string;
  caregiverUid?: string;
  onMemorySaved?: (memory: MemoryDraft) => void;
}

export default function GloriaChatbot({
  patientUid,
  patientName,
  caregiverUid,
  onMemorySaved
}: GloriaChatbotProps) {
  // State management using the new state machine
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [isSavingMemory, setIsSavingMemory] = useState(false);

  const {
    currentState,
    flags,
    drafts,
    interactionLog,
    interimTranscript,
    advance,
    appendDraft,
    setFollowupSent,
    setLastSystemMsg,
    addInteraction,
    shouldEmitFollowup,
    isDuplicateMessage,
    reset
  } = useRunnerStateMachine(`exercise_${patientUid}_${Date.now()}`);

  const {
    isListening,
    isSupported,
    interimTranscript: voiceInterim,
    error: voiceError,
    startListening,
    stopListening
  } = useVoiceCapture();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  // Demo prompt for first-time users
  const firstName = patientName.split(' ')[0];
  const demoPrompt = `Hey ${firstName}, how are you doing today? What sort of memories do you want to talk about?`;

  // Auto-scroll to bottom with ResizeObserver loop fix
  useEffect(() => {
    if (messagesEndRef.current) {
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [interactionLog]);

  // Handle ResizeObserver errors globally
  useEffect(() => {
    const handleError = (e: ErrorEvent) => {
      if (e.message === 'ResizeObserver loop completed with undelivered notifications.') {
        e.stopImmediatePropagation();
        e.preventDefault();
        return false;
      }
    };
    
    const handleUnhandledRejection = (e: PromiseRejectionEvent) => {
      if (e.reason && e.reason.message === 'ResizeObserver loop completed with undelivered notifications.') {
        e.preventDefault();
        return false;
      }
    };
    
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Update interim transcript from voice
  useEffect(() => {
    if (voiceInterim) {
      setCurrentInput(voiceInterim);
    }
  }, [voiceInterim]);

  // Handle voice errors
  useEffect(() => {
    if (voiceError) {
      setError(voiceError);
    }
  }, [voiceError]);

  // Initialize with demo prompt if no interactions
  useEffect(() => {
    if (interactionLog.length === 0 && !initializedRef.current) {
      addInteraction({
        time: new Date().toISOString(),
        source: 'system',
        text: demoPrompt
      });
      setLastSystemMsg(demoPrompt);
      initializedRef.current = true;
    }
  }, [interactionLog.length, addInteraction, setLastSystemMsg, demoPrompt]);

  // Handle voice result
  const handleVoiceResult = (result: { transcript: string; confidence: number; isFinal: boolean }) => {
    if (result.isFinal && result.transcript.trim()) {
      handleUserMessage(result.transcript.trim(), 'voice');
    }
  };

  // Process user input and detect corrections/additions (simplified for state machine)
  const processUserInput = (input: string): void => {
    // This function is now handled by the state machine
    // We can add pattern matching logic here if needed for specific corrections
    console.log('Processing user input:', input);
  };

  // Handle memory saving with AI processing
  const handleSaveMemory = async () => {
    if (interactionLog.length === 0) {
      setError('No conversation to save');
      return;
    }

    try {
      setIsSavingMemory(true);
      setError(null);

      // Collect conversation text
      const conversationText = interactionLog
        .filter(log => log.source === 'user')
        .map(log => log.text)
        .join(' ');

      if (!conversationText.trim()) {
        setError('No user messages to save');
        return;
      }

      // Call the process-memory endpoint
      const response = await fetch('http://localhost:5000/api/ai/process-memory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversation_text: conversationText,
          patient_id: patientUid,
          title: `Memory from ${new Date().toLocaleDateString()}`
        })
      });

      if (!response.ok) {
        throw new Error('Failed to process memory');
      }

      const data = await response.json();

      if (data.success) {
        // Add a small delay to prevent ResizeObserver issues
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Add a system message confirming the save
        addInteraction({
          time: new Date().toISOString(),
          source: 'system',
          text: `✅ Memory saved successfully! Summary: ${data.summary}`
        });

        // Trigger the memory saved callback
        if (onMemorySaved) {
          await onMemorySaved({
            entryId: data.memory_id,
            text: data.summary,
            people: data.key_details.people || [],
            place: data.key_details.places?.[0] || '',
            emotions: data.key_details.emotions || [],
            themes: data.key_details.themes || [],
            status: 'saved'
          });
        }
      } else {
        console.error('Memory processing failed:', data);
        throw new Error(data.error || 'Failed to save memory');
      }

    } catch (error) {
      console.error('Error saving memory:', error);
      setError(`Failed to save memory: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSavingMemory(false);
    }
  };

  // Handle user message (text or voice)
  const handleUserMessage = async (text: string, modality: 'text' | 'voice') => {
    if (!text.trim()) return;

    // Add user interaction to log
    addInteraction({
      time: new Date().toISOString(),
      source: 'user',
      text: text.trim(),
      modality
    });

    // Append to drafts
    appendDraft(text.trim(), modality);

    // Clear input
    setCurrentInput('');

    // Call AI API for Gloria's response
    await handleAIResponse(text.trim());
  };

  // Handle AI response from ChatGPT
  const handleAIResponse = async (userMessage: string) => {
    try {
      setIsLoading(true);
      
      // Prepare conversation history for AI
      const conversationHistory = interactionLog
        .filter(interaction => interaction.source === 'user' || interaction.source === 'system')
        .map(interaction => ({
          role: interaction.source === 'user' ? 'user' : 'assistant',
          content: interaction.text
        }))
        .slice(-10); // Keep last 10 exchanges
      
      // Call AI API
      const response = await fetch('http://localhost:5000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          patient_id: patientUid,
          conversation_history: conversationHistory
        })
      });
      
      if (!response.ok) {
        throw new Error('AI API call failed');
      }
      
      const data = await response.json();
      
      // Add Gloria's response to interaction log
      addInteraction({
        time: new Date().toISOString(),
        source: 'system',
        text: data.response
      });
      
      // If memory was saved, trigger the callback
      if (data.memory_saved && onMemorySaved) {
        await onMemorySaved({
          entryId: data.memory_id,
          text: userMessage,
          people: [],
          place: '',
          emotions: [],
          themes: [],
          status: 'saved'
        });
      }
      
    } catch (error) {
      console.error('Error calling AI API:', error);
      
      // Fallback response
      addInteraction({
        time: new Date().toISOString(),
        source: 'system',
        text: "I'm sorry, I'm having trouble responding right now. Could you try again?"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Extract anchors and generate dynamic follow-up
  const generateAnchorFollowup = useCallback(async (userInput: string): Promise<string | null> => {
    try {
      // Only extract anchors for substantial input (≥150 chars)
      if (userInput.length < 150) {
        return null;
      }

      // Call anchor extraction API
      const extractResponse = await fetch('/api/ai/extract-anchors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: userInput,
          patient_id: patientUid
        })
      });

      if (!extractResponse.ok) {
        console.warn('Anchor extraction failed, using fallback');
        return null;
      }

      const extractData = await extractResponse.json();
      const { top_anchor } = extractData;

      if (!top_anchor || !top_anchor.value) {
        return null;
      }

      // Generate follow-up based on anchor
      const followupResponse = await fetch('/api/ai/followup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          anchor: top_anchor,
          patient_id: patientUid
        })
      });

      if (!followupResponse.ok) {
        console.warn('Follow-up generation failed, using fallback');
        return null;
      }

      const followupData = await followupResponse.json();
      return followupData.question || null;

    } catch (error) {
      console.error('Error generating anchor follow-up:', error);
      return null;
    }
  }, [patientUid]);

  // Handle system response
  // OLD STATIC RESPONSE FUNCTION - REPLACED BY AI
  const handleSystemResponse_OLD = async (userInput: string) => {
    setIsLoading(true);
    setError(null);

    try {
      let systemResponse = '';

      // Determine response based on state and input
      if (currentState === 'prompted') {
        // First substantial input - ALWAYS try anchor-based follow-up
        const anchorFollowup = await generateAnchorFollowup(userInput);
        if (anchorFollowup) {
          systemResponse = anchorFollowup;
          // Advance to drafting state after first response
          advance('drafting');
        } else {
          // Fallback: ask about strongest noun phrase instead of generic response
          const words = userInput.split(' ').filter(word => word.length > 3);
          const strongestNoun = words[0] || 'that experience';
          systemResponse = `You mentioned ${strongestNoun}—what stands out most about that moment?`;
          advance('drafting');
        }
      } else if (currentState === 'drafting') {
        // Check if we should emit follow-up
        if (shouldEmitFollowup()) {
          // Try anchor-based follow-up for substantial new content
          const anchorFollowup = await generateAnchorFollowup(userInput);
          if (anchorFollowup) {
            systemResponse = anchorFollowup;
          } else {
            systemResponse = "Thank you for sharing. What else comes to mind about this memory?";
          }
          setFollowupSent(true);
        } else {
          // Acknowledge without repeating follow-up
          systemResponse = "Thank you for sharing those details. Your memory is taking shape beautifully!";
        }
      } else if (currentState === 'refining') {
        systemResponse = "I've updated your memory draft. You can review and save it when you're ready.";
      }

      // Check for duplicate message
      if (systemResponse && !isDuplicateMessage(systemResponse)) {
        addInteraction({
          time: new Date().toISOString(),
          source: 'system',
          text: systemResponse
        });
        setLastSystemMsg(systemResponse);
      }

    } catch (err) {
      console.error('Error handling system response:', err);
      setError('Failed to process response. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Send message to Gloria
  const sendMessage = async () => {
    if (currentInput.trim()) {
      await handleUserMessage(currentInput.trim(), 'text');
    }
  };

  // Save memory draft
  const saveMemory = async () => {
    const combinedText = drafts.map(d => d.text).join(' ');
    if (!combinedText.trim()) {
      setError('Please add some content to your memory before saving.');
      return;
    }

    setIsLoading(true);
    try {
      // Advance to finalized state
      advance('finalized');

      // Create memory object
      const savedMemory: MemoryDraft = {
        entryId: uid(),
        text: combinedText,
        people: [],
        place: '',
        emotions: [],
        themes: [],
        status: 'saved'
      };

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Reset state for new memory
      reset();

      onMemorySaved?.(savedMemory);
      
      // Add confirmation message
      addInteraction({
        time: new Date().toISOString(),
        source: 'system',
        text: '✅ Memory saved successfully! Your story has been preserved.'
      });

    } catch (error) {
      console.error('Error saving memory:', error);
      setError('Failed to save memory. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Cancel editing
  const cancelEditing = () => {
    reset();
    setError(null);
  };

  // Handle key press
  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Memory Draft Card */}
      {drafts.length > 0 && (
        <Card sx={{ mb: 2, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.200' }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6" color="primary">
                Current Memory Draft ({currentState})
              </Typography>
              <Box>
                {currentState === 'drafting' && (
                  <Button
                    onClick={() => advance('refining')}
                    startIcon={<EditIcon />}
                    size="small"
                    variant="outlined"
                  >
                    Refine
                  </Button>
                )}
                {currentState === 'refining' && (
                  <Button
                    onClick={saveMemory}
                    startIcon={<SaveIcon />}
                    size="small"
                    variant="contained"
                    disabled={isLoading}
                  >
                    Save Final
                  </Button>
                )}
                <IconButton onClick={cancelEditing} size="small">
                  <CancelIcon />
                </IconButton>
              </Box>
            </Box>
            
            <Typography variant="body2" sx={{ mb: 1 }}>
              {drafts.map(d => d.text).join(' ')}
            </Typography>

            {/* Draft sources */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {drafts.map((draft, index) => (
                <Chip
                  key={index}
                  label={`${draft.modality} • ${draft.timestamp.toLocaleTimeString()}`}
                  size="small"
                  color="secondary"
                />
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Chat Messages - Scrollable Container */}
      <Box 
        sx={{ 
          flex: 1, 
          overflow: 'auto', 
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(0,0,0,0.2)',
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: 'rgba(0,0,0,0.3)',
          }
        }}
      >
        {interactionLog.map((log, index) => (
          <Box
            key={index}
            sx={{
              display: 'flex',
              justifyContent: log.source === 'user' ? 'flex-end' : 'flex-start',
              width: '100%'
            }}
          >
            <Card
              sx={{
                maxWidth: '75%',
                bgcolor: log.source === 'user' ? 'primary.main' : 'grey.100',
                color: log.source === 'user' ? 'white' : 'text.primary',
                borderRadius: 2,
                boxShadow: 1
              }}
            >
              <CardContent sx={{ p: 2 }}>
                <Typography variant="body2">
                  {log.text}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', mt: 0.5 }}>
                  {new Date(log.time).toLocaleTimeString()}
                  {log.modality && ` • ${log.modality}`}
                </Typography>
              </CardContent>
            </Card>
          </Box>
        ))}
        
        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
            <Card sx={{ bgcolor: 'grey.100' }}>
              <CardContent sx={{ p: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={16} />
                  <Typography variant="body2">Gloria is thinking...</Typography>
                </Box>
              </CardContent>
            </Card>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      <Divider />

      {/* Input Area */}
      <Box sx={{ 
        p: 2, 
        borderTop: '1px solid', 
        borderColor: 'divider',
        bgcolor: 'background.paper'
      }}>
        <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            placeholder={
              currentState === 'prompted' 
                ? "Start by sharing your memory..." 
                : "Continue your story..."
            }
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            variant="outlined"
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
              }
            }}
          />
          <MicButton
            isListening={isListening}
            isSupported={isSupported}
            error={voiceError}
            onStart={startListening}
            onStop={stopListening}
            disabled={isLoading}
            size="small"
          />
          <IconButton
            onClick={sendMessage}
            disabled={!currentInput.trim() || isLoading}
            color="primary"
          >
            <SendIcon />
          </IconButton>
        </Box>
        
        {/* Save Memory Button */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
          <Button
            variant="outlined"
            startIcon={<SaveIcon />}
            onClick={handleSaveMemory}
            disabled={isSavingMemory || interactionLog.length === 0}
            sx={{ 
              borderRadius: 2,
              textTransform: 'none',
              minWidth: 140
            }}
          >
            {isSavingMemory ? 'Saving...' : 'Save Memory'}
          </Button>
        </Box>
        
        <Typography variant="caption" color="text.secondary">
          {isSupported ? 'Voice input available' : 'Voice input not supported'}
        </Typography>
      </Box>

    </Box>
  );
}
