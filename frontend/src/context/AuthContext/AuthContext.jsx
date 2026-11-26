import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { api } from '../../services/api';

const AuthContext = createContext(null);

export const homeFor = (u) => (u.role === 'admin' || u.verificationStatus === 'approved' ? '/' : '/account');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let off = false;
    api('/auth/me')
      .then((d) => !off && setUser(d.user))
      .catch(() => !off && setUser(null))
      .finally(() => !off && setLoading(false));
    const expired = () => setUser(null);
    window.addEventListener('auth:expired', expired);
    return () => { off = true; window.removeEventListener('auth:expired', expired); };
  }, []);

  const canMessage = !!user && !user.mustChangePassword && (user.role === 'admin' || user.verificationStatus === 'approved');

  const refreshUnread = useCallback(async () => {
    try {
      // unread chats + unread notifications share one badge
      const [c, n] = await Promise.all([api('/conversations/unread-count'), api('/notifications/unread-count')]);
      setUnread(c.count + n.count);
    } catch { /* the badge is not critical */ }
  }, []);

  useEffect(() => {
    if (!canMessage) { setUnread(0); return; }
    refreshUnread();
    const t = setInterval(() => document.visibilityState === 'visible' && refreshUnread(), 60_000);
    window.addEventListener('focus', refreshUnread);
    return () => { clearInterval(t); window.removeEventListener('focus', refreshUnread); };
  }, [canMessage, refreshUnread]);

  const login = useCallback(async (identifier, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { identifier, password } });
    setUser(d.user);
    return d.user;
  }, []);

  const verifyEmail = useCallback(async (email, code) => {
    const d = await api('/auth/verify-email', { method: 'POST', body: { email, code } });
    setUser(d.user);
    return d.user;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword, confirmPassword) => {
    const d = await api('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword, confirmPassword } });
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } finally { setUser(null); }
  }, []);

  const logoutAll = useCallback(async () => {
    await api('/auth/logout-all', { method: 'POST' });
    setUser(null);
  }, []);

  const reload = useCallback(async () => {
    const d = await api('/auth/me');
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, unread, refreshUnread, canMessage, login, verifyEmail, changePassword, logout, logoutAll, reload }),
    [user, loading, unread, refreshUnread, canMessage, login, verifyEmail, changePassword, logout, logoutAll, reload]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);