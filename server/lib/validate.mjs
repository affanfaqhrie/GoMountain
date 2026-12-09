// Validasi payload CRUD (language-neutral): setiap validator mengembalikan kode galat atau null.
// UI admin menerjemahkan kode ini lewat kamus `admin.validation.*`.
import { HttpError } from './http.mjs';

export class ValidationError extends Error {
  constructor(errors) {
    super('validation');
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export const required = (v) => (v == null || String(v).trim() === '' ? 'required' : null);
export const maxLen = (v, max) => (v != null && String(v).length > max ? 'too_long' : null);

export const reqStr = (v, max = 200) => required(v) ?? maxLen(v, max);
export const optStr = (v, max = 2000) => {
  if (v == null || v === '') return null;
  if (typeof v !== 'string') return 'not_string';
  return maxLen(v, max);
};

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugError = (v) => {
  const base = required(v);
  if (base) return base;
  if (typeof v !== 'string') return 'not_string';
  if (v.length > 80) return 'too_long';
  return SLUG_RE.test(v) ? null : 'slug';
};

export const numError = (v, { min, max } = {}) => {
  if (v == null || v === '') return null; // opsional
  const n = Number(v);
  if (!Number.isFinite(n)) return 'number';
  if (min != null && n < min) return 'range';
  if (max != null && n > max) return 'range';
  return null;
};

export const intError = (v, opts) => (v == null || v === '' ? null : numError(v, opts) ?? (Number(v) % 1 === 0 ? null : 'integer'));

export const enumError = (v, values) => {
  if (v == null || v === '') return null; // opsional
  return values.includes(v) ? null : 'enum';
};

export const boolError = (v) => (v == null || v === '' || typeof v === 'boolean' || v === 0 || v === 1 ? null : 'boolean');

export const routeJsonError = (v) => {
  if (v == null || v === '') return null;
  if (!Array.isArray(v)) return 'route_json';
  if (v.length > 8000) return 'too_long';
  for (const p of v) {
    if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(Number(p[0])) || !Number.isFinite(Number(p[1]))) return 'route_json';
  }
  return null;
};

export const latLngError = (v) => numError(v, { min: -90, max: 90 });
export const lngError = (v) => numError(v, { min: -180, max: 180 });

/** Lempar ValidationError bila peta galat tidak kosong; peta {field: kode}. */
export function throwIfErrors(errors) {
  const map = Object.fromEntries(Object.entries(errors).filter(([, v]) => v));
  if (Object.keys(map).length) throw new ValidationError(map);
}

/** Bungkus galat UNIQUE SQLite menjadi ValidationError {field: 'unique'}. */
export function rethrowUnique(err, field) {
  if (err?.code === 'ERR_SQLITE_ERROR' && /UNIQUE constraint failed/.test(err.message)) {
    throw new ValidationError({ [field]: 'unique' });
  }
  throw err;
}

export { HttpError };
