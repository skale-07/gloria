import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Person as PersonIcon,
  Warning as WarningIcon,
  TrendingUp as TrendingUpIcon,
  AccessTime as TimeIcon,
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  Refresh as RefreshIcon,
  Psychology as MoodIcon,
  Bedtime as SleepIcon,
  Medication as MedicationIcon,
  HealthAndSafety as SymptomsIcon,
  Insights as InsightsIcon
} from '@mui/icons-material';

interface Patient {
  id: string;
  name: string;
  age: number;
  lastVisit: string;
  sharedStreams: SharedStream[];
}

interface SharedStream {
  id: string;
  name: string;
  icon: React.ReactNode;
  scope: 'summary' | 'trends' | 'full';
  expiresAt: string;
  lastUpdated: string;
}

interface Alert {
  id: string;
  type: 'warning' | 'info' | 'error';
  message: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high';
}

const DoctorDashboard: React.FC = () => {
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const [patients] = useState<Patient[]>([
    {
      id: 'drake_josh',
      name: 'Drake Josh',
      age: 72,
      lastVisit: '2025-09-10',
      sharedStreams: [
        {
          id: 'mood',
          name: 'Mood',
          icon: <MoodIcon />,
          scope: 'trends',
          expiresAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
          lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'sleep',
          name: 'Sleep',
          icon: <SleepIcon />,
          scope: 'full',
          expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          lastUpdated: new Date(Date.now() - 30 * 60 * 1000).toISOString()
        }
      ]
    },
    {
      id: 'mary_johnson',
      name: 'Mary Johnson',
      age: 68,
      lastVisit: '2025-09-08',
      sharedStreams: [
        {
          id: 'medication',
          name: 'Medication',
          icon: <MedicationIcon />,
          scope: 'summary',
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          lastUpdated: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
        }
      ]
    }
  ]);

  const [alerts] = useState<Alert[]>([
    {
      id: '1',
      type: 'warning',
      message: '3 confusion episodes this week',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      severity: 'medium'
    },
    {
      id: '2',
      type: 'warning',
      message: 'Sleep < 4 hrs for 3 nights',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      severity: 'high'
    },
    {
      id: '3',
      type: 'info',
      message: 'Medication adherence < 70% this week',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      severity: 'medium'
    }
  ]);

  const currentPatient = patients.find(p => p.id === selectedPatient);

  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      setSelectedPatient(patients[0].id);
    }
  }, [patients, selectedPatient]);

  const getDaysLeft = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const getAlertColor = (type: string, severity: string) => {
    if (type === 'error' || severity === 'high') return 'error';
    if (type === 'warning' || severity === 'medium') return 'warning';
    return 'info';
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1400, mx: 'auto' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#278DCF' }}>
          Clinical Dashboard
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => window.location.reload()}
        >
          Refresh Data
        </Button>
      </Box>

      {/* Patient Selector */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Select Patient</InputLabel>
                <Select
                  value={selectedPatient}
                  onChange={(e) => setSelectedPatient(e.target.value)}
                  label="Select Patient"
                >
                  {patients.map((patient) => (
                    <MenuItem key={patient.id} value={patient.id}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <PersonIcon />
                        <Box>
                          <Typography variant="subtitle1">{patient.name}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Age {patient.age} • Last visit: {patient.lastVisit}
                          </Typography>
                        </Box>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={8}>
              {currentPatient && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    {currentPatient.name}
                  </Typography>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    <Chip
                      icon={<PersonIcon />}
                      label={`Age ${currentPatient.age}`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip
                      icon={<TimeIcon />}
                      label={`Last visit: ${currentPatient.lastVisit}`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip
                      icon={<CheckIcon />}
                      label={`${currentPatient.sharedStreams.length} shared streams`}
                      color="success"
                      variant="outlined"
                      size="small"
                    />
                  </Box>
                </Box>
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {currentPatient && (
        <>
          {/* Share Status Indicator */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Active Data Shares
              </Typography>
              {currentPatient.sharedStreams.length > 0 ? (
                <Grid container spacing={2}>
                  {currentPatient.sharedStreams.map((stream) => (
                    <Grid item xs={12} sm={6} md={4} key={stream.id}>
                      <Card variant="outlined" sx={{ p: 2 }}>
                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          {stream.icon}
                          <Typography variant="subtitle2">{stream.name}</Typography>
                        </Box>
                        <Box display="flex" gap={1} flexWrap="wrap">
                          <Chip
                            label={stream.scope}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                          <Chip
                            label={`${getDaysLeft(stream.expiresAt)}d left`}
                            size="small"
                            color="secondary"
                            variant="outlined"
                          />
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          Updated {getTimeAgo(stream.lastUpdated)}
                        </Typography>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert severity="info">
                  No data streams are currently shared by this patient.
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Alerts & Flags */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Badge badgeContent={alerts.length} color="error">
                  Clinical Alerts
                </Badge>
              </Typography>
              {alerts.length > 0 ? (
                <List>
                  {alerts.map((alert, index) => (
                    <React.Fragment key={alert.id}>
                      <ListItem>
                        <ListItemIcon>
                          <WarningIcon color={getAlertColor(alert.type, alert.severity) as any} />
                        </ListItemIcon>
                        <ListItemText
                          primary={alert.message}
                          secondary={`${getTimeAgo(alert.timestamp)} • ${alert.severity.toUpperCase()}`}
                        />
                      </ListItem>
                      {index < alerts.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Alert severity="success">
                  No active alerts for this patient.
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <MoodIcon color="primary" />
                    <Typography variant="subtitle2">Mood Score</Typography>
                  </Box>
                  <Typography variant="h4" color="primary">7.2</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Last 7 days avg
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={72} 
                    sx={{ mt: 1 }}
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <SleepIcon color="secondary" />
                    <Typography variant="subtitle2">Sleep Quality</Typography>
                  </Box>
                  <Typography variant="h4" color="secondary">6.8</Typography>
                  <Typography variant="caption" color="text.secondary">
                    6.2 hrs avg duration
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={68} 
                    sx={{ mt: 1 }}
                    color="secondary"
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <MedicationIcon color="success" />
                    <Typography variant="subtitle2">Med Adherence</Typography>
                  </Box>
                  <Typography variant="h4" color="success">85%</Typography>
                  <Typography variant="caption" color="text.secondary">
                    This week
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={85} 
                    sx={{ mt: 1 }}
                    color="success"
                  />
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <TrendingUpIcon color="info" />
                    <Typography variant="subtitle2">Engagement</Typography>
                  </Box>
                  <Typography variant="h4" color="info">92%</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Prompts completed
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={92} 
                    sx={{ mt: 1 }}
                    color="info"
                  />
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};

export default DoctorDashboard;
