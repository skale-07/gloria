import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Divider
} from '@mui/material';
import axios from 'axios';

interface Neo4jSummaryProps {
  patientId: string;
  patientName: string;
  graphData: {
    nodes: Array<{
      id: string;
      type: string;
      label: string;
      themes?: string[];
    }>;
    edges: Array<{
      source: string;
      target: string;
      type: string;
      weight: number;
    }>;
  };
}

interface SummaryData {
  summary: string;
  themes: string[];
  people: string[];
  values: string[];
  generatedAt: string;
}

export default function Neo4jSummary({ patientId, patientName, graphData }: Neo4jSummaryProps) {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSummary = async () => {
    setLoading(true);
    setError(null);

    try {
      // Prepare the graph data for analysis
      const themes = graphData.nodes
        .filter(node => node.type === 'Theme')
        .map(node => node.label);

      const memories = graphData.nodes
        .filter(node => node.type === 'Memory')
        .map(node => ({
          date: node.label,
          themes: node.themes || []
        }));

      const coOccurrences = graphData.edges
        .filter(edge => edge.type === 'CO_OCCURS_WITH')
        .map(edge => ({
          weight: edge.weight,
          source: edge.source.replace('Theme:', ''),
          target: edge.target.replace('Theme:', '')
        }));

      const requestData = {
        patientId,
        patientName,
        themes,
        memories,
        coOccurrences,
        totalThemes: themes.length,
        totalMemories: memories.length,
        totalConnections: coOccurrences.length
      };

      const response = await axios.post('/api/ai/neo4j-summary', requestData);
      console.log('AI Summary Response:', response.data); // Debug log
      setSummary(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate summary');
    } finally {
      setLoading(false);
    }
  };

  const formatSummary = (summaryText: string) => {
    // Parse the summary to extract structured information
    const lines = summaryText.split('\n').filter(line => line.trim());
    return lines;
  };

  return (
    <Box sx={{ p: 2 }}>
      <Paper sx={{ p: 3, mb: 2 }}>
        <Typography variant="h6" gutterBottom>
          🧠 AI-Powered Memory Analysis
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Analyze your memory patterns and themes to understand what you value most
        </Typography>

        {/* Graph Statistics */}
        <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
          <Typography variant="subtitle2" gutterBottom>
            Memory Graph Statistics:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={`${graphData.nodes.filter(n => n.type === 'Theme').length} Themes`} size="small" />
            <Chip label={`${graphData.nodes.filter(n => n.type === 'Memory').length} Memories`} size="small" />
            <Chip label={`${graphData.edges.length} Connections`} size="small" />
          </Box>
        </Box>

        <Button
          variant="contained"
          onClick={generateSummary}
          disabled={loading || graphData.nodes.length === 0}
          startIcon={loading ? <CircularProgress size={16} /> : null}
          sx={{ mb: 2 }}
        >
          {loading ? 'Analyzing Memories...' : 'Generate AI Summary'}
        </Button>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {summary && (
          <Box>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h6" gutterBottom color="primary">
              📋 Memory Analysis Summary
            </Typography>
            
            <Paper sx={{ p: 2, bgcolor: 'primary.50', mb: 2 }}>
              <Typography variant="body1" sx={{ fontStyle: 'italic', lineHeight: 1.6 }}>
                {summary.summary}
              </Typography>
            </Paper>

            {/* Extracted Themes */}
            {summary.themes && summary.themes.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  🎯 Key Themes:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {summary.themes.map((theme, index) => (
                    <Chip key={index} label={theme} color="primary" variant="outlined" size="small" />
                  ))}
                </Box>
              </Box>
            )}

            {/* Extracted Values */}
            {summary.values && summary.values.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  💎 Core Values:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {summary.values.map((value, index) => (
                    <Chip key={index} label={value} color="secondary" variant="outlined" size="small" />
                  ))}
                </Box>
              </Box>
            )}

            {/* Extracted People */}
            {summary.people && summary.people.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  👥 Important People:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {summary.people.map((person, index) => (
                    <Chip key={index} label={person} color="success" variant="outlined" size="small" />
                  ))}
                </Box>
              </Box>
            )}

            <Typography variant="caption" color="text.secondary">
              Generated: {new Date(summary.generatedAt).toLocaleString()}
            </Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
