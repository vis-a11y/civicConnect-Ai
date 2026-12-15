import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getNotifications, markAsRead } from '../../api/notifications';
import { Bell, LogOut, User, Activity, Check, Menu, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const load = async () => {
      try {
        const data = await getNotifications();
        if (!cancelled && Array.isArray(data)) {
          setNotifications(data);
        }
      } catch {
        // ignore background poll errors
      }
    };

    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('notifications-updated', load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('notifications-updated', load);
    };
  }, [user]);

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true, status: 'Read' } : n))
      );
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const unreadCount = notifications.filter((n) => !n.read && n.status !== 'Read').length;
  const role = user?.role?.toLowerCase();
  const profilePath = role === 'citizen' ? '/citizen/profile' : '/profile';

  const navLinks =
    role === 'citizen'
      ? [
          { to: '/citizen/portal', label: 'Report Issue' },
          { to: '/citizen/grievances', label: 'My Grievances' },
          { to: '/track', label: 'Track ID' },
        ]
      : role === 'admin'
        ? [
            { to: '/admin/dashboard', label: 'Command Center' },
            { to: '/department/workspace', label: 'Workspace' },
            { to: '/track', label: 'Track ID' },
          ]
        : [
            { to: '/department/workspace', label: 'Workspace' },
            { to: '/track', label: 'Track ID' },
          ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 text-primary">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              CivicConnect <span className="text-primary">AI</span>
            </span>
          </Link>

          {user && (
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === link.to
                      ? 'bg-primary/20 text-primaryFocus border border-primary/30'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-label="Notifications"
                  className="relative p-2 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {isDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                    <div className="absolute right-0 mt-2 w-80 bg-surface border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
                      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                        <h3 className="font-semibold text-white">Notifications</h3>
                        <Badge variant="primary">{unreadCount} New</Badge>
                      </div>
                      <div className="max-h-[300px] overflow-y-auto">
                        {notifications.slice(0, 5).map((notif) => {
                          const unread = !notif.read && notif.status !== 'Read';
                          return (
                            <div
                              key={notif._id}
                              className={`p-4 border-b border-white/5 flex gap-3 ${unread ? 'bg-primary/5' : ''}`}
                            >
                              <div className="flex-1 min-w-0">
                                {notif.title && (
                                  <p className="text-xs font-semibold text-primaryFocus mb-0.5 truncate">
                                    {notif.title}
                                  </p>
                                )}
                                <p className={`text-sm ${unread ? 'text-white' : 'text-gray-400'}`}>
                                  {notif.message}
                                </p>
                              </div>
                              {unread && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(notif._id)}
                                  className="text-primary hover:text-primaryFocus mt-1 shrink-0"
                                  title="Mark read"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                        {notifications.length === 0 && (
                          <div className="p-4 text-center text-sm text-gray-500">No notifications yet</div>
                        )}
                      </div>
                      <div className="p-2 border-t border-white/10 bg-black/20">
                        <Link
                          to="/notifications"
                          onClick={() => setIsDropdownOpen(false)}
                          className="block w-full text-center text-sm text-primary hover:text-primaryFocus py-2"
                        >
                          View All Activity
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 pl-3 border-l border-white/10">
                <Link
                  to={profilePath}
                  className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-white/5 transition-colors"
                  title="Profile & Settings"
                >
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-medium text-white">{user.name}</span>
                    <span className="text-xs text-primary capitalize">{user.role}</span>
                  </div>
                  <div className="h-9 w-9 rounded-full bg-surface border border-white/20 flex items-center justify-center">
                    <User className="h-5 w-5 text-gray-400" />
                  </div>
                </Link>

                <Button variant="ghost" size="sm" onClick={handleLogout} className="px-2" title="Log out">
                  <LogOut className="h-4 w-4" />
                </Button>

                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="md:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5"
                  aria-label="Toggle Menu"
                >
                  {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Link to="/auth?mode=login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/auth?mode=register">
                <Button variant="primary">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {user && isMobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-surface px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                location.pathname === link.to
                  ? 'bg-primary/20 text-primaryFocus'
                  : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to={profilePath}
            onClick={() => setIsMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/5"
          >
            Profile &amp; Settings
          </Link>
        </div>
      )}
    </nav>
  );
}
