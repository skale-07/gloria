import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  FormControlLabel,
  Checkbox,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import { EXERCISE_TEMPLATES, ExerciseTemplate, getTemplatesByCategory, getTemplatesByDifficulty } from '../../data/exerciseTemplates';
import { Patient } from '../../types/Patient';

interface DynamicExerciseAssignmentProps {
  patient: Patient;
  patientThemes?: string[];
  onAssignExercise: (template: ExerciseTemplate) => Promise<void>;
}

interface ExerciseRecommendation {
  template: ExerciseTemplate;
  score: number;
  reason: string;
}

export default function DynamicExerciseAssignment({ 
  patient, 
  patientThemes = [], 
  onAssignExercise 
}: DynamicExerciseAssignmentProps) {
  const [recommendations, setRecommendations] = useState<ExerciseRecommendation[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<ExerciseTemplate[]>(EXERCISE_TEMPLATES);
  const [filters, setFilters] = useState({
    category: 'all' as string | ExerciseTemplate['category'],
    difficulty: 'all' as string | ExerciseTemplate['difficulty'],
    duration: [5, 25] as [number, number],
    showRecommended: true
  });
  const [loading, setLoading] = useState(false);

  // Generate personalized recommendations based on patient data
  useEffect(() => {
    generateRecommendations();
  }, [patient, patientThemes]);

  const generateRecommendations = () => {
    setLoading(true);
    
    // Simulate AI-powered recommendations based on patient data
    const recommendations: ExerciseRecommendation[] = EXERCISE_TEMPLATES.map(template => {
      let score = 0;
      const reasons: string[] = [];

      // Score based on patient age
      if (patient.age) {
        if (patient.age >= 70 && template.category === 'family') {
          score += 30;
          reasons.push('Family stories are valuable for seniors');
        }
        if (patient.age < 30 && template.category === 'achievement') {
          score += 25;
          reasons.push('Young adults often enjoy achievement stories');
        }
      }

      // Score based on patient themes
      if (patientThemes.length > 0) {
        const matchingTags = template.tagsSeed.filter(tag => 
          patientThemes.some(theme => theme.toLowerCase().includes(tag.toLowerCase()))
        );
        score += matchingTags.length * 15;
        if (matchingTags.length > 0) {
          reasons.push(`Matches themes: ${matchingTags.join(', ')}`);
        }
      }

      // Score based on patient tags
      if (patient.tags.length > 0) {
        const matchingTags = template.tagsSeed.filter(tag => 
          patient.tags.some(patientTag => patientTag.toLowerCase().includes(tag.toLowerCase()))
        );
        score += matchingTags.length * 10;
        if (matchingTags.length > 0) {
          reasons.push(`Matches patient interests: ${matchingTags.join(', ')}`);
        }
      }

      // Adjust for difficulty based on patient condition
      if (patient.tags.some(tag => tag.toLowerCase().includes('cognitive'))) {
        if (template.difficulty === 'easy') {
          score += 20;
          reasons.push('Easy exercises recommended for cognitive support');
        } else if (template.difficulty === 'hard') {
          score -= 15;
        }
      }

      // Boost family-related exercises if family themes are present
      if (patientThemes.some(theme => theme.toLowerCase().includes('family')) && template.category === 'family') {
        score += 25;
        reasons.push('Family themes detected - family exercises recommended');
      }

      return {
        template,
        score: Math.max(0, score),
        reason: reasons.join('; ') || 'General recommendation'
      };
    }).sort((a, b) => b.score - a.score);

    setRecommendations(recommendations);
    setLoading(false);
  };

  // Filter templates based on current filters
  useEffect(() => {
    let filtered = EXERCISE_TEMPLATES;

    // Filter by category
    if (filters.category !== 'all') {
      filtered = getTemplatesByCategory(filters.category as ExerciseTemplate['category']);
    }

    // Filter by difficulty
    if (filters.difficulty !== 'all') {
      filtered = filtered.filter(template => template.difficulty === filters.difficulty);
    }

    // Filter by duration
    filtered = filtered.filter(template => 
      template.estimatedDuration >= filters.duration[0] && 
      template.estimatedDuration <= filters.duration[1]
    );

    setFilteredTemplates(filtered);
  }, [filters]);

  const getRecommendationForTemplate = (template: ExerciseTemplate): ExerciseRecommendation | undefined => {
    return recommendations.find(rec => rec.template.id === template.id);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'success';
      case 'medium': return 'warning';
      case 'hard': return 'error';
      default: return 'default';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'family': return 'primary';
      case 'childhood': return 'secondary';
      case 'achievement': return 'success';
      case 'travel': return 'info';
      case 'relationship': return 'warning';
      case 'milestone': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      {/* Patient Context */}
      <Card sx={{ mb: 3, bgcolor: 'primary.50' }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Exercise Recommendations for {patient.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Based on patient data, themes, and preferences, we recommend exercises that match their interests and abilities.
          </Typography>
          
          {patientThemes.length > 0 && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Detected Themes:
              </Typography>
              <Box display="flex" flexWrap="wrap" gap={0.5}>
                {patientThemes.slice(0, 8).map((theme, index) => (
                  <Chip key={index} label={theme} size="small" color="primary" variant="outlined" />
                ))}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Filter Exercises
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={filters.category}
                  label="Category"
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
                >
                  <MenuItem value="all">All Categories</MenuItem>
                  <MenuItem value="family">Family</MenuItem>
                  <MenuItem value="childhood">Childhood</MenuItem>
                  <MenuItem value="achievement">Achievement</MenuItem>
                  <MenuItem value="travel">Travel</MenuItem>
                  <MenuItem value="relationship">Relationship</MenuItem>
                  <MenuItem value="milestone">Milestone</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Difficulty</InputLabel>
                <Select
                  value={filters.difficulty}
                  label="Difficulty"
                  onChange={(e) => setFilters(prev => ({ ...prev, difficulty: e.target.value }))}
                >
                  <MenuItem value="all">All Levels</MenuItem>
                  <MenuItem value="easy">Easy</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="hard">Hard</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Typography gutterBottom>Duration (minutes)</Typography>
              <Slider
                value={filters.duration}
                onChange={(_, newValue) => setFilters(prev => ({ ...prev, duration: newValue as [number, number] }))}
                valueLabelDisplay="auto"
                min={5}
                max={25}
                marks={[
                  { value: 5, label: '5m' },
                  { value: 15, label: '15m' },
                  { value: 25, label: '25m' }
                ]}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={filters.showRecommended}
                    onChange={(e) => setFilters(prev => ({ ...prev, showRecommended: e.target.checked }))}
                  />
                }
                label="Show Recommended First"
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Exercise Templates */}
      {loading ? (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2}>
          {(filters.showRecommended ? recommendations.filter(rec => 
            filteredTemplates.some(template => template.id === rec.template.id)
          ) : filteredTemplates.map(template => ({
            template,
            score: getRecommendationForTemplate(template)?.score || 0,
            reason: getRecommendationForTemplate(template)?.reason || 'General recommendation'
          }))).map(({ template, score, reason }) => (
            <Grid item xs={12} sm={6} md={4} key={template.id}>
              <Card sx={{ height: '100%', position: 'relative' }}>
                {score > 20 && (
                  <Chip
                    label="Recommended"
                    color="primary"
                    size="small"
                    sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                  />
                )}
                
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {template.title}
                  </Typography>
                  
                  <Box display="flex" gap={0.5} mb={1}>
                    <Chip 
                      label={template.difficulty} 
                      size="small" 
                      color={getDifficultyColor(template.difficulty)}
                      variant="outlined"
                    />
                    <Chip 
                      label={template.category} 
                      size="small" 
                      color={getCategoryColor(template.category)}
                      variant="outlined"
                    />
                    <Chip 
                      label={`${template.estimatedDuration}m`} 
                      size="small" 
                      variant="outlined"
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary" paragraph>
                    {template.openingPrompt}
                  </Typography>

                  <Box display="flex" flexWrap="wrap" gap={0.5} mb={2}>
                    {template.tagsSeed.slice(0, 3).map((tag, index) => (
                      <Chip
                        key={index}
                        label={tag}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                  </Box>

                  {score > 0 && (
                    <Alert severity="info" sx={{ mb: 2, fontSize: '0.75rem' }}>
                      {reason}
                    </Alert>
                  )}

                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => onAssignExercise(template)}
                    sx={{ mt: 'auto' }}
                  >
                    Assign Exercise
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {filteredTemplates.length === 0 && (
        <Alert severity="info">
          No exercises match your current filters. Try adjusting the criteria above.
        </Alert>
      )}
    </Box>
  );
}
