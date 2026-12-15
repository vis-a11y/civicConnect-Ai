import { useState, useEffect } from 'react';
import * as authApi from '../api/auth';
import toast from 'react-hot-toast';
import { AuthContext } from './useAuth';

function readStoredUser() {
  try {
    const raw = localStorage.getItem('civicconnect_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('civicconnect_token'));

  const saveSession = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextUser && nextToken) {
      localStorage.setItem('civicconnect_user', JSON.stringify(nextUser));
      localStorage.setItem('civicconnect_token', nextToken);
    } else {
      localStorage.removeItem('civicconnect_user');
      localStorage.removeItem('civicconnect_token');
    }
  };

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    authApi
      .getProfile()
      .then((data) => {
        if (!cancelled && data?.user) {
          setUser(data.user);
          localStorage.setItem('civicconnect_user', JSON.stringify(data.user));
        }
      })
      .catch(() => {
        // 401/403 responses are handled by apiClient interceptors or next login
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const handleForceLogout = () => {
      setUser(null);
      setToken(null);
      toast.error('Session expired. Please log in again.');
    };
    window.addEventListener('auth-logout', handleForceLogout);
    return () => window.removeEventListener('auth-logout', handleForceLogout);
  }, []);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    saveSession(data.user, data.token);
    toast.success(`Welcome back, ${data.user.name}!`);
    return data;
  };

  const register = async (userData) => {
    const data = await authApi.register(userData);
    saveSession(data.user, data.token);
    toast.success('Registration successful!');
    return data;
  };

  const logout = () => {
    saveSession(null, null);
    toast.success('Successfully logged out.');
  };

  const updateUser = (updatedUser) => {
    saveSession(updatedUser, token);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
