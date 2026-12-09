// Dashboard admin GoMountain: CRUD gunung → jalur → pos.
// Layout tiga panel bertingkat: pilih gunung, pilih jalur, kelola pos.
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AdminProvider, useAdmin } from './AdminContext.jsx';
import AdminLogin from './AdminLogin.jsx';
import MountainsPanel from './MountainsPanel.jsx';
import TrailsPanel from './TrailsPanel.jsx';
import PostsPanel from './PostsPanel.jsx';
import { IconLogOut, IconMountain, IconRoute } from '../components/icons.jsx';

function Dashboard() {
  const { admin, logout } = useAdmin();
  const navigate = useNavigate();

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-brand">
          <IconMountain />
          <strong>GoMountain Admin</strong>
        </div>
        <div className="admin-topbar-actions">
          <Link className="admin-topbar-link" to="/">
            Lihat situs publik
          </Link>
          <span className="admin-user">{admin?.name || admin?.username}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await logout();
              navigate('/admin/masuk', { replace: true });
            }}
          >
            <IconLogOut size={16} />
            Keluar
          </button>
        </div>
      </header>
      <Routes>
        <Route index element={<MountainsPanel />} />
        <Route path="gunung/:mountainId" element={<TrailsPanel />} />
        <Route path="gunung/:mountainId/jalur/:trailId" element={<PostsPanel />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </div>
  );
}

// Guard sesi: dashboard & aksi CRUD hanya untuk admin yang sudah masuk.
function Guarded() {
  const { admin, ready } = useAdmin();
  if (!ready) {
    return (
      <div className="admin-shell">
        <p className="admin-loading">Memuat…</p>
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/masuk" replace />;
  return <Dashboard />;
}

function LoginRoute() {
  const { admin, ready } = useAdmin();
  if (!ready) return <div className="admin-shell"><p className="admin-loading">Memuat…</p></div>;
  if (admin) return <Navigate to="/admin" replace />;
  return <AdminLogin />;
}

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="masuk" element={<LoginRoute />} />
        <Route path="*" element={<Guarded />} />
      </Routes>
    </AdminProvider>
  );
}
