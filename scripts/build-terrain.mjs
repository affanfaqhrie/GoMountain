#!/usr/bin/env node
// Bake terrain 3D: data.json + terrain3d.json →
//   public/terrain/{slug}.bin                 heightmap Int16 little-endian (kisi non-seragam, baris 0 = utara)
//   public/terrain/{slug}.json                metadata (lihat TerrainMeta di types.ts)
//   src/data/derived/routes3d/{slug}.json     data turunan jalur (jarak kumulatif, profil, marker)
//
// Butuh Node ≥ 22.18 (penghapusan tipe bawaan untuk modul .ts bersama). Tanpa dependensi baru:
// dekoder PNG tertanam di bawah. Pemakaian:
//   node scripts/build-terrain.mjs            → semua gunung di terrain3d.json
//   node scripts/build-terrain.mjs merbabu    → satu gunung
import { inflateSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bboxCenter, cumulativeDistanceM, mPerDegLng, M_PER_DEG_LAT, namedTrailsHash } from '../src/components/mountain-3d/lib/geo.ts';
import { gridAxis, gridHalfWidth, gridIndexOf, solveGrowth } from '../src/components/mountain-3d/lib/grid.ts';
import { sampleHeight } from '../src/components/mountain-3d/lib/heightfield.ts';
import { buildProfile } from '../src/components/mountain-3d/lib/profile.ts';
import { placeMarkers } from '../src/components/mountain-3d/lib/markers.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TILE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const CACHE = join(ROOT, 'node_modules', '.cache', 'gomountain-terrain');
const ZOOM = 13; // ±19 m/piksel di khatulistiwa — cukup untuk sampel kisi terkecil (30–52 m)
const PEAK_RADIUS_M = 2500; // radius pencarian puncak DEM di sekitar koordinat puncak resmi

const data = JSON.parse(readFileSync(join(ROOT, 'src/data/data.json'), 'utf8'));
const configs = JSON.parse(readFileSync(join(ROOT, 'src/data/terrain3d.json'), 'utf8'));
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(configs);

// ---------- dekoder PNG (8-bit RGB non-interlaced) ----------
function decodePng(buf) {
  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const chunk = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
      interlace = chunk[12];
    } else if (type === 'IDAT') idat.push(chunk);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`PNG tile tidak didukung: depth=${bitDepth} color=${colorType} interlace=${interlace}`);
  }
  const bpp = colorType === 2 ? 3 : 4;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(height * stride);
  let p = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[p++];
    const row = out.subarray(y * stride, (y + 1) * stride);
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = x >= bpp && prev ? prev[x - bpp] : 0;
      let v = raw[p++];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(b - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + b - 2 * c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error(`filter PNG tidak dikenal: ${filter}`);
      row[x] = v & 255;
    }
  }
  return { width, height, bpp, data: out };
}

// ---------- unduh tile dengan cache + percobaan ulang ----------
async function downloadTile(z, x, y) {
  const file = join(CACHE, String(z), String(x), `${y}.png`);
  if (existsSync(file)) {
    const cached = readFileSync(file);
    if (cached.length > 64 && cached.toString('latin1', cached.length - 8, cached.length - 4) === 'IEND') return cached;
  }
  const url = `${TILE_URL}/${z}/${x}/${y}.png`;
  let lastErr;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw new Error(`tile ${z}/${x}/${y}: ${lastErr?.message ?? lastErr}`);
}

// Mosai ketinggian (meter) untuk kotak lat/lng; interpolasi bilinear pada pusat piksel.
async function loadMosaic(latMin, latMax, lngMin, lngMax) {
  const world = 2 ** ZOOM * 256;
  const lngToX = (lng) => ((lng + 180) / 360) * world;
  const latToY = (lat) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * world;
  };
  const x0 = Math.floor(lngToX(lngMin) / 256);
  const x1 = Math.floor(lngToX(lngMax) / 256);
  const y0 = Math.floor(latToY(latMax) / 256);
  const y1 = Math.floor(latToY(latMin) / 256);
  const tiles = [];
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) tiles.push({ tx, ty });

  let downloaded = 0;
  const bufs = [];
  const queue = [...tiles];
  async function worker() {
    while (queue.length) {
      const t = queue.shift();
      const buf = await downloadTile(ZOOM, t.tx, t.ty);
      bufs.push({ ...t, buf });
      downloaded++;
      process.stdout.write(`\r  tile ${downloaded}/${tiles.length}`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  process.stdout.write('\n');

  const w = (x1 - x0 + 1) * 256;
  const h = (y1 - y0 + 1) * 256;
  const elev = new Float32Array(w * h);
  let bytes = 0;
  for (const { tx, ty, buf } of bufs) {
    bytes += buf.length;
    const img = decodePng(buf);
    const ox = (tx - x0) * 256;
    const oy = (ty - y0) * 256;
    for (let py = 0; py < 256; py++) {
      let si = py * 256 * img.bpp;
      let di = (oy + py) * w + ox;
      for (let px = 0; px < 256; px++, si += img.bpp, di++) {
        // Pengodean Terrarium: elevasi = R*256 + G + B/256 − 32768
        elev[di] = img.data[si] * 256 + img.data[si + 1] + img.data[si + 2] / 256 - 32768;
      }
    }
  }
  const oX = x0 * 256;
  const oY = y0 * 256;
  const at = ([lat, lng]) => {
    const u = lngToX(lng) - oX - 0.5;
    const v = latToY(lat) - oY - 0.5;
    const xi = Math.floor(u);
    const yi = Math.floor(v);
    const fu = u - xi;
    const fv = v - yi;
    const g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? NaN : elev[y * w + x]);
    return g(xi, yi) * (1 - fu) * (1 - fv) + g(xi + 1, yi) * fu * (1 - fv) + g(xi, yi + 1) * (1 - fu) * fv + g(xi + 1, yi + 1) * fu * fv;
  };
  return { at, tiles: tiles.length, bytes, w, h };
}

// ---------- bake per gunung ----------
async function bake(slug) {
  const config = configs[slug];
  if (!config) throw new Error(`tidak ada konfigurasi terrain3d untuk ${slug}`);
  const g = data.gunung.find((x) => x.slug === slug);
  if (!g) throw new Error(`tidak ada gunung ${slug} di data.json`);

  const { n, k, cellM } = config;
  const halfWidthM = config.halfWidthKm * 1000;
  const growth = solveGrowth(n, k, cellM, halfWidthM);
  const spec = { n, k, cellM, growth };
  const axis = gridAxis(spec);

  // Kumpulkan semua titik yang harus tercakup: jalur bergaris, basecamp, puncak.
  const points = [[g.puncak.lat, g.puncak.lng]];
  const trailByName = {};
  for (const j of g.jalur) {
    const pts = data.trails[`${slug}:${j.nama}`];
    if (pts) {
      trailByName[j.nama] = pts;
      points.push(...pts);
    }
    if (j.basecamp) points.push([j.basecamp.lat, j.basecamp.lng]);
  }
  const center = bboxCenter(points);

  // Validasi cakupan: semua titik harus masuk kisi.
  const mLng = mPerDegLng(center[0]);
  const halfNeeded = Math.max(
    ...points.map(([lat, lng]) => Math.hypot((lng - center[1]) * mLng, (center[0] - lat) * M_PER_DEG_LAT)),
  );
  if (halfNeeded + 500 > halfWidthM) {
    throw new Error(`${slug}: butuh halfWidth ≥ ${((halfNeeded + 500) / 1000).toFixed(1)} km, konfigurasi ${config.halfWidthKm} km`);
  }

  const latMin = center[0] - halfWidthM / M_PER_DEG_LAT;
  const latMax = center[0] + halfWidthM / M_PER_DEG_LAT;
  const lngMin = center[1] - halfWidthM / mLng;
  const lngMax = center[1] + halfWidthM / mLng;
  console.log(`▶ ${slug}: kisi ${n}² (rapat ${2 * k + 1}×, ${cellM} m), half ${config.halfWidthKm} km (growth ${growth.toFixed(4)}), pusat ${center.map((v) => v.toFixed(4)).join(', ')}`);
  console.log(`  box ${((latMax - latMin) * M_PER_DEG_LAT / 1000).toFixed(1)} × ${((lngMax - lngMin) * mLng / 1000).toFixed(1)} km @ z${ZOOM}`);
  const mosaic = await loadMosaic(latMin, latMax, lngMin, lngMax);
  console.log(`  mosai ${mosaic.w}×${mosaic.h} px dari ${mosaic.tiles} tile (${(mosaic.bytes / 1024).toFixed(0)} KB)`);

  // Sampel kisi (baris 0 = utara: axis[j] positif = selatan → lat menurun).
  const grid = new Float32Array(n * n);
  let maxGrid = -Infinity;
  let minGrid = Infinity;
  for (let j = 0; j < n; j++) {
    const lat = center[0] - axis[j] / M_PER_DEG_LAT;
    for (let i = 0; i < n; i++) {
      const lng = center[1] + axis[i] / mLng;
      const v = mosaic.at([lat, lng]);
      if (!Number.isFinite(v)) throw new Error(`${slug}: sampel DEM NaN pada indeks ${i},${j}`);
      grid[j * n + i] = v;
      if (v > maxGrid) maxGrid = v;
      if (v < minGrid) minGrid = v;
    }
  }
  // Maksimum DEM di sekitar titik puncak resmi (radius 2,5 km) → koreksi seragam agar PUNCAK = tinggi resmi
  // (data.json tetap satu sumber kebenaran). Bukan maksimum seluruh kisi: kotak bisa memuat tetangga
  // yang lebih tinggi (lereng Merbabu di kotak Andong), dan koordinat puncak resmi bisa meleset beberapa
  // ratus meter dari puncak DEM — maksimum lokal mentoleransi keduanya.
  const peakX = (g.puncak.lng - center[1]) * mLng;
  const peakZ = (center[0] - g.puncak.lat) * M_PER_DEG_LAT;
  let localMax = -Infinity;
  for (let j = 0; j < n; j++) {
    const dz = axis[j] - peakZ;
    for (let i = 0; i < n; i++) {
      if (Math.hypot(axis[i] - peakX, dz) <= PEAK_RADIUS_M && grid[j * n + i] > localMax) localMax = grid[j * n + i];
    }
  }
  if (!Number.isFinite(localMax)) throw new Error(`${slug}: tidak ada sampel kisi di sekitar puncak`);
  const demAtPoint = mosaic.at([g.puncak.lat, g.puncak.lng]);
  const demPeakM = Math.round(localMax);
  const offset = g.tinggi - demPeakM;
  for (let i = 0; i < grid.length; i++) grid[i] += offset;

  const clamped = new Int16Array(n * n);
  for (let i = 0; i < grid.length; i++) clamped[i] = Math.max(-32768, Math.min(32767, Math.round(grid[i])));

  mkdirSync(join(ROOT, 'public/terrain'), { recursive: true });
  const binPath = join(ROOT, `public/terrain/${slug}.bin`);
  writeFileSync(binPath, Buffer.from(clamped.buffer));
  const peakAfter = Math.round(demPeakM + offset);
  if (peakAfter !== g.tinggi) throw new Error(`${slug}: puncak setelah koreksi ${peakAfter} ≠ ${g.tinggi}`);

  // Data turunan per jalur. Hash diurutkan menurut nama jalur (lihat namedTrailsHash).
  const hash = namedTrailsHash(Object.entries(trailByName).map(([nama, pts]) => ({ nama, pts })));
  const derived = {};
  const report = [];
  for (const j of g.jalur) {
    const pts = trailByName[j.nama];
    if (!pts) {
      report.push(`  - ${j.nama}: tanpa geometri (dilewati)`);
      continue;
    }
    const cum = cumulativeDistanceM(pts);
    // Sampling sama persis dengan runtime (gridIndexOf + bilinear pada kisi non-seragam).
    const elevs = pts.map(([lat, lng]) => {
      const x = (lng - center[1]) * mLng;
      const z = (center[0] - lat) * M_PER_DEG_LAT;
      return sampleHeight(clamped, n, gridIndexOf(spec, x), gridIndexOf(spec, z));
    });
    const markers = placeMarkers({ trail: pts, cum, elev: elevs, pos: j.pos, peak: [g.puncak.lat, g.puncak.lng] });
    derived[j.nama] = { totalM: cum[cum.length - 1], profile: buildProfile(cum, elevs, 96), markers };
    const posOk = markers.length === Math.max(j.pos.length, 2);
    report.push(`  - ${j.nama}: ${pts.length} titik, ${(cum[cum.length - 1] / 1000).toFixed(1)} km, marker ${markers.length}/${Math.max(j.pos.length, 2)}${posOk ? '' : ' ⚠'}`);
  }

  mkdirSync(join(ROOT, 'src/data/derived/routes3d'), { recursive: true });
  writeFileSync(join(ROOT, `src/data/derived/routes3d/${slug}.json`), JSON.stringify(derived));

  const meta = {
    version: 1,
    slug,
    source: 'AWS Open Data Terrain Tiles (Terrarium, SRTM 1-arcsec) — s3.amazonaws.com/elevation-tiles-prod',
    center: { lat: center[0], lng: center[1] },
    grid: { n, k, cellM, growth },
    halfWidthM,
    heightsFile: `/terrain/${slug}.bin`,
    verticalOffsetM: Math.round(offset * 10) / 10,
    officialPeakM: g.tinggi,
    demPeakM,
    trailHash: hash,
    generatedAt: new Date().toISOString(),
  };
  writeFileSync(join(ROOT, `public/terrain/${slug}.json`), JSON.stringify(meta));

  console.log(report.join('\n'));
  console.log(`  DEM: di titik puncak ${Math.round(demAtPoint)} m, maks lokal ${demPeakM} m (maks kisi ${Math.round(maxGrid)} m) → koreksi ${offset >= 0 ? '+' : ''}${offset.toFixed(1)} m → puncak ${peakAfter} m (resmi ${g.tinggi} m)`);
  console.log(`  keluaran: ${(n * n * 2 / 1024).toFixed(0)} KB bin + ${(JSON.stringify(derived).length / 1024).toFixed(1)} KB derived`);
}

for (const slug of slugs) {
  await bake(slug);
}
console.log(`\n✓ ${slugs.length} gunung selesai di-bake`);
