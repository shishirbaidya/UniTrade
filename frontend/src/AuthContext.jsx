import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = async () => {
    if (!localStorage.getItem('token')) return setUser(null);
    try { setUser(await api('/auth/me')); }
    catch { localStorage.removeItem('token'); setUser(null); }
  };

  useEffect(() => { refresh().finally(() => setReady(true)); }, []);

  const accept = (r) => {
    localStorage.setItem('token', r.token);
    setUser(r.user);
  };
  const login = async (email, password) => {
    accept(await api('/auth/login', { method: 'POST', body: { email, password } }));
  };
  const loginWithGoogle = useCallback(async (credential) => {
    accept(await api('/auth/google', { method: 'POST', body: { credential } }));
  }, []);
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  return <Ctx.Provider value={{ user, ready, login, loginWithGoogle, logout, refresh }}>{children}</Ctx.Provider>;
}
