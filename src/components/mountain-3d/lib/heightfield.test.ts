import { describe, expect, it } from 'vitest';
import { decodeHeights, sampleHeight } from './heightfield.ts';

// Kisi 3×3 dengan bukit di tengah.
const hill = [0, 10, 0, 10, 50, 10, 0, 10, 0];

describe('heightfield', () => {
  it('sampleHeight membaca nilai tepat di simpul kisi', () => {
    expect(sampleHeight(hill, 3, 0, 0)).toBe(0);
    expect(sampleHeight(hill, 3, 1, 1)).toBe(50);
    expect(sampleHeight(hill, 3, 2, 2)).toBe(0);
  });

  it('sampleHeight menginterpolasi bilinear di antara simpul', () => {
    expect(sampleHeight(hill, 3, 0.5, 0.5)).toBe(17.5);
    expect(sampleHeight(hill, 3, 0, 0.5)).toBe(5);
  });

  it('indeks di luar kisi di-clamp', () => {
    expect(sampleHeight(hill, 3, -5, -5)).toBe(0);
    expect(sampleHeight(hill, 3, 9, 1)).toBe(10);
  });

  it('decodeHeights membaca Int16 little-endian', () => {
    const buffer = new Int16Array([-100, 3200, 7, -32768]).buffer;
    expect(decodeHeights(buffer, 2)).toEqual(new Int16Array([-100, 3200, 7, -32768]));
  });

  it('decodeHeights menolak buffer yang ukurannya tidak cocok dengan kisi', () => {
    expect(() => decodeHeights(new Int16Array([1, 2, 3]).buffer, 2)).toThrow();
  });
});
