import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../services/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => auth.getSession());

  useEffect(() => auth.subscribe(setSession), []);

  const value = useMemo(() => ({ user: session?.user ?? null, signOut: auth.signOut }), [session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
