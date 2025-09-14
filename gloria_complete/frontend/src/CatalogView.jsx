import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Pagination,
  ToggleButton,
  ToggleButtonGroup,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  ViewList,
  ViewModule,
  FilterList,
  Refresh,
  Search
} from '@mui/icons-material';
import axios from 'axios';
import MemoryCard from './MemoryCard';

const CatalogView = ({ patientId, onMemorySelect }) => {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  
  // Filters
  const [themeFilter, setThemeFilter] = useState('');
  const [emotionFilter, setEmotionFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  
  // View options
  const [viewMode, setViewMode] = useState('card');
  const [availableThemes, setAvailableThemes] = useState([]);
  const [availableEmotions, setAvailableEmotions] = useState([]);

  const emotionOptions = [
    'happy', 'sad', 'angry', 'fearful', 'surprised', 
    'disgusted', 'neutral', 'nostalgic', 'peaceful', 'excited'
  ];

  useEffect(() => {
    if (patientId) {
      fetchMemories();
      fetchThemes();
    }
  }, [patientId, page, themeFilter, emotionFilter]);

  const fetchMemories = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: ((page - 1) * limit).toString()
      });
      
      if (themeFilter) params.append('theme', themeFilter);
      if (emotionFilter) params.append('emotion', emotionFilter);
      
      const response = await axios.get(`/api/user/${patientId}/memories?${params}`);
      
      setMemories(response.data.memories);
      setTotalCount(response.data.total_count);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch memories');
    } finally {
      setLoading(false);
    }
  };

  const fetchThemes = async () => {
    try {
      const response = await axios.get(`/api/user/${patientId}/themes`);
      setAvailableThemes(response.data.themes.map(t => t.label));
    } catch (err) {
      console.error('Failed to fetch themes:', err);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchMemories();
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // This would be a semantic search endpoint
      const response = await axios.post(`/api/user/${patientId}/search`, {
        query: searchQuery,
        limit: limit
      });
      
      setMemories(response.data.memories);
      setTotalCount(response.data.total_count);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setThemeFilter('');
    setEmotionFilter('');
    setSearchQuery('');
    setPage(1);
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleViewModeChange = (event, newViewMode) => {
    if (newViewMode !== null) {
      setViewMode(newViewMode);
    }
  };

  const filteredMemories = memories.filter(memory => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return memory.content.toLowerCase().includes(query) || 
             memory.summary.toLowerCase().includes(query) ||
             memory.themes.some(theme => theme.toLowerCase().includes(query));
    }
    return true;
  });

  const totalPages = Math.ceil(totalCount / limit);

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Memory Catalog
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh">
            <IconButton onClick={fetchMemories} disabled={loading}>
              <Refresh />
            </IconButton>
          </Tooltip>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={handleViewModeChange}
            size="small"
          >
            <ToggleButton value="card">
              <ViewModule />
            </ToggleButton>
            <ToggleButton value="list">
              <ViewList />
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {/* Search and Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <FilterList sx={{ mr: 1, verticalAlign: 'middle' }} />
            Search & Filters
          </Typography>
          
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Search memories"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                InputProps={{
                  endAdornment: (
                    <IconButton onClick={handleSearch}>
                      <Search />
                    </IconButton>
                  )
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Theme</InputLabel>
                <Select
                  value={themeFilter}
                  onChange={(e) => setThemeFilter(e.target.value)}
                  label="Filter by Theme"
                >
                  <MenuItem value="">All Themes</MenuItem>
                  {availableThemes.map((theme) => (
                    <MenuItem key={theme} value={theme}>
                      {theme}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Emotion</InputLabel>
                <Select
                  value={emotionFilter}
                  onChange={(e) => setEmotionFilter(e.target.value)}
                  label="Filter by Emotion"
                >
                  <MenuItem value="">All Emotions</MenuItem>
                  {emotionOptions.map((emotion) => (
                    <MenuItem key={emotion} value={emotion}>
                      {emotion.charAt(0).toUpperCase() + emotion.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="outlined"
                onClick={handleClearFilters}
                disabled={!themeFilter && !emotionFilter && !searchQuery}
              >
                Clear Filters
              </Button>
            </Grid>
          </Grid>
          
          {/* Active Filters Display */}
          {(themeFilter || emotionFilter || searchQuery) && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Active Filters:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {themeFilter && (
                  <Chip
                    label={`Theme: ${themeFilter}`}
                    onDelete={() => setThemeFilter('')}
                    color="primary"
                    variant="outlined"
                  />
                )}
                {emotionFilter && (
                  <Chip
                    label={`Emotion: ${emotionFilter}`}
                    onDelete={() => setEmotionFilter('')}
                    color="secondary"
                    variant="outlined"
                  />
                )}
                {searchQuery && (
                  <Chip
                    label={`Search: "${searchQuery}"`}
                    onDelete={() => setSearchQuery('')}
                    color="default"
                    variant="outlined"
                  />
                )}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Results Summary */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {loading ? 'Loading...' : `Showing ${memories.length} of ${totalCount} memories`}
        </Typography>
        {totalPages > 1 && (
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
            color="primary"
            size="small"
          />
        )}
      </Box>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Memories Grid/List */}
      {!loading && (
        <>
          {filteredMemories.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No memories found
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {searchQuery || themeFilter || emotionFilter
                    ? 'Try adjusting your search criteria or filters.'
                    : 'No memories have been added for this patient yet.'}
                </Typography>
              </CardContent>
            </Card>
          ) : (
            <>
              {viewMode === 'card' ? (
                <Grid container spacing={2}>
                  {filteredMemories.map((memory) => (
                    <Grid item xs={12} sm={6} md={4} key={memory.memory_id}>
                      <MemoryCard
                        memory={memory}
                        onViewDetails={onMemorySelect}
                        compact={false}
                      />
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Box>
                  {filteredMemories.map((memory) => (
                    <MemoryCard
                      key={memory.memory_id}
                      memory={memory}
                      onViewDetails={onMemorySelect}
                      compact={true}
                    />
                  ))}
                </Box>
              )}
            </>
          )}
        </>
      )}

      {/* Pagination Footer */}
      {!loading && totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
            color="primary"
            size="large"
          />
        </Box>
      )}
    </Box>
  );
};

export default CatalogView;
