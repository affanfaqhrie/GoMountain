// Koneksi SQLite (node:sqlite) + penerapan migrasi & seed.
//
// - Migrasi berkas .sql di server/db/migrations dan seed di server/db/seeds dijalankan sekali;
//   statusnya dicatat di tabel schema_migrations sehingga restart server tidak menduplikasi data.
// - Server membuat database otomatis saat pertama dijalankan. Skrip db (npm run db:migrate /
//   db:seed / db:reset) memakai modul ini juga.
import { readdirSync, readFileSync, existsSync, unlinkSync, mkdirSync } from 'node:fs';
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.mjs';

const scrypt = promisify(scryptCb);
const SERVER_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---- Hash kata sandi (scrypt; format scrypt:<salt heksa>:<hash heksa>) ----

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored).split(':');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const hash = await scrypt(password, Buffer.from(saltHex, 'hex'), Buffer.from(hashHex, 'hex').length);
  const expected = Buffer.from(hashHex, 'hex');
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}

export const sha256 = (text) => createHash('sha256').update(text).digest('hex');

// ---- Penerapan berkas SQL ----

function applySqlFiles(db, dir, table) {
  mkdirSync(dir, { recursive: true });
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const name = `${table}:${file}`;
    const applied = db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(name);
    if (applied) continue;
    // Berkas SQL membungkus dirinya dengan BEGIN/COMMIT (lihat migrations & seeds),
    // jadi cukup dieksekusi utuh; catatan penerapan ditulis setelahnya.
    db.exec(readFileSync(join(dir, file), 'utf8'));
    db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(name);
    console.log(`  [db] diterapkan: ${name}`);
  }
}

/** Buka database, jalankan migrasi + seed bila belum diterapkan. Pragma disetel tiap koneksi. */
export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  applySqlFiles(db, join(SERVER_DIR, 'db', 'migrations'), 'migration');
  applySqlFiles(db, join(SERVER_DIR, 'db', 'seeds'), 'seed');
  return db;
}

/**
 * Buat akun admin pertama bila tabel admins masih kosong.
 * Di produksi, kata sandi wajib datang dari env (config.adminPassword kosong → lewati dengan pesan).
 */
export async function bootstrapAdmin(db) {
  const { adminUsername, adminPassword, isProduction } = config;
  const has = db.prepare('SELECT COUNT(*) AS n FROM admins').get().n > 0;
  if (has || !adminPassword) {
    if (!has && isProduction) console.log('  [db] belum ada admin — buat via: npm run admin:create -- --username <nama>');
    return;
  }
  db.prepare('INSERT INTO admins (username, name, password_hash) VALUES (?, ?, ?)').run(
    adminUsername.toLowerCase(),
    'Administrator GoMountain',
    await hashPassword(adminPassword),
  );
  console.log(`  [db] admin awal dibuat: ${adminUsername} (ganti sandi lewat dashboard / admin:create)`);
}

/** Helper uji/produksi: buka database di memori atau berkas, lengkap dengan bootstrap admin. */
export async function ensureDatabase(dbPath = config.dbPath) {
  const db = openDatabase(dbPath);
  await bootstrapAdmin(db);
  return db;
}

/** Hapus berkas database (untuk `npm run db:reset`); WAL/SHM ikut dibersihkan. */
export function removeDatabaseFile(dbPath) {
  if (dbPath === ':memory:' || !existsSync(dbPath)) return false;
  unlinkSync(dbPath);
  for (const suffix of ['-wal', '-shm']) if (existsSync(dbPath + suffix)) unlinkSync(dbPath + suffix);
  return true;
}
