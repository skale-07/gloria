// anchorHelpers.ts
// Helper functions for anchor extraction and selection

export interface Anchor {
  type: string;
  value: string;
}

export interface AnchorsResponse {
  anchors?: {
    sensory?: string[];
    people?: string[];
    place?: string[];
    objects?: string[];
    activities?: string[];
    time_markers?: string[];
    emotions?: string[];
  };
  top_anchor?: Anchor;
}

/**
 * Pick the top anchor avoiding repeats from previous turns
 */
export function pickTopAnchorAvoidingRepeats(
  anchors: AnchorsResponse, 
  alreadyAsked: (val: string) => boolean
): Anchor | null {
  const order = ["sensory", "people", "place", "objects", "activities", "time_markers", "emotions"];
  
  // Try each category in priority order
  for (const type of order) {
    const arr = anchors?.anchors?.[type as keyof typeof anchors.anchors] ?? [];
    for (const val of arr) {
      if (val && !alreadyAsked(val)) {
        return { type, value: val };
      }
    }
  }
  
  // Fallback: use top_anchor if available and not already asked
  if (anchors?.top_anchor?.value && !alreadyAsked(anchors.top_anchor.value)) {
    return anchors.top_anchor;
  }
  
  // Last resort: first available anchor
  for (const type of order) {
    const arr = anchors?.anchors?.[type as keyof typeof anchors.anchors] ?? [];
    if (arr.length > 0) {
      return { type, value: arr[0] };
    }
  }
  
  return null;
}

/**
 * Extract noun phrases as fallback when AI anchor extraction fails
 */
export function extractNounPhrases(text: string): string[] {
  // Simple noun phrase extraction - look for capitalized words and common nouns
  const words = text.split(/\s+/);
  const nounPhrases: string[] = [];
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i].toLowerCase().replace(/[^\w]/g, '');
    
    // Check for capitalized words (likely proper nouns)
    if (words[i][0] === words[i][0].toUpperCase() && word.length > 2) {
      nounPhrases.push(words[i]);
    }
    
    // Check for common nouns
    const commonNouns = [
      'house', 'home', 'kitchen', 'room', 'car', 'dog', 'cat', 'book', 'music', 
      'food', 'cake', 'coffee', 'tea', 'water', 'tree', 'flower', 'garden',
      'school', 'work', 'church', 'park', 'beach', 'mountain', 'river',
      'mother', 'father', 'brother', 'sister', 'friend', 'teacher', 'doctor'
    ];
    
    if (commonNouns.includes(word)) {
      nounPhrases.push(words[i]);
    }
  }
  
  return [...new Set(nounPhrases)]; // Remove duplicates
}

/**
 * Generate a fallback question when no anchors are available
 */
export function generateFallbackQuestion(text: string): string {
  const nounPhrases = extractNounPhrases(text);
  
  if (nounPhrases.length > 0) {
    const noun = nounPhrases[0];
    const questions = [
      `Tell me more about ${noun}.`,
      `What was special about ${noun}?`,
      `How did ${noun} make you feel?`,
      `What do you remember most about ${noun}?`,
      `Can you describe ${noun} in more detail?`
    ];
    return questions[Math.floor(Math.random() * questions.length)];
  }
  
  // Generic fallback
  return "What else do you remember about that moment?";
}

/**
 * Check if we should suggest refining based on turn count and content length
 */
export function shouldSuggestRefine(turn: number, totalChars: number): boolean {
  return turn >= 3 || totalChars >= 350;
}
