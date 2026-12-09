// Kisi non-seragam satu sumbu: sampel rapat dan seragam di tengah (2k+1 titik, jarak cellM),
// lalu di luarnya jarak antar-sampel tumbuh secara geometri (rasio growth) sampai ke tepi.
// Satu kisi tanpa jahitan ini menggantikan "ubin inti + ubin sekitar": detail di tengah, luas di tepi.
import type { GridSpec } from '../types.ts';

function validate(spec: GridSpec): void {
  const c = (spec.n - 1) / 2;
  if (!Number.isInteger(c)) throw new Error(`Jumlah sampel kisi harus ganjil (n=${spec.n})`);
  if (!Number.isInteger(spec.k) || spec.k < 1 || spec.k >= c) {
    throw new Error(`Wilayah rapat k=${spec.k} harus bilangan bulat 1..${c - 1}`);
  }
  if (!(spec.cellM > 0) || !(spec.growth >= 1)) throw new Error('cellM harus > 0 dan growth >= 1');
}

// Jarak (meter) dari pusat untuk sampel ke-d dari indeks pusat.
function offsetAt(d: number, spec: GridSpec): number {
  const { k, cellM, growth } = spec;
  if (d <= k || growth === 1) return d * cellM;
  return k * cellM + (cellM * (growth ** (d - k) - 1)) / (growth - 1);
}

/** Posisi meter tiap indeks sumbu, simetris di sekitar pusat (indeks tengah = 0) dan monoton naik. */
export function gridAxis(spec: GridSpec): Float64Array {
  validate(spec);
  const c = (spec.n - 1) / 2;
  const axis = new Float64Array(spec.n);
  for (let i = 0; i < spec.n; i++) {
    const d = i - c;
    axis[i] = Math.sign(d) * offsetAt(Math.abs(d), spec);
  }
  return axis;
}

/** Setengah lebar total kisi (meter), yaitu jarak sampel terluar dari pusat. */
export function gridHalfWidth(spec: GridSpec): number {
  validate(spec);
  return offsetAt((spec.n - 1) / 2, spec);
}

/** Indeks pecahan pada sumbu untuk sebuah posisi meter; di-clamp ke [0, n-1] (kebalikan gridAxis). */
export function gridIndexOf(spec: GridSpec, posM: number): number {
  validate(spec);
  const { k, cellM, growth, n } = spec;
  const c = (n - 1) / 2;
  const x = Math.abs(posM);
  if (x >= offsetAt(c, spec)) return posM > 0 ? n - 1 : 0;
  let d: number;
  if (x <= k * cellM || growth === 1) d = x / cellM;
  else d = k + Math.log(1 + ((x - k * cellM) * (growth - 1)) / cellM) / Math.log(growth);
  return Math.min(n - 1, Math.max(0, c + Math.sign(posM) * d));
}

/** Rasio pertumbuhan agar sampel terluar tepat berjarak halfWidthM dari pusat (1 bila tak perlu tumbuh). */
export function solveGrowth(n: number, k: number, cellM: number, halfWidthM: number): number {
  const outer = (n - 1) / 2 - k;
  const target = (halfWidthM - k * cellM) / cellM;
  if (outer <= 0 || target <= outer) return 1;
  const series = (r: number) => (r ** outer - 1) / (r - 1); // monoton naik pada r
  let lo = 1 + 1e-9;
  let hi = 2;
  while (series(hi) < target) hi *= 1.5;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (series(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
