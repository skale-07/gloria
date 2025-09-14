import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Box,
  Typography,
  Alert
} from '@mui/material';
import { Patient } from '../../types/Patient';

interface CreatePatientModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (patient: Partial<Patient>) => Promise<void>;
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
  "childhood",
  "music",
  "nature",
  "travel",
  "cooking",
  "sports",
  "art",
  "books",
  "pets"
];

export const CreatePatientModal: React.FC<CreatePatientModalProps> = ({
  open,
  onClose,
  onSubmit,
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
      
      // Reset form
      setFormData({
        name: '',
        dateOfBirth: '',
        pronouns: '',
        primaryLanguage: '',
        conditions: [],
        preferences: [],
        triggers: [],
        tags: [],
        notes: ''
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

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Create New Patient</DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Basic Information */}
          <Typography variant="h6" gutterBottom>
            Basic Information
          </Typography>
          
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12}>
              <TextField
                autoFocus
                margin="dense"
                label="Patient Name *"
                fullWidth
                variant="outlined"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </Grid>
            
            <Grid item xs={6}>
              <TextField
                margin="dense"
                label="Date of Birth"
                type="date"
                fullWidth
                variant="outlined"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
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
                onChange={(e) => setFormData(prev => ({ ...prev, pronouns: e.target.value }))}
                placeholder="e.g., she/her, he/him, they/them"
              />
            </Grid>
          </Grid>

          {/* Language */}
          <Typography variant="h6" gutterBottom>
            Language & Communication
          </Typography>
          
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={8}>
              <FormControl fullWidth margin="dense">
                <InputLabel>Primary Language</InputLabel>
                <Select
                  value={formData.primaryLanguage}
                  onChange={(e) => setFormData(prev => ({ ...prev, primaryLanguage: e.target.value }))}
                  label="Primary Language"
                >
                  <MenuItem value="">Select Language</MenuItem>
                  {LANGUAGE_OPTIONS.map(lang => (
                    <MenuItem key={lang} value={lang}>{lang}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}>
              <TextField
                margin="dense"
                label="Custom Language"
                fullWidth
                variant="outlined"
                value={customLanguage}
                onChange={(e) => setCustomLanguage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomLanguage()}
                placeholder="Other language"
              />
            </Grid>
          </Grid>

          {/* Conditions */}
          <Typography variant="h6" gutterBottom>
            Medical Conditions
          </Typography>
          
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
              {formData.conditions.map((condition, index) => (
                <Chip
                  key={index}
                  label={condition}
                  onDelete={() => handleRemoveArrayItem('conditions', condition)}
                  color="secondary"
                />
              ))}
            </Box>
            
            <Grid container spacing={1}>
              <Grid item xs={8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Add Condition</InputLabel>
                  <Select
                    value=""
                    onChange={(e) => handleArrayFieldChange('conditions', e.target.value)}
                    label="Add Condition"
                  >
                    {CONDITION_OPTIONS.map(condition => (
                      <MenuItem key={condition} value={condition}>{condition}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  size="small"
                  label="Custom"
                  fullWidth
                  variant="outlined"
                  value={customCondition}
                  onChange={(e) => setCustomCondition(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddCustomCondition()}
                />
              </Grid>
            </Grid>
          </Box>

          {/* Tags */}
          <Typography variant="h6" gutterBottom>
            Tags
          </Typography>
          
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
              {formData.tags.map((tag, index) => (
                <Chip
                  key={index}
                  label={tag}
                  onDelete={() => handleRemoveArrayItem('tags', tag)}
                  variant="outlined"
                />
              ))}
            </Box>
            
            <Grid container spacing={1}>
              <Grid item xs={8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Add Tag</InputLabel>
                  <Select
                    value=""
                    onChange={(e) => handleArrayFieldChange('tags', e.target.value)}
                    label="Add Tag"
                  >
                    {COMMON_TAGS.map(tag => (
                      <MenuItem key={tag} value={tag}>{tag}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  size="small"
                  label="Custom"
                  fullWidth
                  variant="outlined"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddCustomTag()}
                />
              </Grid>
            </Grid>
          </Box>

          {/* Notes */}
          <Typography variant="h6" gutterBottom>
            Additional Notes
          </Typography>
          
          <TextField
            margin="dense"
            label="Notes"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            placeholder="Any additional information about the patient..."
          />
        </DialogContent>
        
        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={loading || !formData.name.trim()}
          >
            {loading ? 'Creating...' : 'Create Patient'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
