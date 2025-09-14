import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Fab,
  Chip,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  Divider,
  CardActions
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  Person as PersonIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Timeline as TimelineIcon,
  Psychology as PsychologyIcon,
  AutoAwesome as AutoAwesomeIcon,
  Share as ShareIcon,
  Dashboard as DashboardIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Patient, getPatientInitials, formatPatientDisplayName } from '../../types/Patient';
import { PatientCard } from './PatientCard';

export interface PatientsGridProps {
  patients: Patient[];
  onCreatePatient: (patient: Partial<Patient>) => Promise<void>;
  onCreateDemoPatient: () => Promise<void>;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  onDeletePatient: (id: string) => Promise<void>;
  loading?: boolean;
  error?: string;
}

export const EnhancedPatientsGrid: React.FC<PatientsGridProps> = ({
  patients,
  onCreatePatient,
  onCreateDemoPatient,
  onUpdatePatient,
  onDeletePatient,
  loading = false,
  error
}) => {
  const navigate = useNavigate();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuPatientId, setMenuPatientId] = useState<string | null>(null);
  const [isCreatingDemo, setIsCreatingDemo] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    dateOfBirth: '',
    pronouns: '',
    primaryLanguage: '',
    conditions: '',
    preferences: '',
    triggers: '',
    tags: '',
    notes: ''
  });

  const resetForm = () => {
    setFormData({
      name: '',
      dateOfBirth: '',
      pronouns: '',
      primaryLanguage: '',
      conditions: '',
      preferences: '',
      triggers: '',
      tags: '',
      notes: ''
    });
  };

  const handleCreatePatient = async () => {
    if (!formData.name.trim()) {
      return;
    }

    try {
      const patientData: Partial<Patient> = {
        name: formData.name.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        pronouns: formData.pronouns || undefined,
        primaryLanguage: formData.primaryLanguage || undefined,
        conditions: formData.conditions ? formData.conditions.split(',').map(c => c.trim()).filter(Boolean) : [],
        preferences: formData.preferences ? formData.preferences.split(',').map(p => p.trim()).filter(Boolean) : [],
        triggers: formData.triggers ? formData.triggers.split(',').map(t => t.trim()).filter(Boolean) : [],
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
        notes: formData.notes || undefined
      };

      await onCreatePatient(patientData);
      setCreateDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error creating patient:', error);
    }
  };

  const handleCreateDemoPatient = async () => {
    try {
      setIsCreatingDemo(true);
      await onCreateDemoPatient();
    } catch (error) {
      console.error('Error creating demo patient:', error);
    } finally {
      setIsCreatingDemo(false);
    }
  };

  const handleUpdatePatient = async () => {
    if (!selectedPatient) return;
    
    try {
      const updates: Partial<Patient> = {
        name: formData.name.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        pronouns: formData.pronouns || undefined,
        primaryLanguage: formData.primaryLanguage || undefined,
        conditions: formData.conditions ? formData.conditions.split(',').map(c => c.trim()).filter(Boolean) : [],
        preferences: formData.preferences ? formData.preferences.split(',').map(p => p.trim()).filter(Boolean) : [],
        triggers: formData.triggers ? formData.triggers.split(',').map(t => t.trim()).filter(Boolean) : [],
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
        notes: formData.notes || undefined
      };

      await onUpdatePatient(selectedPatient.id, updates);
      setEditDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error updating patient:', error);
    }
  };

  const handleDeletePatient = async () => {
    if (!menuPatientId) return;
    
    try {
      await onDeletePatient(menuPatientId);
      setMenuAnchor(null);
      setMenuPatientId(null);
    } catch (error) {
      console.error('Error deleting patient:', error);
    }
  };

  const openEditDialog = (patient: Patient) => {
    setSelectedPatient(patient);
    setFormData({
      name: patient.name,
      dateOfBirth: patient.dateOfBirth || '',
      pronouns: patient.pronouns || '',
      primaryLanguage: patient.primaryLanguage || '',
      conditions: patient.conditions?.join(', ') || '',
      preferences: patient.preferences?.join(', ') || '',
      triggers: patient.triggers?.join(', ') || '',
      tags: patient.tags?.join(', ') || '',
      notes: patient.notes || ''
    });
    setEditDialogOpen(true);
  };

  const openMenu = (event: React.MouseEvent<HTMLElement>, patientId: string) => {
    setMenuAnchor(event.currentTarget);
    setMenuPatientId(patientId);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuPatientId(null);
  };

  const handlePatientClick = (patientId: string) => {
    navigate(`/caregiver/patients/${patientId}`);
  };

  // Empty state
  if (patients.length === 0 && !loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <PersonIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h5" gutterBottom>
          No patients yet
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Create your first patient profile to start capturing memories
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            size="large"
          >
            Create Patient
          </Button>
          <Button
            variant="outlined"
            startIcon={<AutoAwesomeIcon />}
            onClick={handleCreateDemoPatient}
            disabled={isCreatingDemo}
            size="large"
          >
            {isCreatingDemo ? 'Creating...' : 'Use Demo Patient'}
          </Button>
        </Box>
        
        {/* Create Patient Dialog */}
        <CreatePatientDialog
          open={createDialogOpen}
          onClose={() => setCreateDialogOpen(false)}
          onSubmit={handleCreatePatient}
          formData={formData}
          setFormData={setFormData}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Patient Profiles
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
            variant="outlined"
            startIcon={<AutoAwesomeIcon />}
            onClick={handleCreateDemoPatient}
            disabled={isCreatingDemo}
          >
            {isCreatingDemo ? 'Creating...' : 'Demo Patient'}
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => window.location.href = '/caregiver/patients/new'}
          >
            New Patient
          </Button>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => {}} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Patients Grid */}
      <Grid container spacing={3}>
        {patients.map((patient) => (
          <Grid item xs={12} sm={6} md={4} key={patient.id}>
            <PatientCard
              patient={patient}
              onClick={() => handlePatientClick(patient.id)}
              onMenuClick={(e) => openMenu(e, patient.id)}
              onTimelineClick={() => handlePatientClick(patient.id)}
              onThemeMapClick={() => navigate(`/caregiver/patients/${patient.id}/theme-map`)}
            />
          </Grid>
        ))}
      </Grid>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="add patient"
        sx={{ position: 'fixed', bottom: 16, right: 16 }}
        onClick={() => setCreateDialogOpen(true)}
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
          const patient = patients.find(p => p.id === menuPatientId);
          if (patient) {
            openEditDialog(patient);
            closeMenu();
          }
        }}>
          <EditIcon sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={() => {
          handlePatientClick(menuPatientId!);
          closeMenu();
        }}>
          <TimelineIcon sx={{ mr: 1 }} />
          View Timeline
        </MenuItem>
        <MenuItem onClick={() => {
          navigate(`/patients/${menuPatientId}/theme-map`);
          closeMenu();
        }}>
          <PsychologyIcon sx={{ mr: 1 }} />
          Theme Map
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleDeletePatient} sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Create Patient Dialog */}
      <CreatePatientDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onSubmit={handleCreatePatient}
        formData={formData}
        setFormData={setFormData}
      />

      {/* Edit Patient Dialog */}
      <EditPatientDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        onSubmit={handleUpdatePatient}
        formData={formData}
        setFormData={setFormData}
        patient={selectedPatient}
      />
    </Box>
  );
};

// Create Patient Dialog Component
interface CreatePatientDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  formData: any;
  setFormData: (data: any) => void;
}

const CreatePatientDialog: React.FC<CreatePatientDialogProps> = ({
  open,
  onClose,
  onSubmit,
  formData,
  setFormData
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Create New Patient</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Patient Name *"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            sx={{ mb: 2 }}
          />
          
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                margin="dense"
                label="Date of Birth"
                type="date"
                fullWidth
                variant="outlined"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                margin="dense"
                label="Pronouns"
                fullWidth
                variant="outlined"
                value={formData.pronouns}
                onChange={(e) => setFormData({ ...formData, pronouns: e.target.value })}
                placeholder="e.g., she/her, he/him, they/them"
              />
            </Grid>
          </Grid>

          <TextField
            margin="dense"
            label="Primary Language"
            fullWidth
            variant="outlined"
            value={formData.primaryLanguage}
            onChange={(e) => setFormData({ ...formData, primaryLanguage: e.target.value })}
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Conditions (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.conditions}
            onChange={(e) => setFormData({ ...formData, conditions: e.target.value })}
            placeholder="e.g., Alzheimer's (early), Dementia"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Preferences (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.preferences}
            onChange={(e) => setFormData({ ...formData, preferences: e.target.value })}
            placeholder="e.g., classical music, nature, family photos"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Triggers to Avoid (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.triggers}
            onChange={(e) => setFormData({ ...formData, triggers: e.target.value })}
            placeholder="e.g., loud noises, crowded spaces"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Tags (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="e.g., family, childhood, music"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Notes"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!formData.name.trim()}>
            Create Patient
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

// Edit Patient Dialog Component
interface EditPatientDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  formData: any;
  setFormData: (data: any) => void;
  patient: Patient | null;
}

const EditPatientDialog: React.FC<EditPatientDialogProps> = ({
  open,
  onClose,
  onSubmit,
  formData,
  setFormData,
  patient
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  if (!patient) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Edit Patient: {patient.name}</DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Patient Name *"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            sx={{ mb: 2 }}
          />
          
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                margin="dense"
                label="Date of Birth"
                type="date"
                fullWidth
                variant="outlined"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                margin="dense"
                label="Pronouns"
                fullWidth
                variant="outlined"
                value={formData.pronouns}
                onChange={(e) => setFormData({ ...formData, pronouns: e.target.value })}
                placeholder="e.g., she/her, he/him, they/them"
              />
            </Grid>
          </Grid>

          <TextField
            margin="dense"
            label="Primary Language"
            fullWidth
            variant="outlined"
            value={formData.primaryLanguage}
            onChange={(e) => setFormData({ ...formData, primaryLanguage: e.target.value })}
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Conditions (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.conditions}
            onChange={(e) => setFormData({ ...formData, conditions: e.target.value })}
            placeholder="e.g., Alzheimer's (early), Dementia"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Preferences (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.preferences}
            onChange={(e) => setFormData({ ...formData, preferences: e.target.value })}
            placeholder="e.g., classical music, nature, family photos"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Triggers to Avoid (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.triggers}
            onChange={(e) => setFormData({ ...formData, triggers: e.target.value })}
            placeholder="e.g., loud noises, crowded spaces"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Tags (comma-separated)"
            fullWidth
            variant="outlined"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="e.g., family, childhood, music"
            sx={{ mt: 2 }}
          />

          <TextField
            margin="dense"
            label="Notes"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!formData.name.trim()}>
            Update Patient
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
