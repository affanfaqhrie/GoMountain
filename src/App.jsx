import { useEffect, useMemo, useState } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useLayoutEffect, useRef } from 'react';
import { loadMountains, DATA_CHANGED_EVENT } from './services/api.js';
import staticData from './data/data.json';
import AdminApp from './admin/AdminApp.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { I18nProvider, useI18n } from './i18n/I18nContext.jsx';
import { localizeGunung, localizeStatusInfo } from './i18n/content.js';
import Header from './components/Header.jsx';
import Home from './components/Home.jsx';
import Detail from './components/Detail.jsx';
import Login from './components/auth/Login.jsx';
import Register from './components/auth/Register.jsx';
import ResetPassword from './components/auth/ResetPassword.jsx';

// Kembali ke atas saat pindah halaman. Navigasi dari header bisa meminta target lain lewat `location.state.scrollTo`.
function ScrollManager() {
  const { pathname, state } = useLocation();
  const prevPath = useRef(pathname);

  useLayoutEffect(() => {
    const target = state?.scrollTo && state.scrollTo !== 'top' ? document.getElementById(state.scrollTo) : null;
    if (target) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    } else if (state?.scrollTo === 'top' || prevPath.current !== pathname) {
      window.scrollTo(0, 0);
    }
    prevPath.current = pathname;
  }, [pathname, state]);

  return null;
}

// `href="#..."` akan bertabrakan dengan router hash, jadi link ini memindahkan fokus lewat focus()
function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      className="skip-link"
      href="#konten"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById('konten')?.focus();
      }}
    >
      {t('a11y.skip')}
    </a>
  );
}

function SiteLayout() {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="konten" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

// `key` mereset state internal (tab jalur yang dipilih) saat berpindah gunung
function MountainRoute({ gunung, statusInfo, trails }) {
  const { slug } = useParams();
  return <Detail key={slug} gunung={gunung} statusInfo={statusInfo} trails={trails} />;
}

// Konten data.json dilokalisasi sekali per ganti bahasa, lalu diteruskan sebagai prop
// dengan alur yang sama seperti sebelumnya.
function LocalizedRoutes({ data }) {
  const { lang, dict } = useI18n();
  const gunung = useMemo(() => localizeGunung(data.gunung, lang, dict), [data, lang, dict]);
  const statusInfo = useMemo(() => localizeStatusInfo(data.statusInfo, lang, dict), [data, lang, dict]);

  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home gunung={gunung} />} />
        <Route path="/gunung/:slug" element={<MountainRoute gunung={gunung} statusInfo={statusInfo} trails={data.trails} />} />
      </Route>
      <Route path="/masuk" element={<Login />} />
      <Route path="/daftar" element={<Register />} />
      <Route path="/lupa-kata-sandi" element={<ResetPassword />} />
      <Route path="/admin/*" element={<AdminApp data={data} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Sumber data halaman publik: file statis (mode default) atau API SQLite
// (VITE_API_MODE=api). Data dimuat sekali saat aplikasi dibuka, lalu diperbarui
// otomatis setiap admin menambah/mengubah/menghapus data (event DATA_CHANGED_EVENT),
// saat kembali ke halaman publik dari /admin, atau saat tab kembali difokuskan.
// Di mode statis (tanpa API) tidak ada sumber data baru, jadi pembaruan hanya di mode API.
function AppData() {
  const [data, setData] = useState(staticData);
  const inBrowser = typeof window !== 'undefined';
  const { pathname } = useLocation();

  useEffect(() => {
    if (!inBrowser) return;
    const inApiMode = import.meta.env.PROD ||
  import.meta.env?.VITE_API_MODE === 'api' ||
  window.location.port === '3000';
    if (!inApiMode) return;

    let on = true;
    const refresh = () => {
      loadMountains()
        .then((d) => {
          if (on && d) setData(d);
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener(DATA_CHANGED_EVENT, refresh);

    // Kembali dari dashboard admin ke halaman publik → segarkan datanya.
    const wasAdmin = pathname.startsWith('/admin');
    if (wasAdmin) {
      const t = setTimeout(refresh, 0);
      return () => {
        on = false;
        window.removeEventListener(DATA_CHANGED_EVENT, refresh);
        clearTimeout(t);
      };
    }

    // Tab kembali difokuskan → segarkan data (mis. admin menyimpan di tab lain).
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      on = false;
      window.removeEventListener(DATA_CHANGED_EVENT, refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [inBrowser, pathname]);

  return <LocalizedRoutes data={data} />;
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <HashRouter>
          <ScrollManager />
          <AppData />
        </HashRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
