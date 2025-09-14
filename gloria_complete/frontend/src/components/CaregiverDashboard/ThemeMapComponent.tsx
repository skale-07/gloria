import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Paper
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  CenterFocusStrong as CenterFocusIcon
} from '@mui/icons-material';
import { ThemeMap, ThemeMapNode, ThemeMapEdge } from '../../types/Patient';

interface ThemeMapProps {
  patientId: string;
  onError?: (error: string) => void;
}

interface NodeData {
  id: string;
  type: 'Memory' | 'Theme' | 'Emotion' | 'Place' | 'Person' | 'Patient';
  label: string;
  x: number;
  y: number;
  connections: number;
}

interface EdgeData {
  source: string;
  target: string;
  type: string;
}

export const ThemeMapComponent: React.FC<ThemeMapProps> = ({ patientId, onError }) => {
  const [themeMap, setThemeMap] = useState<ThemeMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [centerX, setCenterX] = useState(0);
  const [centerY, setCenterY] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Color mapping for different node types
  const nodeColors = {
    Patient: '#1976d2',
    Memory: '#4caf50',
    Theme: '#ff9800',
    Emotion: '#e91e63',
    Place: '#9c27b0',
    Person: '#2196f3'
  };

  const nodeSizes = {
    Patient: 40,
    Memory: 30,
    Theme: 25,
    Emotion: 20,
    Place: 20,
    Person: 20
  };

  useEffect(() => {
    loadThemeMap();
  }, [patientId]);

  const loadThemeMap = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/patients/${patientId}/theme-map`);
      
      if (!response.ok) {
        throw new Error('Failed to load theme map');
      }

      const data = await response.json();
      setThemeMap(data);
      
      // Auto-center the graph
      setTimeout(() => {
        centerGraph();
      }, 100);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load theme map';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const centerGraph = () => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    setCenterX(containerWidth / 2);
    setCenterY(containerHeight / 2);
    setZoom(1);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.3));
  };

  const generateLayout = (nodes: ThemeMapNode[], edges: ThemeMapEdge[]): NodeData[] => {
    const nodeMap = new Map<string, NodeData>();
    const connections = new Map<string, number>();

    // Initialize nodes
    nodes.forEach(node => {
      connections.set(node.id, 0);
      nodeMap.set(node.id, {
        id: node.id,
        type: node.type,
        label: node.label,
        x: 0,
        y: 0,
        connections: 0
      });
    });

    // Count connections
    edges.forEach(edge => {
      connections.set(edge.source, (connections.get(edge.source) || 0) + 1);
      connections.set(edge.target, (connections.get(edge.target) || 0) + 1);
    });

    // Update connection counts
    nodeMap.forEach((node, id) => {
      node.connections = connections.get(id) || 0;
    });

    // Simple circular layout
    const patientNode = nodeMap.get(`patient_${patientId}`);
    if (patientNode) {
      patientNode.x = 0;
      patientNode.y = 0;
    }

    const memoryNodes = Array.from(nodeMap.values()).filter(node => node.type === 'Memory');
    const otherNodes = Array.from(nodeMap.values()).filter(node => 
      node.type !== 'Memory' && node.id !== `patient_${patientId}`
    );

    // Position memory nodes in a circle around patient
    const memoryRadius = 150;
    memoryNodes.forEach((node, index) => {
      const angle = (2 * Math.PI * index) / memoryNodes.length;
      node.x = Math.cos(angle) * memoryRadius;
      node.y = Math.sin(angle) * memoryRadius;
    });

    // Position other nodes around memories
    const otherRadius = 250;
    otherNodes.forEach((node, index) => {
      const angle = (2 * Math.PI * index) / otherNodes.length;
      node.x = Math.cos(angle) * otherRadius;
      node.y = Math.sin(angle) * otherRadius;
    });

    return Array.from(nodeMap.values());
  };

  const renderGraph = () => {
    if (!themeMap || !svgRef.current) return;

    const svg = svgRef.current;
    const container = containerRef.current;
    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // Clear previous content
    svg.innerHTML = '';

    // Generate layout
    const layoutNodes = generateLayout(themeMap.nodes, themeMap.edges);

    // Create SVG elements
    const svgNS = 'http://www.w3.org/2000/svg';

    // Render edges
    themeMap.edges.forEach(edge => {
      const sourceNode = layoutNodes.find(n => n.id === edge.source);
      const targetNode = layoutNodes.find(n => n.id === edge.target);
      
      if (sourceNode && targetNode) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', (centerX + sourceNode.x * zoom).toString());
        line.setAttribute('y1', (centerY + sourceNode.y * zoom).toString());
        line.setAttribute('x2', (centerX + targetNode.x * zoom).toString());
        line.setAttribute('y2', (centerY + targetNode.y * zoom).toString());
        line.setAttribute('stroke', '#ccc');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('opacity', '0.6');
        svg.appendChild(line);
      }
    });

    // Render nodes
    layoutNodes.forEach(node => {
      const group = document.createElementNS(svgNS, 'g');
      
      // Node circle
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', (centerX + node.x * zoom).toString());
      circle.setAttribute('cy', (centerY + node.y * zoom).toString());
      circle.setAttribute('r', (nodeSizes[node.type] * zoom).toString());
      circle.setAttribute('fill', nodeColors[node.type]);
      circle.setAttribute('stroke', '#fff');
      circle.setAttribute('stroke-width', '2');
      circle.setAttribute('cursor', 'pointer');
      group.appendChild(circle);

      // Node label
      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('x', (centerX + node.x * zoom).toString());
      text.setAttribute('y', (centerY + node.y * zoom + 5).toString());
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size', (12 * zoom).toString());
      text.setAttribute('fill', '#333');
      text.setAttribute('font-family', 'Arial, sans-serif');
      text.textContent = node.label.length > 15 ? node.label.substring(0, 15) + '...' : node.label;
      group.appendChild(text);

      // Tooltip
      const title = document.createElementNS(svgNS, 'title');
      title.textContent = `${node.type}: ${node.label}`;
      group.appendChild(title);

      svg.appendChild(group);
    });
  };

  useEffect(() => {
    if (themeMap) {
      renderGraph();
    }
  }, [themeMap, zoom, centerX, centerY]);

  useEffect(() => {
    const handleResize = () => {
      if (themeMap) {
        renderGraph();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [themeMap]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert 
        severity="error" 
        action={
          <IconButton onClick={loadThemeMap} size="small">
            <RefreshIcon />
          </IconButton>
        }
      >
        {error}
      </Alert>
    );
  }

  if (!themeMap || themeMap.nodes.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', p: 4 }}>
        <Typography variant="h6" color="text.secondary">
          No theme map data available
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Create some memories to see connections and themes
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Controls */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          Theme Map ({themeMap.nodes.length} nodes, {themeMap.edges.length} connections)
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh">
            <IconButton onClick={loadThemeMap} size="small">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Center">
            <IconButton onClick={centerGraph} size="small">
              <CenterFocusIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Zoom In">
            <IconButton onClick={handleZoomIn} size="small">
              <ZoomInIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Zoom Out">
            <IconButton onClick={handleZoomOut} size="small">
              <ZoomOutIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Legend */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Legend:
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {Object.entries(nodeColors).map(([type, color]) => (
            <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: color,
                  border: '1px solid #fff'
                }}
              />
              <Typography variant="caption">{type}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Graph Container */}
      <Box
        ref={containerRef}
        sx={{
          flex: 1,
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: '#fafafa'
        }}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          style={{ position: 'absolute', top: 0, left: 0 }}
        />
      </Box>

      {/* Stats */}
      <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Chip label={`${themeMap.nodes.filter(n => n.type === 'Memory').length} Memories`} />
        <Chip label={`${themeMap.nodes.filter(n => n.type === 'Theme').length} Themes`} />
        <Chip label={`${themeMap.nodes.filter(n => n.type === 'Emotion').length} Emotions`} />
        <Chip label={`${themeMap.nodes.filter(n => n.type === 'Place').length} Places`} />
        <Chip label={`${themeMap.nodes.filter(n => n.type === 'Person').length} People`} />
      </Box>
    </Box>
  );
};
