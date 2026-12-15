import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AppLayout from './components/layout/AppLayout';
import RoleRoute from './components/layout/RoleRoute';
import Landing from './pages/Landing';
import AuthPage from './pages/Auth/AuthPage';
import CitizenPortal from './pages/Citizen/CitizenPortal';
import MyGrievances from './pages/Citizen/MyGrievances';
import Profile from './pages/Citizen/Profile';
import AdminDashboard from './pages/Admin/AdminDashboard';
import DepartmentWorkspace from './pages/Department/DepartmentWorkspace';
import NotificationsManager from './pages/Notifications/NotificationsManager';
import TrackComplaint from './pages/Public/TrackComplaint';
import NotFound from './pages/Public/NotFound';

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1A1D24',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/track" element={<TrackComplaint />} />

        <Route element={<AppLayout />}>
          <Route path="/citizen" element={<Navigate to="/citizen/portal" replace />} />
          <Route
            path="/citizen/portal"
            element={
              <RoleRoute allowedRoles={['citizen']}>
                <CitizenPortal />
              </RoleRoute>
            }
          />
          <Route
            path="/citizen/grievances"
            element={
              <RoleRoute allowedRoles={['citizen']}>
                <MyGrievances />
              </RoleRoute>
            }
          />
          <Route
            path="/citizen/profile"
            element={
              <RoleRoute allowedRoles={['citizen']}>
                <Profile />
              </RoleRoute>
            }
          />

          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route
            path="/admin/dashboard"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </RoleRoute>
            }
          />

          <Route path="/department" element={<Navigate to="/department/workspace" replace />} />
          <Route
            path="/department/workspace"
            element={
              <RoleRoute allowedRoles={['police', 'hospital', 'ngo', 'municipal', 'department', 'admin']}>
                <DepartmentWorkspace />
              </RoleRoute>
            }
          />

          <Route path="/notifications" element={<NotificationsManager />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
