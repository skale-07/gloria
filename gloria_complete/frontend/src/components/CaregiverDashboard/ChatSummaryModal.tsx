import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  TextField,
  Alert,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Memory as MemoryIcon,
  Assignment as AssignmentIcon,
  Send as SendIcon,
  Close as CloseIcon,
  Psychology as PsychologyIcon,
  Mood as MoodIcon,
  Bedtime as BedtimeIcon,
  Medication as MedicationIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { MemoryEntry, getPatientEntries } from '../../lib/enhanced-auth-service';
import { secureApiClient } from '../../lib/secure-api-client';

interface ChatSummaryModalProps {
  open: boolean;
  onClose: () => void;
  patientUid: string;
  patientName: string;
}

interface Task {
  id: string;
  title: string;
  description: string;
  assignedAt: string;
  status: 'pending' | 'completed' | 'dismissed';
}

// Category definitions with colors and icons
const CATEGORIES = {
  MEMORY_REFLECTION: {
    label: 'Memory/Reflection',
    color: '#1976d2',
    icon: MemoryIcon
  },
  MOOD: {
    label: 'Mood',
    color: '#f57c00',
    icon: MoodIcon
  },
  SLEEP: {
    label: 'Sleep',
    color: '#7b1fa2',
    icon: BedtimeIcon
  },
  MEDICATION: {
    label: 'Medication',
    color: '#388e3c',
    icon: MedicationIcon
  },
  SYMPTOMS: {
    label: 'Symptoms',
    color: '#d32f2f',
    icon: WarningIcon
  }
};

const ChatSummaryModal: React.FC<ChatSummaryModalProps> = ({
  open,
  onClose,
  patientUid,
  patientName
}) => {
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newTask, setNewTask] = useState({ title: '', description: '' });
  const [assigningTask, setAssigningTask] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    if (open) {
      loadMemories();
      loadTasks();
    }
  }, [open, patientUid]);

  const loadMemories = async () => {
    try {
      setLoading(true);
      setError('');
      const entries = await getPatientEntries(patientUid);
      setMemories(entries);
    } catch (err) {
      setError('Failed to load memories');
      console.error('Error loading memories:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTasks = async () => {
    try {
      // TODO: Implement task loading from backend
      // For now, using mock data
      setTasks([
        {
          id: '1',
          title: 'Take morning medication',
          description: 'Remember to take your blood pressure medication at 8 AM',
          assignedAt: new Date().toISOString(),
          status: 'pending'
        }
      ]);
    } catch (err) {
      console.error('Error loading tasks:', err);
    }
  };

  const assignTask = async () => {
    if (!newTask.title.trim()) return;

    try {
      setAssigningTask(true);
      
      // TODO: Implement task assignment API call
      const task: Task = {
        id: Date.now().toString(),
        title: newTask.title,
        description: newTask.description,
        assignedAt: new Date().toISOString(),
        status: 'pending'
      };

      setTasks(prev => [task, ...prev]);
      setNewTask({ title: '', description: '' });
      
      // TODO: Send task to backend
      console.log('Task assigned:', task);
      
    } catch (err) {
      setError('Failed to assign task');
      console.error('Error assigning task:', err);
    } finally {
      setAssigningTask(false);
    }
  };

  const getCategoryInfo = (category: string) => {
    return CATEGORIES[category as keyof typeof CATEGORIES] || {
      label: category,
      color: '#666',
      icon: MemoryIcon
    };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            Chat Summary - {patientName}
          </Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Task Assignment Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AssignmentIcon color="primary" />
              Assign Task
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                fullWidth
                label="Task Title"
                value={newTask.title}
                onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., Take morning medication"
              />
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Task Description"
                value={newTask.description}
                onChange={(e) => setNewTask(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Provide detailed instructions for the task..."
              />
              <Button
                variant="contained"
                onClick={assignTask}
                disabled={assigningTask || !newTask.title.trim()}
                startIcon={<SendIcon />}
                sx={{ alignSelf: 'flex-start' }}
              >
                {assigningTask ? <CircularProgress size={20} /> : 'Assign Task'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Current Tasks */}
        {tasks.length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Current Tasks
              </Typography>
              <List>
                {tasks.map((task) => (
                  <ListItem key={task.id} divider>
                    <ListItemIcon>
                      <AssignmentIcon color={task.status === 'completed' ? 'success' : 'primary'} />
                    </ListItemIcon>
                    <ListItemText
                      primary={task.title}
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            {task.description}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Assigned: {formatDate(task.assignedAt)}
                          </Typography>
                        </Box>
                      }
                    />
                    <Chip
                      label={task.status}
                      color={task.status === 'completed' ? 'success' : 'default'}
                      size="small"
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        )}

        {/* Memory Summaries */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <MemoryIcon color="primary" />
              Recent Memories & Conversations
            </Typography>

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress />
              </Box>
            ) : memories.length === 0 ? (
              <Alert severity="info">
                No memories found for this patient yet.
              </Alert>
            ) : (
              <List>
                {memories.map((memory, index) => {
                  const categoryInfo = getCategoryInfo(memory.type);
                  const IconComponent = categoryInfo.icon;
                  
                  return (
                    <React.Fragment key={memory.createdAt || index}>
                      <ListItem alignItems="flex-start">
                        <ListItemIcon>
                          <IconComponent sx={{ color: categoryInfo.color }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Chip
                                label={categoryInfo.label}
                                size="small"
                                sx={{ 
                                  backgroundColor: categoryInfo.color,
                                  color: 'white',
                                  fontSize: '0.75rem'
                                }}
                              />
                              {memory.themes && memory.themes.length > 0 && (
                                <Box sx={{ display: 'flex', gap: 0.5 }}>
                                  {memory.themes.slice(0, 3).map((theme, themeIndex) => (
                                    <Chip
                                      key={themeIndex}
                                      label={theme}
                                      size="small"
                                      variant="outlined"
                                      sx={{ fontSize: '0.7rem' }}
                                    />
                                  ))}
                                </Box>
                              )}
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                {memory.text}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formatDate(memory.createdAt)}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < memories.length - 1 && <Divider />}
                    </React.Fragment>
                  );
                })}
              </List>
            )}
          </CardContent>
        </Card>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ChatSummaryModal;
