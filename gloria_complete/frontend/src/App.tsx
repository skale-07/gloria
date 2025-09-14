import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, Alert, CircularProgress } from '@mui/material';
import { EnhancedPatientsGrid } from './components/CaregiverDashboard/EnhancedPatientsGrid';
import { PatientDetail } from './components/CaregiverDashboard/PatientDetail';
import { CreatePatientModal } from './components/CaregiverDashboard/CreatePatientModal';
import { Patient, Memory } from './types/Patient';
import PatientDataPortfolio from './features/data-portfolio/PatientDataPortfolio';
import ComprehensiveDoctorDashboard from './features/doctor-dashboard/ComprehensiveDoctorDashboard';

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

// API service functions
class GloriaAPIService {
  private baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  async createPatient(patient: Partial<Patient>): Promise<Patient> {
    const response = await fetch(`${this.baseURL}/api/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patient)
    });
    
    if (!response.ok) {
      throw new Error('Failed to create patient');
    }
    
    return await response.json();
  }

  async createDemoPatient(): Promise<{ patient: Patient; memories: Memory[]; themeMap: any }> {
    const response = await fetch(`${this.baseURL}/api/patients/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (!response.ok) {
      throw new Error('Failed to create demo patient');
    }
    
    return await response.json();
  }

  async updatePatient(id: string, updates: Partial<Patient>): Promise<void> {
    const response = await fetch(`${this.baseURL}/api/patients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    
    if (!response.ok) {
      throw new Error('Failed to update patient');
    }
  }

  async deletePatient(id: string): Promise<void> {
    const response = await fetch(`${this.baseURL}/api/patients/${id}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete patient');
    }
  }

  async getPatients(): Promise<Patient[]> {
    const response = await fetch(`${this.baseURL}/api/patients`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch patients');
    }
    
    const data = await response.json();
    return data.patients;
  }

  async getPatient(id: string): Promise<Patient | null> {
    const response = await fetch(`${this.baseURL}/api/patients/${id}`);
    
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error('Failed to fetch patient');
    }
    
    return await response.json();
  }

  async getMemories(patientId: string): Promise<Memory[]> {
    const response = await fetch(`${this.baseURL}/api/patients/${patientId}/timeline`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch memories');
    }
    
    const data = await response.json();
    return data.memories;
  }

  async searchMemories(patientId: string, query: string): Promise<Memory[]> {
    const response = await fetch(`${this.baseURL}/api/patients/${patientId}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    
    if (!response.ok) {
      throw new Error('Failed to search memories');
    }
    
    const data = await response.json();
    return data.memories;
  }

  async createExercise(patientId: string, template: any): Promise<string> {
    const response = await fetch(`${this.baseURL}/api/patients/${patientId}/exercises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ template })
    });
    
    if (!response.ok) {
      throw new Error('Failed to create exercise');
    }
    
    const data = await response.json();
    return data.exerciseId;
  }
}

const apiService = new GloriaAPIService();

// Main Dashboard Component
const Dashboard: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      setLoading(true);
      setError(undefined);
      const patientsData = await apiService.getPatients();
      setPatients(patientsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePatient = async (patient: Partial<Patient>) => {
    try {
      await apiService.createPatient(patient);
      await loadPatients(); // Reload to get updated data
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  const handleCreateDemoPatient = async () => {
    try {
      await apiService.createDemoPatient();
      await loadPatients(); // Reload to get updated data
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  const handleUpdatePatient = async (id: string, updates: Partial<Patient>) => {
    try {
      await apiService.updatePatient(id, updates);
      await loadPatients(); // Reload to get updated data
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  const handleDeletePatient = async (id: string) => {
    try {
      await apiService.deletePatient(id);
      await loadPatients(); // Reload to get updated data
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <EnhancedPatientsGrid
      patients={patients}
      onCreatePatient={handleCreatePatient}
      onCreateDemoPatient={handleCreateDemoPatient}
      onUpdatePatient={handleUpdatePatient}
      onDeletePatient={handleDeletePatient}
      loading={loading}
      error={error}
    />
  );
};

// Patient Detail Wrapper Component
const PatientDetailWrapper: React.FC = () => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);

  // Get patient ID from URL
  const patientId = window.location.pathname.split('/')[2];

  useEffect(() => {
    if (patientId) {
      loadPatientData();
    }
  }, [patientId]);

  const loadPatientData = async () => {
    try {
      setLoading(true);
      setError(undefined);
      
      const [patientData, memoriesData] = await Promise.all([
        apiService.getPatient(patientId),
        apiService.getMemories(patientId)
      ]);
      
      setPatient(patientData);
      setMemories(memoriesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patient data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePatient = async (id: string, updates: Partial<Patient>) => {
    try {
      await apiService.updatePatient(id, updates);
      await loadPatientData(); // Reload to get updated data
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  const handleCreateExercise = async (patientId: string, template: any): Promise<string> => {
    try {
      return await apiService.createExercise(patientId, template);
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  const handleSearchMemories = async (patientId: string, query: string): Promise<Memory[]> => {
    try {
      return await apiService.searchMemories(patientId, query);
    } catch (err) {
      throw err; // Re-throw to let the component handle it
    }
  };

  return (
    <PatientDetail
      patient={patient}
      memories={memories}
      onUpdatePatient={handleUpdatePatient}
      onCreateExercise={handleCreateExercise}
      onSearchMemories={handleSearchMemories}
      loading={loading}
      error={error}
    />
  );
};

// Create Patient Form Wrapper Component
const CreatePatientFormWrapper: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleCreatePatient = async (patient: Partial<Patient>) => {
    setLoading(true);
    setError(undefined);
    
    try {
      const newPatient = await apiService.createPatient(patient);
      // Navigate to the new patient's detail page
      window.location.href = `/patients/${newPatient.id}`;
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
      const result = await apiService.createDemoPatient();
      // Navigate to the demo patient's detail page
      window.location.href = `/patients/${result.patient.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create demo patient');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    window.location.href = '/dashboard';
  };

  return (
    <Box sx={{ p: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <CreatePatientModal
        open={true}
        onClose={() => window.location.href = '/dashboard'}
        onSubmit={handleCreatePatient}
        loading={loading}
        error={error}
      />
    </Box>
  );
};

// Main App Component
const GloriaApp: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/patients/new" element={<CreatePatientFormWrapper />} />
            <Route path="/patients/:patientId" element={<PatientDetailWrapper />} />
            <Route path="/data-portfolio" element={<PatientDataPortfolio />} />
            <Route path="/doctor-dashboard" element={<ComprehensiveDoctorDashboard />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Box>
      </Router>
    </ThemeProvider>
  );
};

export default GloriaApp;
