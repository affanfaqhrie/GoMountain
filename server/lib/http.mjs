// Helper HTTP ringkas untuk rute Express: respons JSON, kelas galat berkode, dan handler galat.
// Kode galat bersifat language-neutral (diterjemahkan di UI admin lewat kamus), contoh:
// 'invalid_credentials', 'rate_limited', 'unauthorized', 'not_found', 'unique', 'validation'.

export class HttpError extends Error {
  constructor(status, code, errors) {
    super(code);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export const sendError = (res, status, code, errors) =>
  res.status(status).json({ error: code, ...(errors ? { errors } : {}) });

/** Handler akhir: galat framework/express vs. galat bernama milik aplikasi. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err?.type === 'entity.parse.failed') return sendError(res, 400, 'bad_json');
  if (err?.name === 'HttpError') return sendError(res, err.status, err.code, err.errors);
  if (err?.name === 'ValidationError') return sendError(res, 400, 'validation', err.errors);
  console.error('[api]', err);
  return sendError(res, 500, 'internal');
}

/** Parser cookie sederhana (tanpa dependensi); cukup untuk cookie sesi bawaan sendiri. */
export function parseCookie(header) {
  const out = {};
  for (const part of String(header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
