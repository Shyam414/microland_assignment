// M1 – logged-in user for the whole app.
// Keeps the JWT in localStorage and verifies it with GET /api/auth/me on boot.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../../../core/api/axios.js';

const AuthContext = createContext(null);

export const homeFor = (user) => (user?.role === 'organiser' ? '/organiser' : '/events');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY)) {
      api.get('/auth/me')
        .then((res) => setUser(res.data.user))
        .catch(() => logout())
        .finally(() => setBooting(false));
    }
    // axios.js fires this on any 401
    window.addEventListener('festflow:logout', logout);
    return () => window.removeEventListener('festflow:logout', logout);
  }, [logout]);

  const saveSession = ({ token, user: u }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  };

  const login = async (email, password) => saveSession((await api.post('/auth/login', { email, password })).data);
  const register = async (name, email, password) => saveSession((await api.post('/auth/register', { name, email, password })).data);

  return <AuthContext.Provider value={{ user, booting, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
