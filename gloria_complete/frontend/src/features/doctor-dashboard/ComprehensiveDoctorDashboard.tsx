import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  Grid,
  Alert,
  Button,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  TrendingUp as TrendingUpIcon,
  Insights as InsightsIcon,
  CalendarMonth as CalendarIcon,
  Bedtime as SleepIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Print as PrintIcon
} from '@mui/icons-material';

// Import all the dashboard components
import DoctorDashboard from './DoctorDashboard';
import TrendCharts from './TrendCharts';
import ThematicInsights from './ThematicInsights';
import MedicationCalendar from './MedicationCalendar';
import SleepPanel from './SleepPanel';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index, ...other }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`dashboard-tabpanel-${index}`}
      aria-labelledby={`dashboard-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 0 }}>{children}</Box>}
    </div>
  );
};

const ComprehensiveDoctorDashboard: React.FC = () => {
  const [currentTab, setCurrentTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  const tabs = [
    {
      label: 'Overview',
      icon: <DashboardIcon />,
      component: <DoctorDashboard />
    },
    {
      label: 'Trend Analysis',
      icon: <TrendingUpIcon />,
      component: <TrendCharts />
    },
    {
      label: 'Thematic Insights',
      icon: <InsightsIcon />,
      component: <ThematicInsights />
    },
    {
      label: 'Medication & Compliance',
      icon: <CalendarIcon />,
      component: <MedicationCalendar />
    },
    {
      label: 'Sleep & Clinical Notes',
      icon: <SleepIcon />,
      component: <SleepPanel />
    }
  ];

  return (
    <Box sx={{ bgcolor: '#EFEFEF', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'white', borderBottom: '1px solid #e0e0e0', p: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#278DCF' }}>
              Clinical Dashboard
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Comprehensive patient data analysis and monitoring
            </Typography>
          </Box>
          
          <Box display="flex" gap={1}>
            <Tooltip title="Refresh Data">
              <IconButton color="primary">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Export Report">
              <IconButton color="primary">
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Print Summary">
              <IconButton color="primary">
                <PrintIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Quick Stats */}
        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <Chip label="Active Patients" color="primary" size="small" />
                <Typography variant="h6">2</Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <Chip label="Shared Streams" color="success" size="small" />
                <Typography variant="h6">3</Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <Chip label="Active Alerts" color="warning" size="small" />
                <Typography variant="h6">3</Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card variant="outlined" sx={{ p: 1 }}>
              <Box display="flex" alignItems="center" gap={1}>
                <Chip label="Avg Engagement" color="info" size="small" />
                <Typography variant="h6">92%</Typography>
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Navigation Tabs */}
      <Box sx={{ bgcolor: 'white', borderBottom: '1px solid #e0e0e0' }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              minHeight: 64,
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 500
            }
          }}
        >
          {tabs.map((tab, index) => (
            <Tab
              key={index}
              label={tab.label}
              icon={tab.icon}
              iconPosition="start"
              id={`dashboard-tab-${index}`}
              aria-controls={`dashboard-tabpanel-${index}`}
            />
          ))}
        </Tabs>
      </Box>

      {/* Tab Content */}
      <Box sx={{ p: 0 }}>
        {tabs.map((tab, index) => (
          <TabPanel key={index} value={currentTab} index={index}>
            {tab.component}
          </TabPanel>
        ))}
      </Box>

      {/* Footer Info */}
      <Box sx={{ bgcolor: 'white', borderTop: '1px solid #e0e0e0', p: 2, mt: 3 }}>
        <Alert severity="info">
          <Typography variant="body2">
            <strong>Data Privacy:</strong> All patient data is shared with explicit consent. 
            Raw conversation transcripts are never displayed. Only structured summaries and insights are provided.
            You can revoke data sharing at any time through the patient portal.
          </Typography>
        </Alert>
      </Box>
    </Box>
  );
};

export default ComprehensiveDoctorDashboard;
