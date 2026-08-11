import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'yashbiz_token';
const USER_KEY = 'yashbiz_user';

const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        const authenticatedUser = data.data.user;
        localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
        setUser(authenticatedUser);
      } catch {
        clearSession();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, []);

  const authenticate = ({ token, data }) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  };

const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // The client must still clear a local session if the API is unavailable.
    } finally {
      clearSession();
      setUser(null);
    }
  };

  // Update the locally cached user (e.g. after a profile/avatar/theme change).
  const updateUser = (updatedUser) => {
    const next = updatedUser || user;
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
  };

  const value = useMemo(() => ({ user, loading, isAuthenticated: Boolean(user), authenticate, logout, updateUser }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider.');
  return context;
}
