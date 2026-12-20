import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getErrorMessage } from '../lib/api.ts';
import type { StaffMember, StaffRole } from '../types.ts';

interface AuthMeResponse {
  user: StaffMember | null;
  ownerClaimed: boolean;
}

interface AuthContextValue {
  user: StaffMember | null;
  authReady: boolean;
  ownerClaimed: boolean;
  staffProfile: StaffMember | null;
  role: StaffRole | null;
  isAuthorized: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  setupOwner: (name: string, email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StaffMember | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [ownerClaimed, setOwnerClaimed] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await apiFetch<AuthMeResponse>('/api/auth/me');
      setUser(data.user && data.user.isActive ? data.user : null);
      setOwnerClaimed(Boolean(data.ownerClaimed));
    } catch {
      setUser(null);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const data = await apiFetch<AuthMeResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      setUser(data.user);
      setOwnerClaimed(true);
      return Boolean(data.user);
    } catch (err) {
      setAuthError(getErrorMessage(err, 'Email atau password tidak sesuai.'));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const setupOwner = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      if (password.length < 8) {
        setAuthError('Password Owner minimal 8 karakter.');
        return false;
      }
      setAuthLoading(true);
      try {
        const data = await apiFetch<AuthMeResponse>('/api/auth/setup', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        setUser(data.user);
        setOwnerClaimed(true);
        return Boolean(data.user);
      } catch (err) {
        setAuthError(getErrorMessage(err, 'Gagal membuat akun Owner.'));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [],
  );

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session state even if network request fails.
    } finally {
      setUser(null);
    }
  }, []);

  const role = user?.isActive ? user.role : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        ownerClaimed,
        staffProfile: user,
        role,
        isAuthorized: Boolean(user && user.isActive),
        authLoading,
        authError,
        clearAuthError,
        signIn,
        setupOwner,
        signOut: handleSignOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
