// Unique ID generator utility
export const uid = () => {
  // Use crypto.randomUUID if available (modern browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback: timestamp + random string
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
};

export default uid;