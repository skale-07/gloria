import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  TrendingFlat as TrendingFlatIcon,
  Psychology as MoodIcon,
  Bedtime as SleepIcon,
  Medication as MedicationIcon,
  AccessTime as TimeIcon
} from '@mui/icons-material';

interface TrendData {
  date: string;
  value: number;
  label?: string;
}

interface TrendChartProps {
  title: string;
  icon: React.ReactNode;
  data: TrendData[];
  currentValue: number;
  previousValue: number;
  unit: string;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  formatValue?: (value: number) => string;
}

const TrendChart: React.FC<TrendChartProps> = ({
  title,
  icon,
  data,
  currentValue,
  previousValue,
  unit,
  color,
  formatValue = (val) => val.toString()
}) => {
  const trend = currentValue - previousValue;
  const trendPercent = previousValue !== 0 ? (trend / previousValue) * 100 : 0;
  const isPositive = trend >= 0;
  const isNeutral = Math.abs(trend) < 0.1;

  const getTrendIcon = () => {
    if (isNeutral) return <TrendingFlatIcon />;
    return isPositive ? <TrendingUpIcon /> : <TrendingDownIcon />;
  };

  const getTrendColor = () => {
    if (isNeutral) return 'default';
    return isPositive ? 'success' : 'error';
  };

  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          {icon}
          <Typography variant="h6">{title}</Typography>
        </Box>

        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <Typography variant="h4" color={`${color}.main`}>
            {formatValue(currentValue)}
          </Typography>
          <Box display="flex" alignItems="center" gap={1}>
            <Chip
              icon={getTrendIcon()}
              label={`${isPositive ? '+' : ''}${formatValue(trend)} ${unit}`}
              color={getTrendColor() as any}
              size="small"
            />
          </Box>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {isPositive ? 'Improved' : isNeutral ? 'Stable' : 'Declined'} by {Math.abs(trendPercent).toFixed(1)}% from last period
        </Typography>

        <Box mb={2}>
          <Typography variant="subtitle2" gutterBottom>
            Recent Trend (7 days)
          </Typography>
          <Box display="flex" gap={1} alignItems="end" sx={{ height: 60 }}>
            {data.slice(-7).map((point, index) => {
              const height = ((point.value - minValue) / (maxValue - minValue)) * 100;
              return (
                <Box
                  key={index}
                  sx={{
                    width: 20,
                    height: `${height}%`,
                    bgcolor: `${color}.main`,
                    opacity: 0.7,
                    borderRadius: '2px 2px 0 0',
                    minHeight: 4
                  }}
                  title={`${point.date}: ${formatValue(point.value)} ${unit}`}
                />
              );
            })}
          </Box>
        </Box>

        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">
            Range: {formatValue(minValue)} - {formatValue(maxValue)} {unit}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {data.length} data points
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

const TrendCharts: React.FC = () => {
  // Mock data for the last 30 days
  const generateMockData = (baseValue: number, variance: number, count: number): TrendData[] => {
    const data: TrendData[] = [];
    const today = new Date();
    
    for (let i = count - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const randomVariance = (Math.random() - 0.5) * variance;
      const value = Math.max(0, baseValue + randomVariance);
      
      data.push({
        date: date.toISOString().split('T')[0],
        value: value
      });
    }
    
    return data;
  };

  const moodData = generateMockData(7.2, 1.5, 30);
  const sleepData = generateMockData(6.8, 1.2, 30);
  const medicationData = generateMockData(85, 15, 30);

  const formatMood = (value: number) => value.toFixed(1);
  const formatSleep = (value: number) => `${value.toFixed(1)}h`;
  const formatMedication = (value: number) => `${value.toFixed(0)}%`;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        Trend Analysis
      </Typography>
      
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <TrendChart
            title="Mood Score"
            icon={<MoodIcon color="primary" />}
            data={moodData}
            currentValue={moodData[moodData.length - 1].value}
            previousValue={moodData[moodData.length - 7].value}
            unit="/10"
            color="primary"
            formatValue={formatMood}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <TrendChart
            title="Sleep Quality"
            icon={<SleepIcon color="secondary" />}
            data={sleepData}
            currentValue={sleepData[sleepData.length - 1].value}
            previousValue={sleepData[sleepData.length - 7].value}
            unit="hours"
            color="secondary"
            formatValue={formatSleep}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <TrendChart
            title="Medication Adherence"
            icon={<MedicationIcon color="success" />}
            data={medicationData}
            currentValue={medicationData[medicationData.length - 1].value}
            previousValue={medicationData[medicationData.length - 7].value}
            unit="%"
            color="success"
            formatValue={formatMedication}
          />
        </Grid>
      </Grid>

      {/* Additional Metrics */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Sleep Patterns (Last 7 Days)
              </Typography>
              <List dense>
                {[
                  { label: 'Average Duration', value: '6.2 hours', trend: '+0.3h' },
                  { label: 'Quality Score', value: '7.1/10', trend: '+0.5' },
                  { label: 'Nighttime Waking', value: '2.3 times', trend: '-0.8' },
                  { label: 'Sleep Efficiency', value: '78%', trend: '+3%' }
                ].map((item, index) => (
                  <React.Fragment key={index}>
                    <ListItem>
                      <ListItemText
                        primary={item.label}
                        secondary={
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <span>{item.value}</span>
                            <Chip 
                              label={item.trend} 
                              size="small" 
                              color={item.trend.startsWith('+') ? 'success' : 'error'}
                              variant="outlined"
                            />
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < 3 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Medication Overview
              </Typography>
              <List dense>
                {[
                  { medication: 'Donepezil 5mg', adherence: 92, lastTaken: '2 hours ago' },
                  { medication: 'Memantine 10mg', adherence: 88, lastTaken: '4 hours ago' },
                  { medication: 'Vitamin D3', adherence: 95, lastTaken: '1 day ago' },
                  { medication: 'Omega-3', adherence: 78, lastTaken: '6 hours ago' }
                ].map((item, index) => (
                  <React.Fragment key={index}>
                    <ListItem>
                      <ListItemIcon>
                        <MedicationIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={item.medication}
                        secondary={
                          <Box>
                            <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                              <Typography variant="body2">Adherence:</Typography>
                              <LinearProgress 
                                variant="determinate" 
                                value={item.adherence} 
                                sx={{ width: 60, height: 6 }}
                                color={item.adherence >= 90 ? 'success' : item.adherence >= 80 ? 'warning' : 'error'}
                              />
                              <Typography variant="body2">{item.adherence}%</Typography>
                            </Box>
                            <Typography variant="caption" color="text.secondary">
                              Last taken: {item.lastTaken}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < 3 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TrendCharts;
