import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import apiClient, {
  AUTH_EXPIRED_EVENT,
  AUTH_TOKEN_KEY,
} from '../services/apiClient';

const AuthContext = createContext(null);

function getSessionToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getSessionToken);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getSessionToken()));
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const storeSession = useCallback((data) => {
    if (
      typeof data?.token !== 'string' ||
      typeof data.user?.id !== 'string' ||
      typeof data.user?.email !== 'string'
    ) {
      throw new Error('The server returned an invalid authentication response.');
    }

    try {
      window.localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    } catch {
      throw new Error(
        'This browser could not save your session. Enable local storage and try again.',
      );
    }

    setToken(data.token);
    setUser(data.user);
    setAuthError('');
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { data } = await apiClient.post('/auth/login', { email, password });
      storeSession(data);
      return data.user;
    },
    [storeSession],
  );

  const signup = useCallback(async (credentials) => {
    const { data } = await apiClient.post('/auth/register', credentials);
    storeSession(data);
    return data.user;
  }, [storeSession]);

  const logout = useCallback(() => {
    clearSession();
    setAuthError('');
  }, [clearSession]);

  const updateUser = useCallback(async (updates) => {
    const { data } = await apiClient.put('/auth/me', updates);
    if (data?.success !== true || typeof data.user?.id !== 'string') {
      throw new Error('The server returned an invalid profile response.');
    }
    setUser(data.user);
    setAuthError('');
    return data.user;
  }, []);

  useEffect(() => {
    let active = true;

    function handleExpiredSession() {
      clearSession();
      setAuthError('Your session expired. Please sign in again.');
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession);

    const storedToken = getSessionToken();
    if (!storedToken) {
      return () => {
        active = false;
        window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession);
      };
    }

    apiClient
      .get('/auth/me')
      .then(({ data }) => {
        if (data?.success !== true || typeof data.user?.id !== 'string') {
          throw new Error('The server returned an invalid profile response.');
        }
        if (active) {
          setUser(data.user);
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }
        clearSession();
        setAuthError(
          error.response?.status === 401
            ? 'Your session expired. Please sign in again.'
            : 'Unable to restore your session. Please sign in again.',
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession);
    };
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      authError,
      login,
      signup,
      logout,
      updateUser,
    }),
    [user, token, isLoading, authError, login, signup, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
