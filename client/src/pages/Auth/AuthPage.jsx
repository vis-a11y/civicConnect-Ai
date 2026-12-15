import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getMunicipalities } from '../../api/municipalities';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Activity, ShieldCheck, Mail, Lock, User, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const mode = searchParams.get('mode') || 'login';
  const isLogin = mode === 'login';

  const { login, register, user } = useAuth();
  const [municipalities, setMunicipalities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Citizen');
  const [municipality, setMunicipality] = useState('');
  const [email, setEmail] = useState('admin@civicconnect.ai');
  const [password, setPassword] = useState('password123');

  useEffect(() => {
    getMunicipalities().then(setMunicipalities).catch(() => {});
  }, []);

  useEffect(() => {
    setError('');
    if (isLogin) {
      setEmail('admin@civicconnect.ai');
      setPassword('password123');
    } else {
      setName('');
      setPhone('');
      setRole('Citizen');
      setMunicipality('');
      setEmail('');
      setPassword('');
    }
  }, [isLogin]);

  useEffect(() => {
    if (user) {
      const userRole = user.role.toLowerCase();
      if (userRole === 'admin') navigate('/admin/dashboard');
      else if (userRole === 'citizen') navigate('/citizen/portal');
      else navigate('/department/workspace');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required');
      return;
    }
    if (!isLogin && !name.trim()) {
      setError('Full name is required');
      return;
    }
    if (!isLogin && password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      if (isLogin) {
        await login({ email: email.trim(), password });
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          role,
          municipality: municipality || null,
        });
      }
    } catch (err) {
      const msg = err.response?.data?.message || (isLogin ? 'Login failed' : 'Registration failed');
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const quickFill = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="hidden md:flex flex-col pr-8">
          <div className="flex items-center gap-3 mb-8">
            <Activity className="h-10 w-10 text-primary" />
            <span className="text-4xl font-bold text-white tracking-tight">
              CivicConnect <span className="text-primary">AI</span>
            </span>
          </div>
          <h2 className="text-2xl text-gray-300 mb-6 leading-relaxed">
            Welcome to the <br />
            <span className="text-white font-semibold">Smart Municipal Framework</span>
          </h2>
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-gray-400">
              <ShieldCheck className="h-5 w-5 text-ai" />
              <span>Multi-tenant security and role-based routing.</span>
            </div>
            <div className="flex items-center gap-3 text-gray-400">
              <Activity className="h-5 w-5 text-primary" />
              <span>Real-time AI categorization and issue tracking.</span>
            </div>
          </div>
        </div>

        <Card className="p-8 bg-surface/80 border-white/10">
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-white">{isLogin ? 'Sign In' : 'Create Account'}</h3>
            <p className="text-sm text-gray-400 mt-1">
              {isLogin ? 'Enter your credentials to continue' : 'Register for a new civic profile'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="pl-10"
                    required
                  />
                </div>

                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (Optional)"
                    className="pl-10"
                  />
                </div>

                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="flex h-12 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="Citizen" className="bg-surface text-white">Citizen</option>
                  <option value="Police" className="bg-surface text-white">Police Department</option>
                  <option value="Hospital" className="bg-surface text-white">Hospital</option>
                  <option value="NGO" className="bg-surface text-white">NGO</option>
                  <option value="Municipal" className="bg-surface text-white">Municipal Corporation</option>
                  <option value="Admin" className="bg-surface text-white">System Admin</option>
                </select>

                {role !== 'Admin' && (
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="flex h-12 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="" className="bg-surface text-gray-400">
                      Select Municipal Corporation (Optional)
                    </option>
                    {municipalities.map((m) => (
                      <option key={m._id} value={m._id} className="bg-surface text-white">
                        {m.name}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}

            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="pl-10"
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-5 w-5 text-gray-500" />
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="pl-10"
                required
              />
            </div>

            {isLogin && (
              <div className="pt-1 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => quickFill('admin@civicconnect.ai')}>Admin</Button>
                <Button size="sm" variant="outline" onClick={() => quickFill('citizen@example.com')}>Citizen</Button>
                <Button size="sm" variant="outline" onClick={() => quickFill('police@department.gov')}>Police</Button>
                <Button size="sm" variant="outline" onClick={() => quickFill('municipal@department.gov')}>Municipal</Button>
                <Button size="sm" variant="outline" onClick={() => quickFill('hospital@department.gov')}>Hospital</Button>
                <Button size="sm" variant="outline" onClick={() => quickFill('ngo@department.gov')}>NGO</Button>
              </div>
            )}

            <Button type="submit" className="w-full" isLoading={isLoading}>
              {isLogin ? 'Login' : 'Register'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-400">
            {isLogin ? "Don't have an account? " : 'Already registered? '}
            <button
              type="button"
              onClick={() => setSearchParams({ mode: isLogin ? 'register' : 'login' })}
              className="text-primary hover:underline"
            >
              {isLogin ? 'Register here' : 'Login instead'}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
