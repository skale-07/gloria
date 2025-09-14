import { useState, useCallback, useRef, useEffect } from 'react';

// Extend Window interface for Speech Recognition API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface VoiceCaptureConfig {
  language: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
}

export interface VoiceResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export interface UseVoiceCaptureReturn {
  isListening: boolean;
  isSupported: boolean;
  interimTranscript: string;
  error: string | null;
  
  startListening: () => Promise<void>;
  stopListening: () => void;
  onResult: (result: VoiceResult) => void;
  onError: (error: string) => void;
  setAutoSendCallback: (callback: (transcript: string) => void) => void;
}

const DEFAULT_CONFIG: VoiceCaptureConfig = {
  language: 'en-US',
  interimResults: true,
  continuous: false,
  maxAlternatives: 1
};

export const useVoiceCapture = (
  config: VoiceCaptureConfig = DEFAULT_CONFIG
): UseVoiceCaptureReturn => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const recognitionRef = useRef<any | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const autoSendCallbackRef = useRef<((transcript: string) => void) | null>(null);

  // Check for Web Speech API support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      
      // Configure recognition
      recognition.lang = config.language;
      recognition.interimResults = config.interimResults;
      recognition.continuous = config.continuous;
      recognition.maxAlternatives = config.maxAlternatives;
      
      // Set up event handlers
      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognition.onerror = (event: any) => {
        setIsListening(false);
        setError(`Speech recognition error: ${event.error}`);
      };
      
      recognition.onresult = (event: any) => {
        const result = event.results[event.resultIndex];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;
        
        if (result.isFinal) {
          // Final result - auto-send if callback is set
          setInterimTranscript('');
          if (autoSendCallbackRef.current && transcript.trim()) {
            autoSendCallbackRef.current(transcript.trim());
          }
        } else {
          // Interim result - update interim transcript
          setInterimTranscript(transcript);
        }
      };
    }
  }, [config]);

  // Start listening with Web Speech API
  const startListening = useCallback(async () => {
    if (!recognitionRef.current) {
      setError('Speech recognition not supported');
      return;
    }

    try {
      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      setError(null);
      setInterimTranscript('');
      recognitionRef.current.start();
    } catch (err) {
      setError('Microphone access denied. Please enable microphone permissions.');
      console.error('Microphone access error:', err);
    }
  }, []);

  // Stop listening
  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, [isListening]);

  // Handle result (to be called by parent component)
  const onResult = useCallback((result: VoiceResult) => {
    // This is a placeholder - the actual implementation will be in the parent component
    console.log('Voice result:', result);
  }, []);

  // Handle error (to be called by parent component)
  const onError = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  // Set auto-send callback
  const setAutoSendCallback = useCallback((callback: (transcript: string) => void) => {
    autoSendCallbackRef.current = callback;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return {
    isListening,
    isSupported,
    interimTranscript,
    error,
    startListening,
    stopListening,
    onResult,
    onError,
    setAutoSendCallback
  };
};

// Fallback voice capture using MediaRecorder (for Whisper API)
export const useMediaRecorderFallback = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        // This will be handled by the parent component
        return audioBlob;
      };

      mediaRecorder.start();
      setIsRecording(true);
      setError(null);
    } catch (err) {
      setError('Failed to start recording');
      console.error('Recording error:', err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  const getAudioBlob = useCallback(() => {
    if (audioChunksRef.current.length > 0) {
      return new Blob(audioChunksRef.current, { type: 'audio/webm' });
    }
    return null;
  }, []);

  return {
    isRecording,
    error,
    startRecording,
    stopRecording,
    getAudioBlob
  };
};
