import React, { useState, useEffect } from 'react';
import { Alert, AlertTitle, Box, Typography } from '@mui/material';
import { checkFirebaseReadiness, ReadinessResult } from '../lib/firebase-utils';

const FirebaseReadinessBanner: React.FC = () => {
  const [readiness, setReadiness] = useState<ReadinessResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkReadiness = async () => {
      setLoading(true);
      try {
        const result = await checkFirebaseReadiness();
        setReadiness(result);
      } catch (error) {
        setReadiness({
          success: false,
          message: 'Firebase check failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        });
      } finally {
        setLoading(false);
      }
    };

    checkReadiness();
  }, []);

  if (loading) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="info">
          <Typography variant="body2">🔄 Checking Firebase connection...</Typography>
        </Alert>
      </Box>
    );
  }

  if (!readiness) {
    return null;
  }

  return (
    <Box sx={{ p: 2 }}>
      <Alert 
        severity={readiness.success ? "success" : "error"}
        sx={{ 
          backgroundColor: readiness.success ? '#e8f5e8' : '#ffebee',
          border: `1px solid ${readiness.success ? '#4caf50' : '#f44336'}`
        }}
      >
        <AlertTitle>
          {readiness.success ? '✅ Firebase connected' : '❌ Firebase not reachable'}
        </AlertTitle>
        <Typography variant="body2" color="text.secondary">
          {readiness.message}
        </Typography>
        {readiness.details && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            {readiness.details}
          </Typography>
        )}
      </Alert>
    </Box>
  );
};

export default FirebaseReadinessBanner;
