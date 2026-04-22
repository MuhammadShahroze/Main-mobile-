import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

import { apiGet, apiPost, handleApiError, setAuthToken } from '@/lib/api';
import type { ApiResponse, StudentUser } from '@/types/api';

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: StudentUser | null;
  status: AuthStatus;
  token: string | null;
  login: (email: string, password: string) => Promise<string | null>;
  register: (payload: RegisterPayload) => Promise<string | null>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  nationality?: string;
  dateOfBirth?: string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'auth_token';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('idle');

  const applyToken = useCallback((value: string | null) => {
    setTokenState(value);
    setAuthToken(value);
  }, []);

  const loadTokenFromStorage = useCallback(async () => {
    setStatus('loading');
    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!storedToken) {
        applyToken(null);
        setUser(null);
        setStatus('unauthenticated');
        return;
      }
      applyToken(storedToken);
      const me = await apiGet<StudentUser>('/auth/me');
      if (me.success) {
        setUser(me.data);
        setStatus('authenticated');
      } else {
        applyToken(null);
        setUser(null);
        setStatus('unauthenticated');
      }
    } catch {
      applyToken(null);
      setUser(null);
      setStatus('unauthenticated');
    }
  }, [applyToken]);

  useEffect(() => {
    loadTokenFromStorage();
  }, [loadTokenFromStorage]);

  const login = useCallback(
    async (email: string, password: string) => {
      setStatus('loading');
      try {
        const response = await apiPost<unknown, { email: string; password: string }>('/auth/login', {
          email,
          password,
        });
        const result = response as {
          success: boolean;
          token?: string;
          user?: StudentUser;
          error?: string;
        };

        if (!result.success || !result.token || !result.user) {
          setStatus('unauthenticated');
          return result.error ?? 'Login failed';
        }

        const nextToken = result.token;
        applyToken(nextToken);
        await SecureStore.setItemAsync(TOKEN_KEY, nextToken);
        setUser(result.user);
        setStatus('authenticated');
        return null;
      } catch (error) {
        const message = handleApiError(error);
        setStatus('unauthenticated');
        return message;
      }
    },
    [applyToken],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      setStatus('loading');
      try {
        const response = await apiPost<unknown, RegisterPayload & { role: 'student' }>('/auth/register', {
          ...payload,
          role: 'student',
        });
        const result = response as {
          success: boolean;
          token?: string;
          user?: StudentUser;
          error?: string;
        };

        if (!result.success || !result.token || !result.user) {
          setStatus('unauthenticated');
          return result.error ?? 'Registration failed';
        }

        const nextToken = result.token;
        applyToken(nextToken);
        await SecureStore.setItemAsync(TOKEN_KEY, nextToken);
        setUser(result.user);
        setStatus('authenticated');
        return null;
      } catch (error) {
        const message = handleApiError(error);
        setStatus('unauthenticated');
        return message;
      }
    },
    [applyToken],
  );

  const logout = useCallback(async () => {
    applyToken(null);
    setUser(null);
    setStatus('unauthenticated');
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, [applyToken]);

  const refreshMe = useCallback(async () => {
    if (!token) {
      return;
    }
    try {
      const response: ApiResponse<StudentUser> = await apiGet<StudentUser>('/auth/me');
      if (response.success) {
        setUser(response.data);
        setStatus('authenticated');
      } else {
        await logout();
      }
    } catch {
      await logout();
    }
  }, [logout, token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        token,
        login,
        register,
        logout,
        refreshMe,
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
