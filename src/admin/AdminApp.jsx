// Dashboard admin GoMountain: sidebar desktop + bottom bar mobile,
// tiga bagian utama: Ringkasan, Data Gunung, Jalur Pendakian.
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AdminProvider, useAdmin } from './AdminContext.jsx';
import AdminLogin from './AdminLogin.jsx';
import AdminAvatar from './AdminAvatar.jsx';
import SummaryPanel from './SummaryPanel.jsx';
import MountainsPanel from './MountainsPanel.jsx';
import TrailsPanel from './TrailsPanel.jsx';
import PostsPanel from './PostsPanel.jsx';
import { IconGrid } from './adminIcons.jsx';
import { IconLogOut, IconMountain, IconRoute } from '../components/icons.jsx';
import './admin.css';

function Dashboard({ data }) {
  const { logout } = useAdmin();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isSummary = pathname === '/admin' || pathname === '/admin/';
  const isMountains = pathname === '/admin/gunung' || pathname === '/admin/gunung/';
  const isTrails =
    pathname.startsWith('/admin/jalur') || pathname.startsWith('/admin/gunung/');

  const onLogout = async () => {
    await logout();
    navigate('/admin/masuk', { replace: true });
  };

  return (
    <div className="adm-shell">
      {/* Header mobile */}
      <header className="adm-mobile-top">
        <Link className="adm-mobile-brand" to="/admin">
          <strong>GoMountain</strong>
          <span>Admin Panel</span>
        </Link>
        <AdminAvatar />
      </header>

      {/* Sidebar desktop */}
      <aside className="adm-sidebar" aria-label="Menu admin">
        <Link className="adm-brand" to="/admin">
          GoMountain
        </Link>

        <nav className="adm-nav">
          <NavLink to="/admin" end className={`adm-nav-item${isSummary ? ' active' : ''}`}>
            <IconGrid size={18} />
            <span>Ringkasan</span>
          </NavLink>
          <NavLink to="/admin/gunung" className={`adm-nav-item${isMountains ? ' active' : ''}`}>
            <IconMountain size={18} />
            <span>Data Gunung</span>
          </NavLink>
          <NavLink to="/admin/jalur" className={`adm-nav-item${isTrails && !isMountains ? ' active' : ''}`}>
            <IconRoute size={18} />
            <span>Jalur Pendakian</span>
          </NavLink>
        </nav>

        <button type="button" className="adm-logout-btn" onClick={onLogout}>
          <IconLogOut size={18} />
          <span>Keluar</span>
        </button>
      </aside>

      {/* Konten utama */}
      <main className="adm-main">
        <Routes>
          <Route index element={<SummaryPanel />} />
          <Route path="gunung" element={<MountainsPanel />} />
          <Route path="jalur" element={<TrailsPanel data={data} />} />
          <Route path="gunung/:mountainId" element={<TrailsPanel data={data} />} />
          <Route path="gunung/:mountainId/jalur/:trailId" element={<PostsPanel />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>

      {/* Navigasi bawah mobile */}
      <nav className="adm-bottom-nav" aria-label="Navigasi admin mobile">
        <Link to="/admin" className={`adm-bottom-item${isSummary ? ' active' : ''}`}>
          <IconGrid size={19} />
          <span>Ringkasan</span>
        </Link>
        <Link to="/admin/gunung" className={`adm-bottom-item${isMountains ? ' active' : ''}`}>
          <IconMountain size={19} />
          <span>Gunung</span>
        </Link>
        <Link to="/admin/jalur" className={`adm-bottom-item${isTrails && !isMountains ? ' active' : ''}`}>
          <IconRoute size={19} />
          <span>Jalur</span>
        </Link>
        <button type="button" className="adm-bottom-item" onClick={onLogout}>
          <IconLogOut size={19} />
          <span>Keluar</span>
        </button>
      </nav>
    </div>
  );
}

// Guard sesi: dashboard & aksi CRUD hanya untuk admin yang sudah masuk.
function Guarded({ data }) {
  const { admin, ready } = useAdmin();
  if (!ready) {
    return (
      <div className="adm-shell">
        <p className="admin-loading">Memuat…</p>
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/masuk" replace />;
  return <Dashboard data={data} />;
}

function LoginRoute() {
  const { admin, ready } = useAdmin();
  if (!ready) {
    return (
      <div className="adm-shell">
        <p className="admin-loading">Memuat…</p>
      </div>
    );
  }
  if (admin) return <Navigate to="/admin" replace />;
  return <AdminLogin />;
}

export default function AdminApp({ data }) {
  return (
    <AdminProvider>
      <Routes>
        <Route path="masuk" element={<LoginRoute />} />
        <Route path="*" element={<Guarded data={data} />} />
      </Routes>
    </AdminProvider>
  );
}
