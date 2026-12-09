// Profil ketinggian sepanjang jalur: dipakai grafik elevasi (mode 2D maupun 3D) dan pencarian titik.
import type { ProfilePoint } from '../types.ts';
export function buildProfile(cum: readonly number[], elev: readonly number[], maxPoints = 96): ProfilePoint[] {
  const n = Math.min(cum.length, elev.length);
  if (n === 0) return [];
  if (n <= maxPoints) {
    const out: ProfilePoint[] = [];
    for (let i = 0; i < n; i++) out.push({ distM: cum[i], elevM: elev[i] });
    return out;
  }
  const total = cum[n - 1];
  const out: ProfilePoint[] = [];
  let seg = 0;
  for (let s = 0; s < maxPoints; s++) {
    const d = (s / (maxPoints - 1)) * total;
    while (seg < n - 2 && cum[seg + 1] < d) seg++;
    const len = cum[seg + 1] - cum[seg];
    const t = len > 0 ? (d - cum[seg]) / len : 0;
    out.push({ distM: d, elevM: elev[seg] + (elev[seg + 1] - elev[seg]) * t });
  }
  return out;
}

/** Ketinggian profil pada jarak tertentu (linier antar titik; di luar batas mengikuti ujung). */
export function elevationAt(profile: readonly ProfilePoint[], distM: number): number {
  if (profile.length === 0) return NaN;
  if (distM <= profile[0].distM) return profile[0].elevM;
  const last = profile[profile.length - 1];
  if (distM >= last.distM) return last.elevM;
  let lo = 0;
  let hi = profile.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (profile[mid].distM <= distM) lo = mid;
    else hi = mid;
  }
  const a = profile[lo];
  const b = profile[hi];
  const t = b.distM === a.distM ? 0 : (distM - a.distM) / (b.distM - a.distM);
  return a.elevM + (b.elevM - a.elevM) * t;
}

/** Indeks pecahan titik jalur pada jarak tertentu (dipakai penanda kursor grafik ↔ jalur 3D). */
export function vertexAtDistance(cum: readonly number[], distM: number): number {
  if (cum.length === 0) return 0;
  if (distM <= 0) return 0;
  if (distM >= cum[cum.length - 1]) return cum.length - 1;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < distM) i++;
  const seg = cum[i] - cum[i - 1];
  return i - 1 + (seg > 0 ? (distM - cum[i - 1]) / seg : 0);
}
