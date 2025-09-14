import React from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Avatar,
  IconButton,
  Chip,
  Box,
  Button
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  Timeline as TimelineIcon,
  Psychology as PsychologyIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { Patient, getPatientInitials, formatPatientDisplayName } from '../../types/Patient';

interface PatientCardProps {
  patient: Patient;
  onClick?: () => void;
  onMenuClick?: (event: React.MouseEvent<HTMLElement>) => void;
  onTimelineClick?: () => void;
  onThemeMapClick?: () => void;
  onEditClick?: () => void;
}

export const PatientCard: React.FC<PatientCardProps> = ({
  patient,
  onClick,
  onMenuClick,
  onTimelineClick,
  onThemeMapClick,
  onEditClick
}) => {
  const displayName = formatPatientDisplayName(patient);
  const initials = getPatientInitials(patient.name);

  return (
    <Card 
      sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': {
          boxShadow: 4
        }
      }}
      onClick={onClick}
    >
      <CardContent sx={{ flexGrow: 1 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
              {patient.photoUrl ? (
                <img 
                  src={patient.photoUrl} 
                  alt={patient.name} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                />
              ) : (
                initials
              )}
            </Avatar>
            <Box>
              <Typography variant="h6" component="h2">
                {displayName}
              </Typography>
              {patient.pronouns && (
                <Typography variant="body2" color="text.secondary">
                  {patient.pronouns}
                </Typography>
              )}
            </Box>
          </Box>
          <IconButton 
            onClick={(e) => {
              e.stopPropagation();
              onMenuClick?.(e);
            }}
            size="small"
          >
            <MoreVertIcon />
          </IconButton>
        </Box>

        {/* Conditions */}
        {patient.conditions && patient.conditions.length > 0 && (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Conditions:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
              {patient.conditions.slice(0, 2).map((condition, index) => (
                <Chip 
                  key={index} 
                  label={condition} 
                  size="small" 
                  color="secondary" 
                />
              ))}
              {patient.conditions.length > 2 && (
                <Chip 
                  label={`+${patient.conditions.length - 2}`} 
                  size="small" 
                  variant="outlined" 
                />
              )}
            </Box>
          </Box>
        )}

        {/* Tags */}
        {patient.tags && patient.tags.length > 0 && (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Tags:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
              {patient.tags.slice(0, 3).map((tag, index) => (
                <Chip 
                  key={index} 
                  label={tag} 
                  size="small" 
                  variant="outlined" 
                />
              ))}
              {patient.tags.length > 3 && (
                <Chip 
                  label={`+${patient.tags.length - 3}`} 
                  size="small" 
                  variant="outlined" 
                />
              )}
            </Box>
          </Box>
        )}

        {/* Stats */}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {patient.memoryCount || 0} memories • Updated {new Date(patient.updatedAt || patient.lastUpdated || patient.createdAt).toLocaleDateString()}
        </Typography>
      </CardContent>
      
      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Button 
          size="small" 
          startIcon={<TimelineIcon />}
          onClick={(e) => {
            e.stopPropagation();
            onTimelineClick?.();
          }}
        >
          Timeline
        </Button>
        <Button 
          size="small" 
          startIcon={<PsychologyIcon />}
          onClick={(e) => {
            e.stopPropagation();
            onThemeMapClick?.();
          }}
        >
          Theme Map
        </Button>
      </CardActions>
    </Card>
  );
};
