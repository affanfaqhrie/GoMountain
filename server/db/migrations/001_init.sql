-- ==========================================================================
-- GoMountain — migrasi 001: skema awal
-- Tabel: admins, admin_sessions, verification_statuses, mountains, trails, trail_posts
-- Waktu disimpan UTC (datetime('now')); koordinat REAL (derajat desimal WGS84).
-- ==========================================================================
BEGIN;

-- ---- Akun admin ----
CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,              -- format: scrypt:<salt heksa>:<hash heksa>
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---- Sesi login admin (token asli hanya ada di cookie; disimpan sebagai hash) ----
CREATE TABLE admin_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,          -- sha256 heksa dari token cookie
  user_agent TEXT,
  expires_at INTEGER NOT NULL,              -- unix epoch milidetik
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_admin_sessions_admin ON admin_sessions(admin_id);
CREATE INDEX idx_admin_sessions_expiry ON admin_sessions(expires_at);

-- ---- Status verifikasi jalur (resmi / terdaftar / belum) ----
-- Dipakai sebagai FK dan sumber label untuk `statusInfo` di tampilan publik.
CREATE TABLE verification_statuses (
  code TEXT PRIMARY KEY,                    -- resmi | terdaftar | belum
  label TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

-- ---- Gunung ----
CREATE TABLE mountains (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,                -- dipakai di URL: /gunung/:slug
  name TEXT NOT NULL,
  regency TEXT NOT NULL,                    -- kabupaten/kota (bisa lebih dari satu, dipisah ' · ')
  elevation_mdpl INTEGER NOT NULL,          -- ketinggian puncak resmi (mdpl)
  peak_lat REAL,
  peak_lng REAL,                            -- koordinat puncak resmi
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  climb_status TEXT NOT NULL DEFAULT 'Buka',
  best_season TEXT NOT NULL DEFAULT '',
  ticket_domestic TEXT NOT NULL DEFAULT '', -- HTM domestik (teks, bisa rentang)
  ticket_foreign TEXT NOT NULL DEFAULT '',  -- HTM mancanegara
  ticket_note TEXT NOT NULL DEFAULT '',
  photo_url TEXT,                           -- foto kartu (mis. /merbabu.jpg)
  map_2d_url TEXT,                          -- cadangan tautan peta 2D khusus (opsional)
  model_3d_url TEXT,                        -- metadata terrain 3D (mis. /terrain/merbabu.json)
  is_published INTEGER NOT NULL DEFAULT 1,  -- 0 = draft, tidak tampil di halaman publik
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---- Jalur pendakian ----
-- `verification_status` = status verifikasi jalur (resmi/terdaftar/belum) — berbeda dari
-- `is_open` yang berarti jalur sedang buka/tutup untuk pendakian.
CREATE TABLE trails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mountain_id INTEGER NOT NULL REFERENCES mountains(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  regency TEXT,                             -- lokasi basecamp/jalur bila berbeda dari gunung
  verification_status TEXT NOT NULL DEFAULT 'belum' REFERENCES verification_statuses(code),
  is_open INTEGER NOT NULL DEFAULT 1,       -- 1 = buka, 0 = tutup
  closed_note TEXT,                         -- alasan/keterangan penutupan
  estimated_duration TEXT,                  -- estimasi waktu tempuh, mis. '7–8 jam'
  difficulty TEXT CHECK (difficulty IN ('Mudah', 'Sedang', 'Sulit')),
  notes TEXT,
  basecamp_lat REAL,
  basecamp_lng REAL,
  route_json TEXT,                          -- garis jalur [[lat,lng],…] (OpenStreetMap)
  fingerprint TEXT,                         -- sidik jari bake 3D; cocok dengan routes3d/{slug}.json
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (mountain_id, name)
);
CREATE INDEX idx_trails_mountain ON trails(mountain_id);

-- ---- Titik pos / basecamp / puncak pada satu jalur ----
-- `seq` menentukan urutan naik (1, 2, 3, …); kind hanya penanda tipe.
CREATE TABLE trail_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trail_id INTEGER NOT NULL REFERENCES trails(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,                     -- urutan pos dari basecamp ke puncak
  kind TEXT NOT NULL DEFAULT 'pos' CHECK (kind IN ('basecamp', 'pos', 'puncak')),
  name TEXT NOT NULL,
  elevation_mdpl INTEGER NOT NULL,          -- ketinggian (mdpl)
  distance_km REAL,                         -- jarak dari basecamp (km, opsional)
  note TEXT,
  lat REAL,                                 -- koordinat resmi (opsional; menimpa perkiraan DEM)
  lng REAL,
  UNIQUE (trail_id, seq)
);
CREATE INDEX idx_trail_posts_trail ON trail_posts(trail_id);

COMMIT;
