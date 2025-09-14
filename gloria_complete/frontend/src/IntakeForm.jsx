import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  Paper
} from '@mui/material';
import { Add, Delete, Save } from '@mui/icons-material';
import axios from 'axios';

const IntakeForm = () => {
  const [formData, setFormData] = useState({
    patient_id: '',
    profile: {
      first_name: '',
      preferred_name: '',
      communication_style: ''
    },
    anchors: {
      people: [],
      places: [],
      years_or_eras: [],
      childhood_details: '',
      roles_or_jobs: [],
      hobbies_and_routines: [],
      sensory_keys: [],
      avoid: []
    },
    memories_seed: [],
    soothing_actions: [],
    consent_id: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Input states for dynamic lists
  const [newPerson, setNewPerson] = useState('');
  const [newPlace, setNewPlace] = useState('');
  const [newYear, setNewYear] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newHobby, setNewHobby] = useState('');
  const [newSensory, setNewSensory] = useState('');
  const [newAvoid, setNewAvoid] = useState('');
  const [newMemory, setNewMemory] = useState('');
  const [newSoothing, setNewSoothing] = useState('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNestedInputChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const addToList = (listName, value, setter) => {
    if (value.trim()) {
      setFormData(prev => ({
        ...prev,
        anchors: {
          ...prev.anchors,
          [listName]: [...prev.anchors[listName], value.trim()]
        }
      }));
      setter('');
    }
  };

  const removeFromList = (listName, index) => {
    setFormData(prev => ({
      ...prev,
      anchors: {
        ...prev.anchors,
        [listName]: prev.anchors[listName].filter((_, i) => i !== index)
      }
    }));
  };

  const addMemory = () => {
    if (newMemory.trim()) {
      setFormData(prev => ({
        ...prev,
        memories_seed: [...prev.memories_seed, newMemory.trim()]
      }));
      setNewMemory('');
    }
  };

  const removeMemory = (index) => {
    setFormData(prev => ({
      ...prev,
      memories_seed: prev.memories_seed.filter((_, i) => i !== index)
    }));
  };

  const addSoothingAction = () => {
    if (newSoothing.trim()) {
      setFormData(prev => ({
        ...prev,
        soothing_actions: [...prev.soothing_actions, newSoothing.trim()]
      }));
      setNewSoothing('');
    }
  };

  const removeSoothingAction = (index) => {
    setFormData(prev => ({
      ...prev,
      soothing_actions: prev.soothing_actions.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.post('/api/intake', formData);
      setSuccess(`Patient intake successful! Created ${response.data.memories_created} memories and ${response.data.themes_extracted} themes.`);
      
      // Reset form
      setFormData({
        patient_id: '',
        profile: {
          first_name: '',
          preferred_name: '',
          communication_style: ''
        },
        anchors: {
          people: [],
          places: [],
          years_or_eras: [],
          childhood_details: '',
          roles_or_jobs: [],
          hobbies_and_routines: [],
          sensory_keys: [],
          avoid: []
        },
        memories_seed: [],
        soothing_actions: [],
        consent_id: ''
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit intake form');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, margin: '0 auto', padding: 3 }}>
      <Typography variant="h4" gutterBottom align="center" color="primary">
        Gloria Patient Intake Form
      </Typography>
      
      <Typography variant="subtitle1" gutterBottom align="center" color="text.secondary">
        Mad-Libs Style Provider Intake Form
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Basic Information</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Patient ID"
                      value={formData.patient_id}
                      onChange={(e) => handleInputChange('patient_id', e.target.value)}
                      required
                      placeholder="e.g., pt_456"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Consent ID"
                      value={formData.consent_id}
                      onChange={(e) => handleInputChange('consent_id', e.target.value)}
                      required
                      placeholder="e.g., consent_123"
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="First Name"
                      value={formData.profile.first_name}
                      onChange={(e) => handleNestedInputChange('profile', 'first_name', e.target.value)}
                      required
                      placeholder="e.g., Gloria"
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="Preferred Name"
                      value={formData.profile.preferred_name}
                      onChange={(e) => handleNestedInputChange('profile', 'preferred_name', e.target.value)}
                      placeholder="e.g., Gloria"
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="Communication Style"
                      value={formData.profile.communication_style}
                      onChange={(e) => handleNestedInputChange('profile', 'communication_style', e.target.value)}
                      placeholder="e.g., calm, short steps, gentle humor"
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* People */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Important People</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., Priya (daughter)"
                    value={newPerson}
                    onChange={(e) => setNewPerson(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('people', newPerson, setNewPerson)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('people', newPerson, setNewPerson)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.people.map((person, index) => (
                    <Chip
                      key={index}
                      label={person}
                      onDelete={() => removeFromList('people', index)}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Places */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Important Places</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., 14 Oak Street"
                    value={newPlace}
                    onChange={(e) => setNewPlace(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('places', newPlace, setNewPlace)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('places', newPlace, setNewPlace)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.places.map((place, index) => (
                    <Chip
                      key={index}
                      label={place}
                      onDelete={() => removeFromList('places', index)}
                      color="secondary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Years/Eras */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Important Years/Eras</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., 1974 or college years"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('years_or_eras', newYear, setNewYear)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('years_or_eras', newYear, setNewYear)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.years_or_eras.map((year, index) => (
                    <Chip
                      key={index}
                      label={year}
                      onDelete={() => removeFromList('years_or_eras', index)}
                      color="success"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Childhood Details */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Childhood Details</Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="e.g., Catholic school, hopscotch"
                  value={formData.anchors.childhood_details}
                  onChange={(e) => handleNestedInputChange('anchors', 'childhood_details', e.target.value)}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* Roles/Jobs */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Roles/Jobs</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., teacher"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('roles_or_jobs', newRole, setNewRole)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('roles_or_jobs', newRole, setNewRole)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.roles_or_jobs.map((role, index) => (
                    <Chip
                      key={index}
                      label={role}
                      onDelete={() => removeFromList('roles_or_jobs', index)}
                      color="warning"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Hobbies and Routines */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Hobbies and Routines</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., gardening"
                    value={newHobby}
                    onChange={(e) => setNewHobby(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('hobbies_and_routines', newHobby, setNewHobby)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('hobbies_and_routines', newHobby, setNewHobby)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.hobbies_and_routines.map((hobby, index) => (
                    <Chip
                      key={index}
                      label={hobby}
                      onDelete={() => removeFromList('hobbies_and_routines', index)}
                      color="info"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Sensory Keys */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Sensory Keys</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., sandalwood"
                    value={newSensory}
                    onChange={(e) => setNewSensory(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('sensory_keys', newSensory, setNewSensory)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('sensory_keys', newSensory, setNewSensory)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.sensory_keys.map((sensory, index) => (
                    <Chip
                      key={index}
                      label={sensory}
                      onDelete={() => removeFromList('sensory_keys', index)}
                      color="error"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Things to Avoid */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Things to Avoid</Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="e.g., hospital TV at night"
                    value={newAvoid}
                    onChange={(e) => setNewAvoid(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addToList('avoid', newAvoid, setNewAvoid)}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => addToList('avoid', newAvoid, setNewAvoid)}
                    startIcon={<Add />}
                  >
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.anchors.avoid.map((avoid, index) => (
                    <Chip
                      key={index}
                      label={avoid}
                      onDelete={() => removeFromList('avoid', index)}
                      color="default"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Seed Memories */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Seed Memories</Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Provide 2-3 initial memories to help establish themes and patterns.
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    placeholder="e.g., Sang 'What a Wonderful World' at church picnic in 1974"
                    value={newMemory}
                    onChange={(e) => setNewMemory(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addMemory()}
                  />
                  <Button
                    variant="outlined"
                    onClick={addMemory}
                    startIcon={<Add />}
                  >
                    Add Memory
                  </Button>
                </Box>
                {formData.memories_seed.map((memory, index) => (
                  <Paper key={index} sx={{ p: 2, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2">{memory}</Typography>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => removeMemory(index)}
                      startIcon={<Delete />}
                    >
                      Remove
                    </Button>
                  </Paper>
                ))}
              </CardContent>
            </Card>
          </Grid>

          {/* Soothing Actions */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Soothing Actions</Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Activities that help calm and comfort the patient.
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    placeholder="e.g., play song"
                    value={newSoothing}
                    onChange={(e) => setNewSoothing(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSoothingAction()}
                  />
                  <Button
                    variant="outlined"
                    onClick={addSoothingAction}
                    startIcon={<Add />}
                  >
                    Add Action
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.soothing_actions.map((action, index) => (
                    <Chip
                      key={index}
                      label={action}
                      onDelete={() => removeSoothingAction(index)}
                      color="success"
                      variant="filled"
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Submit Button */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                sx={{ minWidth: 200 }}
              >
                {loading ? 'Processing...' : 'Submit Intake Form'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default IntakeForm;
