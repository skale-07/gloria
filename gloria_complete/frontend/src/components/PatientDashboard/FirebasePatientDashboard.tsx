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
  Tabs,
  Tab
} from '@mui/material';
import PsychologyIcon from '@mui/icons-material/Psychology';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { UserProfile, MemoryEntry, saveMemoryEntry, getPatientEntries, updateProvisionalEntries } from '../../lib/enhanced-auth-service';
import { uniqueId } from '../../lib/firebase-utils';
import GloriaChatbot from '../Chatbot/GloriaChatbot';
import ThemeMap from '../../features/patients/ThemeMap';
import PatientDataPortfolio from '../../features/data-portfolio/PatientDataPortfolio';

interface PatientDashboardProps {
  user: UserProfile;
}

const PatientDashboard: React.FC<PatientDashboardProps> = ({ user }) => {
  const [entries, setEntries] = useState<(MemoryEntry & { id: string, displayCategory?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [themes, setThemes] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [todayCheckins, setTodayCheckins] = useState(0);
  const [error, setError] = useState('');
  const [showDemoPrompt, setShowDemoPrompt] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);

  useEffect(() => {
    loadPatientData();
  }, [user]);

  const loadPatientData = async () => {
    try {
      setLoading(true);
      const patientEntries = await getPatientEntries(user.uid);
      
      // Enhance entries to use backend category when available
      const enhancedEntries = patientEntries.map(entry => {
        const backendCategory = entry.category;
        const frontendCategory = entry.type;
        const finalCategory = backendCategory || frontendCategory;
        
        // Log when backend categorization is used
        if (backendCategory && backendCategory !== frontendCategory) {
          console.log(`✅ Using AI categorization: "${backendCategory}" (was "${frontendCategory}")`);
        }
        
        return {
          ...entry,
          // Use backend category if available, otherwise fall back to type
          displayCategory: finalCategory
        };
      });
      
      setEntries(enhancedEntries as (MemoryEntry & { id: string, displayCategory?: string })[]);
      
      // Calculate themes
      const themeCounts: { [key: string]: number } = {};
      patientEntries.forEach(entry => {
        entry.themes.forEach(theme => {
          themeCounts[theme] = (themeCounts[theme] || 0) + 1;
        });
      });
      setThemes(Object.keys(themeCounts).sort((a, b) => themeCounts[b] - themeCounts[a]));
      
      // Calculate today's check-ins
      const today = new Date().toDateString();
      const todayCount = patientEntries.filter(entry => 
        new Date(entry.createdAt).toDateString() === today
      ).length;
      setTodayCheckins(todayCount);
      
    } catch (error) {
      setError('Failed to load patient data');
      console.error('Error loading patient data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    try {
      setSending(true);
      setError('');
      
      // Hide demo prompt after first message
      if (showDemoPrompt) {
        setShowDemoPrompt(false);
      }
      
      // Extract themes and sentiment (simplified)
      const themes = extractThemes(message);
      const sentiment = extractSentiment(message);
      const category = categorizeMessage(message);
      
      const entry: Omit<MemoryEntry, 'createdAt' | 'updatedAt'> = {
        type: category,
        text: message,
        themes,
        sentiment,
        source: 'chat',
        provisionalLabel: !user.displayName,
        category: category // Store the category for backend compatibility
      };
      
      const entryId = await saveMemoryEntry(user.uid, entry);
      
      // Add to local state
      const newEntry = {
        id: entryId,
        ...entry,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setEntries(prev => [newEntry, ...prev]);
      setMessage('');
      
      // Update themes
      const updatedThemes = [...new Set([...themes, ...themes])];
      setThemes(prevThemes => [...new Set([...prevThemes, ...themes])]);
      
      // Update today's check-ins
      setTodayCheckins(prev => prev + 1);
      
    } catch (error) {
      setError('Failed to save message');
      console.error('Error saving message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleDemoPrompt = () => {
    const demoText = "Maria told me about her grandmother teaching her to make paella. She remembers the smell of saffron and the sound of the rice crackling in the pan. It was a special tradition they shared every Sunday.";
    setMessage(demoText);
    setShowDemoPrompt(false);
  };

  const handleMemorySaved = async (memory: any) => {
    try {
      // Reload patient data to show the new memory
      await loadPatientData();
      
      // Show success message
      setError('');
    } catch (error) {
      console.error('Error handling memory save:', error);
      setError('Failed to save memory');
    }
  };

  const extractThemes = (text: string): string[] => {
    const themeWords = {
      family: ['family', 'mother', 'father', 'grandmother', 'grandfather', 'sister', 'brother', 'mom', 'dad'],
      food: ['cooking', 'recipe', 'food', 'meal', 'kitchen', 'dinner', 'lunch', 'dish', 'cook'],
      childhood: ['child', 'young', 'kid', 'school', 'play', 'toy', 'childhood'],
      nature: ['garden', 'tree', 'flower', 'mountain', 'beach', 'sky', 'outdoor'],
      tradition: ['tradition', 'custom', 'ceremony', 'ritual', 'celebration', 'holiday'],
      joy: ['happy', 'joy', 'laugh', 'smile', 'fun', 'enjoy', 'love'],
      stress: ['stress', 'worried', 'anxious', 'difficult', 'hard', 'struggle']
    };
    
    const lowerText = text.toLowerCase();
    const foundThemes = [];
    
    for (const [theme, words] of Object.entries(themeWords)) {
      if (words.some(word => lowerText.includes(word))) {
        foundThemes.push(theme);
      }
    }
    
    return foundThemes.length > 0 ? foundThemes : ['general'];
  };

  const extractSentiment = (text: string): string => {
    const lowerText = text.toLowerCase();
    const positiveWords = ['happy', 'joy', 'love', 'wonderful', 'amazing', 'great', 'beautiful', 'good'];
    const negativeWords = ['sad', 'bad', 'terrible', 'awful', 'hate', 'angry', 'upset', 'worried'];
    
    const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
    
    if (positiveCount > negativeCount) return '🙂';
    if (negativeCount > positiveCount) return '☹️';
    return '😐';
  };

  const categorizeMessage = (text: string): MemoryEntry['type'] => {
    const lowerText = text.toLowerCase();
    
    // Enhanced categorization logic aligned with backend AI categorization
    if (lowerText.includes('medication') || lowerText.includes('pill') || lowerText.includes('medicine') || lowerText.includes('prescription')) {
      return 'medication';
    }
    if (lowerText.includes('pain') || lowerText.includes('ache') || lowerText.includes('symptom') || lowerText.includes('dizzy') || lowerText.includes('confused')) {
      return 'symptoms';
    }
    if (lowerText.includes('sleep') || lowerText.includes('bed') || lowerText.includes('tired') || lowerText.includes('insomnia') || lowerText.includes('wake up')) {
      return 'sleep';
    }
    if (lowerText.includes('mood') || lowerText.includes('feel') || lowerText.includes('emotion') || lowerText.includes('happy') || lowerText.includes('sad') || lowerText.includes('anxious')) {
      return 'mood';
    }
    if (lowerText.includes('memory') || lowerText.includes('remember') || lowerText.includes('past') || lowerText.includes('childhood') || lowerText.includes('used to')) {
      return 'memory_reflection';
    }
    
    return 'memory_reflection'; // Default category
  };

  const getCategoryColor = (type: MemoryEntry['type']) => {
    const colors = {
      memory_reflection: '#278DCF',
      mood: '#5BA3D9',
      sleep: '#278DCF',
      medication: '#1A6BA3',
      symptoms: '#FF6B6B'
    };
    return colors[type] || '#278DCF';
  };

  const getCategoryLabel = (type: MemoryEntry['type']) => {
    const labels = {
      memory_reflection: '🟦 Memory/Reflection',
      mood: '🟩 Mood',
      sleep: '🟪 Sleep',
      medication: '🟨 Medication',
      symptoms: '🟧 Symptoms'
    };
    return labels[type] || 'General';
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#EFEFEF' }}>
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', backgroundColor: 'white' }}>
        <Tabs value={currentTab} onChange={(e, newValue) => setCurrentTab(newValue)}>
          <Tab label="Chat & Journal" />
          <Tab label="Theme Map" />
          <Tab label="Data Portfolio" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {currentTab === 0 && (
        <Box sx={{ display: 'flex', flex: 1 }}>
          {/* Left Sidebar - Your Journal */}
          <Paper elevation={1} sx={{ width: 300, p: 2, overflow: 'auto' }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PsychologyIcon />
          Your Journal
        </Typography>
        
        <Divider sx={{ my: 2 }} />

        {entries.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              No memories saved yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Start chatting with Gloria to save your memories here
            </Typography>
          </Box>
        ) : (
          <List>
            {entries.map((entry) => (
              <Card key={`${entry.id}-${entry.createdAt}-${uniqueId()}`} sx={{ mb: 2, cursor: 'pointer' }}>
                <CardContent sx={{ p: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Chip 
                      label={getCategoryLabel(entry.displayCategory as MemoryEntry['type'])} 
                      size="small" 
                      sx={{ 
                        backgroundColor: getCategoryColor(entry.displayCategory as MemoryEntry['type']),
                        color: 'white',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        '& .MuiChip-label': {
                          color: 'white',
                          fontWeight: 600
                        }
                      }}
                    />
                    <Typography variant="h6" sx={{ ml: 1 }}>
                      {entry.sentiment}
                    </Typography>
                  </Box>
                  
                  <Typography variant="body2" sx={{ mb: 1, color: '#278DCF' }}>
                    {entry.text.substring(0, 100)}...
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {entry.themes.slice(0, 3).map((theme) => (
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
                  
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </List>
        )}
      </Paper>

      {/* Center - Conversation */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Dynamic Chatbot Interface */}
        <Box sx={{ flex: 1, p: 2 }}>
          <GloriaChatbot
            patientUid={user.uid}
            patientName={user.displayName || 'Patient'}
            caregiverUid={user.caregiverId}
            onMemorySaved={handleMemorySaved}
          />
        </Box>
      </Box>

      {/* Right Sidebar - Progress */}
      <Paper elevation={1} sx={{ width: 250, p: 2 }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TrendingUpIcon />
          Progress
        </Typography>

        {/* Daily Streak */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h4" color="primary">
              {streak}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Day Streak
            </Typography>
          </CardContent>
        </Card>

        {/* Today's Check-ins */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h4" color="secondary">
              {todayCheckins}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Today's Check-ins
            </Typography>
          </CardContent>
        </Card>

        {/* Common Themes */}
        <Typography variant="h6" gutterBottom>
          This Week's Themes
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {themes.slice(0, 5).map((theme) => (
            <Chip key={theme} label={theme} size="small" />
          ))}
        </Box>

        {/* Encouragement */}
        <Paper sx={{ p: 2, mt: 2, backgroundColor: '#F5F8FA' }}>
          <Typography variant="body2" color="primary">
            💙 Thanks for sharing—that matters.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            AI Companion (not human). Not for emergencies.
          </Typography>
        </Paper>
          </Paper>
        </Box>
      )}

      {/* Theme Map Tab */}
      {currentTab === 1 && (
        <Box sx={{ flex: 1, p: 2 }}>
          <ThemeMap patientId={user.uid} />
        </Box>
      )}

      {/* Data Portfolio Tab */}
      {currentTab === 2 && (
        <Box sx={{ flex: 1, p: 2 }}>
          <PatientDataPortfolio />
        </Box>
      )}
    </Box>
  );
};

export default PatientDashboard;
