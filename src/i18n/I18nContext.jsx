import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { id } from './id.js';
import { en } from './en.js';

// Sistem i18n ringan GoMountain: provider Context + kamus terpusat per bahasa.
// Menambah bahasa baru = buat file kamus (mis. `ja.js`), daftarkan di DICTS dan LANGUAGES.
const LANG_KEY = 'gomountain:lang';
const DEFAULT_LANG = 'id';

const DICTS = { id, en };

export const LANGUAGES = [
  { code: 'id', flag: '🇮🇩', label: 'Bahasa Indonesia' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
];

const isSupported = (lang) => typeof lang === 'string' && Object.prototype.hasOwnProperty.call(DICTS, lang);

function readStoredLang() {
  try {
    const stored = window.localStorage.getItem(LANG_KEY);
    return isSupported(stored) ? stored : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG; // storage bisa diblokir (mode privat); fallback ke default
  }
}

// Telusuri kunci bertitik ("home.heroSub") pada objek kamus.
const pick = (dict, key) => key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);

// Pilih varian jamak bila params.n ada: `key_one` (n === 1) atau `key_other`,
// lalu jatuh ke kunci dasar (kamus tanpa jamak, mis. bahasa Indonesia).
function lookup(dict, key, params) {
  if (params && typeof params.n === 'number') {
    return pick(dict, `${key}_${params.n === 1 ? 'one' : 'other'}`) ?? pick(dict, key);
  }
  return pick(dict, key);
}

// Ganti token `{nama}` dengan nilai params.
function interpolate(raw, params) {
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang);
  const dict = isSupported(lang) ? DICTS[lang] : DICTS[DEFAULT_LANG];

  const setLang = useCallback((next) => {
    if (!isSupported(next)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // storage tidak tersedia; bahasa tetap berubah untuk sesi ini saja
    }
  }, []);

  // Sinkron antar-tab, pola yang sama dengan sesi auth
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== LANG_KEY || !isSupported(e.newValue)) return;
      setLangState(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // `<html lang>` dan meta description mengikuti bahasa aktif
  useEffect(() => {
    document.documentElement.lang = lang;
    const description = pick(dict, 'seo.description');
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [lang, dict]);

  const t = useCallback(
    (key, params) => {
      const raw = lookup(dict, key, params) ?? lookup(DICTS[DEFAULT_LANG], key, params) ?? key;
      return interpolate(raw, params);
    },
    [dict],
  );

  const value = useMemo(() => ({ t, lang, dict, setLang, languages: LANGUAGES }), [t, lang, dict, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n harus dipakai di dalam <I18nProvider>');
  return ctx;
}
