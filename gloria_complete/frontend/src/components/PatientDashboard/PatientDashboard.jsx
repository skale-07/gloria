import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  Chip,
  Grid,
  Avatar,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Button,
  TextField,
  IconButton
} from '@mui/material';
import ChatBot from '../ChatBot';
import PersonIcon from '@mui/icons-material/Person';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PsychologyIcon from '@mui/icons-material/Psychology';
import MicIcon from '@mui/icons-material/Mic';

const PatientDashboard = ({ user }) => {
  const [memories, setMemories] = useState([]);
  const [themes, setThemes] = useState([]);
  const [streak, setStreak] = useState(0);
  const [todayCheckins, setTodayCheckins] = useState(0);

  useEffect(() => {
    loadPatientData();
  }, [user]);

  const loadPatientData = async () => {
    try {
      // Load memories
      const memoriesResponse = await fetch(`/api/patient/${user.id}/memories`);
      if (memoriesResponse.ok) {
        const memoriesData = await memoriesResponse.json();
        setMemories(memoriesData.memories || []);
      }

      // Load themes
      const themesResponse = await fetch(`/api/patient/${user.id}/themes`);
      if (themesResponse.ok) {
        const themesData = await themesResponse.json();
        setThemes(themesData.themes || []);
      }

      // Load progress data
      const progressResponse = await fetch(`/api/patient/${user.id}/progress`);
      if (progressResponse.ok) {
        const progressData = await progressResponse.json();
        setStreak(progressData.streak || 0);
        setTodayCheckins(progressData.todayCheckins || 0);
      }
    } catch (error) {
      console.error('Error loading patient data:', error);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      '🟦 Memories & Reflections': '#2196F3',
      '🟩 Mood & Sleep': '#4CAF50',
      '🟨 Medication Logs': '#FF9800',
      '🟧 Doctor Suggestions': '#F44336'
    };
    return colors[category] || '#757575';
  };

  const getSentimentIcon = (sentiment) => {
    return sentiment || '😐';
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Left Sidebar - Your Journal */}
      <Paper elevation={1} sx={{ width: 300, p: 2, overflow: 'auto' }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PsychologyIcon />
          Your Journal
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Filter by type:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {['🟦 Memories', '🟩 Mood', '🟨 Medication', '🟧 Doctor'].map((type) => (
              <Chip 
                key={type} 
                label={type} 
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

        <Divider sx={{ my: 2 }} />

        <List>
          {memories.map((memory, index) => (
            <Card key={index} sx={{ mb: 2, cursor: 'pointer' }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Chip 
                    label={memory.category} 
                    size="small" 
                    sx={{ 
                      backgroundColor: getCategoryColor(memory.category),
                      color: 'white',
                      fontSize: '0.7rem'
                    }}
                  />
                  <Typography variant="h6" sx={{ ml: 1 }}>
                    {getSentimentIcon(memory.sentiment)}
                  </Typography>
                </Box>
                
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {memory.text?.substring(0, 100)}...
                </Typography>
                
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                  {memory.themes?.slice(0, 3).map((theme) => (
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
                  {new Date(memory.created_at).toLocaleDateString()}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </List>
      </Paper>

      {/* Center - Conversation */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Doctor Assignment Banner */}
        <Paper elevation={1} sx={{ p: 2, m: 2, backgroundColor: '#e3f2fd' }}>
          <Typography variant="h6" color="primary" gutterBottom>
            📋 Today's Exercise
          </Typography>
          <Typography variant="body1">
            Memory Exercise: Share a story about your first family holiday.
          </Typography>
        </Paper>

        {/* Chat Interface */}
        <Box sx={{ flex: 1, p: 2 }}>
          <ChatBot />
        </Box>

        {/* Voice Input Option */}
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <IconButton color="primary" size="large">
            <MicIcon />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Optional voice input
          </Typography>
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
            <Chip key={theme.name} label={theme.name} size="small" />
          ))}
        </Box>

        {/* Encouragement */}
        <Paper sx={{ p: 2, mt: 2, backgroundColor: '#f3e5f5' }}>
          <Typography variant="body2" color="primary">
            💙 Thanks for sharing—that matters.
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            AI Companion (not human). Not for emergencies.
          </Typography>
        </Paper>
      </Paper>
    </Box>
  );
};

export default PatientDashboard;
