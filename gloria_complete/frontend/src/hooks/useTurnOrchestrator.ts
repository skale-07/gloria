import { useRef, useState } from "react";

export type OrchestratorState = {
  turn: number;                // increments on each final user msg
  askedThisTurn: boolean;      // ensures one follow-up per turn
  askedAnchors: Set<string>;   // prevent re-asking about same anchor value
  lastSystemMsg?: string;      // de-dupe exact repeats
  lastUserUpdateAt?: number;   // debounce
};

export function useTurnOrchestrator() {
  const [state, setState] = useState<OrchestratorState>({
    turn: 0, 
    askedThisTurn: false, 
    askedAnchors: new Set()
  });
  const cooldownMs = 6000; // minimum spacing for system nudges

  function onFinalUserMessageArrived() {
    setState(s => ({ 
      ...s, 
      turn: s.turn + 1, 
      askedThisTurn: false, 
      lastUserUpdateAt: Date.now() 
    }));
  }

  function shouldAskFollowup(now = Date.now()) {
    return (timeOk(now) && !state.askedThisTurn);
  }

  function timeOk(now: number) {
    return !state.lastUserUpdateAt || (now - state.lastUserUpdateAt) > cooldownMs;
  }

  function markAsked(question: string, anchorValue?: string) {
    setState(s => {
      const set = new Set(s.askedAnchors);
      if (anchorValue) set.add(anchorValue.toLowerCase());
      return { 
        ...s, 
        askedThisTurn: true, 
        lastSystemMsg: question, 
        askedAnchors: set 
      };
    });
  }

  function isDuplicate(question: string) {
    return question.trim() === (state.lastSystemMsg ?? "").trim();
  }

  function anchorAlreadyAsked(val: string) {
    return state.askedAnchors.has(val.toLowerCase());
  }

  function reset() {
    setState({
      turn: 0,
      askedThisTurn: false,
      askedAnchors: new Set()
    });
  }

  return { 
    state, 
    onFinalUserMessageArrived, 
    shouldAskFollowup, 
    markAsked, 
    isDuplicate, 
    anchorAlreadyAsked,
    reset
  };
}
