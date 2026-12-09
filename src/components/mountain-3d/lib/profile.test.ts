import { describe, expect, it } from 'vitest';
import { buildProfile, elevationAt, vertexAtDistance } from './profile.ts';

const cum = [0, 100, 250, 400, 600];
const elev = [100, 150, 130, 210, 300];

describe('profile', () => {
  it('buildProfile membatasi jumlah titik dan berakhir di ujung jalur', () => {
    const longCum = Array.from({ length: 500 }, (_, i) => i * 10);
    const longElev = longCum.map((d) => 1000 + d / 10);
    const profile = buildProfile(longCum, longElev, 96);
    expect(profile.length).toBeLessThanOrEqual(96);
    expect(profile.length).toBeGreaterThan(10);
    expect(profile[0].distM).toBe(0);
    expect(profile.at(-1)?.distM).toBe(4990);
  });

  it('buildProfile mengikuti bentuk elevasi', () => {
    const profile = buildProfile(cum, elev, 96);
    expect(profile[0]).toEqual({ distM: 0, elevM: 100 });
    expect(profile[4]).toEqual({ distM: 600, elevM: 300 });
    expect(profile[2]).toEqual({ distM: 250, elevM: 130 });
  });

  it('buildProfile menangani jalur satu titik dan jalur kosong', () => {
    expect(buildProfile([0], [1200])).toEqual([{ distM: 0, elevM: 1200 }]);
    expect(buildProfile([], [])).toEqual([]);
  });

  it('elevationAt menginterpolasi linier di antara dua titik profil', () => {
    const profile = [
      { distM: 0, elevM: 1000 },
      { distM: 1000, elevM: 2000 },
    ];
    expect(elevationAt(profile, 250)).toBe(1250);
    expect(elevationAt(profile, -5)).toBe(1000);
    expect(elevationAt(profile, 5000)).toBe(2000);
    expect(Number.isNaN(elevationAt([], 10))).toBe(true);
  });

  it('vertexAtDistance memberi indeks pecahan di sepanjang jalur', () => {
    expect(vertexAtDistance(cum, 0)).toBe(0);
    expect(vertexAtDistance(cum, 250)).toBe(2);
    expect(vertexAtDistance(cum, 325)).toBe(2.5);
    expect(vertexAtDistance(cum, 9999)).toBe(4);
  });
});
