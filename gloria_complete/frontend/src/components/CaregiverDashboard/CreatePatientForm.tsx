import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  Card,
  CardContent,
  CardActions,
  Divider,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
  Science as ScienceIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { Patient } from '../../types/Patient';

interface CreatePatientFormProps {
  onSubmit: (patient: Partial<Patient>) => Promise<void>;
  onCreateDemo: () => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
  error?: string;
}

const CONDITION_OPTIONS = [
  "Alzheimer's (early stage)",
  "Alzheimer's (moderate)",
  "Dementia",
  "Mild Cognitive Impairment",
  "Memory Loss",
  "Depression",
  "Anxiety",
  "Other"
];

const LANGUAGE_OPTIONS = [
  "English",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Chinese",
  "Japanese",
  "Korean",
  "Other"
];

const COMMON_TAGS = [
  "family",
  "music",
  "cooking",
  "gardening",
  "travel",
  "pets",
  "sports",
  "art",
  "reading",
  "nature"
];

export const CreatePatientForm: React.FC<CreatePatientFormProps> = ({
  onSubmit,
  onCreateDemo,
  onCancel,
  loading = false,
  error
}) => {
  const [formData, setFormData] = useState({
    name: '',
    dateOfBirth: '',
    pronouns: '',
    primaryLanguage: '',
    conditions: [] as string[],
    preferences: [] as string[],
    triggers: [] as string[],
    tags: [] as string[],
    notes: ''
  });

  const [customCondition, setCustomCondition] = useState('');
  const [customLanguage, setCustomLanguage] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [customPreference, setCustomPreference] = useState('');
  const [customTrigger, setCustomTrigger] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      await onSubmit({
        name: formData.name.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        pronouns: formData.pronouns || undefined,
        primaryLanguage: formData.primaryLanguage || undefined,
        conditions: formData.conditions,
        preferences: formData.preferences,
        triggers: formData.triggers,
        tags: formData.tags,
        notes: formData.notes || undefined
      });
    } catch (err) {
      console.error('Error creating patient:', err);
    }
  };

  const handleArrayFieldChange = (field: 'conditions' | 'preferences' | 'triggers' | 'tags', value: string) => {
    if (value.trim() && !formData[field].includes(value.trim())) {
      setFormData(prev => ({
        ...prev,
        [field]: [...prev[field], value.trim()]
      }));
    }
  };

  const handleRemoveArrayItem = (field: 'conditions' | 'preferences' | 'triggers' | 'tags', item: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((i: string) => i !== item)
    }));
  };

  const handleAddCustomCondition = () => {
    if (customCondition.trim()) {
      handleArrayFieldChange('conditions', customCondition);
      setCustomCondition('');
    }
  };

  const handleAddCustomLanguage = () => {
    if (customLanguage.trim()) {
      setFormData(prev => ({ ...prev, primaryLanguage: customLanguage.trim() }));
      setCustomLanguage('');
    }
  };

  const handleAddCustomTag = () => {
    if (customTag.trim()) {
      handleArrayFieldChange('tags', customTag);
      setCustomTag('');
    }
  };

  const handleAddCustomPreference = () => {
    if (customPreference.trim()) {
      handleArrayFieldChange('preferences', customPreference);
      setCustomPreference('');
    }
  };

  const handleAddCustomTrigger = () => {
    if (customTrigger.trim()) {
      handleArrayFieldChange('triggers', customTrigger);
      setCustomTrigger('');
    }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={onCancel} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <PersonAddIcon color="primary" />
          Create New Patient Profile
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Demo Patient Option */}
      <Card sx={{ mb: 3, bgcolor: 'primary.50' }}>
        <CardContent>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <ScienceIcon color="primary" />
            Quick Start
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Create a demo patient with pre-filled memories and data to test the system immediately.
          </Typography>
          <Button
            variant="contained"
            onClick={onCreateDemo}
            disabled={loading}
            sx={{ mr: 2 }}
          >
            Create Demo Patient
          </Button>
        </CardContent>
      </Card>

      <Divider sx={{ mb: 3 }} />

      {/* Manual Patient Creation Form */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 3 }}>
            Create Patient Manually
          </Typography>

          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              {/* Basic Information */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Basic Information
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Patient Name *"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  autoFocus
                  placeholder="What's your patient's name?"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Date of Birth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Pronouns"
                  value={formData.pronouns}
                  onChange={(e) => setFormData(prev => ({ ...prev, pronouns: e.target.value }))}
                  placeholder="e.g., they/them, she/her, he/him"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Primary Language</InputLabel>
                  <Select
                    value={formData.primaryLanguage}
                    onChange={(e) => setFormData(prev => ({ ...prev, primaryLanguage: e.target.value }))}
                    label="Primary Language"
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <MenuItem key={lang} value={lang}>
                        {lang}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Custom Language */}
              {formData.primaryLanguage === 'Other' && (
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth
                      label="Custom Language"
                      value={customLanguage}
                      onChange={(e) => setCustomLanguage(e.target.value)}
                      placeholder="Enter language name"
                    />
                    <Button onClick={handleAddCustomLanguage} variant="outlined">
                      Add
                    </Button>
                  </Box>
                </Grid>
              )}

              {/* Medical Conditions */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Medical Conditions
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Conditions</InputLabel>
                  <Select
                    multiple
                    value={formData.conditions}
                    onChange={(e) => setFormData(prev => ({ ...prev, conditions: e.target.value as string[] }))}
                    label="Conditions"
                    renderValue={(selected) => (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {(selected as string[]).map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                      </Box>
                    )}
                  >
                    {CONDITION_OPTIONS.map((condition) => (
                      <MenuItem key={condition} value={condition}>
                        {condition}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Custom Condition */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField
                    fullWidth
                    label="Add Custom Condition"
                    value={customCondition}
                    onChange={(e) => setCustomCondition(e.target.value)}
                    placeholder="Enter condition name"
                  />
                  <Button onClick={handleAddCustomCondition} variant="outlined">
                    Add
                  </Button>
                </Box>
              </Grid>

              {/* Preferences */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Preferences & Interests
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    label="Add Preference"
                    value={customPreference}
                    onChange={(e) => setCustomPreference(e.target.value)}
                    placeholder="e.g., classical music, gardening, reading"
                  />
                  <Button onClick={handleAddCustomPreference} variant="outlined">
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.preferences.map((pref, index) => (
                    <Chip
                      key={index}
                      label={pref}
                      onDelete={() => handleRemoveArrayItem('preferences', pref)}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </Grid>

              {/* Triggers */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Triggers to Avoid
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    label="Add Trigger"
                    value={customTrigger}
                    onChange={(e) => setCustomTrigger(e.target.value)}
                    placeholder="e.g., loud noises, crowded spaces, certain topics"
                  />
                  <Button onClick={handleAddCustomTrigger} variant="outlined">
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.triggers.map((trigger, index) => (
                    <Chip
                      key={index}
                      label={trigger}
                      onDelete={() => handleRemoveArrayItem('triggers', trigger)}
                      color="error"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </Grid>

              {/* Tags */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Tags
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    label="Add Tag"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder="e.g., family, music, cooking"
                  />
                  <Button onClick={handleAddCustomTag} variant="outlined">
                    Add
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  {COMMON_TAGS.map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      onClick={() => handleArrayFieldChange('tags', tag)}
                      color={formData.tags.includes(tag) ? 'primary' : 'default'}
                      variant={formData.tags.includes(tag) ? 'filled' : 'outlined'}
                    />
                  ))}
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {formData.tags.map((tag, index) => (
                    <Chip
                      key={index}
                      label={tag}
                      onDelete={() => handleRemoveArrayItem('tags', tag)}
                      color="secondary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              </Grid>

              {/* Notes */}
              <Grid item xs={12}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
                  Additional Notes
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Any additional information about the patient..."
                />
              </Grid>
            </Grid>

            <CardActions sx={{ justifyContent: 'flex-end', mt: 3 }}>
              <Button onClick={onCancel} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading || !formData.name.trim()}
                startIcon={<PersonAddIcon />}
              >
                {loading ? 'Creating...' : 'Create Patient'}
              </Button>
            </CardActions>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};
