// Rute CRUD dashboard admin: mountains → trails → trail_posts.
// Semua rute dipasang setelah middleware requireAdmin, jadi req.admin sudah terisi.
import {
  boolError,
  enumError,
  intError,
  latLngError,
  lngError,
  numError,
  optStr,
  reqStr,
  rethrowUnique,
  slugError,
  throwIfErrors,
} from './lib/validate.mjs';
import { HttpError } from './lib/http.mjs';

const DIFFICULTIES = ['Mudah', 'Sedang', 'Sulit'];
const KINDS = ['basecamp', 'pos', 'puncak'];
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

// Payload boleh membawa field apa pun; hanya kolom yang dikenal yang diambil (avoid mass-assignment).
const pick = (body, fields) => Object.fromEntries(fields.map(([k, f]) => [k, f(k in body ? body[k] : null)]));
const str = (v) => (v == null ? null : String(v));
const nullableNum = (v) => (v == null || v === '' ? null : Number(v));
const nullableBool = (v) => (v == null || v === '' ? null : Boolean(Number(v) ?? v));

// ---------- Validasi payload ----------

export function validateMountain(body) {
  const errors = {
    slug: slugError(str(body.slug)),
    name: reqStr(str(body.name)),
    regency: reqStr(str(body.regency)),
    elevation_mdpl: intError(body.elevation_mdpl, { min: 0, max: 9000 }) ?? (body.elevation_mdpl == null ? 'required' : null),
    peak_lat: latLngError(nullableNum(body.peak_lat)),
    peak_lng: lngError(nullableNum(body.peak_lng)),
    tagline: optStr(str(body.tagline), 300),
    description: optStr(str(body.description), 8000),
    climb_status: optStr(str(body.climb_status), 100),
    best_season: optStr(str(body.best_season), 100),
    ticket_domestic: optStr(str(body.ticket_domestic), 100),
    ticket_foreign: optStr(str(body.ticket_foreign), 100),
    ticket_note: optStr(str(body.ticket_note), 500),
    photo_url: optStr(str(body.photo_url), 300),
    model_3d_url: optStr(str(body.model_3d_url), 300),
    is_published: boolError(nullableBool(body.is_published)),
    sort_order: intError(body.sort_order, { min: 0 }),
  };
  throwIfErrors(errors);
  return pick(body, [
    ['slug', str], ['name', str], ['regency', str],
    ['elevation_mdpl', (v) => (v == null || v === '' ? null : Math.round(Number(v)))],
    ['peak_lat', nullableNum], ['peak_lng', nullableNum],
    ['tagline', str], ['description', str], ['climb_status', str], ['best_season', str],
    ['ticket_domestic', str], ['ticket_foreign', str], ['ticket_note', str],
    ['photo_url', str], ['model_3d_url', str],
    ['is_published', (v) => (v == null || v === '' ? 1 : Number(v) ? 1 : 0)],
    ['sort_order', (v) => (v == null || v === '' ? 0 : Math.round(Number(v)))],
  ]);
}

export function validateTrail(body) {
  const errors = {
    name: reqStr(str(body.name)),
    regency: optStr(str(body.regency), 200),
    verification_status: enumError(str(body.verification_status), ['resmi', 'terdaftar', 'belum']),
    is_open: boolError(nullableBool(body.is_open)),
    closed_note: optStr(str(body.closed_note), 500),
    estimated_duration: optStr(str(body.estimated_duration), 100),
    difficulty: enumError(str(body.difficulty), DIFFICULTIES),
    notes: optStr(str(body.notes), 2000),
    basecamp_lat: latLngError(nullableNum(body.basecamp_lat)),
    basecamp_lng: lngError(nullableNum(body.basecamp_lng)),
    sort_order: intError(body.sort_order, { min: 0 }),
  };
  throwIfErrors(errors);
  return pick(body, [
    ['name', str], ['regency', str],
    ['verification_status', (v) => (v == null || v === '' ? 'belum' : str(v))],
    ['is_open', (v) => (v == null || v === '' ? 1 : Number(v) ? 1 : 0)],
    ['closed_note', str], ['estimated_duration', str], ['difficulty', str], ['notes', str],
    ['basecamp_lat', nullableNum], ['basecamp_lng', nullableNum],
    ['sort_order', (v) => (v == null || v === '' ? 0 : Math.round(Number(v)))],
  ]);
}

export function validatePost(body) {
  const errors = {
    seq: intError(body.seq, { min: 0 }) ?? (body.seq == null ? 'required' : null),
    kind: enumError(str(body.kind), KINDS),
    name: reqStr(str(body.name)),
    elevation_mdpl: intError(body.elevation_mdpl, { min: 0, max: 9000 }) ?? (body.elevation_mdpl == null ? 'required' : null),
    distance_km: numError(nullableNum(body.distance_km), { min: 0, max: 500 }),
    note: optStr(str(body.note), 500),
    lat: latLngError(nullableNum(body.lat)),
    lng: lngError(nullableNum(body.lng)),
  };
  throwIfErrors(errors);
  return pick(body, [
    ['seq', (v) => Math.round(Number(v))],
    ['kind', (v) => (v == null || v === '' ? 'pos' : str(v))],
    ['name', str],
    ['elevation_mdpl', (v) => Math.round(Number(v))],
    ['distance_km', nullableNum],
    ['note', str], ['lat', nullableNum], ['lng', nullableNum],
  ]);
}

// ---------- Pemasangan rute ----------

export function registerAdminRoutes(app, db) {
  const notFound = () => {
    throw new HttpError(404, 'not_found');
  };

  // ----- Mountains -----
  app.get('/api/admin/mountains', (req, res) => {
    const all = req.query.all === '1';
    const rows = db
      .prepare(
        `SELECT m.*, (SELECT COUNT(*) FROM trails t WHERE t.mountain_id = m.id) AS trail_count
         FROM mountains m ${all ? '' : 'WHERE m.is_published = 1'} ORDER BY m.sort_order, m.id`,
      )
      .all();
    res.json(rows);
  });

  app.get('/api/admin/mountains/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM mountains WHERE id = ?').get(req.params.id);
    if (!row) notFound();
    res.json(row);
  });

  app.post('/api/admin/mountains', (req, res) => {
    const p = validateMountain(req.body ?? {});
    try {
      const info = db
        .prepare(
          `INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description,
             climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url,
             is_published, sort_order, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          p.slug, p.name, p.regency, p.elevation_mdpl, p.peak_lat, p.peak_lng, p.tagline ?? '', p.description ?? '',
          p.climb_status ?? 'Buka', p.best_season ?? '', p.ticket_domestic ?? '', p.ticket_foreign ?? '',
          p.ticket_note ?? '', p.photo_url, p.model_3d_url, p.is_published, p.sort_order, now(),
        );
      res.status(201).json(db.prepare('SELECT * FROM mountains WHERE id = ?').get(info.lastInsertRowid));
    } catch (err) {
      rethrowUnique(err, 'slug');
    }
  });

  app.put('/api/admin/mountains/:id', (req, res) => {
    const id = req.params.id;
    if (!db.prepare('SELECT 1 FROM mountains WHERE id = ?').get(id)) notFound();
    const p = validateMountain(req.body ?? {});
    try {
      db.prepare(
        `UPDATE mountains SET slug = ?, name = ?, regency = ?, elevation_mdpl = ?, peak_lat = ?, peak_lng = ?,
           tagline = ?, description = ?, climb_status = ?, best_season = ?, ticket_domestic = ?, ticket_foreign = ?,
           ticket_note = ?, photo_url = ?, model_3d_url = ?, is_published = ?, sort_order = ?, updated_at = ?
         WHERE id = ?`,
      ).run(
        p.slug, p.name, p.regency, p.elevation_mdpl, p.peak_lat, p.peak_lng, p.tagline ?? '', p.description ?? '',
        p.climb_status ?? 'Buka', p.best_season ?? '', p.ticket_domestic ?? '', p.ticket_foreign ?? '',
        p.ticket_note ?? '', p.photo_url, p.model_3d_url, p.is_published, p.sort_order, now(), id,
      );
      res.json(db.prepare('SELECT * FROM mountains WHERE id = ?').get(id));
    } catch (err) {
      rethrowUnique(err, 'slug');
    }
  });

  app.delete('/api/admin/mountains/:id', (req, res) => {
    const info = db.prepare('DELETE FROM mountains WHERE id = ?').run(req.params.id);
    if (!info.changes) notFound();
    res.json({ ok: true });
  });

  // ----- Trails (bersarang di mountains untuk create & list) -----
  app.get('/api/admin/mountains/:id/trails', (req, res) => {
    if (!db.prepare('SELECT 1 FROM mountains WHERE id = ?').get(req.params.id)) notFound();
    res.json(db.prepare('SELECT * FROM trails WHERE mountain_id = ? ORDER BY sort_order, id').all(req.params.id));
  });

  app.post('/api/admin/mountains/:id/trails', (req, res) => {
    const mountain = db.prepare('SELECT id FROM mountains WHERE id = ?').get(req.params.id);
    if (!mountain) notFound();
    const p = validateTrail(req.body ?? {});
    try {
      const info = db
        .prepare(
          `INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, closed_note,
             estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          mountain.id, p.name, p.regency, p.verification_status, p.is_open, p.closed_note,
          p.estimated_duration, p.difficulty, p.notes, p.basecamp_lat, p.basecamp_lng, p.sort_order, now(),
        );
      res.status(201).json(db.prepare('SELECT * FROM trails WHERE id = ?').get(info.lastInsertRowid));
    } catch (err) {
      rethrowUnique(err, 'name');
    }
  });

  app.put('/api/admin/trails/:id', (req, res) => {
    const id = req.params.id;
    if (!db.prepare('SELECT 1 FROM trails WHERE id = ?').get(id)) notFound();
    const p = validateTrail(req.body ?? {});
    try {
      db.prepare(
        `UPDATE trails SET name = ?, regency = ?, verification_status = ?, is_open = ?, closed_note = ?,
           estimated_duration = ?, difficulty = ?, notes = ?, basecamp_lat = ?, basecamp_lng = ?,
           sort_order = ?, updated_at = ? WHERE id = ?`,
      ).run(
        p.name, p.regency, p.verification_status, p.is_open, p.closed_note, p.estimated_duration,
        p.difficulty, p.notes, p.basecamp_lat, p.basecamp_lng, p.sort_order, now(), id,
      );
      res.json(db.prepare('SELECT * FROM trails WHERE id = ?').get(id));
    } catch (err) {
      rethrowUnique(err, 'name');
    }
  });

  app.delete('/api/admin/trails/:id', (req, res) => {
    const info = db.prepare('DELETE FROM trails WHERE id = ?').run(req.params.id);
    if (!info.changes) notFound();
    res.json({ ok: true });
  });

  // ----- Trail posts (bersarang di trails untuk create & list) -----
  app.get('/api/admin/trails/:id/posts', (req, res) => {
    if (!db.prepare('SELECT 1 FROM trails WHERE id = ?').get(req.params.id)) notFound();
    res.json(db.prepare('SELECT * FROM trail_posts WHERE trail_id = ? ORDER BY seq, id').all(req.params.id));
  });

  app.post('/api/admin/trails/:id/posts', (req, res) => {
    const trail = db.prepare('SELECT id FROM trails WHERE id = ?').get(req.params.id);
    if (!trail) notFound();
    const p = validatePost(req.body ?? {});
    try {
      const info = db
        .prepare(
          `INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note, lat, lng)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(trail.id, p.seq, p.kind, p.name, p.elevation_mdpl, p.distance_km, p.note, p.lat, p.lng);
      res.status(201).json(db.prepare('SELECT * FROM trail_posts WHERE id = ?').get(info.lastInsertRowid));
    } catch (err) {
      rethrowUnique(err, 'seq');
    }
  });

  app.put('/api/admin/posts/:id', (req, res) => {
    const id = req.params.id;
    if (!db.prepare('SELECT 1 FROM trail_posts WHERE id = ?').get(id)) notFound();
    const p = validatePost(req.body ?? {});
    try {
      db.prepare(
        `UPDATE trail_posts SET seq = ?, kind = ?, name = ?, elevation_mdpl = ?, distance_km = ?,
           note = ?, lat = ?, lng = ? WHERE id = ?`,
      ).run(p.seq, p.kind, p.name, p.elevation_mdpl, p.distance_km, p.note, p.lat, p.lng, id);
      res.json(db.prepare('SELECT * FROM trail_posts WHERE id = ?').get(id));
    } catch (err) {
      rethrowUnique(err, 'seq');
    }
  });

  app.delete('/api/admin/posts/:id', (req, res) => {
    const info = db.prepare('DELETE FROM trail_posts WHERE id = ?').run(req.params.id);
    if (!info.changes) notFound();
    res.json({ ok: true });
  });
}
