import { Outlet, Navigate, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import { useAuth } from '../../context/useAuth';

export default function AppLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-ai/5 blur-[150px] pointer-events-none" />

      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8 relative z-10">
        <Outlet />
      </main>
    </div>
  );
}
