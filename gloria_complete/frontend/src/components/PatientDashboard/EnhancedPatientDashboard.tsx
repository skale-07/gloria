// Enhanced Patient Interface with 5-Category Labeling System
// Categories: (1) memories/reflection, (2) mood, (3) sleep, (4) medication logs, (5) symptoms

import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  IconButton,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Badge,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab
} from '@mui/material';
import PsychologyIcon from '@mui/icons-material/Psychology';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import MemoryIcon from '@mui/icons-material/Memory';
import MoodIcon from '@mui/icons-material/Mood';
import BedtimeIcon from '@mui/icons-material/Bedtime';
import MedicationIcon from '@mui/icons-material/Medication';
import WarningIcon from '@mui/icons-material/Warning';
import { UserProfile, MemoryEntry, saveMemoryEntry, getPatientEntries } from '../../lib/enhanced-auth-service';
import EnhancedGloriaChatbot from '../Chatbot/EnhancedGloriaChatbot';
import TaskDisclaimer from './TaskDisclaimer';
import ThemeMap from '../../features/patients/ThemeMap';
import PatientDataPortfolio from '../../features/data-portfolio/PatientDataPortfolio';

// Category definitions with colors and icons
export const CATEGORIES = {
  MEMORY_REFLECTION: {
    id: 'memory_reflection',
    label: 'Memories/Reflection',
    color: '#278DCF',
    icon: MemoryIcon,
    description: 'Past experiences, stories, and reflections'
  },
  MOOD: {
    id: 'mood',
    label: 'Mood',
    color: '#5BA3D9',
    icon: MoodIcon,
    description: 'Current emotional state and feelings'
  },
  SLEEP: {
    id: 'sleep',
    label: 'Sleep',
    color: '#278DCF',
    icon: BedtimeIcon,
    description: 'Sleep patterns and quality'
  },
  MEDICATION: {
    id: 'medication',
    label: 'Medication',
    color: '#1A6BA3',
    icon: MedicationIcon,
    description: 'Medication logs and adherence'
  },
  SYMPTOMS: {
    id: 'symptoms',
    label: 'Symptoms',
    color: '#278DCF',
    icon: WarningIcon,
    description: 'Health symptoms and cognitive metrics'
  }
};

// Memory themes for subcategorization
export const MEMORY_THEMES = {
  FAMILY: { label: 'Family', color: '#E8F5E8' },
  CHILDHOOD: { label: 'Childhood', color: '#FFF3E0' },
  TRAVEL: { label: 'Travel', color: '#E3F2FD' },
  FOOD: { label: 'Food', color: '#FCE4EC' },
  WORK: { label: 'Work', color: '#F3E5F5' },
  HOBBIES: { label: 'Hobbies', color: '#E0F2F1' },
  RELATIONSHIPS: { label: 'Relationships', color: '#FFF8E1' },
  ACHIEVEMENTS: { label: 'Achievements', color: '#E8EAF6' }
};

interface PatientDashboardProps {
  user: UserProfile;
  caregiverName?: string;
}

const PatientDashboard: React.FC<PatientDashboardProps> = ({ user, caregiverName = "your caregiver" }) => {
  const [entries, setEntries] = useState<(MemoryEntry & { id: string, category: string, themes?: string[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [conversationPhase, setConversationPhase] = useState<'intro' | 'phase1' | 'phase2' | 'phase3' | 'phase4'>('intro');
  const [isFirstTimeUser, setIsFirstTimeUser] = useState(true);
  const [error, setError] = useState<string>('');
  const [currentTab, setCurrentTab] = useState(0);

  useEffect(() => {
    loadPatientData();
    checkIfFirstTimeUser();
  }, [user]);

  const checkIfFirstTimeUser = async () => {
    // Check if user has any previous conversations
    const patientEntries = await getPatientEntries(user.uid);
    setIsFirstTimeUser(patientEntries.length === 0);
  };

  const loadPatientData = async () => {
    try {
      setLoading(true);
      const patientEntries = await getPatientEntries(user.uid);
      
      // Enhance entries with category information
      const enhancedEntries = patientEntries.map(entry => ({
        ...entry,
        category: categorizeEntry(entry),
        themes: extractThemes(entry.text)
      }));
      
      setEntries(enhancedEntries as (MemoryEntry & { id: string, category: string, themes?: string[] })[]);
    } catch (error) {
      console.error('Error loading patient data:', error);
    } finally {
      setLoading(false);
    }
  };

  const categorizeEntry = (entry: MemoryEntry): string => {
    // Use the category from backend if available (AI-powered categorization)
    if (entry.category) {
      return entry.category;
    }
    
    // Fallback to simple keyword-based categorization for older entries
    const text = entry.text.toLowerCase();
    
    if (text.includes('memory') || text.includes('remember') || text.includes('when i was') || text.includes('used to')) {
      return 'memory_reflection';
    }
    if (text.includes('feel') || text.includes('mood') || text.includes('happy') || text.includes('sad') || text.includes('anxious')) {
      return 'mood';
    }
    if (text.includes('sleep') || text.includes('bed') || text.includes('tired') || text.includes('insomnia')) {
      return 'sleep';
    }
    if (text.includes('medication') || text.includes('pill') || text.includes('medicine') || text.includes('took')) {
      return 'medication';
    }
    if (text.includes('pain') || text.includes('ache') || text.includes('symptom') || text.includes('dizzy') || text.includes('confused')) {
      return 'symptoms';
    }
    
    return 'memory_reflection'; // Default category
  };

  const extractThemes = (text: string): string[] => {
    const themes: string[] = [];
    const lowerText = text.toLowerCase();
    
    Object.entries(MEMORY_THEMES).forEach(([key, theme]) => {
      const keywords = getThemeKeywords(key);
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        themes.push(theme.label);
      }
    });
    
    return themes;
  };

  const getThemeKeywords = (themeKey: string): string[] => {
    const keywordMap: { [key: string]: string[] } = {
      FAMILY: ['family', 'mother', 'father', 'grandmother', 'grandfather', 'sister', 'brother', 'mom', 'dad'],
      CHILDHOOD: ['child', 'young', 'kid', 'school', 'play', 'toy', 'childhood'],
      TRAVEL: ['travel', 'trip', 'vacation', 'journey', 'visit', 'went to'],
      FOOD: ['cooking', 'recipe', 'food', 'meal', 'kitchen', 'dinner', 'lunch', 'dish', 'cook'],
      WORK: ['work', 'job', 'office', 'career', 'profession', 'colleague'],
      HOBBIES: ['hobby', 'sport', 'game', 'music', 'art', 'reading', 'gardening'],
      RELATIONSHIPS: ['friend', 'love', 'relationship', 'partner', 'spouse', 'boyfriend', 'girlfriend'],
      ACHIEVEMENTS: ['achievement', 'success', 'accomplish', 'win', 'award', 'graduation']
    };
    
    return keywordMap[themeKey] || [];
  };

  const handleMemorySaved = async (memory: any) => {
    try {
      await loadPatientData();
      setError('');
    } catch (error) {
      console.error('Error handling memory save:', error);
      setError('Failed to save memory');
    }
  };

  const getCategoryIcon = (categoryId: string) => {
    const category = Object.values(CATEGORIES).find(cat => cat.id === categoryId);
    return category ? React.createElement(category.icon) : <PsychologyIcon />;
  };

  const getCategoryColor = (categoryId: string) => {
    const category = Object.values(CATEGORIES).find(cat => cat.id === categoryId);
    return category ? category.color : '#666';
  };

  const filteredEntries = selectedCategory === 'all' 
    ? entries 
    : entries.filter(entry => entry.category === selectedCategory);

  const getCategoryCount = (categoryId: string) => {
    return entries.filter(entry => entry.category === categoryId).length;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome back, {user.displayName || user.email}!
      </Typography>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={currentTab} onChange={(e, newValue) => setCurrentTab(newValue)}>
          <Tab label="Chat & Memories" />
          <Tab label="Theme Map" />
          <Tab label="Data Portfolio" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {currentTab === 0 && (
        <Box>
          {/* Category Filter */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Conversation Categories</Typography>
        <Grid container spacing={1}>
          <Grid item>
            <Chip
              label={`All (${entries.length})`}
              onClick={() => setSelectedCategory('all')}
              color={selectedCategory === 'all' ? 'primary' : 'default'}
              variant={selectedCategory === 'all' ? 'filled' : 'outlined'}
            />
          </Grid>
          {Object.values(CATEGORIES).map(category => (
            <Grid item key={category.id}>
              <Chip
                icon={React.createElement(category.icon)}
                label={`${category.label} (${getCategoryCount(category.id)})`}
                onClick={() => setSelectedCategory(category.id)}
                color={selectedCategory === category.id ? 'primary' : 'default'}
                variant={selectedCategory === category.id ? 'filled' : 'outlined'}
                sx={{ 
                  backgroundColor: selectedCategory === category.id ? category.color : 'transparent',
                  color: selectedCategory === category.id ? 'white' : category.color,
                  borderColor: category.color
                }}
              />
            </Grid>
          ))}
        </Grid>
      </Paper>

      <Grid container spacing={3}>
        {/* Chat Interface */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, height: '600px' }}>
            {/* Task Disclaimer */}
            <TaskDisclaimer patientUid={user.uid} />
            
            <EnhancedGloriaChatbot
              patientUid={user.uid}
              patientName={user.displayName || user.email}
              caregiverName={caregiverName}
              isFirstTimeUser={isFirstTimeUser}
              conversationPhase={conversationPhase}
              onMemorySaved={handleMemorySaved}
              onPhaseChange={setConversationPhase}
            />
          </Paper>
        </Grid>

        {/* Conversation Log */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: '600px', overflow: 'auto' }}>
            <Typography variant="h6" gutterBottom>
              Conversation Log
            </Typography>
            
            {loading ? (
              <CircularProgress />
            ) : filteredEntries.length === 0 ? (
              <Typography color="text.secondary">
                No conversations yet. Start chatting with Gloria!
              </Typography>
            ) : (
              <List>
                {filteredEntries.map((entry, index) => (
                  <React.Fragment key={entry.id}>
                    <ListItem 
                      button 
                      onClick={() => {
                        setSelectedEntry(entry);
                        setDetailDialogOpen(true);
                      }}
                      sx={{ 
                        borderRadius: 1,
                        mb: 1,
                        border: `2px solid ${getCategoryColor(entry.category)}`,
                        '&:hover': {
                          backgroundColor: `${getCategoryColor(entry.category)}20`
                        }
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ backgroundColor: getCategoryColor(entry.category) }}>
                          {getCategoryIcon(entry.category)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box>
                            <Box component="span" sx={{ fontWeight: 'bold', display: 'block' }}>
                              {new Date(entry.createdAt).toLocaleDateString()}
                            </Box>
                            <Box component="span" sx={{ 
                              color: getCategoryColor(entry.category),
                              fontWeight: 'bold',
                              display: 'block'
                            }}>
                              {Object.values(CATEGORIES).find(cat => cat.id === entry.category)?.label}
                            </Box>
                          </Box>
                        }
                        secondary={
                          <Box component="span" sx={{ 
                            display: 'block', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap',
                            color: '#278DCF',
                            fontSize: '0.875rem'
                          }}>
                            {entry.text.substring(0, 100)}...
                          </Box>
                        }
                      />
                      {/* Themes outside of ListItemText to avoid DOM nesting issues */}
                      {entry.themes && entry.themes.length > 0 && (
                        <Box sx={{ mt: 1, ml: 2 }}>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {entry.themes.map(theme => (
                              <Chip
                                key={theme}
                                label={theme}
                                size="small"
                                sx={{ 
                                  backgroundColor: '#278DCF',
                                  color: 'white',
                                  fontSize: '0.75rem',
                                  fontWeight: 500,
                                  '& .MuiChip-label': {
                                    color: 'white'
                                  }
                                }}
                              />
                            ))}
                          </Box>
                        </Box>
                      )}
                    </ListItem>
                    {index < filteredEntries.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Detail Dialog */}
      <Dialog 
        open={detailDialogOpen} 
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ backgroundColor: getCategoryColor(selectedEntry?.category) }}>
              {selectedEntry && getCategoryIcon(selectedEntry.category)}
            </Avatar>
            <Typography variant="h6">
              {selectedEntry && Object.values(CATEGORIES).find(cat => cat.id === selectedEntry.category)?.label}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedEntry && (
            <Box>
              <Typography variant="body1" paragraph>
                {selectedEntry.text}
              </Typography>
              {selectedEntry.themes && selectedEntry.themes.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Memory Themes:</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {selectedEntry.themes.map((theme: string) => (
                      <Chip
                        key={theme}
                        label={theme}
                        sx={{ 
                          backgroundColor: '#278DCF',
                          color: 'white',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          '& .MuiChip-label': {
                            color: 'white'
                          }
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}
              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                Created: {new Date(selectedEntry.createdAt).toLocaleString()}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
        </Box>
      )}

      {/* Theme Map Tab */}
      {currentTab === 1 && (
        <Box sx={{ mt: 2 }}>
          <ThemeMap patientId={user.uid} />
        </Box>
      )}

      {/* Data Portfolio Tab */}
      {currentTab === 2 && (
        <Box sx={{ mt: 2 }}>
          <PatientDataPortfolio />
        </Box>
      )}
    </Box>
  );
};

export default PatientDashboard;
