import { describe, expect, it } from 'vitest';
import { gridAxis, gridHalfWidth, gridIndexOf, solveGrowth } from './grid.ts';

const spec = { n: 385, k: 128, cellM: 32, growth: 1.06 };

describe('grid', () => {
  it('sumbu simetris di sekitar pusat dan seragam di wilayah rapat', () => {
    const axis = gridAxis(spec);
    expect(axis).toHaveLength(385);
    expect(axis[192]).toBe(0);
    expect(axis[320]).toBe(4096);
    expect(axis[64]).toBe(-4096);
    expect(axis[193] - axis[192]).toBe(32);
    expect(axis[384]).toBeGreaterThan(axis[320]);
  });

  it('gridIndexOf membalik gridAxis', () => {
    const axis = gridAxis(spec);
    for (let i = 0; i < axis.length; i += 7) expect(gridIndexOf(spec, axis[i])).toBeCloseTo(i, 6);
  });

  it('posisi di luar kisi di-clamp ke ujung', () => {
    expect(gridIndexOf(spec, 1e9)).toBe(384);
    expect(gridIndexOf(spec, -1e9)).toBe(0);
  });

  it('solveGrowth mencapai lebar setengah target', () => {
    const growth = solveGrowth(385, 128, 32, 30000);
    expect(gridHalfWidth({ ...spec, growth })).toBeCloseTo(30000, 0);
  });

  it('growth 1 bila target tidak lebih lebar daripada wilayah seragam', () => {
    expect(solveGrowth(257, 64, 32, 1000)).toBe(1);
  });

  it('menolak kisi genap atau terlalu kecil untuk wilayah rapatnya', () => {
    expect(() => gridAxis({ n: 384, k: 128, cellM: 32, growth: 1.06 })).toThrow();
    expect(() => gridAxis({ n: 129, k: 128, cellM: 32, growth: 1.06 })).toThrow();
  });
});
