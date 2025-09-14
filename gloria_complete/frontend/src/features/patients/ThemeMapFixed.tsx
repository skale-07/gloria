import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  FormControlLabel,
  Checkbox,
  Paper,
  Chip,
  Tabs,
  Tab
} from "@mui/material";
import ForceGraph2D from 'react-force-graph-2d';
import Neo4jSummary from './Neo4jSummary';

interface ThemeMapData {
  nodes: Array<{
    id: string;
    type: string;
    label: string;
    themes?: string[];
    createdAt?: number;
  }>;
  edges: Array<{
    source: string;
    target: string;
    type: string;
    weight: number;
  }>;
  meta: {
    patientId: string;
    topThemes: number;
    minWeight: number;
  };
}

export default function ThemeMap({ patientId }: { patientId: string }) {
  const [data, setData] = useState<ThemeMapData>({ nodes: [], edges: [], meta: { patientId: '', topThemes: 20, minWeight: 1 } });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [top, setTop] = useState(20);
  const [minW, setMinW] = useState(1);
  const [includeMem, setIncludeMem] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [currentTab, setCurrentTab] = useState<number>(0);

  useEffect(() => {
    if (patientId) {
      fetchThemeMap();
    }
  }, [patientId, top, minW, includeMem]);

  // Auto-refresh every 30 seconds to show new memories
  useEffect(() => {
    if (!patientId) return;

    const interval = setInterval(() => {
      fetchThemeMap();
    }, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, [patientId, top, minW, includeMem]);

  const fetchThemeMap = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/patients/${patientId}/theme-map?topThemes=${top}&minWeight=${minW}&includeMemories=${includeMem}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch theme map');
      }
      
      const themeMapData = await response.json();
      setData(themeMapData);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || 'Failed to fetch theme map');
    } finally {
      setLoading(false);
    }
  };

  // Color palette for themes - each theme gets a unique color
  const getThemeColor = (themeName: string) => {
    const colors = [
      '#1976d2', // Blue
      '#d32f2f', // Red
      '#388e3c', // Green
      '#f57c00', // Orange
      '#7b1fa2', // Purple
      '#00796b', // Teal
      '#5d4037', // Brown
      '#e91e63', // Pink
      '#303f9f', // Indigo
      '#689f38', // Light Green
      '#ff5722', // Deep Orange
      '#795548', // Dark Brown
      '#607d8b', // Blue Grey
      '#ff9800', // Amber
      '#9c27b0', // Deep Purple
      '#00bcd4', // Cyan
      '#4caf50', // Green
      '#ffeb3b', // Yellow
      '#9e9e9e', // Grey
      '#3f51b5', // Deep Blue
    ];
    
    // Use the theme name to consistently assign colors
    let hash = 0;
    for (let i = 0; i < themeName.length; i++) {
      hash = themeName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getNodeColor = (node: any) => {
    switch (node.type) {
      case 'Theme':
        return getThemeColor(node.label);
      case 'Memory':
        return '#666666'; // Grey for memories to not compete with themes
      default:
        return '#9e9e9e';
    }
  };

  const getNodeSize = (node: any) => {
    switch (node.type) {
      case 'Theme':
        return 20; // Larger for themes to accommodate labels
      case 'Memory':
        return 12; // Smaller for memories
      default:
        return 8;
    }
  };

  const getLinkColor = (link: any) => {
    switch (link.type) {
      case 'CO_OCCURS_WITH':
        // For theme co-occurrences, use a blend of the two theme colors
        const sourceNode = data.nodes.find(n => n.id === link.source);
        const targetNode = data.nodes.find(n => n.id === link.target);
        if (sourceNode && targetNode && sourceNode.type === 'Theme' && targetNode.type === 'Theme') {
          // Return a blend color - use the first theme's color but lighter
          return getThemeColor(sourceNode.label) + 'CC'; // More opaque for better visibility
        }
        return '#666666'; // Default grey if we can't find the nodes
      case 'HAS_THEME':
        // For memory-theme connections, use the theme's color
        const themeNode = data.nodes.find(n => n.id === link.target);
        if (themeNode && themeNode.type === 'Theme') {
          return getThemeColor(themeNode.label) + 'AA'; // More opaque for better visibility
        }
        return '#999999';
      default:
        return '#9e9e9e';
    }
  };

  const getLinkWidth = (link: any) => {
    if (link.type === 'CO_OCCURS_WITH' && link.weight) {
      return Math.max(2, Math.min(8, link.weight * 1.5)); // Thicker lines for stronger co-occurrences
    }
    return 2; // Slightly thicker default lines
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
        <Button onClick={fetchThemeMap} sx={{ ml: 2 }}>
          Retry
        </Button>
      </Alert>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Tab Navigation */}
      <Tabs value={currentTab} onChange={(_, newValue) => setCurrentTab(newValue)} sx={{ mb: 2 }}>
        <Tab label="Theme Map Visualization" />
        <Tab label="AI Memory Analysis" />
      </Tabs>

      {/* Tab Content */}
      {currentTab === 0 ? (
        <Box>
          {/* Controls */}
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Theme Map Controls
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Top Themes</InputLabel>
                <Select
                  value={top}
                  onChange={(e) => setTop(Number(e.target.value))}
                  label="Top Themes"
                >
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                  <MenuItem value={20}>20</MenuItem>
                  <MenuItem value={50}>50</MenuItem>
                  <MenuItem value={100}>100</MenuItem>
                </Select>
              </FormControl>
              
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Min Weight</InputLabel>
                <Select
                  value={minW}
                  onChange={(e) => setMinW(Number(e.target.value))}
                  label="Min Weight"
                >
                  <MenuItem value={1}>1</MenuItem>
                  <MenuItem value={2}>2</MenuItem>
                  <MenuItem value={3}>3</MenuItem>
                  <MenuItem value={5}>5</MenuItem>
                  <MenuItem value={10}>10</MenuItem>
                </Select>
              </FormControl>
              
              <FormControlLabel
                control={
                  <Checkbox 
                    checked={includeMem} 
                    onChange={(e) => setIncludeMem(e.target.checked)} 
                  />
                } 
                label="Include Memories" 
              />
              
              <Button onClick={fetchThemeMap} variant="outlined" size="small">
                Refresh
              </Button>
              
              <Button 
                variant="outlined" 
                size="small" 
                onClick={() => {
                  // Trigger a re-layout by updating a dummy state
                  setLastUpdated(new Date());
                }}
                sx={{ ml: 1 }}
              >
                Re-layout
              </Button>
            </Box>
          </Paper>

          {/* Legend */}
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Legend
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2, p: 1, bgcolor: 'grey.50', borderRadius: 1, flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#d32f2f' }} />
                <Typography variant="caption">🎯 Themes (Unique Colors)</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#666666' }} />
                <Typography variant="caption">📝 Memory Dates</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 2, bgcolor: '#d32f2fCC' }} />
                <Typography variant="caption">Theme Co-occurrences</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 20, height: 2, bgcolor: '#d32f2fAA' }} />
                <Typography variant="caption">Memory-Theme Links</Typography>
              </Box>
            </Box>
            
            <Typography variant="caption">• Thicker lines = higher co-occurrence weight</Typography>
          </Paper>

          {/* Stats */}
          <Box sx={{ display: 'flex', gap: 1, mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Chip label={`${data.nodes.filter(n => n.type === 'Theme').length} Themes`} />
            <Chip label={`${data.nodes.filter(n => n.type === 'Memory').length} Memory Dates`} />
            <Chip label={`${data.edges.length} Connections`} />
            {lastUpdated && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
                Last updated: {lastUpdated.toLocaleTimeString()}
              </Typography>
            )}
          </Box>
          
          {/* Theme Color Legend */}
          {data.nodes.filter(n => n.type === 'Theme').length > 0 && (
            <Box sx={{ mb: 2, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 'bold', mb: 1, display: 'block' }}>
                Theme Colors:
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {data.nodes
                  .filter(n => n.type === 'Theme')
                  .map((theme) => (
                    <Box key={theme.id} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box 
                        sx={{ 
                          width: 10, 
                          height: 10, 
                          borderRadius: '50%', 
                          bgcolor: getThemeColor(theme.label),
                          border: '1px solid rgba(0,0,0,0.2)'
                        }} 
                      />
                      <Typography variant="caption">{theme.label}</Typography>
                    </Box>
                  ))}
              </Box>
            </Box>
          )}

          {/* Graph */}
          <Box sx={{ flex: 1, border: '1px solid #e0e0e0', borderRadius: 1 }}>
            {data.nodes.length > 0 ? (
              <ForceGraph2D
                graphData={{
                  nodes: data.nodes,
                  links: data.edges
                }}
                nodeLabel={(node: any) => {
                  if (node.type === 'Theme') {
                    return `🎯 Theme: ${node.label}`;
                  } else if (node.type === 'Memory') {
                    const themes = node.themes ? node.themes.join(', ') : 'No themes';
                    return `📝 Memory Date: ${node.label}\nThemes: ${themes}`;
                  }
                  return node.label;
                }}
                nodeCanvasObject={(node: any, ctx: any, globalScale: any) => {
                  const label = node.type === 'Theme' ? node.label : node.label; // Memory labels are now just dates
                  const fontSize = 14 / globalScale;
                  const nodeRadius = (node.type === 'Theme' ? 20 : 12) / globalScale;
                  
                  // Draw the node circle first
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, nodeRadius, 0, 2 * Math.PI);
                  ctx.fillStyle = node.type === 'Theme' ? getThemeColor(node.label) : '#666666';
                  ctx.fill();
                  ctx.strokeStyle = node.type === 'Theme' ? '#000000' : '#999999';
                  ctx.lineWidth = 2 / globalScale;
                  ctx.stroke();
                  
                  // Then draw the text
                  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  
                  if (node.type === 'Theme') {
                    // White text with black outline for better contrast on colored backgrounds
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = 3 / globalScale;
                    ctx.strokeText(label, node.x, node.y);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(label, node.x, node.y);
                  } else {
                    // Black text for memories
                    ctx.fillStyle = '#000000';
                    ctx.fillText(label, node.x, node.y);
                  }
                }}
                linkLabel={(link: any) => {
                  if (link.type === 'CO_OCCURS_WITH') {
                    return `Co-occurs ${link.weight} time${link.weight > 1 ? 's' : ''}`;
                  } else if (link.type === 'HAS_THEME') {
                    return 'Memory tagged with theme';
                  }
                  return '';
                }}
                nodeColor={() => 'transparent'}
                nodeVal={() => 0}
                linkColor={getLinkColor}
                linkWidth={getLinkWidth}
                linkDirectionalArrowLength={3}
                linkDirectionalArrowRelPos={1}
                cooldownTicks={200}
                d3AlphaDecay={0.02}
                d3VelocityDecay={0.4}
                enableZoomInteraction={true}
                enablePanInteraction={true}
                enableNodeDrag={true}
                width={800}
                height={500}
              />
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
                <Typography variant="h6" color="text.secondary">
                  No theme data available
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      ) : (
        <Neo4jSummary 
          patientId={patientId}
          patientName="This person" // You might want to pass the actual patient name
          graphData={data}
        />
      )}
    </Box>
  );
}
