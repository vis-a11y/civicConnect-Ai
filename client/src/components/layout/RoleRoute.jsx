import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../ui/Button';

export default function RoleRoute({ allowedRoles, children }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  const hasAccess = allowedRoles
    .map((r) => r.toLowerCase())
    .includes(user?.role?.toLowerCase());

  if (!hasAccess) {
    const role = user?.role?.toLowerCase();
    const homeRoute =
      role === 'admin'
        ? '/admin/dashboard'
        : role === 'citizen'
          ? '/citizen/portal'
          : '/department/workspace';

    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-8rem)] text-center p-4">
        <ShieldAlert className="h-16 w-16 text-danger mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-gray-400 max-w-md mb-6">
          You do not have permission to view this page. Your current role is{' '}
          <span className="text-primary font-semibold capitalize">{user?.role}</span>.
        </p>
        <Link to={homeRoute}>
          <Button variant="primary">Go to My Dashboard</Button>
        </Link>
      </div>
    );
  }

  return children;
}
