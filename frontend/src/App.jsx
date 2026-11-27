import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ProtectedRoute, RoleRoute } from './components/ProtectedRoute';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard/Dashboard';
import Patients from './pages/Patients/Patients';
import Appointments from './pages/Appointments/Appointments';
import Doctors from './pages/Doctors/Doctors';
import Login from './pages/Login';
import Unauthorized from './pages/Unauthorized';
import LoadingSpinner from './components/LoadingSpinner';
import './App.css';

// App content with auth check
const AppContent = () => {
  const { authenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Initializing..." />;
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={
        authenticated ? <Navigate to="/" replace /> : <Login />
      } />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Protected routes with Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout><Outlet /></Layout>}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/patients" element={<Patients />} />
          <Route path="/appointments" element={<Appointments />} />

          {/* Admin only */}
          <Route element={<RoleRoute roles={['admin']} />}>
            <Route path="/doctors" element={<Doctors />} />
          </Route>
        </Route>
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
