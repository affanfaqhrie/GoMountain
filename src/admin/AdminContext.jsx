// Context sesi admin dashboard: cek /api/admin/me, login, logout.
// Beda dari AuthContext (akun pendaki di peramban) — ini sesi asli server via cookie.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { adminAuth, apiErrorMessage } from '../services/api.js';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let on = true;
    adminAuth
      .me()
      .then((a) => on && setAdmin(a))
      .catch(() => { })
      .finally(() => on && setReady(true));
    return () => {
      on = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      admin,
      ready,
      async login(username, password) {
        try {
          const a = await adminAuth.login(username, password);
          setAdmin(a);
          return null;
        } catch (err) {
          return apiErrorMessage(err);
        }
      },
      async logout() {
        try {
          await adminAuth.logout();
        } finally {
          setAdmin(null);
        }
      },
    }),
    [admin, ready],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin harus dipakai di dalam <AdminProvider>');
  return ctx;
}
