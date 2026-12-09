// Matematika geografis bersama: dipakai komponen 3D di peramban dan skrip bake.
// Sintaks harus tetap bisa dihapus sebagai tipe (tanpa enum/namespace) dan import memakai ekstensi .ts.
import type { LatLng } from '../types.ts';

const EARTH_RADIUS_M = 6371000;
const DEG = Math.PI / 180;

/** Meter per derajat lintang (bola bumi rata-rata). */
export const M_PER_DEG_LAT: number = EARTH_RADIUS_M * DEG;

/** Meter per derajat bujur pada sebuah lintang. */
export function mPerDegLng(lat: number): number {
  return M_PER_DEG_LAT * Math.cos(lat * DEG);
}

/** Jarak lingkaran besar antara dua titik [lat, lng], dalam meter. */
export function haversineM(a: LatLng, b: LatLng): number {
  const dLat = (b[0] - a[0]) * DEG;
  const dLng = (b[1] - a[1]) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Jarak kumulatif sepanjang lintasan (meter); selalu diawali 0 dan sama panjang dengan `points`. */
export function cumulativeDistanceM(points: readonly LatLng[]): number[] {
  const cum = new Array<number>(points.length);
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) total += haversineM(points[i - 1], points[i]);
    cum[i] = total;
  }
  return cum;
}

/** Titik tengah kotak pembatas sekumpulan titik. */
export function bboxCenter(points: readonly LatLng[]): LatLng {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of points) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
}

/** Hash FNV-1a 32-bit atas sebuah teks; hasil 8 digit heksadesimal. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Hash FNV-1a 32-bit atas koordinat seluruh jalur sebuah gunung (dibulatkan 6 desimal).
 * Dipakai skrip bake dan runtime untuk mendeteksi data.json yang berubah tanpa bake ulang.
 */
export function trailsHash(trails: readonly LatLng[][]): string {
  const point = ([lat, lng]: LatLng) => `${lat.toFixed(6)},${lng.toFixed(6)};`;
  return fnv1a(trails.map((trail) => `${trail.map(point).join('')}|`).join(''));
}

/**
 * Hash seluruh jalur ber geometri, diurutkan menurut nama — hasilnya sama di skrip bake
 * dan di runtime apa pun jalur yang sedang aktif.
 */
export function namedTrailsHash(trails: readonly { nama: string; pts: LatLng[] }[]): string {
  const byName = (a: { nama: string }, b: { nama: string }) => (a.nama < b.nama ? -1 : a.nama > b.nama ? 1 : 0);
  return trailsHash([...trails].sort(byName).map((trail) => trail.pts));
}
