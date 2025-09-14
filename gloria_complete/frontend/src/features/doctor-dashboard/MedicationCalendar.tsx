import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  LinearProgress
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Medication as MedicationIcon,
  CheckCircle as CheckIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  TrendingUp as TrendingUpIcon
} from '@mui/icons-material';

interface MedicationEntry {
  id: string;
  name: string;
  dosage: string;
  time: string;
  taken: boolean;
  notes?: string;
  sideEffects?: string[];
}

interface CalendarDay {
  date: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  medications: MedicationEntry[];
}

interface ComplianceMetric {
  type: string;
  completed: number;
  total: number;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
}

const MedicationCalendar: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<CalendarDay | null>(null);
  const [currentDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(currentDate.getMonth());
  const [currentYear, setCurrentYear] = useState(currentDate.getFullYear());

  // Mock medication data
  const generateMockMedications = (): MedicationEntry[] => {
    const medications = [
      { name: 'Donepezil 5mg', dosage: '1 tablet', time: '08:00' },
      { name: 'Memantine 10mg', dosage: '1 tablet', time: '20:00' },
      { name: 'Vitamin D3', dosage: '1000 IU', time: '12:00' },
      { name: 'Omega-3', dosage: '1 capsule', time: '18:00' }
    ];

    return medications.map((med, index) => ({
      id: `med-${index}`,
      name: med.name,
      dosage: med.dosage,
      time: med.time,
      taken: Math.random() > 0.2, // 80% adherence rate
      notes: Math.random() > 0.7 ? 'Mild dizziness reported' : undefined,
      sideEffects: Math.random() > 0.8 ? ['Nausea', 'Headache'] : undefined
    }));
  };

  const generateCalendarData = (): CalendarDay[] => {
    const days: CalendarDay[] = [];
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      
      days.push({
        date: date.getDate(),
        month: date.getMonth(),
        year: date.getFullYear(),
        isCurrentMonth: date.getMonth() === currentMonth,
        isToday: date.toDateString() === new Date().toDateString(),
        medications: generateMockMedications()
      });
    }

    return days;
  };

  const calendarDays = generateCalendarData();

  const complianceMetrics: ComplianceMetric[] = [
    {
      type: 'Memory/Reflection',
      completed: 18,
      total: 20,
      percentage: 90,
      trend: 'up'
    },
    {
      type: 'Coping Strategies',
      completed: 12,
      total: 15,
      percentage: 80,
      trend: 'stable'
    },
    {
      type: 'Daily Routine',
      completed: 25,
      total: 28,
      percentage: 89,
      trend: 'up'
    },
    {
      type: 'Medication Reminders',
      completed: 22,
      total: 24,
      percentage: 92,
      trend: 'up'
    }
  ];

  const getAdherenceRate = (medications: MedicationEntry[]): number => {
    const taken = medications.filter(med => med.taken).length;
    return Math.round((taken / medications.length) * 100);
  };

  const getDayColor = (day: CalendarDay): string => {
    if (!day.isCurrentMonth) return '#f5f5f5';
    if (day.isToday) return '#e3f2fd';
    
    const adherence = getAdherenceRate(day.medications);
    if (adherence === 100) return '#e8f5e8';
    if (adherence >= 75) return '#fff3e0';
    return '#ffebee';
  };

  const getAdherenceColor = (percentage: number): 'success' | 'warning' | 'error' => {
    if (percentage >= 90) return 'success';
    if (percentage >= 75) return 'warning';
    return 'error';
  };

  const handleDateClick = (day: CalendarDay) => {
    if (day.isCurrentMonth) {
      setSelectedDate(day);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        Medication Calendar & Compliance
      </Typography>

      <Grid container spacing={3}>
        {/* Compliance Metrics */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: 'fit-content' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Compliance Metrics
              </Typography>
              
              {complianceMetrics.map((metric, index) => (
                <Box key={index} sx={{ mb: 2 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle2">{metric.type}</Typography>
                    <Chip
                      icon={<TrendingUpIcon />}
                      label={`${metric.completed}/${metric.total}`}
                      size="small"
                      color={getAdherenceColor(metric.percentage)}
                      variant="outlined"
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={metric.percentage}
                    color={getAdherenceColor(metric.percentage)}
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {metric.percentage}% completion rate
                  </Typography>
                  {index < complianceMetrics.length - 1 && <Divider sx={{ mt: 2 }} />}
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        {/* Medication Calendar */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">
                  {new Date(currentYear, currentMonth).toLocaleDateString('en-US', { 
                    month: 'long', 
                    year: 'numeric' 
                  })}
                </Typography>
                <Box>
                  <Button onClick={() => navigateMonth('prev')} size="small">
                    ←
                  </Button>
                  <Button onClick={() => navigateMonth('next')} size="small">
                    →
                  </Button>
                </Box>
              </Box>

              <Grid container spacing={1}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <Grid item xs key={day}>
                    <Typography variant="caption" align="center" sx={{ fontWeight: 'bold' }}>
                      {day}
                    </Typography>
                  </Grid>
                ))}
                
                {calendarDays.map((day, index) => (
                  <Grid item xs key={index}>
                    <Box
                      sx={{
                        height: 60,
                        border: '1px solid #e0e0e0',
                        bgcolor: getDayColor(day),
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: day.isCurrentMonth ? 'pointer' : 'default',
                        '&:hover': day.isCurrentMonth ? {
                          bgcolor: '#f0f0f0'
                        } : {}
                      }}
                      onClick={() => handleDateClick(day)}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          color: day.isCurrentMonth ? 'text.primary' : 'text.secondary',
                          fontWeight: day.isToday ? 'bold' : 'normal'
                        }}
                      >
                        {day.date}
                      </Typography>
                      {day.isCurrentMonth && day.medications.length > 0 && (
                        <Box display="flex" gap={0.5} mt={0.5}>
                          {day.medications.slice(0, 3).map((med, medIndex) => (
                            <Box
                              key={medIndex}
                              sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: med.taken ? '#4caf50' : '#f44336'
                              }}
                            />
                          ))}
                        </Box>
                      )}
                    </Box>
                  </Grid>
                ))}
              </Grid>

              <Box display="flex" gap={2} mt={2} flexWrap="wrap">
                <Chip
                  icon={<CheckIcon />}
                  label="Taken"
                  size="small"
                  sx={{ bgcolor: '#4caf50', color: 'white' }}
                />
                <Chip
                  icon={<CancelIcon />}
                  label="Missed"
                  size="small"
                  sx={{ bgcolor: '#f44336', color: 'white' }}
                />
                <Chip
                  label="Today"
                  size="small"
                  sx={{ bgcolor: '#2196f3', color: 'white' }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Day Detail Dialog */}
      <Dialog 
        open={!!selectedDate} 
        onClose={() => setSelectedDate(null)}
        maxWidth="sm"
        fullWidth
      >
        {selectedDate && (
          <>
            <DialogTitle>
              <Box display="flex" alignItems="center" gap={1}>
                <CalendarIcon color="primary" />
                {selectedDate.date}/{selectedDate.month + 1}/{selectedDate.year}
                <IconButton
                  onClick={() => setSelectedDate(null)}
                  sx={{ ml: 'auto' }}
                >
                  ×
                </IconButton>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Typography variant="h6" gutterBottom>
                Medications for this day
              </Typography>
              
              <List>
                {selectedDate.medications.map((medication, index) => (
                  <React.Fragment key={medication.id}>
                    <ListItem>
                      <ListItemIcon>
                        {medication.taken ? (
                          <CheckIcon color="success" />
                        ) : (
                          <CancelIcon color="error" />
                        )}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">
                              {medication.name}
                            </Typography>
                            <Chip
                              label={medication.dosage}
                              size="small"
                              variant="outlined"
                            />
                            <Chip
                              label={medication.time}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            {medication.notes && (
                              <Typography variant="caption" color="text.secondary">
                                Notes: {medication.notes}
                              </Typography>
                            )}
                            {medication.sideEffects && (
                              <Box mt={0.5}>
                                <Typography variant="caption" color="error">
                                  Side effects: {medication.sideEffects.join(', ')}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < selectedDate.medications.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>

              <Box mt={2} p={2} bgcolor="#f5f5f5" borderRadius={1}>
                <Typography variant="subtitle2" gutterBottom>
                  Daily Summary
                </Typography>
                <Typography variant="body2">
                  Adherence Rate: {getAdherenceRate(selectedDate.medications)}% 
                  ({selectedDate.medications.filter(m => m.taken).length}/{selectedDate.medications.length} medications taken)
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedDate(null)}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default MedicationCalendar;
