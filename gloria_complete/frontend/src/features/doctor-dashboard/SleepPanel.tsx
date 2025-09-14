import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  LinearProgress,
  ToggleButton,
  ToggleButtonGroup,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import {
  Bedtime as SleepIcon,
  AccessTime as TimeIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Warning as WarningIcon,
  CheckCircle as CheckIcon,
  Schedule as ScheduleIcon,
  Nightlight as NightIcon
} from '@mui/icons-material';

interface SleepData {
  date: string;
  duration: number; // in hours
  quality: number; // 1-10 scale
  bedtime: string;
  wakeTime: string;
  nightWaking: number;
  deepSleep: number; // percentage
  remSleep: number; // percentage
  notes?: string;
}

interface ClinicalNote {
  id: string;
  date: string;
  category: 'emotional' | 'cognitive' | 'behavioral' | 'physical';
  summary: string;
  severity: 'low' | 'medium' | 'high';
  generatedBy: 'ai' | 'manual';
}

const SleepPanel: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'7days' | '30days'>('7days');

  // Mock sleep data for the last 30 days
  const generateMockSleepData = (): SleepData[] => {
    const data: SleepData[] = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      data.push({
        date: date.toISOString().split('T')[0],
        duration: 5.5 + Math.random() * 3, // 5.5-8.5 hours
        quality: 4 + Math.random() * 5, // 4-9 scale
        bedtime: `${21 + Math.floor(Math.random() * 3)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
        wakeTime: `${6 + Math.floor(Math.random() * 3)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
        nightWaking: Math.floor(Math.random() * 4),
        deepSleep: 15 + Math.random() * 20, // 15-35%
        remSleep: 15 + Math.random() * 15, // 15-30%
        notes: Math.random() > 0.8 ? 'Restless sleep, frequent waking' : undefined
      });
    }
    
    return data;
  };

  const sleepData = generateMockSleepData();
  const currentRangeData = timeRange === '7days' ? sleepData.slice(-7) : sleepData;

  const clinicalNotes: ClinicalNote[] = [
    {
      id: '1',
      date: '2025-09-12',
      category: 'emotional',
      summary: 'Patient expressed increased anxiety about memory loss and concern about burdening family members',
      severity: 'medium',
      generatedBy: 'ai'
    },
    {
      id: '2',
      date: '2025-09-10',
      category: 'cognitive',
      summary: 'Noted improvement in recall of recent conversations, better engagement in memory exercises',
      severity: 'low',
      generatedBy: 'ai'
    },
    {
      id: '3',
      date: '2025-09-08',
      category: 'behavioral',
      summary: 'Patient reported difficulty maintaining sleep routine, frequent nighttime wandering',
      severity: 'high',
      generatedBy: 'ai'
    },
    {
      id: '4',
      date: '2025-09-05',
      category: 'physical',
      summary: 'Mentioned mild dizziness after medication, no other physical complaints',
      severity: 'low',
      generatedBy: 'ai'
    }
  ];

  const getAverage = (data: SleepData[], field: keyof SleepData): number => {
    const values = data.map(d => {
      const value = d[field];
      return typeof value === 'number' ? value : 0;
    });
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  };

  const getSleepScore = (duration: number, quality: number): number => {
    // Simple scoring algorithm: duration (0-40 points) + quality (0-60 points)
    const durationScore = Math.min(40, (duration / 8) * 40);
    const qualityScore = (quality / 10) * 60;
    return Math.round(durationScore + qualityScore);
  };

  const getSleepGrade = (score: number): { grade: string; color: string } => {
    if (score >= 90) return { grade: 'A', color: '#4caf50' };
    if (score >= 80) return { grade: 'B', color: '#8bc34a' };
    if (score >= 70) return { grade: 'C', color: '#ff9800' };
    if (score >= 60) return { grade: 'D', color: '#ff5722' };
    return { grade: 'F', color: '#f44336' };
  };

  const averageDuration = getAverage(currentRangeData, 'duration');
  const averageQuality = getAverage(currentRangeData, 'quality');
  const averageNightWaking = getAverage(currentRangeData, 'nightWaking');
  const averageDeepSleep = getAverage(currentRangeData, 'deepSleep');
  const averageRemSleep = getAverage(currentRangeData, 'remSleep');
  const averageSleepScore = getSleepScore(averageDuration, averageQuality);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'emotional': return '😊';
      case 'cognitive': return '🧠';
      case 'behavioral': return '👤';
      case 'physical': return '🏥';
      default: return '📝';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        Sleep Panel & Clinical Notes
      </Typography>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <ToggleButtonGroup
          value={timeRange}
          exclusive
          onChange={(_, value) => value && setTimeRange(value)}
          size="small"
        >
          <ToggleButton value="7days">Last 7 Days</ToggleButton>
          <ToggleButton value="30days">Last 30 Days</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Grid container spacing={3}>
        {/* Sleep Overview */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sleep Overview ({timeRange === '7days' ? 'Last 7 Days' : 'Last 30 Days'})
              </Typography>

              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="primary">
                      {averageDuration.toFixed(1)}h
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Avg Duration
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="secondary">
                      {averageQuality.toFixed(1)}/10
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Avg Quality
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="info.main">
                      {averageNightWaking.toFixed(1)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Night Wakings
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box textAlign="center">
                    <Typography 
                      variant="h4" 
                      sx={{ 
                        color: getSleepGrade(averageSleepScore).color,
                        fontWeight: 'bold'
                      }}
                    >
                      {getSleepGrade(averageSleepScore).grade}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Sleep Score
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              {/* Sleep Stages */}
              <Typography variant="subtitle1" gutterBottom>
                Sleep Stages Distribution
              </Typography>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Typography variant="body2">Deep Sleep</Typography>
                    <Chip label={`${averageDeepSleep.toFixed(1)}%`} size="small" color="primary" />
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={averageDeepSleep} 
                    color="primary"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Typography variant="body2">REM Sleep</Typography>
                    <Chip label={`${averageRemSleep.toFixed(1)}%`} size="small" color="secondary" />
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={averageRemSleep} 
                    color="secondary"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Grid>
              </Grid>

              {/* Recent Sleep Data Table */}
              <Typography variant="subtitle1" gutterBottom>
                Recent Sleep Data
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell align="center">Duration</TableCell>
                      <TableCell align="center">Quality</TableCell>
                      <TableCell align="center">Bedtime</TableCell>
                      <TableCell align="center">Wake Time</TableCell>
                      <TableCell align="center">Wakings</TableCell>
                      <TableCell align="center">Score</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {currentRangeData.slice(-5).reverse().map((sleep) => {
                      const score = getSleepScore(sleep.duration, sleep.quality);
                      const grade = getSleepGrade(score);
                      return (
                        <TableRow key={sleep.date}>
                          <TableCell>{sleep.date}</TableCell>
                          <TableCell align="center">{sleep.duration.toFixed(1)}h</TableCell>
                          <TableCell align="center">{sleep.quality.toFixed(1)}/10</TableCell>
                          <TableCell align="center">{sleep.bedtime}</TableCell>
                          <TableCell align="center">{sleep.wakeTime}</TableCell>
                          <TableCell align="center">{sleep.nightWaking}</TableCell>
                          <TableCell align="center">
                            <Chip 
                              label={grade.grade} 
                              size="small" 
                              sx={{ 
                                bgcolor: grade.color, 
                                color: 'white',
                                fontWeight: 'bold'
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Clinical Notes */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: 'fit-content' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Clinical Notes
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                AI-generated summaries of emotional changes
              </Typography>

              <List dense>
                {clinicalNotes.map((note, index) => (
                  <React.Fragment key={note.id}>
                    <ListItem sx={{ px: 0 }}>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Box fontSize="1.2rem">
                          {getCategoryIcon(note.category)}
                        </Box>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">
                              {note.date}
                            </Typography>
                            <Chip
                              label={note.severity}
                              size="small"
                              color={getSeverityColor(note.severity) as any}
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                              {note.summary}
                            </Typography>
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Chip
                                label={note.category}
                                size="small"
                                variant="outlined"
                              />
                              <Typography variant="caption" color="text.secondary">
                                {note.generatedBy.toUpperCase()}
                              </Typography>
                            </Box>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < clinicalNotes.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>

              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Note:</strong> These summaries are generated from conversation patterns and do not include raw transcripts.
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SleepPanel;
