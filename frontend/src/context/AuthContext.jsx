import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function getDefaultRouteForUser(user) {
  if (!user) return '/login';
  if (user.role === 'ADMIN') return '/admin';
  if (user.role === 'CITIZEN') return '/citizen';
  if (user.role === 'MUNICIPAL_STAFF') {
    if (user.staff_designation === 'DEPARTMENT_HEAD') return '/department';
    if (user.staff_designation === 'STAFF_MEMBER') return '/staff';
    return '/pending-designation';
  }
  return '/login';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshUnreadCount = useCallback(async () => {
    const token = localStorage.getItem('civictrack_token');
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadCount(res.data?.unread_count ?? 0);
    } catch {
      // Ignore transient error
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('civictrack_token');
    if (!token) {
      setUser(null);
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      await refreshUnreadCount();
    } catch {
      localStorage.removeItem('civictrack_token');
      setUser(null);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const token = res.data.access_token;
    localStorage.setItem('civictrack_token', token);
    const me = await api.get('/auth/me');
    setUser(me.data);
    await refreshUnreadCount();
    return me.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data;
  };

  const verifyRegistrationOtp = async (email, otp) => {
    const res = await api.post('/auth/verify-registration-otp', { email, otp });
    return res.data;
  };

  const resendRegistrationOtp = async (email) => {
    const res = await api.post('/auth/resend-otp', { email });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('civictrack_token');
    setUser(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        refreshUnreadCount,
        reloadUser: loadUser,
        login,
        register,
        verifyRegistrationOtp,
        resendRegistrationOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
