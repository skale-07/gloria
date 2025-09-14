// types/Patient.ts
// Enhanced Patient data model for caregiver patient profiles

export interface Contact {
  name: string;
  relation: string;
  phone?: string;
}

export interface Patient {
  id: string;
  caregiverId: string;       // implicit from session/server
  createdAt: string;         // ISO
  updatedAt: string;         // ISO
  name: string;              // required
  dateOfBirth?: string;      // ISO
  pronouns?: string;
  primaryLanguage?: string;
  conditions?: string[];    // e.g., ["Alzheimer's (early)"]
  preferences?: string[];    // music/foods/places
  triggers?: string[];       // avoid
  contacts?: Contact[];
  tags: string[];            // e.g., ["family","baltimore"]
  photoUrl?: string;
  notes?: string;
  archived?: boolean;
  
  // Legacy fields for backward compatibility
  age?: number;
  lastUpdated?: string;
  memoryCount?: number;
  status?: 'active' | 'inactive';
}

export interface Memory {
  id: string;
  text: string;
  tags: string[];
  emotions: string[];
  createdAt: string;
  importance: number;
  patientId: string;
  places?: string[];
  people?: string[];
}

export interface ThemeMapNode {
  id: string;
  type: 'Memory' | 'Theme' | 'Emotion' | 'Place' | 'Person';
  label: string;
  data?: any;
}

export interface ThemeMapEdge {
  source: string;
  target: string;
  type: 'HAS_THEME' | 'HAS_EMOTION' | 'MENTIONS_PLACE' | 'MENTIONS_PERSON';
}

export interface ThemeMap {
  nodes: ThemeMapNode[];
  edges: ThemeMapEdge[];
}

// Demo preset data
export interface DemoPreset {
  name: string;
  dateOfBirth: string;
  pronouns: string;
  primaryLanguage: string;
  conditions: string[];
  preferences: string[];
  triggers: string[];
  tags: string[];
  notes: string;
  memories: {
    text: string;
    tags: string[];
    emotions: string[];
    places: string[];
    people: string[];
  }[];
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    name: "Demo Patient",
    dateOfBirth: "1952-03-15",
    pronouns: "she/her",
    primaryLanguage: "English",
    conditions: ["Alzheimer's (early stage)"],
    preferences: ["classical music", "gardening", "family photos"],
    triggers: ["loud noises", "crowded spaces"],
    tags: ["family", "music", "nature", "nostalgic"],
    notes: "Loves sharing stories about her childhood and family. Responds well to music and visual cues.",
    memories: [
      {
        text: "I remember camping at the Grand Canyon with my family when I was 12. The Milky Way was so bright that night, and we could hear wolves howling in the distance. My grandfather told us stories around the campfire, and the smell of pine trees filled the air.",
        tags: ["childhood", "holiday", "grand canyon", "nature", "family"],
        emotions: ["happy", "awe", "nostalgic"],
        places: ["Grand Canyon", "campground"],
        people: ["grandfather", "family"]
      },
      {
        text: "My grandfather's kitchen on Sunday mornings was magical. He would make pancakes while listening to classical music on the radio. The smell of cardamom and cinnamon filled the house, and I would help him set the table while he told me stories about his childhood in Italy.",
        tags: ["family", "cooking", "sunday", "spices", "grandfather"],
        emotions: ["comfort", "nostalgia", "joy", "love"],
        places: ["grandfather's kitchen", "home"],
        people: ["grandfather"]
      },
      {
        text: "My first pet was a golden retriever named Buddy. He would wait for me at the bus stop every day after school, and we'd play fetch in the backyard until dinner time. He was the best listener and never judged me when I had a bad day.",
        tags: ["pet", "play", "backyard", "childhood", "companionship"],
        emotions: ["joy", "love", "comfort"],
        places: ["backyard", "bus stop"],
        people: ["Buddy"]
      }
    ]
  }
];

// Helper functions
export const calculateAge = (dateOfBirth: string): number => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

export const formatPatientDisplayName = (patient: Patient): string => {
  const age = patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : patient.age;
  return age ? `${patient.name}, ${age}` : patient.name;
};

export const getPatientInitials = (name: string): string => {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
};
