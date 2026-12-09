// Lapisan autentikasi GoMountain.
//
// Proyek ini belum punya backend, jadi akun dan sesi disimpan di peramban (storage bawaan)
// dan kata sandi disimpan sebagai hash PBKDF2, bukan teks biasa. Saat backend tersedia,
// ganti implementasi di bagian "Penyimpanan akun" dengan panggilan API — API publik
// (`auth` di bagian bawah) dan bentuk errornya tidak perlu berubah.

const ACCOUNTS_KEY = 'gomountain:accounts';
const SESSION_KEY = 'gomountain:session';
const REMEMBER_DAYS = 30;
const MIN_WAIT = 600; // ms; supaya state loading terlihat konsisten, bukan berkedip satu frame
const PBKDF2_ITERATIONS = 100_000;

export class AuthError extends Error {
  // `code` language-neutral; pesan tampil diterjemahkan di UI lewat kamus (`authErrors.*`).
  constructor(code) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
  }
}

export const isAuthError = (err) => err?.name === 'AuthError';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const normalize = (email) => email.trim().toLowerCase();

// ---- Storage (bisa melempar error pada mode privat/konteks yang memblokir storage) ----

function store(name) {
  try {
    return window[name];
  } catch {
    throw new AuthError('unavailable');
  }
}

function readJSON(storage, key) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch {
    return null;
  }
}

function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    throw new AuthError('unavailable');
  }
}

function remove(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // abaikan: tidak ada yang bisa dilakukan jika storage tidak bisa diakses
  }
}

// ---- Hash kata sandi (Web Crypto, hanya tersedia di secure context) ----

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => Uint8Array.from(hex.match(/.{2}/g), (h) => parseInt(h, 16));

async function hashPassword(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  if (!crypto.subtle) throw new AuthError('unavailable');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return { salt: toHex(salt), hash: toHex(new Uint8Array(bits)) };
}

// ---- Penyimpanan akun: ganti bagian ini dengan API ----

const loadAccounts = () => readJSON(store('localStorage'), ACCOUNTS_KEY) ?? [];
const saveAccounts = (accounts) => writeJSON(store('localStorage'), ACCOUNTS_KEY, accounts);
const findAccount = (email) => loadAccounts().find((a) => a.email === email) ?? null;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : toHex(crypto.getRandomValues(new Uint8Array(16))));

async function verifyCredentials(email, password) {
  const account = findAccount(normalize(email));
  if (!account) return null;
  const { hash } = await hashPassword(password, fromHex(account.salt));
  return hash === account.hash ? account : null;
}

async function createAccount({ name, email, password }) {
  const mail = normalize(email);
  if (findAccount(mail)) throw new AuthError('email_taken');
  const account = { id: uid(), name: name.trim(), email: mail, createdAt: new Date().toISOString(), ...await hashPassword(password) };
  saveAccounts([...loadAccounts(), account]);
  return account;
}

async function replacePassword(email, password) {
  const mail = normalize(email);
  const accounts = loadAccounts();
  const i = accounts.findIndex((a) => a.email === mail);
  if (i === -1) throw new AuthError('not_found');
  const updated = { ...accounts[i], ...await hashPassword(password) };
  saveAccounts([...accounts.slice(0, i), updated, ...accounts.slice(i + 1)]);
  return updated;
}

// ---- Sesi ----

let current; // cache sesi aktif; `undefined` = belum dibaca dari storage
const listeners = new Set();

//      ["localStorage", store("localStorage")],
//      ["sessionStorage", store("sessionStorage")],
//   ];
// }
// "unavailable" hanya dilempar jika KEDUA storage gagal (mis. Node SSR tanpa DOM).
function readSession() {
  const sources = [];
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      sources.push([name, store(name)]);
    } catch {
      // storage ini tidak tersedia; coba berikutnya
    }
  }
  if (!sources.length) return undefined;
  for (const [, storage] of sources) {
    const session = readJSON(storage, SESSION_KEY);
    if (!session) continue;
    if (session.expiresAt && session.expiresAt < Date.now()) {
      remove(storage, SESSION_KEY);
      continue;
    }
    return session;
  }
  return null;
}

const notify = () => listeners.forEach((fn) => fn(current));

function startSession(account, remember) {
  const storage = remember ? store('localStorage') : store('sessionStorage');
  const session = {
    user: { id: account.id, name: account.name, email: account.email },
    expiresAt: remember ? Date.now() + REMEMBER_DAYS * 864e5 : null,
  };
  // Hanya satu sesi aktif per peramban
  remove(store('localStorage'), SESSION_KEY);
  remove(store('sessionStorage'), SESSION_KEY);
  writeJSON(storage, SESSION_KEY, session);
  current = session;
  notify();
  return session;
}

export const auth = {
  getSession() {
    if (current === undefined) current = readSession();
    return current;
  },

  // Berlangganan perubahan sesi; juga sinkron antar-tab lewat event `storage`.
  subscribe(fn) {
    listeners.add(fn);
    fn(auth.getSession());
    const onStorage = (e) => {
      if (e.key !== SESSION_KEY && e.key !== null) return;
      current = readSession();
      notify();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(fn);
      window.removeEventListener('storage', onStorage);
    };
  },

  async login({ email, password, remember }) {
    const [account] = await Promise.all([verifyCredentials(email, password), wait(MIN_WAIT)]);
    if (!account) throw new AuthError('invalid_credentials');
    return startSession(account, remember);
  },

  async register({ name, email, password }) {
    const [, account] = await Promise.all([wait(MIN_WAIT), createAccount({ name, email, password })]);
    return startSession(account, true);
  },

  async resetPassword({ email, password }) {
    const [, account] = await Promise.all([wait(MIN_WAIT), replacePassword(email, password)]);
    return startSession(account, true);
  },

  signOut() {
    remove(store('localStorage'), SESSION_KEY);
    remove(store('sessionStorage'), SESSION_KEY);
    current = null;
    notify();
  },
};
