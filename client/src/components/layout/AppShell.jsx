import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';
import ToastHost from '../ui/Toast';

export default function AppShell({ children }) {
  const { user, logout, updateUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('yashbiz_theme') === 'dark');

  // Apply the persisted theme on mount and whenever dark changes.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('yashbiz_theme', dark ? 'dark' : 'light');
  }, [dark]);

// Sync the theme from the user's saved preference after they log in.
  useEffect(() => {
    if (!user) return;
    const savedTheme = user.themePreference || localStorage.getItem('yashbiz_theme');
    if (savedTheme) setDark(savedTheme === 'dark');
  }, [user?.id]);

  // Listen for theme changes from the Settings appearance tab.
  useEffect(() => {
    const onThemeEvent = (e) => {
      setDark(e.detail === 'dark');
    };
    window.addEventListener('yashbiz-theme', onThemeEvent);
    return () => window.removeEventListener('yashbiz-theme', onThemeEvent);
  }, []);

  const toggleDark = async () => {
    const next = !dark;
    setDark(next);
    // Persist to backend so the choice survives on other devices.
    try {
      if (user) {
        const { data } = await api.put('/account/theme', { theme: next ? 'dark' : 'light' });
        updateUser({ ...user, themePreference: data?.data?.theme || (next ? 'dark' : 'light') });
      }
    } catch {
      // Keep local preference even if persistence fails.
    }
  };

  return <div className="min-h-screen bg-slate-50 text-slate-800 transition-colors dark:bg-slate-950 dark:text-slate-100">
    <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    <main className="min-h-screen lg:ml-72"><TopNavbar user={user} dark={dark} onToggleDark={toggleDark} onOpenSidebar={() => setSidebarOpen(true)} onLogout={logout} /><div className="mx-auto max-w-[1600px] p-4 sm:p-7">{children}</div></main><ToastHost />
  </div>;
}
