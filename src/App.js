import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';

import UnifiedAuthPage from './pages/UnifiedAuthPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import SignalementList from './pages/SignalementList';
import StatistiquesPage from './pages/StatistiquesPage';
import UsersPage from './pages/UsersPage';
import UserDashboard from './pages/UserDashboard';
import HistoriquePage from "./pages/HistoriquePage";

// Wrapper pour pouvoir utiliser navigate après logout
function AppRoutes() {
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [userAuthenticated, setUserAuthenticated] = useState(false);
  const navigate = useNavigate();

  const handleAdminLogin = () => setAdminAuthenticated(true);
  const handleUserLogin = () => setUserAuthenticated(true);

  const handleAdminLogout = () => {
    localStorage.removeItem('token');
    setAdminAuthenticated(false);
    navigate('/auth'); // retour page login
  };

  const handleUserLogout = () => {
    localStorage.removeItem('userId');
    setUserAuthenticated(false);
    navigate('/auth'); // retour page login
  };

  return (
    <Routes>
      {/* Page d'authentification commune */}
      <Route
        path="/auth"
        element={
          <UnifiedAuthPage
            onAdminLogin={handleAdminLogin}
            onUserLogin={handleUserLogin}
          />
        }
      />
      <Route path="/register" element={<RegisterPage />} />

      {/* Routes admin */}
      {adminAuthenticated && (
        <>
          <Route path="/dashboard-admin" element={<AdminDashboard onLogout={handleAdminLogout} />} />
          <Route path="/signalements" element={<SignalementList onLogout={handleAdminLogout} />} />
          <Route path="/statistiques" element={<StatistiquesPage onLogout={handleAdminLogout} />} />
          <Route path="/utilisateurs" element={<UsersPage onLogout={handleAdminLogout} />} />
          <Route path="*" element={<Navigate to="/dashboard-admin" replace />} />
        </>
      )}

      {/* Routes utilisateur */}
      {userAuthenticated && (
        <>
          <Route path="/dashboard-user" element={<UserDashboard onLogout={handleUserLogout} />} />
          <Route path="/historique" element={<HistoriquePage />} />
          <Route path="*" element={<Navigate to="/dashboard-user" replace />} />
        </>
      )}

      {/* Si non connecté → toujours vers /auth */}
      {!adminAuthenticated && !userAuthenticated && (
        <Route path="*" element={<Navigate to="/auth" replace />} />
      )}
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
