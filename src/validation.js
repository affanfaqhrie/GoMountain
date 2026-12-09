const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_PATH_RE = /^\/(masuk|daftar|lupa-kata-sandi)\/?$/;

// Semua validator menerima `t` dari useI18n() dan mengembalikan string kosong bila isian valid.
export const emailError = (v, t) => (!v.trim() ? t('validation.emailRequired') : EMAIL_RE.test(v.trim()) ? '' : t('validation.emailInvalid'));

export const passwordError = (v, t, { min = 8 } = {}) =>
  !v ? t('validation.passwordRequired') : v.length < min ? t('validation.passwordMin', { min }) : '';

export const nameError = (v, t) => (!v.trim() ? t('validation.nameRequired') : v.trim().length < 2 ? t('validation.nameMin') : '');

// Hanya terima path internal supaya `?redirect=` tidak bisa melempar pengguna keluar situs
// atau berputar di halaman auth.
export const safeRedirect = (value) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !AUTH_PATH_RE.test(value) ? value : '/';
