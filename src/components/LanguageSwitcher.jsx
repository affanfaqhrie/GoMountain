import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import { IconCheck, IconChevronDown, IconGlobe } from './icons.jsx';

// Pemilih bahasa GoMountain: 🇮🇩 Bahasa Indonesia / 🇬🇧 English.
// - `dropdown`: tombol + popover (navbar desktop & halaman auth)
// - `segmented`: dua pill sejajar (menu mobile)
// Pola popover (Escape/klik di luar) meniru panel akun di Header.jsx.
export default function LanguageSwitcher({ variant = 'dropdown', id: idProp }) {
  const { t, lang, setLang, languages } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      btnRef.current?.focus();
      setOpen(false);
    };
    const onPointerDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  if (variant === 'segmented') {
    return (
      <div className="lang-mobile" role="group" aria-label={t('lang.label')}>
        <p className="lang-mobile-label">{t('lang.label')}</p>
        <div className="lang-seg">
          {languages.map((l) => (
            <button
              key={l.code}
              type="button"
              className="pill"
              aria-pressed={lang === l.code}
              onClick={() => setLang(l.code)}
            >
              <span aria-hidden="true">{l.flag}</span>
              {l.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const current = languages.find((l) => l.code === lang) ?? languages[0];
  const menuId = idProp ?? 'lang-menu';

  return (
    <div className="lang" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="lang-btn"
        aria-haspopup="listbox"
        aria-controls={menuId}
        aria-expanded={open}
        aria-label={t('lang.aria')}
        onClick={() => setOpen((o) => !o)}
      >
        <IconGlobe size={18} />
        <span aria-hidden="true">{current.code.toUpperCase()}</span>
        <IconChevronDown size={14} />
      </button>

      <div id={menuId} className="popover lang-menu" role="listbox" aria-label={t('lang.label')} hidden={!open}>
        {languages.map((l) => (
          <button
            key={l.code}
            type="button"
            role="option"
            aria-selected={lang === l.code}
            className="lang-option"
            onClick={() => {
              setLang(l.code);
              setOpen(false);
            }}
          >
            <span className="flag" aria-hidden="true">
              {l.flag}
            </span>
            {l.label}
            {lang === l.code && <IconCheck size={16} className="check" />}
          </button>
        ))}
      </div>
    </div>
  );
}
