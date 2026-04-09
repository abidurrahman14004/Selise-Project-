import React, { createContext, useContext, useState, useEffect } from 'react';
import { clearActiveWorkspace, syncWorkspaceForRole } from '../lib/authRouting';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize user on mount if token exists
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('lms_token');
      if (token) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (data.success) {
            syncWorkspaceForRole(data.data.role);
            setUser(data.data);
          } else {
            localStorage.removeItem('lms_token');
          }
        } catch (err) {
          console.error('Failed to init auth:', err);
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password, role) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('lms_token', data.data.token);
        syncWorkspaceForRole(data.data.user.role);
        setUser(data.data.user);
        setLoading(false);
        return { success: true, user: data.data.user };
      } else {
        setLoading(false);
        return { success: false, error: data.error || data.message || 'Invalid email or password.' };
      }
    } catch (err) {
      setLoading(false);
      return { success: false, error: 'Network error. Please try again later.' };
    }
  };

  const loginWithGoogle = async (googleData) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googleData)
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('lms_token', data.data.token);
        syncWorkspaceForRole(data.data.user.role);
        setUser(data.data.user);
        setLoading(false);
        return { success: true, user: data.data.user };
      } else {
        setLoading(false);
        return { success: false, error: data.error || data.message || 'Google Auth failed.' };
      }
    } catch (err) {
      setLoading(false);
      return { success: false, error: 'Network error. Please try again later.' };
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('lms_token', data.data.token);
        syncWorkspaceForRole(data.data.user.role);
        setUser(data.data.user);
        setLoading(false);
        return { success: true, user: data.data.user };
      } else {
        setLoading(false);
        return { success: false, error: data.message || 'Registration failed.' };
      }
    } catch (err) {
      setLoading(false);
      return { success: false, error: 'Network error. Please try again later.' };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('lms_token');
    clearActiveWorkspace();
  };

  const updateUser = (updates) => {
    setUser(prev => prev ? { ...prev, ...updates } : null);
  };

  const saveProfile = async (updates) => {
    if (!user?.id) {
      return { success: false, error: 'You must be signed in to update your profile.' };
    }

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        return { success: false, error: data.message || 'Could not update profile.' };
      }

      updateUser(data.data);
      return { success: true, user: data.data };
    } catch (error) {
      return { success: false, error: 'Network error. Please try again later.' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithGoogle, register, logout, updateUser, saveProfile, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
