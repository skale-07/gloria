import { useState, useCallback, useRef } from 'react';

export type ExerciseState = "prompted" | "drafting" | "refining" | "finalized";

export interface RunnerFlags {
  followupSent: boolean;
  lastSystemMsg?: string;
  lastUserUpdateAt?: number;
}

export interface ExerciseDraft {
  text: string;
  modality: 'text' | 'voice';
  timestamp: Date;
}

export interface InteractionLog {
  time: string;
  source: 'user' | 'system';
  text: string;
  modality?: 'text' | 'voice';
}

export interface UseRunnerStateMachineReturn {
  currentState: ExerciseState;
  flags: RunnerFlags;
  drafts: ExerciseDraft[];
  interactionLog: InteractionLog[];
  interimTranscript: string;
  advance: (newState: ExerciseState) => void;
  appendDraft: (text: string, modality: 'text' | 'voice') => void;
  setFollowupSent: (sent: boolean) => void;
  setLastSystemMsg: (msg: string) => void;
  addInteraction: (interaction: InteractionLog) => void;
  setInterimTranscript: (transcript: string) => void;
  shouldEmitFollowup: () => boolean;
  isDuplicateMessage: (message: string) => boolean;
  canTransition: (from: ExerciseState, to: ExerciseState) => boolean;
  reset: () => void;
  getStateInfo: () => { state: ExerciseState; flags: RunnerFlags; draftCount: number };
}

export function useRunnerStateMachine(exerciseId: string): UseRunnerStateMachineReturn {
  const [currentState, setCurrentState] = useState<ExerciseState>('prompted');
  const [flags, setFlags] = useState<RunnerFlags>({
    followupSent: false,
    lastSystemMsg: undefined,
    lastUserUpdateAt: undefined
  });
  const [drafts, setDrafts] = useState<ExerciseDraft[]>([]);
  const [interactionLog, setInteractionLog] = useState<InteractionLog[]>([]);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const canTransition = useCallback((from: ExerciseState, to: ExerciseState): boolean => {
    const validTransitions: Record<ExerciseState, ExerciseState[]> = {
      'prompted': ['drafting'],
      'drafting': ['refining', 'finalized'],
      'refining': ['finalized', 'drafting'],
      'finalized': []
    };
    return validTransitions[from].includes(to);
  }, []);

  const advance = useCallback((newState: ExerciseState) => {
    if (canTransition(currentState, newState)) {
      setCurrentState(newState);
    } else {
      console.warn(`Invalid transition from ${currentState} to ${newState}`);
    }
  }, [currentState, canTransition]);

  const appendDraft = useCallback((text: string, modality: 'text' | 'voice') => {
    const newDraft: ExerciseDraft = {
      text,
      modality,
      timestamp: new Date()
    };
    setDrafts(prev => [...prev, newDraft]);
    
    // Update last user update time for debouncing
    setFlags(prev => ({
      ...prev,
      lastUserUpdateAt: Date.now()
    }));
  }, []);

  const setFollowupSent = useCallback((sent: boolean) => {
    setFlags(prev => ({ ...prev, followupSent: sent }));
  }, []);

  const setLastSystemMsg = useCallback((msg: string) => {
    setFlags(prev => ({ ...prev, lastSystemMsg: msg }));
  }, []);

  const addInteraction = useCallback((interaction: InteractionLog) => {
    setInteractionLog(prev => [...prev, interaction]);
  }, []);

  const updateInterimTranscript = useCallback((transcript: string) => {
    setInterimTranscript(transcript);
  }, []);

  const shouldEmitFollowup = useCallback((): boolean => {
    const now = Date.now();
    const lastUpdate = flags.lastUserUpdateAt || 0;
    const timeSinceLastUpdate = now - lastUpdate;
    
    // Don't emit follow-up if:
    // 1. Already sent one
    // 2. Less than 30 seconds since last user update
    // 3. No drafts yet (first message)
    return !flags.followupSent && 
           timeSinceLastUpdate > 30000 && 
           drafts.length > 0;
  }, [flags.followupSent, flags.lastUserUpdateAt, drafts.length]);

  const isDuplicateMessage = useCallback((message: string): boolean => {
    if (!flags.lastSystemMsg) return false;
    return message.trim().toLowerCase() === flags.lastSystemMsg.trim().toLowerCase();
  }, [flags.lastSystemMsg]);

  const reset = useCallback(() => {
    setCurrentState('prompted');
    setFlags({
      followupSent: false,
      lastSystemMsg: undefined,
      lastUserUpdateAt: undefined
    });
    setDrafts([]);
    setInteractionLog([]);
    setInterimTranscript('');
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }
  }, []);

  const getStateInfo = useCallback(() => ({
    state: currentState,
    flags,
    draftCount: drafts.length
  }), [currentState, flags, drafts.length]);

  return {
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
    setInterimTranscript: updateInterimTranscript,
    shouldEmitFollowup,
    isDuplicateMessage,
    canTransition,
    reset,
    getStateInfo
  };
}