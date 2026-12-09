// Sidik jari data yang menentukan hasil bake 3D tiap jalur.
// Fungsi yang sama dipakai server (sidik jari data saat ini), skrip bake (ditulis ke berkas
// turunan), dan Detail.jsx (membandingkan keduanya). Hasil bake hanya dipakai bila cocok,
// sehingga pos atau jalur yang diedit dari dashboard tidak pernah dipasangkan dengan
// profil dan marker hasil bake yang sudah tidak sesuai.
import type { LatLng } from '../types.ts';
import { bboxCenter, fnv1a } from './geo.ts';

export interface BakePost {
  mdpl: number;
  lat?: number;
  lng?: number;
}

export interface BakeTrail {
  nama: string;
  /** Garis jalur; jalur tanpa garis (kurang dari 2 titik) tidak di-bake. */
  pts: readonly LatLng[];
  basecamp?: LatLng | null;
  pos: readonly BakePost[];
}

export interface BakeMountain {
  /** Tinggi resmi (mdpl) — dipakai koreksi seragam terrain. */
  tinggi: number;
  puncak: LatLng;
  jalur: readonly BakeTrail[];
}

// 6 desimal, selaras dengan trailsHash di geo.ts.
const point = ([lat, lng]: LatLng) => `${lat.toFixed(6)},${lng.toFixed(6)}`;

/**
 * Sidik jari tiap jalur bergaris, dikelompokkan menurut nama jalur.
 * Berisi semua masukan placeMarkers/buildProfile: tinggi resmi, pusat kisi (kotak pembatas
 * seluruh jalur, basecamp, dan puncak — seperti skrip bake), puncak, garis, basecamp, dan
 * urutan + ketinggian pos. Nama dan keterangan pos tidak masuk karena tidak memengaruhi hasil.
 */
export function bakeFingerprints(m: BakeMountain): { center: LatLng; fp: Record<string, string> } {
  const points: LatLng[] = [m.puncak];
  for (const j of m.jalur) {
    points.push(...j.pts);
    if (j.basecamp) points.push(j.basecamp);
  }
  const center = bboxCenter(points);
  const head = `t:${m.tinggi}|c:${point(center)}|p:${point(m.puncak)}`;

  const fp: Record<string, string> = {};
  for (const j of m.jalur) {
    if (j.pts.length < 2) continue;
    const text = [
      head,
      `b:${j.basecamp ? point(j.basecamp) : '-'}`,
      `g:${j.pts.map(point).join(';')}`,
      `o:${j.pos.map((p) => `${p.mdpl},${p.lat ?? ''},${p.lng ?? ''}`).join(';')}`,
    ].join('|');
    fp[j.nama] = fnv1a(text);
  }
  return { center, fp };
}
