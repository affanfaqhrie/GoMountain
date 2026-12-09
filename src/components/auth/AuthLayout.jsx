import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext.jsx';
import LanguageSwitcher from '../LanguageSwitcher.jsx';
import { LogoMark } from '../icons.jsx';

// Kerangka bersama untuk halaman Masuk / Daftar / Lupa kata sandi.
// Di desktop: panel gunung di kiri, form di kanan. Di ponsel: foto di atas, kartu form bertumpuk.
export default function AuthLayout({ title, description, footer, children, variant = 'default' }) {
  const { t } = useI18n();
  return (
    <div className={`auth${variant === 'login' ? ' auth--login' : ''}`}>
      <figure className="auth-visual">
        <img src="/sindoro.jpg" alt={t('auth.visualAlt')} />
        <Link className="brand auth-brand" to="/" aria-label={t('auth.brandAria')}>
          <LogoMark />
          GoMountain
        </Link>
        <div className="auth-story">
          <h2 className="auth-story-title">
            <span>{t('home.heroTitle1')}</span>
            <span>{t('home.heroTitle2')}</span>
          </h2>
          <p className="auth-story-desc">{t('home.heroSub')}</p>
        </div>
        <figcaption className="auth-caption">{t('auth.caption')}</figcaption>
      </figure>

      <div className="auth-main">
        <section className="auth-card">
          <div className="auth-top">
            <LanguageSwitcher />
          </div>

          <div className="auth-body">
            <h1 className="auth-title">{title}</h1>
            <p className="auth-desc">{description}</p>
            {children}
          </div>

          <p className="auth-foot">{footer}</p>
        </section>
      </div>
    </div>
  );
}
