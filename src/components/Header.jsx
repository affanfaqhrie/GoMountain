import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import { TINGKAT } from '../utils.js';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { IconClose, IconLogOut, IconMenu, LogoMark } from './icons.jsx';

export const LIST_ANCHOR = 'daftar-gunung';

// Beranda + pintasan tingkat kesulitan. Filter di beranda dibaca dari URL, jadi tiap item bisa di-link langsung.
// Label diterjemahkan saat render lewat kamus (`labelKey`).
const NAV = [
  { key: '', labelKey: 'nav.home', to: '/', scrollTo: 'top' },
  ...TINGKAT.slice(1).map((t) => ({ key: t.value, labelKey: t.key, to: `/?tingkat=${t.value}`, scrollTo: LIST_ANCHOR })),
];

const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

function NavLinks({ active, className, onNavigate }) {
  const { t } = useI18n();
  return NAV.map((n) => {
    const isActive = active === n.key;
    return (
      <Link
        key={n.key}
        className={`${className}${isActive ? ' active' : ''}`}
        to={n.to}
        state={{ scrollTo: n.scrollTo }}
        aria-current={isActive ? 'page' : undefined}
        onClick={onNavigate}
      >
        {t(n.labelKey)}
      </Link>
    );
  });
}

export default function Header() {
  const { user, signOut } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const [panel, setPanel] = useState(null); // 'menu' | 'account' | null
  const headerRef = useRef(null);
  const menuBtn = useRef(null);
  const accountBtn = useRef(null);
  const loginLink = useRef(null);
  const wasSignedIn = useRef(false);

  // Tutup panel dengan Escape (fokus kembali ke pemicunya) atau saat menyentuh di luar header
  useEffect(() => {
    if (!panel) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      (panel === 'menu' ? menuBtn : accountBtn).current?.focus();
      setPanel(null);
    };
    const onPointerDown = (e) => {
      if (!headerRef.current?.contains(e.target)) setPanel(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [panel]);

  // Setelah keluar, pindahkan fokus ke tombol Masuk karena tombol avatar sudah tidak ada
  useEffect(() => {
    if (user) {
      wasSignedIn.current = true;
    } else if (wasSignedIn.current) {
      wasSignedIn.current = false;
      loginLink.current?.focus();
    }
  }, [user]);

  const active = location.pathname === '/' ? (new URLSearchParams(location.search).get('tingkat') ?? '') : null;
  const loginPath = `/masuk?redirect=${encodeURIComponent(location.pathname)}`;
  const close = () => setPanel(null);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-in">
        <Link className="brand" to="/" aria-label={t('nav.brandAria')}>
          <LogoMark />
          GoMountain
        </Link>

        <nav className="nav-desktop" aria-label={t('nav.ariaDesktop')}>
          <NavLinks active={active} className="nav-link" />
        </nav>

        <div className="lang-desktop">
          <LanguageSwitcher />
        </div>

        {user ? (
          <div className="account">
            <button
              ref={accountBtn}
              type="button"
              className="avatar"
              aria-expanded={panel === 'account'}
              aria-controls="account-menu"
              aria-label={t('nav.accountAria', { name: user.name })}
              onClick={() => setPanel(panel === 'account' ? null : 'account')}
            >
              {initials(user.name)}
            </button>
            <div id="account-menu" className="popover account-menu" hidden={panel !== 'account'}>
              <p className="account-name">{user.name}</p>
              <p className="account-email">{user.email}</p>
              <Link className="btn btn-ghost btn-block" to="/admin" onClick={close}>
                {t('nav.admin')}
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => {
                  signOut();
                  close();
                }}
              >
                <IconLogOut size={18} />
                {t('nav.logout')}
              </button>
            </div>
          </div>
        ) : (
          <Link ref={loginLink} className="btn btn-primary btn-sm" to={loginPath}>
            {t('nav.login')}
          </Link>
        )}

        <button
          ref={menuBtn}
          type="button"
          className="menu-btn"
          aria-expanded={panel === 'menu'}
          aria-controls="mobile-menu"
          aria-label={panel === 'menu' ? t('nav.closeMenu') : t('nav.openMenu')}
          onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
        >
          {panel === 'menu' ? <IconClose /> : <IconMenu />}
        </button>
      </div>

      <nav id="mobile-menu" className="mobile-menu" aria-label={t('nav.ariaMobile')} hidden={panel !== 'menu'}>
        <NavLinks active={active} className="mobile-link" onNavigate={close} />
        <LanguageSwitcher variant="segmented" />
      </nav>
    </header>
  );
}
