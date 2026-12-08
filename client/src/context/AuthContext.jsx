import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient, { setUnauthorizedHandler } from '../api/axiosClient';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const socketCleanupsRef = useRef(new Set());

  const runSocketCleanups = useCallback(() => {
    socketCleanupsRef.current.forEach((cleanupFn) => {
      try {
        if (typeof cleanupFn === 'function') {
          cleanupFn();
        }
      } catch {
        // Ignore cleanup errors during logout
      }
    });
    socketCleanupsRef.current.clear();
  }, []);

  const registerSocketCleanup = useCallback((cleanupFn) => {
    if (typeof cleanupFn !== 'function') {
      return () => {};
    }
    socketCleanupsRef.current.add(cleanupFn);
    return () => {
      socketCleanupsRef.current.delete(cleanupFn);
    };
  }, []);

  const logout = useCallback(
    ({ redirect = false } = {}) => {
      runSocketCleanups();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      if (redirect && window.location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
    },
    [navigate, runSocketCleanups]
  );

  const refreshMe = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      setUser(null);
      setToken(null);
      return null;
    }

    const res = await axiosClient.get('/auth/me');
    const currentUser = res.data?.data || null;
    if (currentUser) {
      localStorage.setItem('user', JSON.stringify(currentUser));
      setUser(currentUser);
      setToken(currentToken);
    } else {
      logout();
    }
    return currentUser;
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await axiosClient.post('/auth/login', {
      email: typeof email === 'string' ? email.trim() : email,
      password
    });

    const { token: newToken, user: loggedInUser } = res.data?.data || {};
    if (!newToken || !loggedInUser) {
      throw new Error('Phản hồi đăng nhập không hợp lệ');
    }

    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(({ redirect = true } = {}) => {
      logout({ redirect });
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        await refreshMe();
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      active = false;
    };
  }, [logout, refreshMe]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        refreshMe,
        registerSocketCleanup
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}

export default AuthContext;
