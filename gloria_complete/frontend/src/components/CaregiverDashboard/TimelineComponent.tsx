import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Chip,
  CircularProgress,
  Alert,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Divider
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Clear as ClearIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material';
import { Memory } from '../../types/Patient';

interface TimelineProps {
  patientId: string;
  onError?: (error: string) => void;
}

interface SearchFilters {
  query: string;
  tag: string;
  emotion: string;
  dateRange: string;
}

export const TimelineComponent: React.FC<TimelineProps> = ({ patientId, onError }) => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [filteredMemories, setFilteredMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    tag: '',
    emotion: '',
    dateRange: ''
  });

  // Get unique tags and emotions for filter dropdowns
  const allTags = Array.from(new Set(memories.flatMap(m => m.tags))).sort();
  const allEmotions = Array.from(new Set(memories.flatMap(m => m.emotions))).sort();

  useEffect(() => {
    loadMemories();
  }, [patientId]);

  useEffect(() => {
    applyFilters();
  }, [memories, filters]);

  const loadMemories = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/patients/${patientId}/timeline`);
      
      if (!response.ok) {
        throw new Error('Failed to load memories');
      }

      const data = await response.json();
      setMemories(data.memories || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load memories';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const searchMemories = async (query: string) => {
    if (!query.trim()) {
      loadMemories();
      return;
    }

    try {
      setSearching(true);
      setError(null);

      const response = await fetch(`/api/patients/${patientId}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: query.trim(), limit: 50 })
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setMemories(data.memories || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Search failed';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setSearching(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...memories];

    // Text search filter
    if (filters.query) {
      const query = filters.query.toLowerCase();
      filtered = filtered.filter(memory =>
        memory.text.toLowerCase().includes(query) ||
        memory.tags.some(tag => tag.toLowerCase().includes(query)) ||
        memory.emotions.some(emotion => emotion.toLowerCase().includes(query))
      );
    }

    // Tag filter
    if (filters.tag) {
      filtered = filtered.filter(memory =>
        memory.tags.includes(filters.tag)
      );
    }

    // Emotion filter
    if (filters.emotion) {
      filtered = filtered.filter(memory =>
        memory.emotions.includes(filters.emotion)
      );
    }

    // Date range filter
    if (filters.dateRange) {
      const now = new Date();
      const cutoffDate = new Date();
      
      switch (filters.dateRange) {
        case 'week':
          cutoffDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoffDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          cutoffDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      filtered = filtered.filter(memory => {
        const memoryDate = new Date(memory.createdAt);
        return memoryDate >= cutoffDate;
      });
    }

    // Sort by importance and date
    filtered.sort((a, b) => {
      if (a.importance !== b.importance) {
        return b.importance - a.importance;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    setFilteredMemories(filtered);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const query = event.target.value;
    setFilters(prev => ({ ...prev, query }));
    
    // Debounce search
    const timeoutId = setTimeout(() => {
      if (query.trim()) {
        searchMemories(query);
      } else {
        loadMemories();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  };

  const handleFilterChange = (field: keyof SearchFilters, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      tag: '',
      emotion: '',
      dateRange: ''
    });
    loadMemories();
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

  const getImportanceColor = (importance: number) => {
    if (importance >= 8) return 'error';
    if (importance >= 6) return 'warning';
    if (importance >= 4) return 'info';
    return 'default';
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
      <Alert severity="error">
        {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Memory Timeline ({filteredMemories.length} memories)
        </Typography>
        
        {/* Search and Filters */}
        <Card sx={{ p: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search memories..."
                value={filters.query}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      {searching ? <CircularProgress size={20} /> : <SearchIcon />}
                    </InputAdornment>
                  ),
                  endAdornment: filters.query && (
                    <InputAdornment position="end">
                      <IconButton onClick={() => handleFilterChange('query', '')} size="small">
                        <ClearIcon />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Tag</InputLabel>
                <Select
                  value={filters.tag}
                  onChange={(e) => handleFilterChange('tag', e.target.value)}
                  label="Tag"
                >
                  <MenuItem value="">All Tags</MenuItem>
                  {allTags.map(tag => (
                    <MenuItem key={tag} value={tag}>{tag}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Emotion</InputLabel>
                <Select
                  value={filters.emotion}
                  onChange={(e) => handleFilterChange('emotion', e.target.value)}
                  label="Emotion"
                >
                  <MenuItem value="">All Emotions</MenuItem>
                  {allEmotions.map(emotion => (
                    <MenuItem key={emotion} value={emotion}>{emotion}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Date Range</InputLabel>
                <Select
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  label="Date Range"
                >
                  <MenuItem value="">All Time</MenuItem>
                  <MenuItem value="week">Last Week</MenuItem>
                  <MenuItem value="month">Last Month</MenuItem>
                  <MenuItem value="year">Last Year</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <IconButton onClick={clearFilters} title="Clear all filters">
                <ClearIcon />
              </IconButton>
            </Grid>
          </Grid>
        </Card>
      </Box>

      {/* Memories List */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {filteredMemories.length === 0 ? (
          <Box sx={{ textAlign: 'center', p: 4 }}>
            <TimelineIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              {memories.length === 0 ? 'No memories yet' : 'No memories match your filters'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {memories.length === 0 
                ? 'Start a memory exercise to create your first memory'
                : 'Try adjusting your search criteria'
              }
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filteredMemories.map((memory, index) => (
              <Card key={memory.id} sx={{ position: 'relative' }}>
                <CardContent>
                  {/* Memory Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TimelineIcon color="primary" />
                      <Typography variant="subtitle2" color="text.secondary">
                        Memory #{index + 1}
                      </Typography>
                      <Chip
                        label={`Importance: ${memory.importance}`}
                        size="small"
                        color={getImportanceColor(memory.importance)}
                        variant="outlined"
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(memory.createdAt)}
                    </Typography>
                  </Box>

                  {/* Memory Text */}
                  <Typography variant="body1" sx={{ mb: 2, lineHeight: 1.6 }}>
                    {memory.text}
                  </Typography>

                  <Divider sx={{ my: 2 }} />

                  {/* Tags and Emotions */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {memory.tags.map((tag, tagIndex) => (
                      <Chip
                        key={tagIndex}
                        label={tag}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                    {memory.emotions.map((emotion, emotionIndex) => (
                      <Chip
                        key={emotionIndex}
                        label={emotion}
                        size="small"
                        color="secondary"
                        variant="filled"
                      />
                    ))}
                  </Box>

                  {/* Places and People */}
                  {(memory.places && memory.places.length > 0) || (memory.people && memory.people.length > 0) && (
                    <Box sx={{ mt: 2 }}>
                      {memory.places && memory.places.length > 0 && (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            Places: {memory.places.join(', ')}
                          </Typography>
                        </Box>
                      )}
                      {memory.people && memory.people.length > 0 && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            People: {memory.people.join(', ')}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};
