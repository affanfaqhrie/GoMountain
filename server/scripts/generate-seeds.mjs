#!/usr/bin/env node
// Generator seed SQL dari src/data/data.json (dijalankan sekali; hasilnya di-commit).
//   node server/scripts/generate-seeds.mjs
// Menghasilkan:
//   server/db/seeds/001_status_verifikasi.sql
//   server/db/seeds/002_gunung_jawa_tengah.sql
//   server/db/seeds/003_rute_jalur.sql
// 004_merapi_lawu.sql ditulis manual (tidak ada di data.json).
// Aman dijalankan ulang: menimpa ketiga berkas hasil generasi dengan isi yang sama.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEEDS = join(ROOT, 'server', 'db', 'seeds');
const data = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'data.json'), 'utf8'));

const esc = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

// Foto kartu mengikuti pemetaan yang sudah ada di src/components/Peak.jsx.
const PHOTOS = {
  merbabu: '/merbabu.jpg',
  prau: '/prau.jpg',
  sindoro: '/sindoro.jpg',
  sumbing: '/sumbing.jpg',
  slamet: '/slamet.jpg',
  andong: '/andong.jpg',
};

// ---------- 001: status verifikasi ----------
const s001 = [
  '-- Status verifikasi jalur — dipetakan dari data.statusInfo (data.json).',
  '-- Dijalankan sebelum seed gunung karena trails beralih ke tabel ini.',
  'BEGIN;',
  ...Object.entries(data.statusInfo).map(
    ([code, v]) =>
      `INSERT OR IGNORE INTO verification_statuses (code, label, description) VALUES (${esc(code)}, ${esc(v.label)}, ${esc(v.ket)});`,
  ),
  'COMMIT;',
  '',
].join('\n');

// ---------- 002: gunung, jalur, pos ----------
const s002 = [
  '-- Gunung, jalur, dan pos Jawa Tengah — dipetakan persis dari data.json.',
  '-- kind pos: pos pertama = basecamp, pos terakhir = puncak (konvensi penempatan marker 3D).',
  'BEGIN;',
];
for (const [i, g] of data.gunung.entries()) {
  const photo = PHOTOS[g.slug] ?? null;
  const model3d = existsSync(join(ROOT, 'public', 'terrain', `${g.slug}.json`)) ? `/terrain/${g.slug}.json` : null;
  s002.push(
    `INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)`,
    `VALUES (${esc(g.slug)}, ${esc(g.nama)}, ${esc(g.kabupaten)}, ${g.tinggi}, ${g.puncak?.lat ?? 'NULL'}, ${g.puncak?.lng ?? 'NULL'}, ${esc(g.tagline)}, ${esc(g.deskripsi)}, ${esc(g.status)}, ${esc(g.musim)}, ${esc(g.htm?.domestik)}, ${esc(g.htm?.mancanegara)}, ${esc(g.htm?.catatan)}, ${esc(photo)}, ${esc(model3d)}, 1, ${i});`,
  );
  for (const [ji, j] of g.jalur.entries()) {
    const cols =
      'mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order';
    const vals = [
      `(SELECT id FROM mountains WHERE slug = ${esc(g.slug)})`,
      esc(j.nama),
      esc(j.lokasi),
      esc(j.status ?? 'belum'),
      String(j.buka === undefined ? 1 : j.buka ? 1 : 0),
      esc(j.durasi),
      esc(j.tingkat),
      esc(j.catatan),
      j.basecamp ? String(j.basecamp.lat) : 'NULL',
      j.basecamp ? String(j.basecamp.lng) : 'NULL',
      String(ji),
    ].join(', ');
    s002.push(`INSERT INTO trails (${cols}) VALUES (${vals});`);
    for (const [pi, p] of j.pos.entries()) {
      const kind = pi === 0 ? 'basecamp' : pi === j.pos.length - 1 ? 'puncak' : 'pos';
      s002.push(
        `INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (`,
        `  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = ${esc(g.slug)}) AND name = ${esc(j.nama)}),`,
        `  ${pi}, ${esc(kind)}, ${esc(p.nama)}, ${p.mdpl}, ${esc(p.ket)});`,
      );
    }
  }
}
s002.push('COMMIT;', '');

// ---------- 003: geometri jalur ----------
const s003 = [
  '-- Garis jalur (koordinat OpenStreetMap) — dipetakan dari data.trails.',
  '-- Kunci lama "slug:Jalur" dipecah menjadi kolom: mountain_id (via slug) + name jalur.',
  'BEGIN;',
];
for (const [key, pts] of Object.entries(data.trails)) {
  const [slug, nama] = key.split(/:(.+)/);
  s003.push(
    `UPDATE trails SET route_json = ${esc(JSON.stringify(pts))}`,
    `WHERE mountain_id = (SELECT id FROM mountains WHERE slug = ${esc(slug)}) AND name = ${esc(nama)};`,
  );
}
s003.push('COMMIT;', '');

mkdirSync(SEEDS, { recursive: true });
writeFileSync(join(SEEDS, '001_status_verifikasi.sql'), s001);
writeFileSync(join(SEEDS, '002_gunung_jawa_tengah.sql'), s002.join('\n'));
writeFileSync(join(SEEDS, '003_rute_jalur.sql'), s003.join('\n'));
console.log(
  `✓ seed ditulis: ${data.gunung.length} gunung, ${data.gunung.reduce((n, g) => n + g.jalur.length, 0)} jalur, ${Object.keys(data.trails).length} garis jalur`,
);
