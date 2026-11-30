import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types/index.ts';
import { activeFirebaseProjectId, signInWithGooglePopup, signOutGoogle } from '../lib/googleAuth.ts';
import { safeParseJson } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'otp' | 'forgot_password';
  pendingVerificationEmail: string;
  openAuthModal: (mode?: 'login' | 'register' | 'otp' | 'forgot_password', email?: string) => void;
  closeAuthModal: () => void;
  login: (email: string, pass: string) => Promise<{ success: boolean; unverified?: boolean; email?: string; error?: string; code?: string }>;
  loginWithGoogle: (role?: UserRole) => Promise<{ success: boolean; error?: string }>;
  register: (data: { name: string; email: string; password: string; role: UserRole; phone?: string; country?: string }) => Promise<{ success: boolean; error?: string }>;
  verifyOTP: (code: string, purpose?: 'verification' | 'password_reset') => Promise<{ success: boolean; error?: string }>;
  resendOTP: (purpose?: 'verification' | 'password_reset') => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'otp' | 'forgot_password'>('login');
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string>('');

  useEffect(() => {
    // Check saved session
    const savedUser = localStorage.getItem('kindred_user');
    const savedToken = localStorage.getItem('kindred_token');
    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
        fetch(apiUrl('/api/auth/session'), {
          headers: { Authorization: `Bearer ${savedToken}` }
        })
          .then(res => safeParseJson<any>(res))
          .then(data => {
            if (data.success && data.user) {
              setUser(data.user);
              localStorage.setItem('kindred_user', JSON.stringify(data.user));
            }
          })
          .catch(() => {});
      } catch (e) {
        localStorage.removeItem('kindred_user');
        localStorage.removeItem('kindred_token');
      }
    } else {
      // Default to demo customer Claire Kensington for initial smooth explore
      fetch(apiUrl('/api/auth/switch-demo-user'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'customer' })
      })
      .then(res => safeParseJson<any>(res))
      .then(data => {
        if (data.success) {
          setUser(data.user);
          setToken(data.token);
          localStorage.setItem('kindred_user', JSON.stringify(data.user));
          localStorage.setItem('kindred_token', data.token);
        }
      })
      .catch(err => console.error('Demo auto-session error:', err));
    }
    setIsLoading(false);
  }, []);

  const openAuthModal = (mode: 'login' | 'register' | 'otp' | 'forgot_password' = 'login', email = '') => {
    setAuthModalMode(mode);
    if (email) setPendingVerificationEmail(email);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = async (email: string, pass: string) => {
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });
      const data = await safeParseJson<any>(res);

      if (!res.ok) {
        if (data.unverified) {
          setPendingVerificationEmail(email);
          setAuthModalMode('otp');
          setIsAuthModalOpen(true);
          return { success: false, unverified: true, email, error: data.error };
        }
        return { success: false, error: data.error || 'Login failed.', code: data.code };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('kindred_user', JSON.stringify(data.user));
      localStorage.setItem('kindred_token', data.token);
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error.' };
    }
  };

  const loginWithGoogle = async (role: UserRole = 'customer') => {
    try {
      const googleResult = await signInWithGooglePopup();
      const res = await fetch(apiUrl('/api/auth/google'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: googleResult.idToken, role })
      });
      const data = await safeParseJson<any>(res);

      if (!res.ok) {
        return { success: false, error: data.error || 'Google sign-in failed.' };
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('kindred_user', JSON.stringify(data.user));
      localStorage.setItem('kindred_token', data.token);
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Google sign-in popup was closed before finishing.' };
      }
      if (err?.code === 'auth/popup-blocked') {
        return { success: false, error: 'Popup blocked by browser. Please allow popups for this site and try again.' };
      }
      if (err?.code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        return {
          success: false,
          error: `Google Sign-In requires "${host}" to be added under Firebase Console (${activeFirebaseProjectId}) → Authentication → Settings → Authorized domains. You can also sign in with email & password right away.`
        };
      }
      if (err?.code === 'auth/network-request-failed') {
        return { success: false, error: 'Network error connecting to Google Sign-In. Please check your connection and try again.' };
      }
      return { success: false, error: err?.message || 'Google sign-in failed.' };
    }
  };

  const register = async (data: { name: string; email: string; password: string; role: UserRole; phone?: string; country?: string }) => {
    try {
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resData = await safeParseJson<any>(res);

      if (!res.ok) {
        return { success: false, error: resData.error || 'Registration failed.' };
      }

      if (resData.user && resData.token) {
        setUser(resData.user);
        setToken(resData.token);
        localStorage.setItem('kindred_user', JSON.stringify(resData.user));
        localStorage.setItem('kindred_token', resData.token);
        setIsAuthModalOpen(false);
        return { success: true };
      }

      setPendingVerificationEmail(data.email);
      setAuthModalMode('otp');
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error.' };
    }
  };

  const verifyOTP = async (code: string, purpose: 'verification' | 'password_reset' = 'verification') => {
    try {
      const res = await fetch(apiUrl('/api/auth/verify-otp'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: pendingVerificationEmail, code, purpose })
      });
      const data = await safeParseJson<any>(res);

      if (!res.ok) {
        return { success: false, error: data.error || 'Verification failed.' };
      }

      if (data.user && data.token) {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem('kindred_user', JSON.stringify(data.user));
        localStorage.setItem('kindred_token', data.token);
      }
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Verification error.' };
    }
  };

  const resendOTP = async (purpose: 'verification' | 'password_reset' = 'verification') => {
    try {
      const res = await fetch(apiUrl('/api/auth/resend-otp'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: pendingVerificationEmail, purpose })
      });
      const data = await safeParseJson<any>(res);
      if (!res.ok) {
        return { success: false, error: data.error || 'Could not resend code.' };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('kindred_user');
    localStorage.removeItem('kindred_token');
    signOutGoogle().catch(() => {});
  };

  const switchDemoRole = async (role: UserRole) => {
    if (role === 'admin') return;
    setIsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/switch-demo-user'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem('kindred_user', JSON.stringify(data.user));
        localStorage.setItem('kindred_token', data.token);
      }
    } catch (err) {
      console.error('Switch role failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteAccount = async () => {
    if (!user) return;
    try {
      await fetch(apiUrl('/api/auth/delete-account'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      logout();
    } catch (err) {
      console.error('Delete account error:', err);
    }
  };

  const refreshUser = async () => {
    if (!user || !token) return;
    try {
      const res = await fetch(apiUrl('/api/auth/session'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await safeParseJson<any>(res);
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('kindred_user', JSON.stringify(data.user));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthModalOpen,
        authModalMode,
        pendingVerificationEmail,
        openAuthModal,
        closeAuthModal,
        login,
        loginWithGoogle,
        register,
        verifyOTP,
        resendOTP,
        logout,
        switchDemoRole,
        deleteAccount,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
