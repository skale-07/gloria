import React, { useState, useEffect } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Typography,
  Button,
  IconButton,
  Collapse,
  Chip,
  Card,
  CardContent
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';

interface Task {
  id: string;
  title: string;
  description: string;
  assignedAt: string;
  status: 'pending' | 'completed' | 'dismissed';
}

interface TaskDisclaimerProps {
  patientUid: string;
}

const TaskDisclaimer: React.FC<TaskDisclaimerProps> = ({ patientUid }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [dismissedTasks, setDismissedTasks] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTasks();
  }, [patientUid]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      // TODO: Implement task loading from backend
      // For now, using mock data
      const mockTasks: Task[] = [
        {
          id: '1',
          title: 'Take morning medication',
          description: 'Remember to take your blood pressure medication at 8 AM',
          assignedAt: new Date().toISOString(),
          status: 'pending'
        },
        {
          id: '2',
          title: 'Drink water',
          description: 'Make sure to drink at least 8 glasses of water today',
          assignedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          status: 'pending'
        }
      ];
      
      setTasks(mockTasks.filter(task => task.status === 'pending'));
    } catch (err) {
      console.error('Error loading tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      // TODO: Implement task completion API call
      console.log('Task completed:', taskId);
      
      // Update local state
      setTasks(prev => prev.filter(task => task.id !== taskId));
    } catch (err) {
      console.error('Error completing task:', err);
    }
  };

  const handleDismissTask = (taskId: string) => {
    setDismissedTasks(prev => new Set([...prev, taskId]));
  };

  const handleDismissAll = () => {
    setDismissedTasks(new Set(tasks.map(task => task.id)));
  };

  const visibleTasks = tasks.filter(task => !dismissedTasks.has(task.id));

  if (loading || visibleTasks.length === 0) {
    return null;
  }

  return (
    <Card sx={{ mb: 2, border: '2px solid', borderColor: 'primary.main' }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AssignmentIcon color="primary" />
            <Typography variant="h6" color="primary">
              Tasks from Your Caregiver
            </Typography>
            <Chip 
              label={`${visibleTasks.length} task${visibleTasks.length !== 1 ? 's' : ''}`} 
              size="small" 
              color="primary" 
              variant="outlined"
            />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              size="small"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
            {visibleTasks.length > 1 && (
              <Button
                size="small"
                onClick={handleDismissAll}
                sx={{ minWidth: 'auto', px: 1 }}
              >
                Dismiss All
              </Button>
            )}
          </Box>
        </Box>

        <Collapse in={expanded}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {visibleTasks.map((task) => (
              <Alert
                key={task.id}
                severity="info"
                action={
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      color="success"
                      startIcon={<CheckCircleIcon />}
                      onClick={() => handleCompleteTask(task.id)}
                    >
                      Complete
                    </Button>
                    <IconButton
                      size="small"
                      onClick={() => handleDismissTask(task.id)}
                    >
                      <CloseIcon />
                    </IconButton>
                  </Box>
                }
                sx={{ 
                  '& .MuiAlert-message': { 
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.5
                  }
                }}
              >
                <Typography variant="subtitle2" fontWeight="bold">
                  {task.title}
                </Typography>
                <Typography variant="body2">
                  {task.description}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Assigned: {new Date(task.assignedAt).toLocaleDateString()}
                </Typography>
              </Alert>
            ))}
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
};

export default TaskDisclaimer;
