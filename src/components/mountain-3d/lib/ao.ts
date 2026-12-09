// Oklusi langit murah per simpul kisi: sudut horizon di 8 arah diukur dari heightmap,
// dipakai sebagai faktor penggelapan di material (pengganti SSAO yang mahal).
// Dihitung saat terrain dimuat (±30–80 ms untuk kisi 385²) — tanpa berkas tambahan.
import type { GridSpec } from '../types.ts';
import { gridAxis } from './grid.ts';

const AZIMUTHS = 8;
/** Sudut horizon penuh (rad) yang dianggap tertutup total. */
const FULL_OCCLUSION_RAD = 1.1;

export function computeOcclusion(heights: ArrayLike<number>, n: number, spec: GridSpec, step = 5): Uint8Array {
  const axis = gridAxis(spec);
  const at = (i: number, j: number) => {
    const ci = Math.min(n - 1, Math.max(0, i));
    const cj = Math.min(n - 1, Math.max(0, j));
    return heights[cj * n + ci];
  };
  const out = new Uint8Array(n * n);
  const last = n - 1;

  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const h0 = at(i, j);
      let horizon = 0;
      for (let a = 0; a < AZIMUTHS; a++) {
        const ang = (a / AZIMUTHS) * Math.PI * 2;
        const dx = Math.cos(ang);
        const dz = Math.sin(ang);
        for (let s = step; s < n; s += step) {
          const i2 = Math.round(i + dx * s);
          const j2 = Math.round(j + dz * s);
          if (i2 < 0 || j2 < 0 || i2 > last || j2 > last) break;
          const dist = Math.hypot(axis[i2] - axis[i], axis[j2] - axis[j]);
          const rise = at(i2, j2) - h0;
          if (rise > 0) {
            const angle = Math.atan2(rise, dist);
            if (angle > horizon) horizon = angle;
          }
        }
      }
      const occ = Math.min(1, horizon / FULL_OCCLUSION_RAD);
      out[j * n + i] = Math.round((1 - occ) * 255);
    }
  }
  return out;
}
