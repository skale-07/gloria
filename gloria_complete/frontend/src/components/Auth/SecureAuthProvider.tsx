// Secure Authentication Wrapper Component
// Enforces proper user access controls and session management

import React, { useState, useEffect, createContext, useContext } from 'react';
import { CircularProgress, Alert, Box, Typography } from '@mui/material';
import { 
  UserProfile, 
  getCurrentUser, 
  validatePatientAccess,
  validateHealthDataAccess,
  signOutUser
} from '../../lib/enhanced-auth-service';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../lib/firebase';

interface AuthContextType {
  currentUser: UserProfile | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  validateAccess: (targetPatientUid: string) => Promise<boolean>;
  validateHealthAccess: (targetPatientUid: string, dataType: 'mood' | 'sleep' | 'medication' | 'symptoms' | 'cognitiveMetrics') => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setLoading(true);
        setError(null);
        
        if (firebaseUser) {
          // User is signed in, get their profile
          const user = await getCurrentUser();
          setCurrentUser(user);
          
          if (user) {
            console.log(`✅ User authenticated: ${user.role} - ${user.displayName}`);
          } else {
            console.log('⚠️ Firebase user exists but no profile found');
            setCurrentUser(null);
          }
        } else {
          // User is signed out
          console.log('ℹ️ User signed out');
          setCurrentUser(null);
        }
      } catch (err) {
        console.error('Auth state change error:', err);
        setError(err instanceof Error ? err.message : 'Authentication failed');
        setCurrentUser(null);
      } finally {
        setLoading(false);
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      setLoading(true);
      setError(null);
      
      await signOutUser();
      
      setCurrentUser(null);
      console.log('✅ User signed out successfully');
    } catch (err) {
      console.error('Sign out error:', err);
      setError(err instanceof Error ? err.message : 'Sign out failed');
    } finally {
      setLoading(false);
    }
  };

  const validateAccess = async (targetPatientUid: string): Promise<boolean> => {
    if (!currentUser) return false;
    
    try {
      return await validatePatientAccess(currentUser, targetPatientUid);
    } catch (err) {
      console.error('Access validation error:', err);
      return false;
    }
  };

  const validateHealthAccess = async (
    targetPatientUid: string, 
    dataType: 'mood' | 'sleep' | 'medication' | 'symptoms' | 'cognitiveMetrics'
  ): Promise<boolean> => {
    if (!currentUser) return false;
    
    try {
      return await validateHealthDataAccess(currentUser, targetPatientUid, dataType);
    } catch (err) {
      console.error('Health data access validation error:', err);
      return false;
    }
  };

  const value: AuthContextType = {
    currentUser,
    loading,
    error,
    signOut,
    validateAccess,
    validateHealthAccess
  };

  if (loading) {
    return (
      <Box 
        display="flex" 
        flexDirection="column" 
        alignItems="center" 
        justifyContent="center" 
        minHeight="100vh"
        gap={2}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Authenticating...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box 
        display="flex" 
        flexDirection="column" 
        alignItems="center" 
        justifyContent="center" 
        minHeight="100vh"
        gap={2}
        p={3}
      >
        <Alert severity="error" sx={{ maxWidth: 600 }}>
          <Typography variant="h6" gutterBottom>
            Authentication Error
          </Typography>
          <Typography variant="body1">
            {error}
          </Typography>
          <Typography variant="body2" sx={{ mt: 2 }}>
            Please refresh the page or contact support if the problem persists.
          </Typography>
        </Alert>
      </Box>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Secure Route Component
interface SecureRouteProps {
  children: React.ReactNode;
  requiredRole?: 'caregiver' | 'patient' | 'doctor' | ('caregiver' | 'patient' | 'doctor')[];
  requiredPatientAccess?: string; // Patient UID that user must have access to
  requiredHealthAccess?: {
    patientUid: string;
    dataType: 'mood' | 'sleep' | 'medication' | 'symptoms' | 'cognitiveMetrics';
  };
}

export const SecureRoute: React.FC<SecureRouteProps> = ({ 
  children, 
  requiredRole, 
  requiredPatientAccess,
  requiredHealthAccess 
}) => {
  const { currentUser, loading, validateAccess, validateHealthAccess } = useAuth();
  const [accessGranted, setAccessGranted] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAccess = async () => {
      if (loading) return;

      // If no current user, redirect to login instead of showing access denied
      if (!currentUser) {
        setAccessGranted(false);
        return;
      }

      // Check role requirement
      if (requiredRole) {
        const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        if (!allowedRoles.includes(currentUser.role)) {
          setAccessGranted(false);
          return;
        }
      }

      // Check patient access requirement
      if (requiredPatientAccess) {
        const hasAccess = await validateAccess(requiredPatientAccess);
        if (!hasAccess) {
          setAccessGranted(false);
          return;
        }
      }

      // Check health data access requirement
      if (requiredHealthAccess) {
        const hasHealthAccess = await validateHealthAccess(
          requiredHealthAccess.patientUid, 
          requiredHealthAccess.dataType
        );
        if (!hasHealthAccess) {
          setAccessGranted(false);
          return;
        }
      }

      setAccessGranted(true);
    };

    checkAccess();
  }, [currentUser, loading, requiredRole, requiredPatientAccess, requiredHealthAccess, validateAccess, validateHealthAccess]);

  if (loading || accessGranted === null) {
    return (
      <Box 
        display="flex" 
        flexDirection="column" 
        alignItems="center" 
        justifyContent="center" 
        minHeight="50vh"
        gap={2}
      >
        <CircularProgress />
        <Typography variant="body2" color="text.secondary">
          Verifying access...
        </Typography>
      </Box>
    );
  }

  if (!accessGranted) {
    // If no user is authenticated, redirect to login instead of showing access denied
    if (!currentUser) {
      // Use window.location for more reliable redirect
      window.location.href = '/login';
      return null;
    }
    
    // Only show access denied if user is authenticated but doesn't have permission
    return (
      <Box 
        display="flex" 
        flexDirection="column" 
        alignItems="center" 
        justifyContent="center" 
        minHeight="50vh"
        gap={2}
        p={3}
      >
        <Alert severity="error" sx={{ maxWidth: 600 }}>
          <Typography variant="h6" gutterBottom>
            Access Denied
          </Typography>
          <Typography variant="body1">
            You don't have permission to access this resource.
          </Typography>
          {requiredRole && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Required role: {requiredRole}
            </Typography>
          )}
          {requiredPatientAccess && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Required access to patient: {requiredPatientAccess}
            </Typography>
          )}
        </Alert>
      </Box>
    );
  }

  return <>{children}</>;
};

// Patient Access Guard Component
interface PatientAccessGuardProps {
  children: React.ReactNode;
  patientUid: string;
  healthDataType?: 'mood' | 'sleep' | 'medication' | 'symptoms' | 'cognitiveMetrics';
}

export const PatientAccessGuard: React.FC<PatientAccessGuardProps> = ({ 
  children, 
  patientUid, 
  healthDataType 
}) => {
  const { currentUser, validateAccess, validateHealthAccess } = useAuth();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAccess = async () => {
      if (!currentUser) {
        setHasAccess(false);
        return;
      }

      try {
        // Check basic patient access
        const basicAccess = await validateAccess(patientUid);
        if (!basicAccess) {
          setHasAccess(false);
          return;
        }

        // Check health data access if specified
        if (healthDataType) {
          const healthAccess = await validateHealthAccess(patientUid, healthDataType);
          setHasAccess(healthAccess);
        } else {
          setHasAccess(true);
        }
      } catch (error) {
        console.error('Access check failed:', error);
        setHasAccess(false);
      }
    };

    checkAccess();
  }, [currentUser, patientUid, healthDataType, validateAccess, validateHealthAccess]);

  if (hasAccess === null) {
    return (
      <Box display="flex" justifyContent="center" p={2}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (!hasAccess) {
    return (
      <Alert severity="warning" sx={{ m: 2 }}>
        <Typography variant="body2">
          You don't have permission to access this patient's data.
        </Typography>
      </Alert>
    );
  }

  return <>{children}</>;
};
