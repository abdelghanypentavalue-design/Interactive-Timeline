import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { useEffect } from 'react';
import AdminLayout from './components/admin/AdminLayout';
import LoginPage from './pages/admin/LoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import ProjectEditorPage from './pages/admin/ProjectEditorPage';
import LoadingSpinner from './components/ui/LoadingSpinner';

const TimelineViewerPage = lazy(() => import('./pages/public/TimelineViewerPage'));
const FeedbackPage = lazy(() => import('./pages/public/FeedbackPage'));
const EmbedWidgetPage = lazy(() => import('./pages/public/EmbedWidgetPage'));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Suspense fallback={<LoadingSpinner fullScreen />}>
      <Routes>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="projects/:id" element={<ProjectEditorPage />} />
        </Route>
        <Route path="/timeline/:slug" element={<TimelineViewerPage />} />
        <Route path="/timeline/:slug/feedback" element={<FeedbackPage />} />
        <Route path="/embed/:slug/:widget" element={<EmbedWidgetPage />} />
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Suspense>
  );
}
