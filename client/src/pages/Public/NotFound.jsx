import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { AlertTriangle, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="p-4 rounded-2xl bg-danger/10 border border-danger/20 mb-6">
        <AlertTriangle className="h-12 w-12 text-danger" />
      </div>
      <h1 className="text-4xl font-bold text-white mb-2">404 — Page Not Found</h1>
      <p className="text-gray-400 max-w-md mb-8">
        The page you requested does not exist or has been moved.
      </p>
      <Link to="/">
        <Button variant="primary" className="gap-2">
          <Home className="h-4 w-4" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
