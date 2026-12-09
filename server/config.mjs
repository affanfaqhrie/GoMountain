// Konfigurasi server GoMountain: baca .env bila ada, sediakan default untuk pengembangan.
// Nilai bisa dioverride lewat environment (PORT, DB_PATH, SESSION_TTL_HOURS, ADMIN_USERNAME, ADMIN_PASSWORD).
import { loadEnvFile } from 'node:process';

try {
  loadEnvFile();
} catch {
  // .env tidak ada — kembalikan ke default di bawah.
}

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  // Port server produksi (`npm start`). Mode dev memakai port Vite.
  port: num(process.env.PORT, 3000),
  // Lokasi berkas SQLite (dibuat otomatis saat pertama dijalankan).
  dbPath: process.env.DB_PATH ?? new URL('./data/gomountain.db', import.meta.url).pathname,
  // Masa aktif sesi login admin (jam).
  sessionTtlHours: num(process.env.SESSION_TTL_HOURS, 8),
  cookieName: 'gomountain_admin',
  // Akun admin awal: default hanya dipakai di mode pengembangan; produksi wajib isi env
  // (lihat bootstrapAdmin di server/db/index.mjs dan skrip `npm run admin:create`).
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? (process.env.NODE_ENV === 'production' ? '' : 'admin123'),
  isProduction: process.env.NODE_ENV === 'production',
};
