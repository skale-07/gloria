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
  Alert
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreVertIcon,
  Person as PersonIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export interface Patient {
  id: string;
  name: string;
  age?: number;
  lastUpdated: string;
  tags: string[];
  memoryCount: number;
  status: 'active' | 'inactive';
  notes?: string;
}

export interface PatientsGridProps {
  patients: Patient[];
  onCreatePatient: (patient: Omit<Patient, 'id' | 'lastUpdated' | 'memoryCount'>) => Promise<void>;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => Promise<void>;
  onDeletePatient: (id: string) => Promise<void>;
  loading?: boolean;
  error?: string;
}

export const PatientsGrid: React.FC<PatientsGridProps> = ({
  patients,
  onCreatePatient,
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
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    tags: '',
    notes: '',
    status: 'active' as 'active' | 'inactive'
  });

  const handleCreatePatient = async () => {
    try {
      const tags = formData.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      await onCreatePatient({
        name: formData.name,
        age: formData.age ? parseInt(formData.age) : undefined,
        tags,
        status: formData.status,
        notes: formData.notes || undefined
      });
      setCreateDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error creating patient:', error);
    }
  };

  const handleUpdatePatient = async () => {
    if (!selectedPatient) return;
    
    try {
      const tags = formData.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      await onUpdatePatient(selectedPatient.id, {
        name: formData.name,
        age: formData.age ? parseInt(formData.age) : undefined,
        tags,
        status: formData.status,
        notes: formData.notes || undefined
      });
      setEditDialogOpen(false);
      setSelectedPatient(null);
      resetForm();
    } catch (error) {
      console.error('Error updating patient:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      age: '',
      tags: '',
      notes: '',
      status: 'active'
    });
  };

  const openEditDialog = (patient: Patient) => {
    setSelectedPatient(patient);
    setFormData({
      name: patient.name,
      age: patient.age?.toString() || '',
      tags: patient.tags.join(', '),
      notes: patient.notes || '',
      status: patient.status
    });
    setEditDialogOpen(true);
    setMenuAnchor(null);
  };

  const handleDeletePatient = async (patientId: string) => {
    if (window.confirm('Are you sure you want to delete this patient? This action cannot be undone.')) {
      try {
        await onDeletePatient(patientId);
      } catch (error) {
        console.error('Error deleting patient:', error);
      }
    }
    setMenuAnchor(null);
  };

  const openMenu = (event: React.MouseEvent<HTMLElement>, patientId: string) => {
    setMenuAnchor(event.currentTarget);
    setMenuPatientId(patientId);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuPatientId(null);
  };

  const navigateToPatient = (patientId: string) => {
    navigate(`/patients/${patientId}`);
  };

  const navigateToTimeline = (patientId: string) => {
    navigate(`/patients/${patientId}?tab=timeline`);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading patients...</Typography>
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

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Patient Profiles
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Create Patient
        </Button>
      </Box>

      {patients.length === 0 ? (
        <Box textAlign="center" py={8}>
          <PersonIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No patients yet
          </Typography>
          <Typography color="text.secondary" paragraph>
            Create your first patient profile to start collecting memories
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
          >
            Create First Patient
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {patients.map((patient) => (
            <Grid item xs={12} sm={6} md={4} key={patient.id}>
              <Card 
                sx={{ 
                  height: '100%',
                  cursor: 'pointer',
                  '&:hover': {
                    boxShadow: 4
                  }
                }}
                onClick={() => navigateToPatient(patient.id)}
              >
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      {patient.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        openMenu(e, patient.id);
                      }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Box>

                  <Typography variant="h6" gutterBottom>
                    {patient.name}
                  </Typography>

                  {patient.age && (
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Age: {patient.age}
                    </Typography>
                  )}

                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {patient.memoryCount} memories • Last updated: {new Date(patient.lastUpdated).toLocaleDateString()}
                  </Typography>

                  <Box display="flex" flexWrap="wrap" gap={0.5} mb={2}>
                    {patient.tags.slice(0, 3).map((tag, index) => (
                      <Chip
                        key={index}
                        label={tag}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                    {patient.tags.length > 3 && (
                      <Chip
                        label={`+${patient.tags.length - 3}`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>

                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      startIcon={<TimelineIcon />}
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateToTimeline(patient.id);
                      }}
                    >
                      Timeline
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateToPatient(patient.id);
                      }}
                    >
                      View Profile
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create Patient Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Patient</DialogTitle>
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
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreatePatient} variant="contained" disabled={!formData.name.trim()}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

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

      {/* Patient Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
      >
        <MenuItem onClick={() => {
          const patient = patients.find(p => p.id === menuPatientId);
          if (patient) openEditDialog(patient);
        }}>
          <EditIcon sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={() => {
          if (menuPatientId) handleDeletePatient(menuPatientId);
        }}>
          <DeleteIcon sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </Box>
  );
};
