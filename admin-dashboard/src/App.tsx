import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import ManageRoutes from './pages/ManageRoutes';
import ManageStops from './pages/ManageStops';
import ManageBuses from './pages/ManageBuses';
import ManageDrivers from './pages/ManageDrivers';
import ManageStudents from './pages/ManageStudents';
import ManageAlerts from './pages/ManageAlerts';

// Simple Protected Route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const user = localStorage.getItem('user');
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        
        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/buses" element={<ProtectedRoute><ManageBuses /></ProtectedRoute>} />
        <Route path="/drivers" element={<ProtectedRoute><ManageDrivers /></ProtectedRoute>} />
        <Route path="/students" element={<ProtectedRoute><ManageStudents /></ProtectedRoute>} />
        <Route path="/routes" element={<ProtectedRoute><ManageRoutes /></ProtectedRoute>} />
        <Route path="/stops" element={<ProtectedRoute><ManageStops /></ProtectedRoute>} />
        <Route path="/alerts" element={<ProtectedRoute><ManageAlerts /></ProtectedRoute>} />
        
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
