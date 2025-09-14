import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, AppBar, Toolbar, Typography, Button, Card, TextField, Alert, Chip, CardContent } from '@mui/material';
import { AuthProvider, useAuth, SecureRoute, PatientAccessGuard } from './components/Auth/SecureAuthProvider';
import FirebaseAuthComponent from './components/Auth/FirebaseAuthComponent';
import EnhancedPatientDashboard from './components/PatientDashboard/EnhancedPatientDashboard';
import FirebaseCaregiverDashboard from './components/CaregiverDashboard/FirebaseCaregiverDashboard';
import { CreatePatientModal } from './components/CaregiverDashboard/CreatePatientModal';
import { PatientDetail } from './components/CaregiverDashboard/PatientDetail';
import PatientDataPortfolio from './features/data-portfolio/PatientDataPortfolio';
import ComprehensiveDoctorDashboard from './features/doctor-dashboard/ComprehensiveDoctorDashboard';
import { SplashPage } from './components/SplashPage';
import './tailwind.css';

const theme = createTheme({
  palette: {
    primary: {
      main: '#278DCF',
      light: '#5BA3D9',
      dark: '#1A6BA3',
      contrastText: '#EFEFEF',
    },
    secondary: {
      main: '#278DCF',
      light: '#5BA3D9',
      dark: '#1A6BA3',
      contrastText: '#EFEFEF',
    },
    background: {
      default: '#EFEFEF',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#278DCF',
      secondary: '#1A6BA3',
    },
  },
  typography: {
    fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h2: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 600,
    },
    h3: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 500,
    },
    h4: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 500,
    },
    h5: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 500,
    },
    h6: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 500,
    },
    body1: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
    },
    body2: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
    },
    button: {
      fontFamily: '"Montserrat", "Roboto", "Helvetica", "Arial", sans-serif',
      fontWeight: 500,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
          fontWeight: 500,
        },
        contained: {
          backgroundColor: '#278DCF',
          color: '#EFEFEF',
          '&:hover': {
            backgroundColor: '#1A6BA3',
          },
        },
        outlined: {
          borderColor: '#278DCF',
          color: '#278DCF',
          '&:hover': {
            borderColor: '#1A6BA3',
            backgroundColor: '#F5F8FA',
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#278DCF',
          color: '#EFEFEF',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(39, 141, 207, 0.1)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: '#278DCF',
          color: '#EFEFEF',
          fontWeight: 500,
        },
      },
    },
  },
});

// Create Patient Form Wrapper Component
const CreatePatientFormWrapper = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(undefined);

  const handleCreatePatient = async (patient) => {
    setLoading(true);
    setError(undefined);
    
    try {
      // Import the enhanced auth service
      const { createPatientAccount } = await import('./lib/enhanced-auth-service');
      
      // Create patient account through secure method
      const result = await createPatientAccount(
        patient.email,
        patient.password,
        patient.displayName,
        patient.caregiverId // This should be the current caregiver's UID
      );
      
      console.log('Patient created successfully:', result);
      // Navigate back to caregiver dashboard
      window.location.href = '/caregiver';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create patient');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDemoPatient = async () => {
    setLoading(true);
    setError(undefined);
    
    try {
      // Create demo patient with secure method
      const { createPatientAccount } = await import('./lib/enhanced-auth-service');
      
      const demoPatient = {
        email: 'demo.patient@gloria.com',
        password: 'demo123',
        displayName: 'Demo Patient',
        caregiverId: 'demo-caregiver-id' // This should be the current caregiver's UID
      };
      
      const result = await createPatientAccount(
        demoPatient.email,
        demoPatient.password,
        demoPatient.displayName,
        demoPatient.caregiverId
      );
      
      console.log('Demo patient created successfully:', result);
      window.location.href = '/caregiver';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create demo patient');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Create New Patient
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Card sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" gutterBottom>
          Create Patient Account
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Patients can only be created through the caregiver dashboard for security reasons.
        </Typography>
        <Button 
          variant="contained" 
          onClick={handleCreateDemoPatient}
          disabled={loading}
          sx={{ mr: 2 }}
        >
          {loading ? 'Creating...' : 'Create Demo Patient'}
        </Button>
      </Card>
    </Box>
  );
};

// Inner component that has access to Router context
const AppRoutes = () => {
  const { currentUser, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleLogin = async (user) => {
    // The user is already signed in through the auth service
    // The useAuth hook will automatically update the currentUser state
    console.log('User logged in:', user);
    
    // Force a navigation to the appropriate dashboard
    // The SecureAuthProvider will handle the auth state, but we need to trigger navigation
    setTimeout(() => {
      const targetRoute = user.role === 'patient' ? '/patient' : 
                         user.role === 'caregiver' ? '/caregiver' : 
                         user.role === 'doctor' ? '/doctor' : '/login';
      
      console.log('Redirecting to:', targetRoute);
      navigate(targetRoute);
    }, 100); // Small delay to ensure auth state is updated
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
          {/* Login Route */}
          <Route 
            path="/login" 
            element={
              !currentUser ? (
                <FirebaseAuthComponent onLogin={handleLogin} />
              ) : (
                <Navigate to={
                  currentUser.role === 'patient' ? '/patient' : 
                  currentUser.role === 'caregiver' ? '/caregiver' : 
                  currentUser.role === 'doctor' ? '/doctor' : '/login'
                } replace />
              )
            } 
          />
          
          {/* Patient Route - Secure Access */}
          <Route 
            path="/patient" 
            element={
              <SecureRoute requiredRole="patient">
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Box 
                        sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 2 }}
                        onClick={() => window.location.href = '/splash'}
                      >
                        <img 
                          src="/gloria-logo.png" 
                          alt="Gloria Logo" 
                          style={{ height: '32px', width: '32px', marginRight: '8px' }}
                        />
                        <Typography variant="h6" component="div">
                          Gloria - Patient Dashboard
                        </Typography>
                      </Box>
                      <Box sx={{ flexGrow: 1 }} />
                      <Typography variant="body2" sx={{ mr: 2 }}>
                        Welcome, {currentUser?.displayName || currentUser?.email}
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <PatientAccessGuard patientUid={currentUser?.uid || ''}>
                    <EnhancedPatientDashboard 
                      user={currentUser} 
                      caregiverName="your caregiver" 
                    />
                  </PatientAccessGuard>
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Caregiver Route - Secure Access (Available to caregivers and doctors) */}
          <Route 
            path="/caregiver" 
            element={
              <SecureRoute requiredRole={['caregiver', 'doctor']}>
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Box 
                        sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 2 }}
                        onClick={() => window.location.href = '/splash'}
                      >
                        <img 
                          src="/gloria-logo.png" 
                          alt="Gloria Logo" 
                          style={{ height: '32px', width: '32px', marginRight: '8px' }}
                        />
                        <Typography variant="h6" component="div">
                          Gloria - Caregiver Dashboard
                        </Typography>
                      </Box>
                      <Box sx={{ flexGrow: 1 }} />
                      <Typography variant="body2" sx={{ mr: 2 }}>
                        Welcome, {currentUser?.role === 'doctor' ? 'Dr. ' : ''}{currentUser?.displayName || currentUser?.email}
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <FirebaseCaregiverDashboard user={currentUser} />
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Doctor Route - Secure Access */}
          <Route 
            path="/doctor" 
            element={
              <SecureRoute requiredRole="doctor">
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Box 
                        sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 2 }}
                        onClick={() => window.location.href = '/splash'}
                      >
                        <img 
                          src="/gloria-logo.png" 
                          alt="Gloria Logo" 
                          style={{ height: '32px', width: '32px', marginRight: '8px' }}
                        />
                        <Typography variant="h6" component="div">
                          Gloria - Doctor Dashboard
                        </Typography>
                      </Box>
                      <Box sx={{ flexGrow: 1 }} />
                      <Typography variant="body2" sx={{ mr: 2 }}>
                        Welcome, Dr. {currentUser?.displayName || currentUser?.email}
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <Box sx={{ p: 3 }}>
                    <Typography variant="h4" gutterBottom>
                      Doctor Dashboard
                    </Typography>
                    <Typography variant="body1">
                      Clinical summaries and patient health data will be displayed here.
                    </Typography>
                  </Box>
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Create Patient Route - Only for Caregivers */}
          <Route 
            path="/create-patient" 
            element={
              <SecureRoute requiredRole="caregiver">
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                        Create Patient Account
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <CreatePatientFormWrapper />
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Data Portfolio Route - Available to patients and doctors */}
          <Route 
            path="/data-portfolio" 
            element={
              <SecureRoute requiredRole={['patient', 'doctor']}>
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Box 
                        sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 2 }}
                        onClick={() => window.location.href = '/splash'}
                      >
                        <img 
                          src="/gloria-logo.png" 
                          alt="Gloria Logo" 
                          style={{ height: '32px', width: '32px', marginRight: '8px' }}
                        />
                        <Typography variant="h6" component="div">
                          Gloria - Data Portfolio
                        </Typography>
                      </Box>
                      <Box sx={{ flexGrow: 1 }} />
                      <Typography variant="body2" sx={{ mr: 2 }}>
                        Welcome, {currentUser?.role === 'doctor' ? 'Dr. ' : ''}{currentUser?.displayName || currentUser?.email}
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <PatientDataPortfolio />
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Doctor Dashboard Route - Available to doctors and caregivers */}
          <Route 
            path="/doctor-dashboard" 
            element={
              <SecureRoute requiredRole={['doctor', 'caregiver']}>
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
                  <AppBar position="static">
                    <Toolbar>
                      <Box 
                        sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer', mr: 2 }}
                        onClick={() => window.location.href = '/splash'}
                      >
                        <img 
                          src="/gloria-logo.png" 
                          alt="Gloria Logo" 
                          style={{ height: '32px', width: '32px', marginRight: '8px' }}
                        />
                        <Typography variant="h6" component="div">
                          Gloria - Clinical Dashboard
                        </Typography>
                      </Box>
                      <Box sx={{ flexGrow: 1 }} />
                      <Typography variant="body2" sx={{ mr: 2 }}>
                        Welcome, {currentUser?.role === 'doctor' ? 'Dr. ' : ''}{currentUser?.displayName || currentUser?.email}
                      </Typography>
                      <Button color="inherit" onClick={handleLogout}>
                        Logout
                      </Button>
                    </Toolbar>
                  </AppBar>
                  <ComprehensiveDoctorDashboard />
                </Box>
              </SecureRoute>
            } 
          />
          
          {/* Splash Page Route */}
          <Route 
            path="/splash" 
            element={<SplashPage />} 
          />
          
          {/* Default Route */}
          <Route 
            path="/" 
            element={
              currentUser ? (
                <Navigate to={
                  currentUser.role === 'patient' ? '/patient' :
                  currentUser.role === 'caregiver' ? '/caregiver' :
                  currentUser.role === 'doctor' ? '/doctor' : '/login'
                } replace />
              ) : (
                <Navigate to="/splash" replace />
              )
            } 
          />
          
          {/* Catch-all Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ThemeProvider>
  );
};

// Main App with Auth Provider and Router
const App = () => {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
};

export default App;