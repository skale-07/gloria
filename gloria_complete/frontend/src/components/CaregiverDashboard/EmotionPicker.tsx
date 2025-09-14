import React, { useState } from 'react';
import {
  Box,
  Chip,
  IconButton,
  Popover,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment
} from '@mui/material';
import {
  FilterList as FilterIcon,
  Clear as ClearIcon,
  Add as AddIcon
} from '@mui/icons-material';

export interface Emotion {
  name: string;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'default';
}

interface EmotionPickerProps {
  selectedEmotions: string[];
  onEmotionsChange: (emotions: string[]) => void;
  availableEmotions?: string[];
  maxSelections?: number;
  showFilter?: boolean;
  onFilterChange?: (emotions: string[]) => void;
}

const DEFAULT_EMOTIONS: Emotion[] = [
  { name: 'happy', color: 'success' },
  { name: 'sad', color: 'info' },
  { name: 'excited', color: 'warning' },
  { name: 'peaceful', color: 'primary' },
  { name: 'nostalgic', color: 'secondary' },
  { name: 'grateful', color: 'success' },
  { name: 'anxious', color: 'error' },
  { name: 'proud', color: 'warning' },
  { name: 'content', color: 'primary' },
  { name: 'melancholy', color: 'info' },
  { name: 'joyful', color: 'success' },
  { name: 'reflective', color: 'secondary' }
];

export const EmotionPicker: React.FC<EmotionPickerProps> = ({
  selectedEmotions,
  onEmotionsChange,
  availableEmotions,
  maxSelections,
  showFilter = false,
  onFilterChange
}) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [customEmotion, setCustomEmotion] = useState('');
  const [filterEmotions, setFilterEmotions] = useState<string[]>([]);

  const emotions = availableEmotions ? 
    availableEmotions.map(name => DEFAULT_EMOTIONS.find(e => e.name === name) || { name, color: 'default' as const }) :
    DEFAULT_EMOTIONS;

  const handleEmotionToggle = (emotionName: string) => {
    if (selectedEmotions.includes(emotionName)) {
      onEmotionsChange(selectedEmotions.filter(e => e !== emotionName));
    } else if (!maxSelections || selectedEmotions.length < maxSelections) {
      onEmotionsChange([...selectedEmotions, emotionName]);
    }
  };

  const handleAddCustomEmotion = () => {
    if (customEmotion.trim() && !selectedEmotions.includes(customEmotion.trim())) {
      if (!maxSelections || selectedEmotions.length < maxSelections) {
        onEmotionsChange([...selectedEmotions, customEmotion.trim()]);
        setCustomEmotion('');
      }
    }
  };

  const handleFilterToggle = (emotionName: string) => {
    const newFilters = filterEmotions.includes(emotionName) 
      ? filterEmotions.filter(e => e !== emotionName)
      : [...filterEmotions, emotionName];
    
    setFilterEmotions(newFilters);
    onFilterChange?.(newFilters);
  };

  const handleClearAll = () => {
    onEmotionsChange([]);
  };

  const handleClearFilters = () => {
    setFilterEmotions([]);
    onFilterChange?.([]);
  };

  const open = Boolean(anchorEl);

  return (
    <Box>
      {/* Selected Emotions Display */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
        {selectedEmotions.map((emotion) => {
          const emotionData = emotions.find(e => e.name === emotion);
          return (
            <Chip
              key={emotion}
              label={emotion}
              color={emotionData?.color || 'default'}
              variant="filled"
              size="small"
              onDelete={() => handleEmotionToggle(emotion)}
            />
          );
        })}
        
        {selectedEmotions.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No emotions selected
          </Typography>
        )}
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={(e) => setAnchorEl(e.currentTarget)}
          disabled={maxSelections ? selectedEmotions.length >= maxSelections : false}
        >
          Add Emotion
        </Button>
        
        {selectedEmotions.length > 0 && (
          <Button
            size="small"
            startIcon={<ClearIcon />}
            onClick={handleClearAll}
          >
            Clear All
          </Button>
        )}

        {showFilter && (
          <Button
            size="small"
            startIcon={<FilterIcon />}
            onClick={(e) => setAnchorEl(e.currentTarget)}
          >
            Filter ({filterEmotions.length})
          </Button>
        )}
      </Box>

      {/* Emotion Selection Popover */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
      >
        <Box sx={{ p: 2, minWidth: 300 }}>
          <Typography variant="h6" gutterBottom>
            {showFilter ? 'Filter by Emotions' : 'Select Emotions'}
          </Typography>

          {/* Emotion Grid */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
            {emotions.map((emotion) => {
              const isSelected = showFilter ? 
                filterEmotions.includes(emotion.name) : 
                selectedEmotions.includes(emotion.name);
              
              return (
                <Chip
                  key={emotion.name}
                  label={emotion.name}
                  color={emotion.color}
                  variant={isSelected ? 'filled' : 'outlined'}
                  size="small"
                  clickable
                  onClick={() => showFilter ? handleFilterToggle(emotion.name) : handleEmotionToggle(emotion.name)}
                />
              );
            })}
          </Box>

          {/* Custom Emotion Input */}
          {!showFilter && (
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                size="small"
                placeholder="Custom emotion..."
                value={customEmotion}
                onChange={(e) => setCustomEmotion(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomEmotion()}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={handleAddCustomEmotion}
                        disabled={!customEmotion.trim()}
                      >
                        <AddIcon />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Box>
          )}

          {/* Action Buttons */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              size="small"
              onClick={() => setAnchorEl(null)}
            >
              Done
            </Button>
            
            {showFilter && filterEmotions.length > 0 && (
              <Button
                size="small"
                startIcon={<ClearIcon />}
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            )}
          </Box>
        </Box>
      </Popover>
    </Box>
  );
};
