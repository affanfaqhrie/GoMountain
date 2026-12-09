#!/usr/bin/env node
// Server produksi GoMountain: file statis + API JSON dari SQLite.
//   node server/api.mjs            (atau: npm start)
// Endpoint publik:  GET /api/gunung
// Endpoint admin:   POST /api/admin/login | logout | GET /api/admin/me
//                   CRUD /api/admin/mountains[/:id], /api/admin/mountains/:id/trails,
//                   /api/admin/trails/:id, /api/admin/trails/:id/posts, /api/admin/posts/:id
import { existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { config } from './config.mjs';
import { ensureDatabase, verifyPassword } from './db/index.mjs';
import { createSession, deleteSession } from './lib/session.mjs';
import { errorHandler, parseCookie, sendError } from './lib/http.mjs';
import { requireAdmin } from './middleware/require-admin.mjs';
import { registerAdminRoutes } from './routes-admin.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

const db = await ensureDatabase(config.dbPath);
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

const cookieOf = (req) => parseCookie(req.headers.cookie)[config.cookieName];

// ---------- Publik ----------

// Bentuk respons disamakan dengan src/data/data.json agar kode front-end tidak berubah:
// { gunung: […], statusInfo: {resmi|terdaftar|belum}, trails: {"slug:Jalur": [[lat,lng],…]} }
app.get('/api/gunung', (_req, res) => {
  const mountains = db
    .prepare('SELECT * FROM mountains WHERE is_published = 1 ORDER BY sort_order, id')
    .all();
  const trailsStmt = db.prepare(
    'SELECT * FROM trails WHERE mountain_id = ? ORDER BY sort_order, id',
  );
  const postsStmt = db.prepare(
    'SELECT * FROM trail_posts WHERE trail_id = ? ORDER BY seq, id',
  );
  const statusRows = db.prepare('SELECT code, label, description FROM verification_statuses').all();
  const clsMap = { resmi: 'bg-status-resmi', terdaftar: 'bg-status-terdaftar', belum: 'bg-status-belum' };
  const statusInfo = Object.fromEntries(
    statusRows.map((s) => [s.code, { label: s.label, ket: s.description, cls: clsMap[s.code] ?? '' }]),
  );

  const trails = {};
  const gunung = mountains.map((m) => {
    const jalur = trailsStmt.all(m.id).map((t) => {
      const pos = postsStmt.all(t.id).map((p) => ({
        nama: p.name,
        mdpl: p.elevation_mdpl,
        ket: p.note ?? undefined,
        jarakKm: p.distance_km ?? undefined,
      }));
      if (t.route_json) {
        try {
          trails[`${m.slug}:${t.name}`] = JSON.parse(t.route_json);
        } catch {
          // route_json rusak — abaikan garisnya, pos tetap tampil
        }
      }
      return {
        nama: t.name,
        status: t.verification_status,
        lokasi: t.regency ?? undefined,
        durasi: t.estimated_duration ?? undefined,
        tingkat: t.difficulty ?? undefined,
        catatan: t.notes ?? undefined,
        buka: Boolean(t.is_open),
        catatanTutup: t.closed_note ?? undefined,
        basecamp: t.basecamp_lat != null ? { lat: t.basecamp_lat, lng: t.basecamp_lng } : undefined,
        pos,
      };
    });
    return {
      slug: m.slug,
      nama: m.name,
      kabupaten: m.regency,
      tinggi: m.elevation_mdpl,
      puncak: m.peak_lat != null ? { lat: m.peak_lat, lng: m.peak_lng } : undefined,
      tagline: m.tagline,
      deskripsi: m.description,
      status: m.climb_status,
      musim: m.best_season,
      foto: m.photo_url ?? undefined,
      htm: {
        domestik: m.ticket_domestic,
        mancanegara: m.ticket_foreign,
        catatan: m.ticket_note,
      },
      jalur,
    };
  });

  res.json({ gunung, statusInfo, trails });
});

// ---------- Admin ----------

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  const email = typeof username === 'string' ? username.trim().toLowerCase() : '';
  const EMAIL_RE = /^[\w.+-]+@gmail\.com$/;
  if (!EMAIL_RE.test(email) || typeof password !== 'string' || !password) {
    return sendError(res, 400, 'invalid_credentials');
  }
  const admin = db.prepare('SELECT * FROM admins WHERE username = ? COLLATE NOCASE AND is_active = 1').get(email);
  if (!admin || !(await verifyPassword(password, admin.password_hash))) {
    return sendError(res, 401, 'invalid_credentials');
  }
  const { token, expiresAt } = createSession(db, admin.id, {
    userAgent: req.headers['user-agent'],
    ttlHours: config.sessionTtlHours,
  });
  db.prepare('UPDATE admins SET last_login_at = datetime(\'now\') WHERE id = ?').run(admin.id);
  const secure = config.isProduction ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${config.cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor((expiresAt - Date.now()) / 1000)}${secure}`,
  );
  res.json({ id: admin.id, username: admin.username, name: admin.name });
});

// Middleware sesi dipasang hanya untuk rute /api/admin di bawah ini (login dikecualikan).
app.use('/api/admin', (req, res, next) => {
  if (req.path === '/login') return next();
  return requireAdmin(db)(req, res, next);
});

app.get('/api/admin/me', (req, res) => res.json(req.admin));

app.post('/api/admin/logout', (req, res) => {
  deleteSession(db, cookieOf(req));
  res.setHeader('Set-Cookie', `${config.cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ ok: true });
});

registerAdminRoutes(app, db);

app.use('/api', (_req, res) => sendError(res, 404, 'not_found'));
app.use(errorHandler);

// ---------- Statis (build Vite) ----------

if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('/{*splat}', (_req, res) => res.sendFile(join(DIST, 'index.html')));
} else {
  app.get('/', (_req, res) =>
    res
      .status(503)
      .send('Build front-end belum ada. Jalankan `npm run build` atau pakai `npm run dev` untuk pengembangan.'),
  );
}

app.listen(config.port, () => {
  console.log(`[api] GoMountain API + statis di http://localhost:${config.port}`);
});
