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
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  Alert
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import InsightsIcon from '@mui/icons-material/Insights';
import AssignmentIcon from '@mui/icons-material/Assignment';
import WarningIcon from '@mui/icons-material/Warning';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

const CaregiverDashboard = ({ user }) => {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [interactions, setInteractions] = useState([]);
  const [insights, setInsights] = useState({});
  const [flags, setFlags] = useState([]);
  const [newAssignment, setNewAssignment] = useState({
    patientId: '',
    type: 'memory',
    prompt: '',
    dueDate: ''
  });

  useEffect(() => {
    loadCaregiverData();
  }, [user]);

  const loadCaregiverData = async () => {
    try {
      // Load patients
      const patientsResponse = await fetch(`/api/caregiver/${user.id}/patients`);
      if (patientsResponse.ok) {
        const patientsData = await patientsResponse.json();
        setPatients(patientsData.patients || []);
      }

      // Load insights
      const insightsResponse = await fetch(`/api/caregiver/${user.id}/insights`);
      if (insightsResponse.ok) {
        const insightsData = await insightsResponse.json();
        setInsights(insightsData);
      }

      // Load flags
      const flagsResponse = await fetch(`/api/caregiver/${user.id}/flags`);
      if (flagsResponse.ok) {
        const flagsData = await flagsResponse.json();
        setFlags(flagsData.flags || []);
      }
    } catch (error) {
      console.error('Error loading caregiver data:', error);
    }
  };

  const loadPatientInteractions = async (patientId) => {
    try {
      const response = await fetch(`/api/caregiver/patient/${patientId}/interactions`);
      if (response.ok) {
        const data = await response.json();
        setInteractions(data.interactions || []);
      }
    } catch (error) {
      console.error('Error loading patient interactions:', error);
    }
  };

  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    loadPatientInteractions(patient.id);
  };

  const handleCreateAssignment = async () => {
    try {
      const response = await fetch('/api/caregiver/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newAssignment),
      });

      if (response.ok) {
        setNewAssignment({
          patientId: '',
          type: 'memory',
          prompt: '',
          dueDate: ''
        });
        // Refresh data
        loadCaregiverData();
      }
    } catch (error) {
      console.error('Error creating assignment:', error);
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

  const getFlagSeverity = (flag) => {
    if (flag.severity === 'high') return 'error';
    if (flag.severity === 'medium') return 'warning';
    return 'info';
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Left Sidebar - Interaction Log */}
      <Paper elevation={1} sx={{ width: 400, p: 2, overflow: 'auto' }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PersonIcon />
          Interaction Log
        </Typography>

        {/* Patient Selection */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Select Patient</InputLabel>
          <Select
            value={selectedPatient?.id || ''}
            onChange={(e) => {
              const patient = patients.find(p => p.id === e.target.value);
              handlePatientSelect(patient);
            }}
          >
            {patients.map((patient) => (
              <MenuItem key={patient.id} value={patient.id}>
                {patient.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Divider sx={{ my: 2 }} />

        {/* Interactions List */}
        <List>
          {interactions.map((interaction, index) => (
            <Card key={index} sx={{ mb: 2, cursor: 'pointer' }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Chip 
                    label={interaction.category} 
                    size="small" 
                    sx={{ 
                      backgroundColor: getCategoryColor(interaction.category),
                      color: 'white',
                      fontSize: '0.7rem'
                    }}
                  />
                  <Typography variant="h6" sx={{ ml: 1 }}>
                    {getSentimentIcon(interaction.sentiment)}
                  </Typography>
                </Box>
                
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {interaction.text?.substring(0, 150)}...
                </Typography>
                
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                  {interaction.themes?.slice(0, 3).map((theme) => (
                    <Chip key={theme} label={theme} size="small" variant="outlined" />
                  ))}
                </Box>
                
                <Typography variant="caption" color="text.secondary">
                  {new Date(interaction.created_at).toLocaleString()}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </List>
      </Paper>

      {/* Right Sidebar - Insights & Assignments */}
      <Paper elevation={1} sx={{ width: 400, p: 2, overflow: 'auto' }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <InsightsIcon />
          Insights & Assignments
        </Typography>

        {/* Theme Visualization */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Theme Map
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {insights.themes?.map((theme) => (
                <Chip 
                  key={theme.name} 
                  label={`${theme.name} (${theme.count})`} 
                  size="small"
                  color={theme.count > 5 ? 'primary' : 'default'}
                />
              ))}
            </Box>
          </CardContent>
        </Card>

        {/* Trend Charts */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Weekly Trends
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">Mood Average:</Typography>
              <Typography variant="body2" color="primary">
                {insights.moodAverage || 'N/A'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">Stress Mentions:</Typography>
              <Typography variant="body2" color="secondary">
                {insights.stressMentions || 0}
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Flags Section */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <WarningIcon />
              Flags
            </Typography>
            {flags.map((flag, index) => (
              <Alert key={index} severity={getFlagSeverity(flag)} sx={{ mb: 1 }}>
                {flag.message}
              </Alert>
            ))}
          </CardContent>
        </Card>

        {/* Caregiver Tools */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AssignmentIcon />
              Assign Exercise
            </Typography>
            
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Patient</InputLabel>
              <Select
                value={newAssignment.patientId}
                onChange={(e) => setNewAssignment(prev => ({ ...prev, patientId: e.target.value }))}
              >
                {patients.map((patient) => (
                  <MenuItem key={patient.id} value={patient.id}>
                    {patient.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={newAssignment.type}
                onChange={(e) => setNewAssignment(prev => ({ ...prev, type: e.target.value }))}
              >
                <MenuItem value="memory">Memory Exercise</MenuItem>
                <MenuItem value="mood">Mood Check-in</MenuItem>
                <MenuItem value="medication">Medication Log</MenuItem>
                <MenuItem value="reflection">Reflection Prompt</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Prompt/Instructions"
              multiline
              rows={3}
              value={newAssignment.prompt}
              onChange={(e) => setNewAssignment(prev => ({ ...prev, prompt: e.target.value }))}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Due Date"
              type="date"
              value={newAssignment.dueDate}
              onChange={(e) => setNewAssignment(prev => ({ ...prev, dueDate: e.target.value }))}
              InputLabelProps={{ shrink: true }}
              sx={{ mb: 2 }}
            />

            <Button 
              variant="contained" 
              fullWidth 
              onClick={handleCreateAssignment}
              disabled={!newAssignment.patientId || !newAssignment.prompt}
            >
              Create Assignment
            </Button>
          </CardContent>
        </Card>
      </Paper>
    </Box>
  );
};

export default CaregiverDashboard;
