import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Tooltip,
  IconButton,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Paper
} from '@mui/material';
import {
  ZoomIn,
  ZoomOut,
  CenterFocusStrong,
  Refresh,
  Settings
} from '@mui/icons-material';
import ForceGraph2D from 'react-force-graph-2d';
import axios from 'axios';

const ThemeMap = ({ patientId, onNodeClick }) => {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  
  // Visualization settings
  const [nodeSize, setNodeSize] = useState(5);
  const [linkDistance, setLinkDistance] = useState(100);
  const [showLabels, setShowLabels] = useState(true);
  const [filterType, setFilterType] = useState('all');
  
  const graphRef = useRef();

  useEffect(() => {
    if (patientId) {
      fetchThemeMap();
    }
  }, [patientId]);

  const fetchThemeMap = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.get(`/api/user/${patientId}/theme_map`);
      setGraphData(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch theme map');
    } finally {
      setLoading(false);
    }
  };

  const handleNodeClick = (node) => {
    setSelectedNode(node);
    if (onNodeClick) {
      onNodeClick(node);
    }
  };

  const handleZoomIn = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400);
      setZoomLevel(prev => Math.min(prev * 1.2, 3));
    }
  };

  const handleZoomOut = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400);
      setZoomLevel(prev => Math.max(prev / 1.2, 0.1));
    }
  };

  const handleCenterView = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400);
      setZoomLevel(1);
    }
  };

  const getNodeColor = (node) => {
    if (node.type === 'theme') {
      const themeColors = {
        year: '#FF6B6B',
        place: '#4ECDC4',
        person: '#45B7D1',
        role: '#96CEB4',
        activity: '#FFEAA7',
        object: '#DDA0DD',
        event: '#98D8C8'
      };
      return themeColors[node.theme_type] || '#95A5A6';
    } else {
      const emotionColors = {
        happy: '#F39C12',
        sad: '#3498DB',
        angry: '#E74C3C',
        fearful: '#9B59B6',
        surprised: '#F1C40F',
        disgusted: '#27AE60',
        neutral: '#95A5A6',
        nostalgic: '#E67E22',
        peaceful: '#2ECC71',
        excited: '#E91E63'
      };
      return emotionColors[node.emotion] || '#95A5A6';
    }
  };

  const getNodeSize = (node) => {
    if (node.type === 'theme') {
      return Math.max(10, node.size || 10);
    } else {
      return Math.max(5, nodeSize);
    }
  };

  const getNodeLabel = (node) => {
    if (!showLabels) return '';
    return node.label || node.id;
  };

  const filteredNodes = graphData.nodes.filter(node => {
    if (filterType === 'all') return true;
    if (filterType === 'themes') return node.type === 'theme';
    if (filterType === 'memories') return node.type === 'memory';
    return true;
  });

  const filteredLinks = graphData.links.filter(link => {
    const sourceNode = graphData.nodes.find(n => n.id === link.source);
    const targetNode = graphData.nodes.find(n => n.id === link.target);
    
    if (filterType === 'all') return true;
    if (filterType === 'themes') return sourceNode?.type === 'theme' && targetNode?.type === 'memory';
    if (filterType === 'memories') return sourceNode?.type === 'memory' || targetNode?.type === 'memory';
    return true;
  });

  const filteredGraphData = {
    nodes: filteredNodes,
    links: filteredLinks
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5" component="h1">
            Theme Map Visualization
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <IconButton onClick={handleZoomIn} title="Zoom In">
              <ZoomIn />
            </IconButton>
            <IconButton onClick={handleZoomOut} title="Zoom Out">
              <ZoomOut />
            </IconButton>
            <IconButton onClick={handleCenterView} title="Center View">
              <CenterFocusStrong />
            </IconButton>
            <IconButton onClick={fetchThemeMap} title="Refresh">
              <Refresh />
            </IconButton>
            <IconButton 
              onClick={() => setShowSettings(!showSettings)} 
              title="Settings"
              color={showSettings ? 'primary' : 'default'}
            >
              <Settings />
            </IconButton>
          </Box>
        </Box>
        
        {/* Settings Panel */}
        {showSettings && (
          <Paper sx={{ mt: 2, p: 2 }}>
            <Typography variant="h6" gutterBottom>Visualization Settings</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Filter Type</InputLabel>
                <Select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  label="Filter Type"
                >
                  <MenuItem value="all">All Nodes</MenuItem>
                  <MenuItem value="themes">Themes Only</MenuItem>
                  <MenuItem value="memories">Memories Only</MenuItem>
                </Select>
              </FormControl>
              
              <Box sx={{ minWidth: 200 }}>
                <Typography variant="body2" gutterBottom>
                  Memory Node Size: {nodeSize}
                </Typography>
                <Slider
                  value={nodeSize}
                  onChange={(e, value) => setNodeSize(value)}
                  min={3}
                  max={15}
                  step={1}
                  size="small"
                />
              </Box>
              
              <Box sx={{ minWidth: 200 }}>
                <Typography variant="body2" gutterBottom>
                  Link Distance: {linkDistance}
                </Typography>
                <Slider
                  value={linkDistance}
                  onChange={(e, value) => setLinkDistance(value)}
                  min={50}
                  max={200}
                  step={10}
                  size="small"
                />
              </Box>
            </Box>
          </Paper>
        )}
      </Box>

      {/* Legend */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="subtitle2" gutterBottom>Legend:</Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Chip label="Themes" color="primary" size="small" />
          <Chip label="Memories" color="secondary" size="small" />
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Typography variant="caption">Theme Types:</Typography>
            <Chip label="Year" sx={{ bgcolor: '#FF6B6B', color: 'white', fontSize: '0.7rem' }} size="small" />
            <Chip label="Place" sx={{ bgcolor: '#4ECDC4', color: 'white', fontSize: '0.7rem' }} size="small" />
            <Chip label="Person" sx={{ bgcolor: '#45B7D1', color: 'white', fontSize: '0.7rem' }} size="small" />
            <Chip label="Role" sx={{ bgcolor: '#96CEB4', color: 'white', fontSize: '0.7rem' }} size="small" />
            <Chip label="Activity" sx={{ bgcolor: '#FFEAA7', color: 'black', fontSize: '0.7rem' }} size="small" />
          </Box>
        </Box>
      </Box>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ m: 2 }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Graph Visualization */}
      {!loading && !error && (
        <Box sx={{ flex: 1, position: 'relative' }}>
          <ForceGraph2D
            ref={graphRef}
            graphData={filteredGraphData}
            nodeLabel={getNodeLabel}
            nodeColor={getNodeColor}
            nodeVal={getNodeSize}
            linkColor={() => '#999'}
            linkWidth={2}
            linkDistance={linkDistance}
            onNodeClick={handleNodeClick}
            cooldownTicks={100}
            d3AlphaDecay={0.01}
            d3VelocityDecay={0.3}
            width={window.innerWidth}
            height={window.innerHeight - 200}
          />
          
          {/* Node Details Panel */}
          {selectedNode && (
            <Paper 
              sx={{ 
                position: 'absolute', 
                top: 16, 
                right: 16, 
                p: 2, 
                maxWidth: 300,
                maxHeight: 400,
                overflow: 'auto'
              }}
            >
              <Typography variant="h6" gutterBottom>
                {selectedNode.type === 'theme' ? 'Theme' : 'Memory'}
              </Typography>
              
              <Typography variant="body2" gutterBottom>
                <strong>Label:</strong> {selectedNode.label}
              </Typography>
              
              {selectedNode.type === 'theme' && (
                <>
                  <Typography variant="body2" gutterBottom>
                    <strong>Type:</strong> {selectedNode.theme_type}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Size:</strong> {selectedNode.size}
                  </Typography>
                </>
              )}
              
              {selectedNode.type === 'memory' && (
                <>
                  <Typography variant="body2" gutterBottom>
                    <strong>Emotion:</strong> {selectedNode.emotion}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Icon:</strong> {selectedNode.icon_key}
                  </Typography>
                </>
              )}
              
              <Button 
                size="small" 
                onClick={() => setSelectedNode(null)}
                sx={{ mt: 1 }}
              >
                Close
              </Button>
            </Paper>
          )}
        </Box>
      )}

      {/* Stats Footer */}
      {!loading && !error && (
        <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider', bgcolor: 'grey.50' }}>
          <Typography variant="body2" color="text.secondary">
            Showing {filteredNodes.length} nodes and {filteredLinks.length} links
            {graphData.metadata && (
              <> • Generated at {new Date(graphData.metadata.generated_at).toLocaleString()}</>
            )}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default ThemeMap;
