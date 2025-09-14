import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
  Tooltip,
  Avatar
} from '@mui/material';
import {
  MusicNote,
  LocalFlorist,
  Restaurant,
  Church,
  Cloud,
  Home,
  School,
  Work,
  People,
  Flight,
  Sports,
  Palette,
  Group,
  Bookmark,
  Edit as EditIcon
} from '@mui/icons-material';
import { format } from 'date-fns';

const MemoryCard = ({ memory, onViewDetails, onEdit, compact = false }) => {
  // Icon mapping
  const iconMap = {
    music_note: MusicNote,
    local_florist: LocalFlorist,
    restaurant: Restaurant,
    church: Church,
    rainy: Cloud,
    home: Home,
    school: School,
    work: Work,
    friends: People,
    travel: Flight,
    sports: Sports,
    art: Palette,
    family: Group,
    bookmark: Bookmark
  };

  // Emotion color mapping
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

  const IconComponent = iconMap[memory.icon_key] || Bookmark;
  const emotionColor = emotionColors[memory.emotion] || '#95A5A6';

  const handleCardClick = () => {
    if (onViewDetails) {
      onViewDetails(memory);
    }
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    if (onEdit) {
      onEdit(memory);
    }
  };

  if (compact) {
    return (
      <Card 
        sx={{ 
          cursor: onViewDetails ? 'pointer' : 'default',
          '&:hover': onViewDetails ? { boxShadow: 3 } : {},
          borderLeft: `4px solid ${emotionColor}`,
          mb: 1
        }}
        onClick={handleCardClick}
      >
        <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar 
              sx={{ 
                bgcolor: emotionColor, 
                width: 32, 
                height: 32,
                fontSize: '0.875rem'
              }}
            >
              <IconComponent fontSize="small" />
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography 
                variant="body2" 
                sx={{ 
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {memory.summary}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
                <Chip 
                  label={memory.emotion} 
                  size="small" 
                  sx={{ 
                    bgcolor: emotionColor,
                    color: 'white',
                    fontSize: '0.7rem',
                    height: 20
                  }} 
                />
                {memory.themes.slice(0, 2).map((theme, index) => (
                  <Chip 
                    key={index}
                    label={theme} 
                    size="small" 
                    variant="outlined"
                    sx={{ fontSize: '0.7rem', height: 20 }}
                  />
                ))}
                {memory.themes.length > 2 && (
                  <Chip 
                    label={`+${memory.themes.length - 2}`} 
                    size="small" 
                    variant="outlined"
                    sx={{ fontSize: '0.7rem', height: 20 }}
                  />
                )}
              </Box>
            </Box>
            <Typography variant="caption" color="text.secondary">
              {format(new Date(memory.created_at), 'MMM d')}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      sx={{ 
        cursor: onViewDetails ? 'pointer' : 'default',
        '&:hover': onViewDetails ? { boxShadow: 3 } : {},
        borderLeft: `4px solid ${emotionColor}`,
        mb: 2
      }}
      onClick={handleCardClick}
    >
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar 
              sx={{ 
                bgcolor: emotionColor, 
                width: 40, 
                height: 40
              }}
            >
              <IconComponent />
            </Avatar>
            <Box>
              <Typography variant="h6" component="div">
                {memory.summary}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {format(new Date(memory.created_at), 'MMMM d, yyyy')}
              </Typography>
            </Box>
          </Box>
          {onEdit && (
            <Tooltip title="Edit Memory">
              <IconButton 
                size="small" 
                onClick={handleEditClick}
                sx={{ color: 'text.secondary' }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        <Typography 
          variant="body2" 
          color="text.secondary" 
          sx={{ mb: 2, lineHeight: 1.6 }}
        >
          {memory.content}
        </Typography>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
          <Chip 
            label={memory.emotion} 
            sx={{ 
              bgcolor: emotionColor,
              color: 'white',
              fontWeight: 500
            }} 
          />
          {memory.themes.map((theme, index) => (
            <Chip 
              key={index}
              label={theme} 
              variant="outlined"
              size="small"
            />
          ))}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Memory ID: {memory.memory_id}
          </Typography>
          {onViewDetails && (
            <Typography variant="caption" color="primary" sx={{ cursor: 'pointer' }}>
              View Details →
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default MemoryCard;
