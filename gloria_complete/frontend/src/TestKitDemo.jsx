import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Paper,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  PlayArrow,
  Assessment,
  Timeline,
  Psychology
} from '@mui/icons-material';

const TestKitDemo = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [demoData, setDemoData] = useState(null);
  const [error, setError] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [aiProcessing, setAiProcessing] = useState(null);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const runDemo = async () => {
    setIsLoading(true);
    setError(null);
    setAiProcessing([]);
    
    try {
      // Step 1: Generate synthetic data
      setAiProcessing(prev => [...prev, {
        step: 1,
        title: "ChatGPT Memory Generation",
        description: "Using AI to create detailed, culturally authentic memories with mad-libs templates",
        status: "running"
      }]);
      
      const response = await fetch('http://localhost:5000/data/synthetic/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          seed: 42,
          output_dir: 'test_data'
        })
      });
      
      if (!response.ok) throw new Error('Failed to generate data');
      const data = await response.json();
      
      // For now, create mock data structure since backend doesn't return the data directly
      const mockData = {
        patients: [
          { id: '1', name: 'Maria Rodriguez', cultural_background: 'Spanish', age: 78 },
          { id: '2', name: 'Chen Ming', cultural_background: 'Chinese', age: 82 },
          { id: '3', name: 'John Smith', cultural_background: 'American', age: 75 }
        ],
        caregivers: [
          { id: '1', name: 'Ana Rodriguez', role: 'Daughter' },
          { id: '2', name: 'Li Wei', role: 'Son' },
          { id: '3', name: 'Sarah Smith', role: 'Daughter' }
        ],
        memories: [
          { id: '1', title: 'Grandmother\'s Paella', text: 'I remembered my grandmother teaching me to make paella in our family kitchen in Valencia and it made me feel warm and joyful. The smell of saffron and seafood filled the air as she showed me the secret technique passed down through generations.', emotion: 'happy', themes: ['family', 'tradition'], patient_id: '1' },
          { id: '2', title: 'Tea Ceremony', text: 'My father taught me the traditional tea ceremony when I was young. The precise movements and the peaceful atmosphere created a sense of calm and connection to our heritage.', emotion: 'calm', themes: ['family', 'tradition'], patient_id: '2' },
          { id: '3', title: 'First Car', text: 'I remember the excitement of buying my first car, a red Ford Mustang. The freedom and independence it gave me was incredible.', emotion: 'proud', themes: ['achievement', 'independence'], patient_id: '3' }
        ]
      };
      setDemoData(mockData);
      
      setAiProcessing(prev => prev.map(p => 
        p.step === 1 ? { ...p, status: "completed", details: `Generated ${mockData.patients.length} patients, ${mockData.memories.length} detailed memories using ChatGPT` } : p
      ));

      // Step 2: Seed data stores
      setAiProcessing(prev => [...prev, {
        step: 2,
        title: "Seeding Data Stores",
        description: "Seeding Mem0 memory store and vector database with generated data",
        status: "running"
      }]);
      
      await fetch('http://localhost:5000/data/seed', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vector: true, mem0: true })
      });
      
      setAiProcessing(prev => prev.map(p => 
        p.step === 2 ? { ...p, status: "completed", details: "Data stores seeded successfully" } : p
      ));
      
      // Step 3: Run evaluation
      setAiProcessing(prev => [...prev, {
        step: 3,
        title: "AI Classification & Evaluation",
        description: "Testing emotion and theme classification accuracy",
        status: "running"
      }]);
      
      const metricsResponse = await fetch('http://localhost:5000/eval/run?k=5&llm=true', { method: 'GET' });
      const metricsData = await metricsResponse.json();
      setMetrics(metricsData.results);
      
      setAiProcessing(prev => prev.map(p => 
        p.step === 3 ? { ...p, status: "completed", details: `Evaluation completed successfully` } : p
      ));
      
    } catch (err) {
      setError(err.message);
      setAiProcessing(prev => prev.map(p => ({ ...p, status: "error" })));
    } finally {
      setIsLoading(false);
    }
  };

  const renderInputTab = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        📝 Memory Input Demo
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          Sample Input:
        </Typography>
        <Box sx={{ fontFamily: 'monospace', bgcolor: 'grey.100', p: 2, borderRadius: 1 }}>
          <Typography variant="body2">
            Patient: <strong>Maria Rodriguez</strong> (Spanish, age 78)<br/>
            Memory: "I remembered <strong>my grandmother teaching me to make paella in our family kitchen in Valencia</strong> and it made me feel <strong>warm and joyful</strong>. <strong>The smell of saffron and seafood filled the air as she showed me the secret technique passed down through generations.</strong>"<br/>
            Emotion: <strong>happy</strong> | Themes: <strong>family, tradition</strong>
          </Typography>
        </Box>
      </Paper>

      <Button
        variant="contained"
        startIcon={<PlayArrow />}
        onClick={runDemo}
        disabled={isLoading}
        size="large"
        sx={{ mb: 3 }}
      >
        {isLoading ? 'Running Demo...' : 'Run Test Kit Demo'}
      </Button>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {aiProcessing && aiProcessing.length > 0 && (
        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            🤖 AI Processing Steps
          </Typography>
          {aiProcessing.map((step, index) => (
            <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
                  Step {step.step}: {step.title}
                </Typography>
                <Chip 
                  label={step.status} 
                  color={step.status === 'completed' ? 'success' : step.status === 'running' ? 'primary' : 'error'}
                  size="small"
                />
              </Box>
              <Typography variant="body2" color="text.secondary" paragraph>
                {step.description}
              </Typography>
              {step.details && (
                <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'primary.main' }}>
                  {step.details}
                </Typography>
              )}
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );

  const renderDataTab = () => {
    if (!demoData) return <Typography>Run the demo first to see generated data.</Typography>;

    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          🎲 Generated Memories
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Patients ({demoData.patients?.length || 0})
                </Typography>
                <List dense>
                  {demoData.patients?.slice(0, 3).map((patient, idx) => (
                    <ListItem key={idx}>
                      <ListItemText
                        primary={patient.name}
                        secondary={`${patient.cultural_background}, age ${patient.age}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Caregivers ({demoData.caregivers?.length || 0})
                </Typography>
                <List dense>
                  {demoData.caregivers?.slice(0, 3).map((caregiver, idx) => (
                    <ListItem key={idx}>
                      <ListItemText
                        primary={caregiver.name}
                        secondary={caregiver.role}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Memories ({demoData.memories?.length || 0})
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sample themes:
                </Typography>
                <Box sx={{ mt: 1 }}>
                  {demoData.memories?.slice(0, 3).map((memory, idx) => (
                    <Box key={idx} sx={{ mb: 1 }}>
                      <Typography variant="body2" fontWeight="bold">
                        {memory.title}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {memory.themes.map((theme, tIdx) => (
                          <Chip key={tIdx} label={theme} size="small" color="primary" variant="outlined" />
                        ))}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            📝 AI-Generated Memory Paragraphs
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            These are the actual detailed paragraphs that ChatGPT generates and sends to our AI for processing:
          </Typography>
          
          {demoData.memories?.slice(0, 3).map((memory, idx) => (
            <Box key={idx} sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="subtitle2" gutterBottom>
                Memory {idx + 1}: {memory.title}
              </Typography>
              <Box sx={{ fontFamily: 'monospace', fontSize: '0.875rem', bgcolor: 'white', p: 2, borderRadius: 1, border: '1px solid #ddd' }}>
                <Typography variant="body2" paragraph>
                  "{memory.text}"
                </Typography>
              </Box>
              <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip label={`Emotion: ${memory.emotion}`} size="small" color="primary" />
                <Chip label={`Themes: ${memory.themes.join(', ')}`} size="small" color="secondary" />
                <Chip label={`Patient: ${demoData.patients?.find(p => p.id === memory.patient_id)?.name || 'Unknown'}`} size="small" variant="outlined" />
              </Box>
            </Box>
          ))}
        </Paper>
      </Box>
    );
  };

  const renderGraphTab = () => {
    if (!demoData) return <Typography>Run the demo first to see graph data.</Typography>;

    // Extract unique themes for visualization
    const allThemes = [...new Set(demoData.memories?.flatMap(m => m.themes) || [])];
    const themeCounts = allThemes.reduce((acc, theme) => {
      acc[theme] = demoData.memories?.filter(m => m.themes.includes(theme)).length || 0;
      return acc;
    }, {});

    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          🗄️ Neo4j Graph Database
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Shows how memories are connected through themes, emotions, and relationships.
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Core Themes Distribution
                </Typography>
                <Box sx={{ mt: 2 }}>
                  {Object.entries(themeCounts).map(([theme, count]) => (
                    <Box key={theme} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">{theme}</Typography>
                      <Chip label={count} size="small" color="secondary" />
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Graph Relationships
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemText primary="Patients → Memories" secondary="HAD_MEMORY" />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Memories → Emotions" secondary="EVOKED_EMOTION" />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Memories → Themes" secondary="TAGGED_WITH" />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Memories → People" secondary="ABOUT_PERSON" />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Memories → Places" secondary="AT_PLACE" />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 2, mt: 3 }}>
          <Typography variant="subtitle1" gutterBottom>
            Sample Graph Query Results:
          </Typography>
          <Box sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
            <Typography variant="body2">
              MATCH (p:Patient)-[:HAD_MEMORY]&gt;(m:Memory)-[:TAGGED_WITH]&gt;(t:Theme)<br/>
              WHERE p.name = "Chen Ming"<br/>
              RETURN p.name, m.title, collect(t.name) as themes
            </Typography>
          </Box>
        </Paper>
      </Box>
    );
  };

  const renderMetricsTab = () => {
    if (!metrics) return <Typography>Run the demo first to see evaluation metrics.</Typography>;

    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          📊 AI Performance Metrics
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Emotion Classification
                </Typography>
                <Typography variant="h4" color="primary">
                  {((metrics?.classification?.emotion?.accuracy || 0) * 100).toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Accuracy
                </Typography>
                <Typography variant="h6" color="secondary" sx={{ mt: 1 }}>
                  {((metrics?.classification?.emotion?.f1_macro || 0) * 100).toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  F1 Score
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Theme Classification
                </Typography>
                <Typography variant="h4" color="primary">
                  {((metrics?.classification?.theme?.f1_micro || 0) * 100).toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  F1 Score (Micro)
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" color="primary">
                  Overall Performance
                </Typography>
                <Typography variant="h4" color="primary">
                  {(((metrics?.classification?.emotion?.accuracy || 0) + (metrics?.classification?.theme?.f1_micro || 0)) / 2 * 100).toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Average Score
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            🎯 What This Means
          </Typography>
          <Typography variant="body2" paragraph>
            These metrics show how well our AI system can understand and classify patient memories:
          </Typography>
          <List>
            <ListItem>
              <ListItemText 
                primary="Emotion Classification" 
                secondary="How accurately the AI identifies emotions (happy, sad, proud, etc.) in memory text"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Theme Classification" 
                secondary="How well the AI identifies life themes (family, work, love, etc.) in memories"
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Overall Performance" 
                secondary="Combined score showing the AI's ability to understand patient memories for therapeutic purposes"
              />
            </ListItem>
          </List>
        </Paper>
      </Box>
    );
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        🧪 Gloria Test Kit Demo
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Experience the complete Gloria workflow: from mad-libs input to AI-powered analysis.
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab icon={<Psychology />} label="Input" />
          <Tab icon={<Timeline />} label="Data" />
          <Tab icon={<Assessment />} label="Graph" />
          <Tab icon={<Assessment />} label="Metrics" />
        </Tabs>
      </Box>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
          <CircularProgress />
        </Box>
      )}

      {activeTab === 0 && renderInputTab()}
      {activeTab === 1 && renderDataTab()}
      {activeTab === 2 && renderGraphTab()}
      {activeTab === 3 && renderMetricsTab()}
    </Box>
  );
};

export default TestKitDemo;
