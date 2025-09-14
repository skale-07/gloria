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
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  IconButton,
  Fab,
  Menu,
  MenuItem
} from '@mui/material';
import {
  People as PeopleIcon,
  TrendingUp as TrendingUpIcon,
  Add as AddIcon,
  Psychology as PsychologyIcon,
  Assignment as AssignmentIcon,
  Insights as InsightsIcon,
  Chat as ChatIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Share as ShareIcon,
  Dashboard as DashboardIcon
} from '@mui/icons-material';
import { UserProfile, MemoryEntry, getCaregiverPatients, createPatientAccount, updatePatientProfile, deletePatientProfile } from '../../lib/enhanced-auth-service';
import { uid } from '../../utils/uid';
import { useNavigate } from 'react-router-dom';
import ChatSummaryModal from './ChatSummaryModal';

interface CaregiverDashboardProps {
  user: UserProfile;
}

interface Patient {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
  status: 'active' | 'inactive' | 'pending';
  lastInteraction?: string;
  memoryCount: number;
  themes: string[];
}

const CaregiverDashboard: React.FC<CaregiverDashboardProps> = ({ user }) => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createPatientOpen, setCreatePatientOpen] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [creating, setCreating] = useState(false);
  const [interactionLog, setInteractionLog] = useState<any[]>([]);
  const [themeMap, setThemeMap] = useState<{ [theme: string]: number }>({});
  const [insights, setInsights] = useState({
    totalMemories: 0,
    activePatients: 0,
    weeklyTrend: 0,
    topThemes: [] as string[]
  });
  const [chatSummaryOpen, setChatSummaryOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [editPatientOpen, setEditPatientOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuPatientId, setMenuPatientId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadCaregiverData();
    
    // Refresh data every 30 seconds to show new memories
    const interval = setInterval(() => {
      loadCaregiverData();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [user]);

  const loadCaregiverData = async () => {
    try {
      setLoading(true);
      
      // Load patients
      const caregiverPatients = await getCaregiverPatients(user.uid);
      const mappedPatients: Patient[] = caregiverPatients.map(p => ({
        uid: p.patientUid,
        name: p.patientName,
        email: `${p.patientName.toLowerCase().replace(/\s+/g, '.')}@patient.local`, // TODO: Get actual email from user profile
        createdAt: p.createdAt,
        status: p.status,
        memoryCount: 0,
        themes: []
      }));
      setPatients(mappedPatients);
      
      // Load interaction log (simplified)
      const log = await loadInteractionLog(mappedPatients);
      setInteractionLog(log);
      
      // Calculate theme map
      const themes: { [theme: string]: number } = {};
      log.forEach(entry => {
        entry.themes?.forEach((theme: string) => {
          themes[theme] = (themes[theme] || 0) + 1;
        });
      });
      setThemeMap(themes);
      
      // Calculate insights
      setInsights({
        totalMemories: log.length,
        activePatients: caregiverPatients.filter(p => p.status === 'active').length,
        weeklyTrend: calculateWeeklyTrend(log),
        topThemes: Object.keys(themes).sort((a, b) => themes[b] - themes[a]).slice(0, 5)
      });
      
    } catch (error) {
      setError('Failed to load caregiver data');
      console.error('Error loading caregiver data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInteractionLog = async (patients: Patient[]) => {
    try {
      // Fetch real memories from backend API
      const allMemories = [];
      
      for (const patient of patients) {
        try {
          const response = await fetch(`http://localhost:5000/api/patients/${patient.uid}/memories`);
          if (response.ok) {
            const data = await response.json();
            if (data.status === 'success' && data.memories) {
              // Transform backend memory format to frontend format
              const patientMemories = data.memories.map((memory: any) => ({
                id: memory.id || `memory_${Date.now()}_${Math.random()}`,
                patientName: patient.name,
                text: memory.text || memory.content || memory.memory || 'Memory content',
                themes: memory.themes || memory.metadata?.themes || [],
                sentiment: memory.sentiment || memory.metadata?.sentiment || 'neutral',
                timestamp: memory.createdAt || memory.timestamp || new Date().toISOString(),
                type: memory.type || memory.metadata?.type || 'memory'
              }));
              allMemories.push(...patientMemories);
            }
          }
        } catch (error) {
          console.warn(`Failed to fetch memories for patient ${patient.name}:`, error);
        }
      }
      
      // Sort by timestamp (newest first)
      return allMemories.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
    } catch (error) {
      console.error('Error loading interaction log:', error);
      // Fallback to mock data if backend fails
      return [
        {
          id: '1',
          patientName: 'Maria Garcia',
          text: 'Remembered cooking with grandmother',
          themes: ['Family', 'Cooking', 'Childhood'],
          sentiment: 'positive',
          timestamp: new Date().toISOString(),
          type: 'memory'
        },
        {
          id: '2',
          patientName: 'John Smith',
          text: 'Feeling anxious about doctor visit',
          themes: ['Health', 'Anxiety'],
          sentiment: 'negative',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          type: 'reflection'
        }
      ];
    }
  };

  const calculateWeeklyTrend = (log: any[]) => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentEntries = log.filter(entry => new Date(entry.timestamp) > weekAgo);
    return recentEntries.length;
  };

  const handleOpenChat = (patient: Patient) => {
    setSelectedPatient(patient);
    setChatSummaryOpen(true);
  };

  const handleCloseChatSummary = () => {
    setChatSummaryOpen(false);
    setSelectedPatient(null);
  };

  const handleEditPatient = (patient: Patient) => {
    setEditingPatient(patient);
    setEditForm({ name: patient.name, email: patient.email });
    setEditPatientOpen(true);
    setMenuAnchor(null);
    setMenuPatientId(null);
  };

  const handleDeletePatient = async () => {
    if (!menuPatientId) return;
    
    if (!window.confirm('Are you sure you want to delete this patient? This action cannot be undone.')) {
      return;
    }

    try {
      setDeleting(true);
      await deletePatientProfile(menuPatientId);
      
      // Remove from local state
      setPatients(prev => prev.filter(p => p.uid !== menuPatientId));
      
      setMenuAnchor(null);
      setMenuPatientId(null);
    } catch (error) {
      console.error('Error deleting patient:', error);
      setError('Failed to delete patient');
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdatePatient = async () => {
    if (!editingPatient) return;

    try {
      setCreating(true);
      await updatePatientProfile(editingPatient.uid, {
        patientName: editForm.name,
        // Note: Email updates would require additional Firebase Auth changes
      });
      
      // Update local state
      setPatients(prev => prev.map(p => 
        p.uid === editingPatient.uid 
          ? { ...p, name: editForm.name, email: editForm.email }
          : p
      ));
      
      setEditPatientOpen(false);
      setEditingPatient(null);
      setEditForm({ name: '', email: '' });
    } catch (error) {
      console.error('Error updating patient:', error);
      setError('Failed to update patient');
    } finally {
      setCreating(false);
    }
  };

  const openMenu = (event: React.MouseEvent<HTMLElement>, patientId: string) => {
    setMenuAnchor(event.currentTarget);
    setMenuPatientId(patientId);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuPatientId(null);
  };

  const handleCreatePatient = async () => {
    if (!newPatient.name || !newPatient.email || !newPatient.password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setCreating(true);
      setError('');
      
      const result = await createPatientAccount(
        newPatient.email,
        newPatient.password,
        newPatient.name,
        user.uid
      );
      
      // Add to local state
      setPatients(prev => [...prev, {
        uid: result.userProfile.uid,
        name: newPatient.name,
        email: newPatient.email,
        createdAt: new Date().toISOString(),
        status: 'active',
        memoryCount: 0,
        themes: []
      }]);
      
      // Reset form
      setNewPatient({ name: '', email: '', password: '' });
      setCreatePatientOpen(false);
      
    } catch (error) {
      console.error('Error creating patient:', error);
      setError('Failed to create patient profile');
    } finally {
      setCreating(false);
    }
  };

  const getThemeColor = (theme: string) => {
    const colors: { [key: string]: string } = {
      'Family': '#e3f2fd',
      'Cooking': '#f3e5f5',
      'Childhood': '#e8f5e8',
      'Health': '#fff3e0',
      'Anxiety': '#ffebee',
      'Joy': '#f1f8e9',
      'Travel': '#e0f2f1',
      'Work': '#fce4ec'
    };
    return colors[theme] || '#f5f5f5';
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '#4caf50';
      case 'negative': return '#f44336';
      case 'neutral': return '#ff9800';
      default: return '#757575';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', height: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Left Sidebar - Interaction Log */}
      <Paper elevation={1} sx={{ width: 400, p: 2, overflow: 'auto' }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PsychologyIcon />
          Interaction Log
        </Typography>
        
        <Divider sx={{ my: 2 }} />

        <List>
          {interactionLog.map((entry) => (
            <Card key={entry.id} sx={{ mb: 2, cursor: 'pointer' }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" color="primary">
                    {entry.patientName}
                  </Typography>
                  <Chip 
                    label={entry.sentiment} 
                    size="small" 
                    sx={{ 
                      backgroundColor: getSentimentColor(entry.sentiment),
                      color: 'white',
                      fontSize: '0.7rem'
                    }}
                  />
                </Box>
                
                <Typography variant="body2" sx={{ mb: 1 }}>
                  {entry.text.substring(0, 80)}...
                </Typography>
                
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                  {entry.themes?.slice(0, 3).map((theme: string) => (
                    <Chip 
                      key={theme} 
                      label={theme} 
                      size="small" 
                      sx={{ 
                        backgroundColor: getThemeColor(theme),
                        fontSize: '0.7rem'
                      }}
                    />
                  ))}
                </Box>
                
                <Typography variant="caption" color="text.secondary">
                  {new Date(entry.timestamp).toLocaleDateString()}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </List>
      </Paper>

      {/* Center - Patient Management */}
      <Box sx={{ flex: 1, p: 2 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" color="primary">
            Caregiver Dashboard
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<ShareIcon />}
              onClick={() => navigate('/data-portfolio')}
            >
              Data Portfolio
            </Button>
            <Button
              variant="outlined"
              startIcon={<DashboardIcon />}
              onClick={() => navigate('/doctor-dashboard')}
            >
              Doctor Dashboard
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreatePatientOpen(true)}
            >
              Add Patient
            </Button>
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Patients Grid */}
        <Grid container spacing={3}>
          {patients.map((patient) => (
            <Grid item xs={12} sm={6} md={4} key={patient.uid}>
              <Card sx={{ height: '100%', cursor: 'pointer' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                      {patient.name.charAt(0)}
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6">{patient.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {patient.email}
                      </Typography>
                    </Box>
                    <IconButton
                      onClick={(e) => {
                        e.stopPropagation();
                        openMenu(e, patient.uid);
                      }}
                      size="small"
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Box>
                  
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Chip 
                      label={patient.status} 
                      color={patient.status === 'active' ? 'success' : 'default'}
                      size="small"
                    />
                    <Typography variant="body2" color="text.secondary">
                      {patient.memoryCount} memories
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 2 }}>
                    {patient.themes.slice(0, 3).map((theme) => (
                      <Chip 
                        key={theme} 
                        label={theme} 
                        size="small" 
                        sx={{ 
                          backgroundColor: getThemeColor(theme),
                          fontSize: '0.7rem'
                        }}
                      />
                    ))}
                  </Box>
                  
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<ChatIcon />}
                      fullWidth
                      onClick={() => handleOpenChat(patient)}
                    >
                      Open Chat
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<AssignmentIcon />}
                      fullWidth
                    >
                      Assign Task
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Empty State */}
        {patients.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <PeopleIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No patients yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Add your first patient to start managing their memory journey
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreatePatientOpen(true)}
            >
              Add Patient
            </Button>
          </Box>
        )}
      </Box>

      {/* Right Sidebar - Insights */}
      <Paper elevation={1} sx={{ width: 300, p: 2 }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <InsightsIcon />
          Insights & Assignments
        </Typography>

        <Divider sx={{ my: 2 }} />

        {/* Theme Map */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Theme Map
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {Object.entries(themeMap)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 5)
                .map(([theme, count]) => (
                  <Box key={theme} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Chip 
                      label={theme} 
                      size="small" 
                      sx={{ backgroundColor: getThemeColor(theme) }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {count}
                    </Typography>
                  </Box>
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
              <Typography variant="body2">Total Memories</Typography>
              <Typography variant="h6" color="primary">{insights.totalMemories}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2">Active Patients</Typography>
              <Typography variant="h6" color="success.main">{insights.activePatients}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2">This Week</Typography>
              <Typography variant="h6" color="info.main">{insights.weeklyTrend}</Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button variant="outlined" size="small" startIcon={<AssignmentIcon />}>
                Create Assignment
              </Button>
              <Button variant="outlined" size="small" startIcon={<TrendingUpIcon />}>
                View Reports
              </Button>
              <Button variant="outlined" size="small" startIcon={<InsightsIcon />}>
                Generate Insights
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Paper>

      {/* Create Patient Dialog */}
      <Dialog open={createPatientOpen} onClose={() => setCreatePatientOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Patient Profile</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Patient Name"
            value={newPatient.name}
            onChange={(e) => setNewPatient(prev => ({ ...prev, name: e.target.value }))}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={newPatient.email}
            onChange={(e) => setNewPatient(prev => ({ ...prev, email: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Temporary Password"
            type="password"
            value={newPatient.password}
            onChange={(e) => setNewPatient(prev => ({ ...prev, password: e.target.value }))}
            helperText="Patient will use this to log in initially"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreatePatientOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleCreatePatient} 
            variant="contained" 
            disabled={creating}
          >
            {creating ? <CircularProgress size={20} /> : 'Create Patient'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setCreatePatientOpen(true)}
      >
        <AddIcon />
      </Fab>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
      >
        <MenuItem onClick={() => {
          const patient = patients.find(p => p.uid === menuPatientId);
          if (patient) {
            handleEditPatient(patient);
          }
        }}>
          <EditIcon sx={{ mr: 1 }} />
          Edit Patient
        </MenuItem>
        <MenuItem onClick={handleDeletePatient} sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1 }} />
          {deleting ? 'Deleting...' : 'Delete Patient'}
        </MenuItem>
      </Menu>

      {/* Edit Patient Dialog */}
      <Dialog open={editPatientOpen} onClose={() => setEditPatientOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Patient</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Patient Name"
            value={editForm.name}
            onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={editForm.email}
            onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
            helperText="Note: Email changes require re-authentication"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditPatientOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleUpdatePatient} 
            variant="contained" 
            disabled={creating || !editForm.name.trim()}
          >
            {creating ? <CircularProgress size={20} /> : 'Update Patient'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Chat Summary Modal */}
      {selectedPatient && (
        <ChatSummaryModal
          open={chatSummaryOpen}
          onClose={handleCloseChatSummary}
          patientUid={selectedPatient.uid}
          patientName={selectedPatient.name}
        />
      )}
    </Box>
  );
};

export default CaregiverDashboard;