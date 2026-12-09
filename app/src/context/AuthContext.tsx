import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearStoredToken,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '@/api/client';
import { authService, LoginPayload, RegisterPayload } from '@/api/services/authService';
import { User, UserRole } from '@/types/models';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  loginWithGoogle: (email: string, fullName?: string) => Promise<User>;
  loginWithPhone: (phone: string, code: string, fullName?: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: User) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const handleForceLogout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleForceLogout);
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [handleForceLogout]);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const savedToken = await getStoredToken();
        if (!savedToken) {
          return;
        }
        const res = await authService.me();
        if (active && res.success && res.data?.user) {
          setToken(savedToken);
          setUser(res.data.user);
        } else {
          await clearStoredToken();
        }
      } catch {
        await clearStoredToken();
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const res = await authService.login(payload);
    if (!res.success || !res.data) {
      throw new Error(res.message || 'Login failed');
    }
    await setStoredToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const loginWithGoogle = useCallback(async (email: string, fullName?: string): Promise<User> => {
    const res = await authService.googleLogin({ email, full_name: fullName });
    if (!res.success || !res.data) {
      throw new Error(res.message || 'Google sign-in failed');
    }
    await setStoredToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const loginWithPhone = useCallback(
    async (phone: string, code: string, fullName?: string): Promise<User> => {
      const res = await authService.verifyPhoneOtp({ phone, code, full_name: fullName });
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Phone sign-in failed');
      }
      await setStoredToken(res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    },
    []
  );

  const register = useCallback(async (payload: RegisterPayload): Promise<void> => {
    const res = await authService.register(payload);
    if (!res.success) {
      throw new Error(res.message || 'Registration failed');
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      await clearStoredToken();
      setToken(null);
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await authService.me();
    if (res.success && res.data?.user) {
      setUser(res.data.user);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role ?? null,
        loading,
        login,
        loginWithGoogle,
        loginWithPhone,
        register,
        logout,
        updateUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
