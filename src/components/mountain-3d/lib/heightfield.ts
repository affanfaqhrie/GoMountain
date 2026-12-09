// Heightmap Int16 satu kisi dan pembacaan bilinearnya. Tanpa dependensi three —
// dipakai runtime dan skrip bake.
import type { GridSpec } from '../types.ts';
import { gridIndexOf } from './grid.ts';

/** Ubah buffer Int16 little-endian menjadi kisi tinggi (baris 0 = utara). */
export function decodeHeights(buffer: ArrayBuffer, n: number): Int16Array {
  const expected = n * n * 2;
  if (buffer.byteLength !== expected) {
    throw new Error(`Ukuran buffer ${buffer.byteLength} byte tidak cocok dengan kisi ${n}×${n} (${expected} byte)`);
  }
  const out = new Int16Array(n * n);
  const view = new DataView(buffer);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true);
  return out;
}

/** Interpolasi bilinear pada kisi; indeks di luar batas di-clamp. fi = indeks timur, fj = indeks selatan. */
export function sampleHeight(h: ArrayLike<number>, n: number, fi: number, fj: number): number {
  const clamp = (v: number) => Math.min(n - 1, Math.max(0, v));
  const i0 = Math.floor(fi);
  const j0 = Math.floor(fj);
  const ti = fi - i0;
  const tj = fj - j0;
  const x0 = clamp(i0);
  const x1 = clamp(i0 + 1);
  const y0 = clamp(j0);
  const y1 = clamp(j0 + 1);
  const a = h[y0 * n + x0] * (1 - ti) * (1 - tj);
  const b = h[y0 * n + x1] * ti * (1 - tj);
  const c = h[y1 * n + x0] * (1 - ti) * tj;
  const d = h[y1 * n + x1] * ti * tj;
  return a + b + c + d;
}

/** Ketinggian terrain pada koordinat lokal meter (x = timur, z = selatan). */
export function heightAtLocalM(
  heights: Int16Array,
  spec: GridSpec,
  xM: number,
  zM: number,
): number {
  return sampleHeight(heights, spec.n, gridIndexOf(spec, xM), gridIndexOf(spec, zM));
}
