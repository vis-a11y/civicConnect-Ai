import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { trackPublicGrievance } from '../../api/grievances';
import { useAuth } from '../../context/useAuth';
import { getAssetUrl } from '../../utils/media';

function formatLoc(loc) {
  if (!loc) return 'Unknown Location';
  if (typeof loc === 'string') return loc;
  return [loc.address, loc.city].filter(Boolean).join(', ') || 'Unknown Location';
}

export default function TrackComplaint() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [trackingId, setTrackingId] = useState(initialId);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { isAuthenticated, user } = useAuth();
  const role = user?.role?.toLowerCase();
  const dashboardRoute =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'citizen'
        ? '/citizen/grievances'
        : '/department/workspace';

  const searchGrievance = async (idToTrack) => {
    const cleaned = idToTrack.trim();
    if (!cleaned) return;

    setIsLoading(true);
    setError('');
    setResult(null);

    try {
      const data = await trackPublicGrievance(cleaned);
      setResult(data);
    } catch {
      setError("We couldn't find a grievance with that ID. Enter the full ID or 6-character tracking suffix.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!initialId.trim()) return;
    let cancelled = false;
    setIsLoading(true);
    setError('');
    setResult(null);

    trackPublicGrievance(initialId.trim())
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {
        if (!cancelled) {
          setError("We couldn't find a grievance with that ID. Enter the full ID or 6-character tracking suffix.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialId]);

  const handleSearch = (e) => {
    e.preventDefault();
    searchGrievance(trackingId);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="flex items-center justify-between p-6">
        <Link to="/" className="text-2xl font-bold text-white tracking-tight">
          CivicConnect <span className="text-primary">AI</span>
        </Link>
        {isAuthenticated ? (
          <Link to={dashboardRoute}>
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Portal
            </Button>
          </Link>
        ) : (
          <Link to="/auth?mode=login"><Button variant="ghost">Login</Button></Link>
        )}
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-3">Track Your Grievance</h1>
            <p className="text-gray-400">
              Enter your full Grievance ID or 6-character reference suffix to check real-time status.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex gap-3 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-500" />
              <Input
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="e.g. 64b8a... or #a1b2c3"
                className="pl-12 h-12"
              />
            </div>
            <Button type="submit" className="h-12 px-8" isLoading={isLoading}>
              Track
            </Button>
          </form>

          {error && (
            <div className="bg-danger/10 border border-danger/30 text-danger p-4 rounded-lg text-center">
              {error}
            </div>
          )}

          {result && (
            <Card className="p-6">
              <div className="flex justify-between items-start gap-4 mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">{result.title}</h2>
                  <div className="flex items-center gap-1.5 text-gray-400 mt-2 text-sm">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span>{formatLoc(result.location)}</span>
                    {result.municipality?.name && <span>· {result.municipality.name}</span>}
                  </div>
                </div>
                <Badge
                  variant={
                    result.status === 'RESOLVED'
                      ? 'success'
                      : result.status === 'IN_PROGRESS'
                        ? 'primary'
                        : result.status === 'REJECTED'
                          ? 'danger'
                          : 'warning'
                  }
                >
                  {result.status}
                </Badge>
              </div>

              {result.description && (
                <p className="text-sm text-gray-300 mb-6 bg-black/20 p-3 rounded-lg border border-white/5">
                  {result.description}
                </p>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 bg-black/20 p-4 rounded-xl border border-white/5 text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Category</p>
                  <p className="font-medium text-white">{result.category}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Priority</p>
                  <p className="font-medium text-white">{result.priority}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Department</p>
                  <p className="font-medium text-white">{result.department?.name || 'Pending Route'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Submitted</p>
                  <p className="font-medium text-white">{new Date(result.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="relative pt-6 pb-2">
                <div className="absolute top-8 left-8 right-8 h-0.5 bg-white/10" />
                <div className="relative z-10 flex justify-between px-4 text-center">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-surface border-2 border-primary flex items-center justify-center mb-1">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-xs text-white">Submitted</span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                        result.department ? 'border-primary' : 'border-white/20'
                      }`}
                    >
                      {result.department && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </div>
                    <span className={`text-xs ${result.department ? 'text-white' : 'text-gray-500'}`}>Assigned</span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                        ['IN_PROGRESS', 'RESOLVED'].includes(result.status) ? 'border-primary' : 'border-white/20'
                      }`}
                    >
                      {['IN_PROGRESS', 'RESOLVED'].includes(result.status) && (
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <span
                      className={`text-xs ${
                        ['IN_PROGRESS', 'RESOLVED'].includes(result.status) ? 'text-white' : 'text-gray-500'
                      }`}
                    >
                      In Progress
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full bg-surface border-2 flex items-center justify-center mb-1 ${
                        result.status === 'RESOLVED'
                          ? 'border-success'
                          : result.status === 'REJECTED'
                            ? 'border-danger'
                            : 'border-white/20'
                      }`}
                    >
                      {result.status === 'RESOLVED' && <CheckCircle2 className="h-4 w-4 text-success" />}
                      {result.status === 'REJECTED' && <XCircle className="h-4 w-4 text-danger" />}
                    </div>
                    <span
                      className={`text-xs ${
                        result.status === 'RESOLVED'
                          ? 'text-white'
                          : result.status === 'REJECTED'
                            ? 'text-danger'
                            : 'text-gray-500'
                      }`}
                    >
                      {result.status === 'REJECTED' ? 'Rejected' : 'Resolved'}
                    </span>
                  </div>
                </div>
              </div>

              {result.resolutionNote && (
                <div
                  className={`mt-8 rounded-lg p-4 border ${
                    result.status === 'REJECTED'
                      ? 'bg-danger/10 border-danger/20'
                      : 'bg-success/10 border-success/20'
                  }`}
                >
                  <p className={`text-sm font-semibold mb-1 ${result.status === 'REJECTED' ? 'text-danger' : 'text-success'}`}>
                    {result.status === 'REJECTED' ? 'Rejection Reason' : 'Resolution Note'}
                  </p>
                  <p className="text-sm text-gray-300">{result.resolutionNote}</p>
                  {result.resolutionImage && (
                    <img
                      src={getAssetUrl(result.resolutionImage)}
                      alt="Resolution Proof"
                      className="mt-4 rounded-lg max-h-48 object-cover border border-white/10"
                    />
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
