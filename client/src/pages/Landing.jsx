import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { getPublicMetrics } from '../api/dashboard';
import { Activity, ShieldCheck, Zap, BarChart3, Globe, ArrowRight } from 'lucide-react';

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const [liveStats, setLiveStats] = useState({
    totalGrievances: 0,
    processingSpeedAvg: 'N/A',
    activeMunicipalities: 0,
  });

  useEffect(() => {
    let cancelled = false;
    getPublicMetrics()
      .then((data) => {
        if (!cancelled && data) {
          setLiveStats({
            totalGrievances: data.totalGrievances ?? 0,
            processingSpeedAvg: data.processingSpeedAvg || 'N/A',
            activeMunicipalities: data.activeMunicipalities ?? 0,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const role = user?.role?.toLowerCase();
  const homeRoute =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'citizen'
        ? '/citizen/portal'
        : '/department/workspace';

  const stats = [
    { label: 'Grievances Tracked', value: String(liveStats.totalGrievances), icon: Globe, color: 'text-ai' },
    { label: 'Avg Resolution Time', value: liveStats.processingSpeedAvg, icon: BarChart3, color: 'text-primary' },
    { label: 'Active Municipalities', value: String(liveStats.activeMunicipalities), icon: Zap, color: 'text-success' },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[20%] left-[10%] w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute bottom-[10%] right-[10%] w-[400px] h-[400px] rounded-full bg-ai/10 blur-[120px]" />
      </div>

      <nav className="relative z-10 flex items-center justify-between p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          <span className="text-2xl font-bold text-white tracking-tight">
            CivicConnect <span className="text-primary">AI</span>
          </span>
        </div>
        <div className="flex gap-3">
          {isAuthenticated && user ? (
            <Link to={homeRoute}>
              <Button variant="primary" className="gap-2">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/auth?mode=login"><Button variant="ghost">Login</Button></Link>
              <Link to="/auth?mode=register"><Button variant="primary">Get Started</Button></Link>
            </>
          )}
        </div>
      </nav>

      <main className="flex-1 relative z-10 flex flex-col items-center justify-center px-4 pb-16 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-8">
            <span className="h-2 w-2 rounded-full bg-primary mr-2" />
            Municipal Grievance &amp; Automated Department Routing
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight leading-tight mb-6">
            The Future of <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-teal-300 to-ai">
              Municipal Routing
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Automatically categorize, prioritize, and route citizen grievances directly to the right municipal department.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={isAuthenticated ? homeRoute : '/auth?mode=register'}>
              <Button variant="primary" size="lg" className="w-full sm:w-auto min-w-[180px]">
                {isAuthenticated ? 'Go to Portal' : 'Report an Issue'}
                <Zap className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/track">
              <Button variant="ai" size="lg" className="w-full sm:w-auto min-w-[180px]">
                Track Complaint
                <Activity className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            {!isAuthenticated && (
              <Link to="/auth?mode=login">
                <Button variant="outline" size="lg" className="w-full sm:w-auto min-w-[180px]">
                  Official Login
                  <ShieldCheck className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 max-w-5xl w-full">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="glass-panel rounded-2xl p-6 text-left flex items-center gap-4 hover:-translate-y-1 transition-transform"
              >
                <div className={`p-4 rounded-xl bg-surface/80 border border-white/5 ${stat.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">{stat.label}</p>
                  <p className="text-3xl font-bold text-white mt-1">{stat.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
