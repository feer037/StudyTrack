import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore.js';
import api from './api/axios.js';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SubjectsPage from './pages/SubjectsPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ClassroomPage from './pages/ClassroomPage.jsx';
// Teacher
import TeacherDashboard from './pages/teacher/TeacherDashboard.jsx';
import StudentsPage from './pages/teacher/StudentsPage.jsx';
import ForumModerationPage from './pages/teacher/ForumModerationPage.jsx';
import SendNotificationPage from './pages/teacher/SendNotificationPage.jsx';
// Student
import ForumPage from './pages/student/ForumPage.jsx';
import MessagesPage from './pages/student/MessagesPage.jsx';
import NotificationsPage from './pages/student/NotificationsPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuthStore();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function TeacherRoute({ children }) {
  const { user, loading } = useAuthStore();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'teacher') return <Navigate to="/dashboard" replace />;
  return children;
}

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-[#060B18] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    </div>
  );
}

export default function App() {
  const { init, token } = useAuthStore();

  useEffect(() => {
    if (token) api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    init();
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={<ProtectedRoute><Layout /></ProtectedRoute>}
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        {/* Shared */}
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="classroom" element={<ClassroomPage />} />
        <Route path="messages" element={<MessagesPage />} />
        {/* Student-only */}
        <Route path="subjects" element={<SubjectsPage />} />
        <Route path="sessions" element={<SessionsPage />} />
        <Route path="forum" element={<ForumPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        {/* Teacher-only */}
        <Route path="students" element={<TeacherRoute><StudentsPage /></TeacherRoute>} />
        <Route path="forum-moderation" element={<TeacherRoute><ForumModerationPage /></TeacherRoute>} />
        <Route path="send-notification" element={<TeacherRoute><SendNotificationPage /></TeacherRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
