import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Tabs,
  Tab,
  Chip,
  Avatar,
  Grid,
  TextField,
  Alert,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Add as AddIcon,
  Timeline as TimelineIcon,
  Person as PersonIcon,
  Memory as MemoryIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { MemoryExerciseRunner, ExerciseTemplate } from '../Exercise/MemoryExerciseRunner';
import { EXERCISE_TEMPLATES } from '../../data/exerciseTemplates';
import { Patient, Memory } from '../../types/Patient';
import { TimelineComponent } from './TimelineComponent';
import ThemeMap from '../../features/patients/ThemeMap';
import DynamicExerciseAssignment from './DynamicExerciseAssignment';

export interface PatientDetailProps {
  patient: Patient | null;
  memories: Memory[];
  onUpdatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  onCreateExercise: (patientId: string, template: ExerciseTemplate) => Promise<string>;
  onSearchMemories: (patientId: string, query: string) => Promise<Memory[]>;
  loading?: boolean;
  error?: string;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`patient-tabpanel-${index}`}
      aria-labelledby={`patient-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export const PatientDetail: React.FC<PatientDetailProps> = ({
  patient,
  memories,
  onUpdatePatient,
  onCreateExercise,
  onSearchMemories,
  loading = false,
  error
}) => {
  const navigate = useNavigate();
  const { patientId } = useParams<{ patientId: string }>();
  const [tabValue, setTabValue] = useState(0);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [exerciseDialogOpen, setExerciseDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ExerciseTemplate | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Memory[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [patientThemes, setPatientThemes] = useState<string[]>([]);

  // Form state for editing
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    tags: '',
    notes: '',
    status: 'active' as 'active' | 'inactive'
  });

  useEffect(() => {
    if (patient) {
      setFormData({
        name: patient.name,
        age: patient.age?.toString() || '',
        tags: patient.tags.join(', '),
        notes: patient.notes || '',
        status: patient.status || 'active'
      });
    }
  }, [patient]);

  // Fetch patient themes for exercise recommendations
  useEffect(() => {
    const fetchPatientThemes = async () => {
      if (!patientId) return;
      
      try {
        const response = await fetch(`/api/patients/${patientId}/theme-map`);
        if (response.ok) {
          const themeData = await response.json();
          const themes = themeData.nodes
            ?.filter((node: any) => node.type === 'Theme')
            ?.map((node: any) => node.label) || [];
          setPatientThemes(themes);
        }
      } catch (error) {
        console.error('Error fetching patient themes:', error);
        // Fallback to using patient tags as themes
        if (patient) {
          setPatientThemes(patient.tags);
        }
      }
    };

    fetchPatientThemes();
  }, [patientId, patient]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleUpdatePatient = async () => {
    if (!patient) return;
    
    try {
      const tags = formData.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      await onUpdatePatient(patient.id, {
        name: formData.name,
        age: formData.age ? parseInt(formData.age) : undefined,
        tags,
        status: formData.status,
        notes: formData.notes || undefined
      });
      setEditDialogOpen(false);
    } catch (error) {
      console.error('Error updating patient:', error);
    }
  };

  const handleStartExercise = async (template: ExerciseTemplate) => {
    if (!patientId) return;
    
    try {
      const exerciseId = await onCreateExercise(patientId, template);
      setExerciseDialogOpen(false);
      // Navigate to exercise or show exercise runner
      console.log('Created exercise:', exerciseId);
    } catch (error) {
      console.error('Error creating exercise:', error);
    }
  };

  const handleSearch = async () => {
    if (!patientId || !searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await onSearchMemories(patientId, searchQuery.trim());
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching memories:', error);
    } finally {
      setIsSearching(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (!patient) {
    return (
      <Box textAlign="center" py={8}>
        <Typography variant="h6" color="text.secondary">
          Patient not found
        </Typography>
        <Button onClick={() => navigate('/dashboard')} sx={{ mt: 2 }}>
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Header */}
      <Box display="flex" alignItems="center" mb={3}>
        <IconButton onClick={() => navigate('/dashboard')} sx={{ mr: 1 }}>
          <ArrowBackIcon />
        </IconButton>
        <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
          {patient.name.charAt(0).toUpperCase()}
        </Avatar>
        <Box flex={1}>
          <Typography variant="h4" component="h1">
            {patient.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {patient.age && `Age: ${patient.age} • `}
            {patient.memoryCount} memories • Last updated: {new Date(patient.updatedAt || patient.lastUpdated || patient.createdAt).toLocaleDateString()}
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={() => setEditDialogOpen(true)}
        >
          Edit Profile
        </Button>
      </Box>

      {/* Tags */}
      <Box mb={3}>
        {patient.tags.map((tag, index) => (
          <Chip
            key={index}
            label={tag}
            color="primary"
            variant="outlined"
            sx={{ mr: 1, mb: 1 }}
          />
        ))}
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label="Overview" />
          <Tab label="Exercises" />
          <Tab label="Timeline" />
          <Tab label="Theme Map" />
        </Tabs>
      </Box>

      {/* Overview Tab */}
      <TabPanel value={tabValue} index={0}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Demographics
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  <strong>Name:</strong> {patient.name}
                </Typography>
                {patient.age && (
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    <strong>Age:</strong> {patient.age}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  <strong>Status:</strong> {patient.status}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  <strong>Memory Count:</strong> {patient.memoryCount}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Last Updated:</strong> {new Date(patient.updatedAt || patient.lastUpdated || patient.createdAt).toLocaleString()}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Notes
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {patient.notes || 'No notes available'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Exercises Tab */}
      <TabPanel value={tabValue} index={1}>
        {patient ? (
          <DynamicExerciseAssignment
            patient={patient}
            patientThemes={patientThemes}
            onAssignExercise={handleStartExercise}
          />
        ) : (
          <Box textAlign="center" py={4}>
            <Typography color="text.secondary">
              No patient selected
            </Typography>
          </Box>
        )}
      </TabPanel>

      {/* Timeline Tab */}
      <TabPanel value={tabValue} index={2}>
        {patientId ? (
          <TimelineComponent patientId={patientId} />
        ) : (
          <Box textAlign="center" py={4}>
            <Typography color="text.secondary">
              No patient selected
            </Typography>
          </Box>
        )}
      </TabPanel>

      {/* Theme Map Tab */}
      <TabPanel value={tabValue} index={3}>
        {patientId ? (
          <ThemeMap patientId={patientId} />
        ) : (
          <Box textAlign="center" py={4}>
            <Typography color="text.secondary">
              No patient selected
            </Typography>
          </Box>
        )}
      </TabPanel>

      {/* Edit Patient Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Patient</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Name"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Age"
            type="number"
            fullWidth
            variant="outlined"
            value={formData.age}
            onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Tags (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.tags}
            onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
            placeholder="family, childhood, travel"
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Notes"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleUpdatePatient} variant="contained" disabled={!formData.name.trim()}>
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
