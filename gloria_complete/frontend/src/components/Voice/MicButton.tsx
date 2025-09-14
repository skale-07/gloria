import React from 'react';
import {
  IconButton,
  Tooltip,
  CircularProgress,
  Box
} from '@mui/material';
import {
  Mic as MicIcon,
  MicOff as MicOffIcon,
  Stop as StopIcon
} from '@mui/icons-material';

export interface MicButtonProps {
  isListening: boolean;
  isSupported: boolean;
  error?: string | null;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  color?: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success';
}

export const MicButton: React.FC<MicButtonProps> = ({
  isListening,
  isSupported,
  error,
  onStart,
  onStop,
  disabled = false,
  size = 'medium',
  color = 'primary'
}) => {
  const handleClick = () => {
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  };

  const getTooltipText = () => {
    if (!isSupported) {
      return 'Voice input not supported in this browser';
    }
    if (error) {
      return `Voice input error: ${error}`;
    }
    if (isListening) {
      return 'Click to stop recording';
    }
    return 'Click to start voice input';
  };

  const getIcon = () => {
    if (isListening) {
      return <StopIcon />;
    }
    return <MicIcon />;
  };

  const getColor = () => {
    if (error) return 'error';
    if (isListening) return 'warning';
    return color;
  };

  if (!isSupported) {
    return (
      <Tooltip title={getTooltipText()}>
        <span>
          <IconButton
            disabled
            size={size}
            color={getColor()}
          >
            <MicOffIcon />
          </IconButton>
        </span>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={getTooltipText()}>
      <Box sx={{ position: 'relative' }}>
        <IconButton
          onClick={handleClick}
          disabled={disabled}
          size={size}
          color={getColor()}
          sx={{
            transition: 'all 0.2s ease-in-out',
            ...(isListening && {
              animation: 'pulse 1.5s ease-in-out infinite',
              '@keyframes pulse': {
                '0%': {
                  transform: 'scale(1)',
                  boxShadow: '0 0 0 0 rgba(25, 118, 210, 0.7)'
                },
                '70%': {
                  transform: 'scale(1.05)',
                  boxShadow: '0 0 0 10px rgba(25, 118, 210, 0)'
                },
                '100%': {
                  transform: 'scale(1)',
                  boxShadow: '0 0 0 0 rgba(25, 118, 210, 0)'
                }
              }
            })
          }}
        >
          {getIcon()}
        </IconButton>
        
        {isListening && (
          <CircularProgress
            size={20}
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              marginTop: '-10px',
              marginLeft: '-10px',
              color: 'primary.main'
            }}
          />
        )}
      </Box>
    </Tooltip>
  );
};

export default MicButton;
