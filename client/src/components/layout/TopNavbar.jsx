import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Settings, Sun, User, Key } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { toast } from '../ui/Toast';

export default function TopNavbar({ user, dark, onToggleDark, onOpenSidebar, onLogout }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  const navigate = useNavigate();
  
  const initial = user?.name?.charAt(0)?.toUpperCase() || 'Y';
  const displayName = user?.name || 'YashBiz Admin';

  const signOut = async () => {
    await onLogout();
    navigate('/login');
  };

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data?.data?.notifications || []);
      setUnreadCount(data?.data?.unreadCount || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await loadNotifications();
    } catch (err) {
      toast('Failed to mark notification as read', 'error');
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      await loadNotifications();
      toast('All notifications marked as read');
    } catch (err) {
      toast('Failed to mark all as read', 'error');
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationsClick = () => {
    setNotificationsOpen(!notificationsOpen);
    if (!notificationsOpen) {
      loadNotifications();
    }
  };

  return <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7 dark:border-slate-800 dark:bg-slate-900/95">
    <div className="flex items-center gap-4">
      <button onClick={onOpenSidebar} className="rounded-lg p-2 text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400 lg:hidden" aria-label="Open menu"><Menu size={22} /></button>
      <div className="hidden md:block"><p className="text-xs font-medium text-slate-400 dark:text-slate-500">Monday, 3 August 2026</p><p className="text-sm font-bold text-slate-800 dark:text-slate-100">Business overview</p></div>
      <label className="hidden lg:flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-slate-400 dark:bg-slate-800 dark:text-slate-500"><Search size={17} /><input className="w-44 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500" placeholder="Search CRM..." /></label>
    </div>
    <div className="flex items-center gap-2">
      <button onClick={onToggleDark} className="rounded-xl p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400" aria-label="Toggle color mode">{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
      
      <div ref={notificationsRef} className="relative">
        <button onClick={handleNotificationsClick} onKeyDown={(e) => e.key === 'Enter' && handleNotificationsClick()} className="relative cursor-pointer rounded-xl p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400" aria-label="Notifications" tabIndex={0}>
          <Bell size={19} />
          {unreadCount > 0 && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-2 border-white bg-blue-600 dark:border-slate-900" />}
        </button>
        
        {notificationsOpen && (
          <div className="absolute right-0 top-14 z-50 w-80 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Notifications</h3>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="cursor-pointer text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                  Mark all read
                </button>
              )}
            </div>
            {loading ? (
              <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">Loading...</p>
            ) : notifications.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">No notifications available.</p>
            ) : (
              <div className="space-y-2">
                {notifications.map((notification) => (
                  <button
                    key={notification._id}
                    onClick={() => !notification.readAt && markAsRead(notification._id)}
                    className={`cursor-pointer w-full rounded-lg p-3 text-left transition hover:bg-blue-50 dark:hover:bg-slate-800 ${
                      !notification.readAt ? 'bg-blue-50/50 dark:bg-slate-800/50' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 h-2 w-2 rounded-full ${!notification.readAt ? 'bg-blue-600' : 'bg-slate-300'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{notification.title || 'Notification'}</p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{notification.message || ''}</p>
                        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                          {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      <div ref={profileRef} className="relative ml-1 border-l border-slate-200 pl-3 dark:border-slate-700">
        <button onClick={() => setProfileOpen((value) => !value)} onKeyDown={(e) => e.key === 'Enter' && setProfileOpen((value) => !value)} className="flex cursor-pointer items-center gap-2 rounded-xl p-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800" aria-label="User menu" tabIndex={0}>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-700 text-sm font-bold text-white">{initial}</span>
          <span className="hidden sm:block">
            <span className="block max-w-28 truncate text-sm font-bold text-slate-800 dark:text-slate-100">{displayName}</span>
            <span className="block text-xs capitalize text-slate-400 dark:text-slate-500">{user?.role || 'Administrator'}</span>
          </span>
          <ChevronDown size={16} className="hidden text-slate-400 sm:block dark:text-slate-500" />
        </button>
        
        {profileOpen && (
          <div className="absolute right-0 top-14 z-50 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <button onClick={() => { navigate('/profile'); setProfileOpen(false); }} className="flex cursor-pointer w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">
              <User size={16} />
              My Profile
            </button>
            <button onClick={() => { navigate('/settings'); setProfileOpen(false); }} className="flex cursor-pointer w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">
              <Settings size={16} />
              Settings
            </button>
            <button onClick={() => { navigate('/settings?tab=password'); setProfileOpen(false); }} className="flex cursor-pointer w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">
              <Key size={16} />
              Change Password
            </button>
            <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
            <button onClick={signOut} className="flex cursor-pointer w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/20">
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  </header>;
}
