import React from 'react';
import { Chip, Box } from '@mui/material';

interface TagChipsProps {
  tags: string[];
  onTagClick?: (tag: string) => void;
  variant?: 'outlined' | 'filled';
  color?: 'primary' | 'secondary' | 'default';
  size?: 'small' | 'medium';
  maxDisplay?: number;
}

export const TagChips: React.FC<TagChipsProps> = ({
  tags,
  onTagClick,
  variant = 'outlined',
  color = 'primary',
  size = 'small',
  maxDisplay
}) => {
  const displayTags = maxDisplay ? tags.slice(0, maxDisplay) : tags;
  const remainingCount = maxDisplay && tags.length > maxDisplay ? tags.length - maxDisplay : 0;

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
      {displayTags.map((tag, index) => (
        <Chip
          key={index}
          label={tag}
          variant={variant}
          color={color}
          size={size}
          clickable={!!onTagClick}
          onClick={onTagClick ? () => onTagClick(tag) : undefined}
        />
      ))}
      {remainingCount > 0 && (
        <Chip
          label={`+${remainingCount}`}
          variant="outlined"
          size={size}
          color="default"
        />
      )}
    </Box>
  );
};
