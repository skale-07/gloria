import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  List,
  ListItem,
  ListItemText,
  Divider,
  IconButton
} from '@mui/material';
import {
  Close as CloseIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  TrendingFlat as TrendingFlatIcon,
  Insights as InsightsIcon
} from '@mui/icons-material';

interface ThemeNode {
  id: string;
  label: string;
  frequency: number;
  previousFrequency: number;
  x: number;
  y: number;
  color: string;
  insights: string[];
  relatedThemes: string[];
}

interface ThematicInsightsProps {
  patientId?: string;
}

const ThematicInsights: React.FC<ThematicInsightsProps> = ({ patientId = 'drake_josh' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedTheme, setSelectedTheme] = useState<ThemeNode | null>(null);
  const [hoveredTheme, setHoveredTheme] = useState<ThemeNode | null>(null);

  const themes: ThemeNode[] = [
    {
      id: 'family',
      label: 'Family',
      frequency: 45,
      previousFrequency: 32,
      x: 100,
      y: 150,
      color: '#e3f2fd',
      insights: [
        'Frequently mentions grandchildren and family gatherings',
        'Expresses concern about family members\' health',
        'Values family traditions and shared memories'
      ],
      relatedThemes: ['Love', 'Memories', 'Care']
    },
    {
      id: 'health',
      label: 'Health',
      frequency: 38,
      previousFrequency: 42,
      x: 300,
      y: 100,
      color: '#f3e5f5',
      insights: [
        'Discusses medication adherence and side effects',
        'Expresses worry about cognitive decline',
        'Mentions physical limitations and mobility'
      ],
      relatedThemes: ['Medication', 'Memory', 'Independence']
    },
    {
      id: 'memories',
      label: 'Memories',
      frequency: 52,
      previousFrequency: 48,
      x: 500,
      y: 180,
      color: '#e8f5e8',
      insights: [
        'Recalls childhood experiences vividly',
        'Struggles with recent memory formation',
        'Finds comfort in nostalgic conversations'
      ],
      relatedThemes: ['Family', 'Past', 'Identity']
    },
    {
      id: 'independence',
      label: 'Independence',
      frequency: 28,
      previousFrequency: 35,
      x: 200,
      y: 300,
      color: '#fff3e0',
      insights: [
        'Values ability to perform daily tasks',
        'Expresses frustration with needing help',
        'Discusses strategies for maintaining autonomy'
      ],
      relatedThemes: ['Health', 'Daily Life', 'Control']
    },
    {
      id: 'love',
      label: 'Love',
      frequency: 41,
      previousFrequency: 38,
      x: 400,
      y: 250,
      color: '#fce4ec',
      insights: [
        'Expresses deep affection for spouse',
        'Mentions love for children and grandchildren',
        'Discusses importance of emotional connections'
      ],
      relatedThemes: ['Family', 'Relationships', 'Emotions']
    },
    {
      id: 'anxiety',
      label: 'Anxiety',
      frequency: 22,
      previousFrequency: 18,
      x: 150,
      y: 200,
      color: '#ffebee',
      insights: [
        'Worries about future cognitive decline',
        'Expresses concern about burdening family',
        'Discusses sleep disturbances and restlessness'
      ],
      relatedThemes: ['Health', 'Future', 'Sleep']
    },
    {
      id: 'gratitude',
      label: 'Gratitude',
      frequency: 35,
      previousFrequency: 29,
      x: 350,
      y: 350,
      color: '#f1f8e9',
      insights: [
        'Expresses appreciation for care received',
        'Mentions gratitude for good health days',
        'Values simple pleasures and moments'
      ],
      relatedThemes: ['Love', 'Daily Life', 'Positivity']
    },
    {
      id: 'routine',
      label: 'Routine',
      frequency: 31,
      previousFrequency: 33,
      x: 550,
      y: 120,
      color: '#e0f2f1',
      insights: [
        'Finds comfort in daily routines',
        'Discusses importance of structure',
        'Mentions challenges with routine changes'
      ],
      relatedThemes: ['Independence', 'Control', 'Stability']
    }
  ];

  useEffect(() => {
    drawBubbleMap();
  }, []);

  const drawBubbleMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = 700;
    canvas.height = 450;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw theme bubbles
    themes.forEach(theme => {
      const radius = Math.max(20, Math.min(60, theme.frequency / 2));
      const isHovered = hoveredTheme?.id === theme.id;
      const isSelected = selectedTheme?.id === theme.id;

      // Draw bubble
      ctx.beginPath();
      ctx.arc(theme.x, theme.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = isSelected ? '#1976d2' : isHovered ? '#42a5f5' : theme.color;
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#1565c0' : '#1976d2';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();

      // Draw label
      ctx.fillStyle = isSelected || isHovered ? '#ffffff' : '#1976d2';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(theme.label, theme.x, theme.y);

      // Draw frequency
      ctx.fillStyle = isSelected || isHovered ? '#ffffff' : '#666666';
      ctx.font = '10px Arial';
      ctx.fillText(`${theme.frequency}`, theme.x, theme.y + 15);
    });

    // Draw connections between related themes
    themes.forEach(theme => {
      theme.relatedThemes.forEach(relatedLabel => {
        const relatedTheme = themes.find(t => t.label === relatedLabel);
        if (relatedTheme) {
          ctx.beginPath();
          ctx.moveTo(theme.x, theme.y);
          ctx.lineTo(relatedTheme.x, relatedTheme.y);
          ctx.strokeStyle = '#e0e0e0';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });
    });
  };

  useEffect(() => {
    drawBubbleMap();
  }, [hoveredTheme, selectedTheme]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const clickedTheme = themes.find(theme => {
      const radius = Math.max(20, Math.min(60, theme.frequency / 2));
      const distance = Math.sqrt((x - theme.x) ** 2 + (y - theme.y) ** 2);
      return distance <= radius;
    });

    if (clickedTheme) {
      setSelectedTheme(clickedTheme);
    }
  };

  const handleCanvasMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const hoveredTheme = themes.find(theme => {
      const radius = Math.max(20, Math.min(60, theme.frequency / 2));
      const distance = Math.sqrt((x - theme.x) ** 2 + (y - theme.y) ** 2);
      return distance <= radius;
    });

    setHoveredTheme(hoveredTheme || null);
  };

  const getTrendIcon = (theme: ThemeNode) => {
    const trend = theme.frequency - theme.previousFrequency;
    if (Math.abs(trend) < 2) return <TrendingFlatIcon />;
    return trend > 0 ? <TrendingUpIcon /> : <TrendingDownIcon />;
  };

  const getTrendColor = (theme: ThemeNode) => {
    const trend = theme.frequency - theme.previousFrequency;
    if (Math.abs(trend) < 2) return 'default';
    return trend > 0 ? 'success' : 'error';
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        Thematic Insights from Conversations
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Interactive visualization of themes discussed in patient conversations. Circle size represents frequency in the last period.
        Click on any theme to see detailed insights.
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box 
                sx={{ 
                  border: '1px solid #e0e0e0', 
                  borderRadius: 1, 
                  p: 2,
                  bgcolor: '#fafafa'
                }}
              >
                <canvas
                  ref={canvasRef}
                  onClick={handleCanvasClick}
                  onMouseMove={handleCanvasMouseMove}
                  style={{ 
                    cursor: hoveredTheme ? 'pointer' : 'default',
                    width: '100%',
                    height: 'auto',
                    maxWidth: '700px'
                  }}
                />
              </Box>
              
              {hoveredTheme && (
                <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    {hoveredTheme.label} - {hoveredTheme.frequency} mentions
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {hoveredTheme.insights[0]}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ height: 'fit-content' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Theme Summary
              </Typography>
              
              <List dense>
                {themes.map((theme, index) => (
                  <React.Fragment key={theme.id}>
                    <ListItem
                      sx={{ 
                        cursor: 'pointer',
                        bgcolor: selectedTheme?.id === theme.id ? '#e3f2fd' : 'transparent',
                        borderRadius: 1,
                        mb: 0.5
                      }}
                      onClick={() => setSelectedTheme(theme)}
                    >
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">{theme.label}</Typography>
                            <Chip
                              label={theme.frequency}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Chip
                              icon={getTrendIcon(theme)}
                              label={`${theme.frequency - theme.previousFrequency > 0 ? '+' : ''}${theme.frequency - theme.previousFrequency}`}
                              size="small"
                              color={getTrendColor(theme) as any}
                              variant="outlined"
                            />
                            <Typography variant="caption">
                              vs previous period
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < themes.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Theme Detail Dialog */}
      <Dialog 
        open={!!selectedTheme} 
        onClose={() => setSelectedTheme(null)}
        maxWidth="md"
        fullWidth
      >
        {selectedTheme && (
          <>
            <DialogTitle>
              <Box display="flex" alignItems="center" gap={1}>
                <InsightsIcon color="primary" />
                {selectedTheme.label} - Detailed Insights
                <IconButton
                  onClick={() => setSelectedTheme(null)}
                  sx={{ ml: 'auto' }}
                >
                  <CloseIcon />
                </IconButton>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Frequency Analysis
                  </Typography>
                  <Box display="flex" gap={2} mb={2}>
                    <Chip
                      label={`Current: ${selectedTheme.frequency}`}
                      color="primary"
                      variant="outlined"
                    />
                    <Chip
                      label={`Previous: ${selectedTheme.previousFrequency}`}
                      color="secondary"
                      variant="outlined"
                    />
                    <Chip
                      icon={getTrendIcon(selectedTheme)}
                      label={`${selectedTheme.frequency - selectedTheme.previousFrequency > 0 ? '+' : ''}${selectedTheme.frequency - selectedTheme.previousFrequency}`}
                      color={getTrendColor(selectedTheme) as any}
                      variant="outlined"
                    />
                  </Box>
                  
                  <Typography variant="h6" gutterBottom>
                    Related Themes
                  </Typography>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    {selectedTheme.relatedThemes.map((related, index) => (
                      <Chip key={index} label={related} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Key Insights
                  </Typography>
                  <List dense>
                    {selectedTheme.insights.map((insight, index) => (
                      <ListItem key={index}>
                        <ListItemText
                          primary={insight}
                          sx={{
                            '& .MuiListItemText-primary': {
                              fontSize: '0.9rem',
                              lineHeight: 1.4
                            }
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedTheme(null)}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default ThematicInsights;
