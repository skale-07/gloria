import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Grid,
  Alert,
  Divider
} from '@mui/material';
import {
  Psychology as MoodIcon,
  Bedtime as SleepIcon,
  Medication as MedicationIcon,
  HealthAndSafety as SymptomsIcon,
  Insights as InsightsIcon,
  Share as ShareIcon,
  Cancel as RevokeIcon,
  Person as PersonIcon,
  AccessTime as TimeIcon
} from '@mui/icons-material';

interface DataStream {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  isShared: boolean;
  shareDetails?: {
    scope: 'summary' | 'trends' | 'full';
    duration: 'one-time' | '30-days' | 'until-revoked';
    recipient: string;
    expiresAt?: string;
  };
}

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  dataStream: DataStream | null;
  onShare: (streamId: string, shareDetails: any) => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ open, onClose, dataStream, onShare }) => {
  const [scope, setScope] = useState<'summary' | 'trends' | 'full'>('summary');
  const [duration, setDuration] = useState<'one-time' | '30-days' | 'until-revoked'>('30-days');
  const [recipient, setRecipient] = useState('Dr. Chen');

  const handleShare = () => {
    if (dataStream) {
      const shareDetails = {
        scope,
        duration,
        recipient,
        expiresAt: duration === '30-days' 
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          : undefined
      };
      onShare(dataStream.id, shareDetails);
      onClose();
    }
  };

  if (!dataStream) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          {dataStream.icon}
          Share {dataStream.name} Data
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {dataStream.description}
        </Typography>
        
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Data Scope</InputLabel>
          <Select value={scope} onChange={(e) => setScope(e.target.value as any)}>
            <MenuItem value="summary">Summary Only</MenuItem>
            <MenuItem value="trends">Trends & Patterns</MenuItem>
            <MenuItem value="full">Full Data Entries</MenuItem>
          </Select>
        </FormControl>

        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Duration</InputLabel>
          <Select value={duration} onChange={(e) => setDuration(e.target.value as any)}>
            <MenuItem value="one-time">One-time Access</MenuItem>
            <MenuItem value="30-days">30 Days</MenuItem>
            <MenuItem value="until-revoked">Until Revoked</MenuItem>
          </Select>
        </FormControl>

        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Recipient</InputLabel>
          <Select value={recipient} onChange={(e) => setRecipient(e.target.value)}>
            <MenuItem value="Dr. Chen">Dr. Chen (Primary Care)</MenuItem>
            <MenuItem value="Dr. Smith">Dr. Smith (Specialist)</MenuItem>
          </Select>
        </FormControl>

        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            <strong>You control what gets shared.</strong> You can revoke access at any time.
          </Typography>
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleShare} variant="contained">
          Share Data
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const PatientDataPortfolio: React.FC = () => {
  const [dataStreams, setDataStreams] = useState<DataStream[]>([
    {
      id: 'mood',
      name: 'Mood',
      icon: <MoodIcon />,
      description: 'Daily mood tracking, emotional patterns, and wellness indicators',
      isShared: false
    },
    {
      id: 'sleep',
      name: 'Sleep',
      icon: <SleepIcon />,
      description: 'Sleep duration, quality metrics, and nighttime patterns',
      isShared: true,
      shareDetails: {
        scope: 'trends',
        duration: '30-days',
        recipient: 'Dr. Chen',
        expiresAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString()
      }
    },
    {
      id: 'medication',
      name: 'Medication',
      icon: <MedicationIcon />,
      description: 'Medication adherence, side effects, and dosage tracking',
      isShared: false
    },
    {
      id: 'symptoms',
      name: 'Symptoms',
      icon: <SymptomsIcon />,
      description: 'Health symptoms, pain levels, and physical indicators',
      isShared: false
    },
    {
      id: 'insights',
      name: 'Thematic Insights',
      icon: <InsightsIcon />,
      description: 'AI-generated insights from conversations and memory patterns',
      isShared: false
    }
  ]);

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedStream, setSelectedStream] = useState<DataStream | null>(null);

  const handleShareClick = (stream: DataStream) => {
    setSelectedStream(stream);
    setShareModalOpen(true);
  };

  const handleShare = (streamId: string, shareDetails: any) => {
    setDataStreams(prev => prev.map(stream => 
      stream.id === streamId 
        ? { ...stream, isShared: true, shareDetails }
        : stream
    ));
  };

  const handleRevoke = (streamId: string) => {
    setDataStreams(prev => prev.map(stream => 
      stream.id === streamId 
        ? { ...stream, isShared: false, shareDetails: undefined }
        : stream
    ));
  };

  const getDaysLeft = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const activeShares = dataStreams.filter(stream => stream.isShared);

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: '#278DCF' }}>
        Health Data Portfolio
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body1">
          <strong>You control what gets shared.</strong> Choose which data streams to share with your healthcare providers.
        </Typography>
      </Alert>

      <Typography variant="h6" gutterBottom sx={{ mt: 4, mb: 2 }}>
        Available Data Streams
      </Typography>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {dataStreams.map((stream) => (
          <Grid item xs={12} md={6} lg={4} key={stream.id}>
            <Card 
              sx={{ 
                height: '100%',
                border: stream.isShared ? '2px solid #278DCF' : '1px solid #e0e0e0',
                '&:hover': { boxShadow: 3 }
              }}
            >
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                  <Box display="flex" alignItems="center" gap={1}>
                    {stream.icon}
                    <Typography variant="h6">{stream.name}</Typography>
                  </Box>
                  {stream.isShared && (
                    <Chip 
                      label="Shared" 
                      color="success" 
                      size="small"
                      icon={<ShareIcon />}
                    />
                  )}
                </Box>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {stream.description}
                </Typography>
                
                <Button
                  variant={stream.isShared ? "outlined" : "contained"}
                  onClick={() => handleShareClick(stream)}
                  startIcon={<ShareIcon />}
                  fullWidth
                  sx={{ 
                    bgcolor: stream.isShared ? 'transparent' : '#278DCF',
                    color: stream.isShared ? '#278DCF' : 'white',
                    '&:hover': {
                      bgcolor: stream.isShared ? '#f5f5f5' : '#1A6BA3'
                    }
                  }}
                >
                  {stream.isShared ? 'Update Sharing' : 'Share Data'}
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {activeShares.length > 0 && (
        <>
          <Divider sx={{ my: 3 }} />
          <Typography variant="h6" gutterBottom>
            Active Shares
          </Typography>
          
          <List>
            {activeShares.map((stream) => (
              <ListItem key={stream.id} sx={{ bgcolor: '#F5F8FA', mb: 1, borderRadius: 1 }}>
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={1}>
                      {stream.icon}
                      <Typography variant="subtitle1">
                        {stream.name} → {stream.shareDetails?.scope} → {stream.shareDetails?.recipient}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Box display="flex" alignItems="center" gap={2} sx={{ mt: 1 }}>
                      <Chip 
                        icon={<TimeIcon />}
                        label={
                          stream.shareDetails?.duration === 'until-revoked' 
                            ? 'Until revoked'
                            : `${getDaysLeft(stream.shareDetails?.expiresAt || '')} days left`
                        }
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                      <Chip 
                        icon={<PersonIcon />}
                        label={stream.shareDetails?.scope || 'summary'}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    </Box>
                  }
                />
                <ListItemSecondaryAction>
                  <IconButton 
                    onClick={() => handleRevoke(stream.id)}
                    color="error"
                    title="Revoke Access"
                  >
                    <RevokeIcon />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        </>
      )}

      <ShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        dataStream={selectedStream}
        onShare={handleShare}
      />
    </Box>
  );
};

export default PatientDataPortfolio;
