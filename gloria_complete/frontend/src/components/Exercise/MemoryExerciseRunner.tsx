import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress
} from '@mui/material';
import {
  Send as SendIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useRunnerStateMachine, ExerciseState, InteractionLog } from '../../hooks/useRunnerStateMachine';
import { useVoiceCapture, VoiceResult } from '../../hooks/useVoiceCapture';
import { useTurnOrchestrator } from '../../hooks/useTurnOrchestrator';
import MicButton from '../Voice/MicButton';
import { uid } from '../../utils/uid';
import { pickTopAnchorAvoidingRepeats, generateFallbackQuestion, shouldSuggestRefine } from '../../utils/anchorHelpers';

export interface ExerciseTemplate {
  id: string;
  title: string;
  openingPrompt: string;
  followUps: string[];
  tagsSeed: string[];
}

export interface MemoryExerciseRunnerProps {
  patientId: string;
  exerciseId: string;
  template: ExerciseTemplate;
  onFinalize?: (finalText: string, tags: string[], emotions: string[]) => void;
  onStateChange?: (state: ExerciseState) => void;
}

const EXERCISE_STATE_LABELS: Record<ExerciseState, string> = {
  prompted: 'Ready to Begin',
  drafting: 'Collecting Your Story',
  refining: 'Refining Details',
  finalized: 'Memory Saved'
};

const EXERCISE_STATE_COLORS: Record<ExerciseState, 'primary' | 'secondary' | 'success' | 'warning'> = {
  prompted: 'primary',
  drafting: 'secondary',
  refining: 'warning',
  finalized: 'success'
};

export const MemoryExerciseRunner: React.FC<MemoryExerciseRunnerProps> = ({
  patientId,
  exerciseId,
  template,
  onFinalize,
  onStateChange
}) => {
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [refinedText, setRefinedText] = useState('');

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
    setInterimTranscript,
    shouldEmitFollowup,
    isDuplicateMessage,
    reset
  } = useRunnerStateMachine(exerciseId);

  const {
    isListening,
    isSupported,
    interimTranscript: voiceInterim,
    error: voiceError,
    startListening,
    stopListening,
    setAutoSendCallback
  } = useVoiceCapture();

  // Turn orchestrator for continuous prompts
  const {
    state: orchestratorState,
    onFinalUserMessageArrived,
    shouldAskFollowup,
    markAsked,
    isDuplicate,
    anchorAlreadyAsked,
    reset: resetOrchestrator
  } = useTurnOrchestrator();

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
          patient_id: patientId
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
          patient_id: patientId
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
  }, [patientId]);

  // Update interim transcript from voice
  useEffect(() => {
    if (voiceInterim) {
      setInterimTranscript(voiceInterim);
    }
  }, [voiceInterim, setInterimTranscript]);

  // Handle voice errors
  useEffect(() => {
    if (voiceError) {
      setError(voiceError);
    }
  }, [voiceError]);

  // Notify parent of state changes
  useEffect(() => {
    onStateChange?.(currentState);
  }, [currentState, onStateChange]);

  // Development-only ResizeObserver error handler
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const handleError = (e: ErrorEvent) => {
        if (e.message === 'ResizeObserver loop completed with undelivered notifications.') {
          e.stopImmediatePropagation();
        }
      };
      
      window.addEventListener('error', handleError);
      
      return () => {
        window.removeEventListener('error', handleError);
      };
    }
  }, []);

  // Initialize with template prompt
  useEffect(() => {
    if (currentState === 'prompted' && interactionLog.length === 0) {
      const initialLog: InteractionLog = {
        time: new Date().toISOString(),
        source: 'system',
        text: template.openingPrompt
      };
      addInteraction(initialLog);
      setLastSystemMsg(template.openingPrompt);
    }
  }, [currentState, interactionLog.length, template.openingPrompt, addInteraction, setLastSystemMsg]);


  // Handle voice result
  const handleVoiceResult = useCallback((result: VoiceResult) => {
    if (result.isFinal && result.transcript.trim()) {
      handleUserMessage(result.transcript.trim(), 'voice');
    }
  }, []);

  // Handle user message (text or voice)
  // Handle final user message with orchestrator
  const handleFinalUserMessage = useCallback(async (text: string, modality: 'text' | 'voice') => {
    if (!text.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      // 1) Persist/recall (simplified for now)
      // await api.mem0.saveFragmentOnce(text);
      // await api.mem0.retrieveBeforeReply(text);

      // Add user interaction to log
      const userLog: InteractionLog = {
        time: new Date().toISOString(),
        source: 'user',
        text: text.trim(),
        modality
      };
      addInteraction(userLog);

      // Append to drafts
      appendDraft(text.trim(), modality);

      // Clear input
      setCurrentInput('');
      setInterimTranscript('');

      // 2) Advance state if needed
      if (currentState === 'prompted') {
        advance('drafting');
      }

      // Mark new turn
      onFinalUserMessageArrived();

      // 3) If drafting, generate ONE targeted follow-up
      if (currentState === 'drafting' && shouldAskFollowup()) {
        const anchors = await generateAnchorFollowup(text);
        if (anchors) {
          // Extract anchors from the response
          const anchorData = typeof anchors === 'string' ? { top_anchor: { type: 'fallback', value: anchors } } : anchors;
          const topAnchor = pickTopAnchorAvoidingRepeats(anchorData, anchorAlreadyAsked);
          
          if (topAnchor && !isDuplicate(topAnchor.value)) {
            const systemLog: InteractionLog = {
              time: new Date().toISOString(),
              source: 'system',
              text: topAnchor.value
            };
            addInteraction(systemLog);
            markAsked(topAnchor.value, topAnchor.value);
          }
        } else {
          // Fallback question
          const fallbackQuestion = generateFallbackQuestion(text);
          if (!isDuplicate(fallbackQuestion)) {
            const systemLog: InteractionLog = {
              time: new Date().toISOString(),
              source: 'system',
              text: fallbackQuestion
            };
            addInteraction(systemLog);
            markAsked(fallbackQuestion);
          }
        }
      }

      // 4) Optional escalation logic
      const totalChars = drafts.reduce((sum, draft) => sum + draft.text.length, 0) + text.length;
      if (shouldSuggestRefine(orchestratorState.turn, totalChars)) {
        // Show refine CTA (non-blocking)
        console.log('Suggesting refine after turn', orchestratorState.turn);
      }

    } catch (err) {
      console.error('Error handling user message:', err);
      setError('Failed to process message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [addInteraction, appendDraft, currentState, advance, onFinalUserMessageArrived, shouldAskFollowup, generateAnchorFollowup, anchorAlreadyAsked, isDuplicate, markAsked, orchestratorState.turn, drafts]);

  // Legacy handleUserMessage for compatibility
  const handleUserMessage = useCallback(async (text: string, modality: 'text' | 'voice') => {
    await handleFinalUserMessage(text, modality);
  }, [handleFinalUserMessage]);

  // Handle system response with anchor-based follow-ups
  const handleSystemResponse = useCallback(async (userInput: string) => {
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
            // Fallback to template follow-up
            systemResponse = template.followUps[0] || "Thank you for sharing. What else comes to mind about this memory?";
          }
          setFollowupSent(true);
        } else {
          // Acknowledge without repeating follow-up
          systemResponse = "Thank you for sharing those details. Your memory is taking shape beautifully!";
        }
      } else if (currentState === 'refining') {
        systemResponse = "I've updated your memory draft. You can review and save it when you're ready.";
      }

      // Check for duplicate message and safe append
      if (systemResponse && !isDuplicateMessage(systemResponse)) {
        const systemLog: InteractionLog = {
          time: new Date().toISOString(),
          source: 'system',
          text: systemResponse
        };
        addInteraction(systemLog);
        setLastSystemMsg(systemResponse);
      }

    } catch (err) {
      console.error('Error handling system response:', err);
      setError('Failed to process response. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentState, shouldEmitFollowup, template.followUps, setFollowupSent, isDuplicateMessage, addInteraction, setLastSystemMsg, generateAnchorFollowup, advance]);

  // Set up auto-send callback for voice input
  useEffect(() => {
    setAutoSendCallback((transcript: string) => {
      handleUserMessage(transcript, 'voice');
    });
  }, [setAutoSendCallback, handleUserMessage]);

  // Handle send message
  const handleSendMessage = useCallback(() => {
    if (currentInput.trim()) {
      handleUserMessage(currentInput.trim(), 'text');
    }
  }, [currentInput, handleUserMessage]);

  // Handle refine
  const handleRefine = useCallback(() => {
    const allText = drafts.map(d => d.text).join(' ');
    setRefinedText(allText);
    setEditDialogOpen(true);
  }, [drafts]);

  // Handle finalize
  const handleFinalize = useCallback(async () => {
    if (!refinedText.trim()) {
      setError('Please add some content before finalizing.');
      return;
    }

    setIsLoading(true);
    try {
      // Extract tags and emotions (simplified)
      const tags = template.tagsSeed.filter(tag => 
        refinedText.toLowerCase().includes(tag.toLowerCase())
      );
      const emotions = ['happy', 'nostalgic', 'peaceful'].filter(emotion =>
        refinedText.toLowerCase().includes(emotion)
      );

      // Extract places and people (simplified)
      const places: string[] = [];
      const people: string[] = [];
      
      // Simple extraction based on common patterns
      const text = refinedText.toLowerCase();
      const placeWords = ['kitchen', 'house', 'home', 'garden', 'park', 'beach', 'school', 'church'];
      const peopleWords = ['dad', 'mom', 'father', 'mother', 'grandfather', 'grandmother', 'brother', 'sister'];
      
      placeWords.forEach(word => {
        if (text.includes(word)) places.push(word);
      });
      
      peopleWords.forEach(word => {
        if (text.includes(word)) people.push(word);
      });

      // Call Neo4j graph hook
      try {
        const graphResponse = await fetch('/api/hooks/graph/memory-finalized', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            exerciseId: exerciseId,
            patientId: patientId,
            finalText: refinedText,
            tags: tags,
            emotions: emotions,
            places: places,
            people: people
          })
        });

        if (graphResponse.ok) {
          const graphData = await graphResponse.json();
          console.log('Graph created successfully:', graphData);
        } else {
          console.warn('Failed to create graph:', await graphResponse.text());
        }
      } catch (graphError) {
        console.warn('Graph hook failed:', graphError);
        // Continue with finalization even if graph fails
      }

      // Advance to finalized state
      advance('finalized');

      // Notify parent
      onFinalize?.(refinedText, tags, emotions);

      // Add finalization log
      const finalLog: InteractionLog = {
        time: new Date().toISOString(),
        source: 'system',
        text: '✅ Memory saved successfully! Your story has been preserved.'
      };
      addInteraction(finalLog);

    } catch (err) {
      console.error('Error finalizing memory:', err);
      setError('Failed to save memory. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [refinedText, advance, template.tagsSeed, onFinalize, addInteraction, exerciseId, patientId]);

  // Handle reset
  const handleReset = useCallback(() => {
    reset();
    setCurrentInput('');
    setRefinedText('');
    setError(null);
  }, [reset]);

  // Get progress percentage
  const getProgress = () => {
    switch (currentState) {
      case 'prompted': return 0;
      case 'drafting': return 33;
      case 'refining': return 66;
      case 'finalized': return 100;
      default: return 0;
    }
  };

  // Get combined text from drafts
  const getCombinedText = () => {
    return drafts.map(d => d.text).join(' ');
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="h6">{template.title}</Typography>
            <Chip 
              label={EXERCISE_STATE_LABELS[currentState]} 
              color={EXERCISE_STATE_COLORS[currentState]}
              size="small"
            />
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={getProgress()} 
            sx={{ mb: 1 }}
          />
          <Typography variant="body2" color="text.secondary">
            {drafts.length} draft{drafts.length !== 1 ? 's' : ''} collected
          </Typography>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Interaction Log */}
      <Box sx={{ flex: 1, overflow: 'auto', mb: 2 }}>
        {interactionLog.map((log, index) => (
          <Box
            key={index}
            sx={{
              display: 'flex',
              justifyContent: log.source === 'user' ? 'flex-end' : 'flex-start',
              mb: 1
            }}
          >
            <Card
              sx={{
                maxWidth: '70%',
                bgcolor: log.source === 'user' ? 'primary.main' : 'grey.100',
                color: log.source === 'user' ? 'white' : 'text.primary'
              }}
            >
              <CardContent sx={{ p: 1.5 }}>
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
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1 }}>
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
      </Box>

      {/* Current Draft Display */}
      {currentState !== 'prompted' && getCombinedText() && (
        <Card sx={{ mb: 2, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.200' }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6" color="primary">
                Current Memory Draft
              </Typography>
              <Box>
                {currentState === 'drafting' && (
                  <Button
                    onClick={handleRefine}
                    startIcon={<EditIcon />}
                    size="small"
                    variant="outlined"
                  >
                    Refine
                  </Button>
                )}
                {currentState === 'refining' && (
                  <Button
                    onClick={handleFinalize}
                    startIcon={<SaveIcon />}
                    size="small"
                    variant="contained"
                    disabled={isLoading}
                  >
                    Save Final
                  </Button>
                )}
                <IconButton onClick={handleReset} size="small">
                  <RefreshIcon />
                </IconButton>
              </Box>
            </Box>
            
            <Typography variant="body2" sx={{ mb: 1 }}>
              {getCombinedText()}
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

      <Divider />

      {/* Input Area */}
      <Box sx={{ p: 2 }}>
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
            disabled={isLoading}
            variant="outlined"
            size="small"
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
            onClick={handleSendMessage}
            disabled={!currentInput.trim() || isLoading}
            color="primary"
          >
            <SendIcon />
          </IconButton>
        </Box>
        
        {/* Interim transcript display */}
        {interimTranscript && (
          <Typography 
            variant="caption" 
            sx={{ 
              fontStyle: 'italic', 
              color: 'text.secondary',
              display: 'block',
              mb: 1
            }}
          >
            🎤 {interimTranscript}
          </Typography>
        )}
        
        <Typography variant="caption" color="text.secondary">
          {isSupported ? 'Voice input available' : 'Voice input not supported'}
        </Typography>
      </Box>

      {/* Refine Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Refine Your Memory</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={8}
            label="Refined Memory Text"
            value={refinedText}
            onChange={(e) => setRefinedText(e.target.value)}
            sx={{ mb: 2 }}
          />
          
          <Typography variant="body2" color="text.secondary">
            Edit and enhance your memory. Add sensory details, emotions, and context to make it more vivid.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleFinalize} variant="contained" disabled={isLoading}>
            Save Final Memory
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MemoryExerciseRunner;
