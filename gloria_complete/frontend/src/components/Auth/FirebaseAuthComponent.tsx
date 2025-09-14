import React, { useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Divider,
  Grid
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import { signUp, signIn, createPatientAccount, UserProfile } from '../../lib/enhanced-auth-service';

interface AuthComponentProps {
  onLogin: (user: UserProfile) => void;
}

const AuthComponent: React.FC<AuthComponentProps> = ({ onLogin }) => {
  const [tabValue, setTabValue] = useState(0);
  
  // Separate form states for different actions
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });
  
  const [signupData, setSignupData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    displayName: '',
    role: 'caregiver' as 'caregiver' | 'doctor'
  });
  
  const [patientData, setPatientData] = useState({
    email: '',
    password: '',
    name: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setError('');
    setSuccess('');
  };

  const handleLoginInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setLoginData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
  };

  const handleSignupInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setSignupData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
  };

  const handlePatientInputChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setPatientData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
  };

  const handleSignUp = async () => {
    if (!signupData.email || !signupData.password || !signupData.displayName) {
      setError('Please fill in all required fields');
      return;
    }

    if (signupData.password !== signupData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const user = await signUp(signupData.email, signupData.password, signupData.role, signupData.displayName);
      setSuccess(`${signupData.role.charAt(0).toUpperCase() + signupData.role.slice(1)} account created successfully!`);
      console.log('User created:', user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    if (!loginData.email || !loginData.password) {
      setError('Please enter email and password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const user = await signIn(loginData.email, loginData.password);
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePatient = async () => {
    if (!patientData.email || !patientData.password || !patientData.name) {
      setError('Please fill in all patient fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Get current user (caregiver) to create patient account
      const { getCurrentUser } = await import('../../lib/enhanced-auth-service');
      const currentUser = await getCurrentUser();
      
      console.log('Current user for patient creation:', currentUser);
      
      if (!currentUser || currentUser.role !== 'caregiver') {
        throw new Error('Only caregivers can create patient accounts. Please login as a caregiver first.');
      }

      const result = await createPatientAccount(
        patientData.email,
        patientData.password,
        patientData.name,
        currentUser.uid
      );
      
      setSuccess(`Patient account created successfully! Patient can now login with: ${patientData.email}`);
      setPatientData({
        email: '',
        password: '',
        name: ''
      });
    } catch (err) {
      console.error('Create patient error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create patient account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      p: 2
    }}>
      <Paper elevation={10} sx={{ 
        width: '100%', 
        maxWidth: 800, 
        borderRadius: 3,
        overflow: 'hidden'
      }}>
        {/* Header */}
        <Box sx={{ 
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          color: 'white',
          p: 3,
          textAlign: 'center'
        }}>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
            Gloria Memory Assistant
          </Typography>
          <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
            Secure Healthcare Communication Platform
          </Typography>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} centered>
            <Tab 
              icon={<PersonIcon />} 
              label="PATIENT" 
              sx={{ minHeight: 60 }}
            />
            <Tab 
              icon={<MedicalServicesIcon />} 
              label="CAREGIVER" 
              sx={{ minHeight: 60 }}
            />
            <Tab 
              icon={<LocalHospitalIcon />} 
              label="DOCTOR" 
              sx={{ minHeight: 60 }}
            />
          </Tabs>
        </Box>

        {/* Content */}
        <Box sx={{ p: 4 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {success}
            </Alert>
          )}

          {/* Patient Tab */}
          {tabValue === 0 && (
            <Box>
              <Typography variant="h5" gutterBottom align="center" color="primary">
                Patient Access
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3 }}>
                Access your personal dashboard and chat with Gloria
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Login
                      </Typography>
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={loginData.email}
                        onChange={handleLoginInputChange('email')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Password *"
                        type="password"
                        value={loginData.password}
                        onChange={handleLoginInputChange('password')}
                        sx={{ mb: 2 }}
                      />
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={handleSignIn}
                        disabled={loading}
                        sx={{ py: 1.5 }}
                      >
                        {loading ? <CircularProgress size={24} /> : 'LOGIN'}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Patient Account
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Patient accounts are created by caregivers for security reasons.
                      </Typography>
                      <Alert severity="info" sx={{ mb: 2 }}>
                        Contact your caregiver to create your patient account.
                      </Alert>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}

          {/* Caregiver Tab */}
          {tabValue === 1 && (
            <Box>
              <Typography variant="h5" gutterBottom align="center" color="primary">
                Caregiver Access
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3 }}>
                Manage patient profiles and view insights
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Login
                      </Typography>
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={loginData.email}
                        onChange={handleLoginInputChange('email')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Password *"
                        type="password"
                        value={loginData.password}
                        onChange={handleLoginInputChange('password')}
                        sx={{ mb: 2 }}
                      />
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={handleSignIn}
                        disabled={loading}
                        sx={{ py: 1.5 }}
                      >
                        {loading ? <CircularProgress size={24} /> : 'LOGIN'}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Create Account
                      </Typography>
                      <TextField
                        fullWidth
                        label="Full Name *"
                        value={signupData.displayName}
                        onChange={handleSignupInputChange('displayName')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={signupData.email}
                        onChange={handleSignupInputChange('email')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Password *"
                        type="password"
                        value={signupData.password}
                        onChange={handleSignupInputChange('password')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Confirm Password *"
                        type="password"
                        value={signupData.confirmPassword}
                        onChange={handleSignupInputChange('confirmPassword')}
                        sx={{ mb: 2 }}
                      />
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleSignUp}
                        disabled={loading}
                        sx={{ py: 1.5 }}
                      >
                        {loading ? <CircularProgress size={24} /> : 'CREATE ACCOUNT'}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              <Divider sx={{ my: 3 }} />
              
              {/* Create Patient Section */}
              <Box>
                <Typography variant="h6" gutterBottom align="center">
                  Create Patient Account
                </Typography>
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
                  Create accounts for your patients to access their dashboard
                </Typography>
                <Alert severity="info" sx={{ mb: 3 }}>
                  <strong>Note:</strong> You must be logged in as a caregiver to create patient accounts. 
                  Please login first using the form above, then return to create patient accounts.
                </Alert>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Patient Name *"
                      value={patientData.name}
                      onChange={handlePatientInputChange('name')}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Patient Email *"
                      type="email"
                      value={patientData.email}
                      onChange={handlePatientInputChange('email')}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Patient Password *"
                      type="password"
                      value={patientData.password}
                      onChange={handlePatientInputChange('password')}
                    />
                  </Grid>
                </Grid>
                
                <Box sx={{ textAlign: 'center', mt: 2 }}>
                  <Button
                    variant="contained"
                    color="secondary"
                    onClick={handleCreatePatient}
                    disabled={loading}
                    sx={{ py: 1.5, px: 4 }}
                  >
                    {loading ? <CircularProgress size={24} /> : 'CREATE PATIENT ACCOUNT'}
                  </Button>
                </Box>
              </Box>
            </Box>
          )}

          {/* Doctor Tab */}
          {tabValue === 2 && (
            <Box>
              <Typography variant="h5" gutterBottom align="center" color="primary">
                Doctor Access
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3 }}>
                Access clinical summaries and patient health data
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Login
                      </Typography>
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={loginData.email}
                        onChange={handleLoginInputChange('email')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Password *"
                        type="password"
                        value={loginData.password}
                        onChange={handleLoginInputChange('password')}
                        sx={{ mb: 2 }}
                      />
                      <Button
                        fullWidth
                        variant="contained"
                        onClick={handleSignIn}
                        disabled={loading}
                        sx={{ py: 1.5 }}
                      >
                        {loading ? <CircularProgress size={24} /> : 'LOGIN'}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Create Account
                      </Typography>
                      <TextField
                        fullWidth
                        label="Full Name *"
                        value={signupData.displayName}
                        onChange={handleSignupInputChange('displayName')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={signupData.email}
                        onChange={handleSignupInputChange('email')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Password *"
                        type="password"
                        value={signupData.password}
                        onChange={handleSignupInputChange('password')}
                        sx={{ mb: 2 }}
                      />
                      <TextField
                        fullWidth
                        label="Confirm Password *"
                        type="password"
                        value={signupData.confirmPassword}
                        onChange={handleSignupInputChange('confirmPassword')}
                        sx={{ mb: 2 }}
                      />
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleSignUp}
                        disabled={loading}
                        sx={{ py: 1.5 }}
                      >
                        {loading ? <CircularProgress size={24} /> : 'CREATE ACCOUNT'}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default AuthComponent;