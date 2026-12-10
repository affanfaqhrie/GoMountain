// Lapisan akses API untuk halaman publik & dashboard admin GoMountain.
//
// - Mode statis (tanpa server API): data dibaca dari src/data/data.json seperti sebelumnya.
// - Mode API: server Express (server/api.mjs) menyajikan /api/gunung dari SQLite;
//   dashboard admin CRUD di bawah /api/admin/*.

const API_BASE = '';
// Mode API aktif kalau halaman dilayani server produksi (port 3000) ATAU proxy dev aktif.
const IS_API = import.meta.env.PROD ||
  import.meta.env?.VITE_API_MODE === 'api' ||
  window.location.port === '3000';

// Event browser yang dilempar setiap kali admin berhasil menambah/mengubah/menghapus data,
// agar halaman publik bisa menyegarkan datanya tanpa reload halaman.
export const DATA_CHANGED_EVENT = 'gomountain:data-changed';

const req = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    ...options,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // respons bukan JSON — biarkan data tetap null
  }
  if (!res.ok) {
    const err = new Error(data?.error ?? 'unknown');
    err.code = data?.error ?? 'unknown';
    err.errors = data?.errors ?? null;
    err.status = res.status;
    throw err;
  }
  return data;
};

// ---------- Data publik ----------

export async function loadMountains() {
  if (!IS_API) {
    const { default: data } = await import('../data/data.json');
    return data;
  }
  const data = await req('/api/gunung');
  return {
    gunung: data.gunung,
    statusInfo: data.statusInfo,
    trails: data.trails ?? {},
  };
}

// ---------- Dashboard admin: auth ----------

export const adminAuth = {
  me: () => req('/api/admin/me'),
  login: (username, password) =>
    req('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => req('/api/admin/logout', { method: 'POST' }),
};

// ---------- Dashboard admin: CRUD ----------

const j = (method, body) => ({ method, body: JSON.stringify(body) });

// Bungkus mutasi CRUD supaya UI publik otomatis tahu datanya berubah.
const mutating = (fn) => async (...args) => {
  const result = await fn(...args);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
  return result;
};

export const adminApi = {
  mountains: {
    list: (all = false) => req(`/api/admin/mountains${all ? '?all=1' : ''}`),
    get: (id) => req(`/api/admin/mountains/${id}`),
    create: mutating((payload) => req('/api/admin/mountains', j('POST', payload))),
    update: mutating((id, payload) => req(`/api/admin/mountains/${id}`, j('PUT', payload))),
    remove: mutating((id) => req(`/api/admin/mountains/${id}`, { method: 'DELETE' })),
  },
  trails: {
    list: (mountainId) => req(`/api/admin/mountains/${mountainId}/trails`),
    create: mutating((mountainId, payload) =>
      req(`/api/admin/mountains/${mountainId}/trails`, j('POST', payload)),
    ),
    update: mutating((id, payload) => req(`/api/admin/trails/${id}`, j('PUT', payload))),
    remove: mutating((id) => req(`/api/admin/trails/${id}`, { method: 'DELETE' })),
  },
  posts: {
    list: (trailId) => req(`/api/admin/trails/${trailId}/posts`),
    create: mutating((trailId, payload) =>
      req(`/api/admin/trails/${trailId}/posts`, j('POST', payload)),
    ),
    update: mutating((id, payload) => req(`/api/admin/posts/${id}`, j('PUT', payload))),
    remove: mutating((id) => req(`/api/admin/posts/${id}`, { method: 'DELETE' })),
  },
};

/** Kode galat language-neutral → pesan Indonesia (dashboard hanya berbahasa Indonesia). */
export const apiErrorMessage = (err) => {
  const field = err?.errors ? Object.values(err.errors)[0] : null;
  const map = {
    invalid_credentials: 'Username atau kata sandi salah.',
    unauthorized: 'Sesi berakhir. Silakan masuk kembali.',
    validation: field ? `Data tidak valid (${field}).` : 'Data yang dikirim tidak valid.',
    not_found: 'Data tidak ditemukan — mungkin sudah dihapus.',
    unique: 'Nilai sudah dipakai data lain (slug/nama harus unik).',
    bad_json: 'Server menerima data rusak. Coba lagi.',
    unknown: 'Terjadi kesalahan. Coba lagi sebentar lagi.',
  };
  return map[err?.code] ?? map.unknown;
};
