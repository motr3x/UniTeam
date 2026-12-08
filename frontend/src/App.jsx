import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import ProjectDetailPage from './pages/ProjectDetailPage.jsx';
import CreateProjectPage from './pages/CreateProjectPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MyApplicationsPage from './pages/MyApplicationsPage.jsx';
import MyInvitationsPage from './pages/MyInvitationsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

export default function App() {
  const { loading } = useAuth();
  if (loading) return <div className="container">Загрузка…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/projects/new" element={<ProtectedRoute><CreateProjectPage /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/my-applications" element={<ProtectedRoute><MyApplicationsPage /></ProtectedRoute>} />
          <Route path="/my-invitations" element={<ProtectedRoute><MyInvitationsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/" element={<Navigate to="/projects" replace />} />
          <Route path="*" element={<div>Страница не найдена</div>} />
        </Routes>
      </main>
    </>
  );
}
