import { describe, expect, it } from 'vitest';
import type { LatLng } from '../types.ts';
import { M_PER_DEG_LAT, bboxCenter, cumulativeDistanceM, haversineM, mPerDegLng, namedTrailsHash, trailsHash } from './geo.ts';

describe('geo', () => {
  it('satu derajat lintang ≈ 111.194,93 m', () => {
    expect(haversineM([0, 0], [0, 1])).toBeCloseTo(111194.93, 1);
    expect(M_PER_DEG_LAT).toBeCloseTo(111194.93, 2);
  });

  it('jarak titik ke dirinya sendiri = 0', () => {
    expect(haversineM([-7.45, 110.44], [-7.45, 110.44])).toBe(0);
  });

  it('satu derajat bujur menyusut sebanding cos lintang', () => {
    expect(mPerDegLng(0)).toBeCloseTo(M_PER_DEG_LAT, 6);
    expect(haversineM([-7.45, 110.44], [-7.45, 110.45])).toBeCloseTo(mPerDegLng(-7.45) * 0.01, 0);
  });

  it('jarak kumulatif diawali nol dan menjumlah lintasan', () => {
    const cum = cumulativeDistanceM([
      [0, 0],
      [0, 0.001],
      [0, 0.003],
    ]);
    expect(cum).toHaveLength(3);
    expect(cum[0]).toBe(0);
    expect(cum[1]).toBeCloseTo(111.19, 0);
    expect(cum[2]).toBeCloseTo(333.58, 0);
  });

  it('jarak kumulatif jalur kosong atau satu titik', () => {
    expect(cumulativeDistanceM([])).toEqual([]);
    expect(cumulativeDistanceM([[1, 2]])).toEqual([0]);
  });

  it('trailsHash stabil, panjang 8 heksa, dan sensitif terhadap perubahan koordinat', () => {
    const a = trailsHash([
      [
        [0, 0],
        [0.000001, 0],
      ],
    ]);
    expect(a).toBe(trailsHash([
      [
        [0, 0],
        [0.000001, 0],
      ],
    ]));
    expect(a).toMatch(/^[0-9a-f]{8}$/);
    expect(a).not.toBe(trailsHash([
      [
        [0, 0],
        [0.000002, 0],
      ],
    ]));
    expect(a).not.toBe(trailsHash([
      [
        [0, 0],
        [0.000001, 0],
      ],
      [
        [1, 1],
        [1, 1],
      ],
    ]));
  });

  it('namedTrailsHash tidak bergantung pada urutan/jalur aktif dan berubah saat koordinat berubah', () => {
    const trail = (nama: string, lat: number, lng: number): { nama: string; pts: LatLng[] } => ({ nama, pts: [[lat, lng]] });
    const a = trail('Thekelan', -7.45, 110.44);
    const b = trail('Selo', -7.5, 110.4);
    const c = trail('Suwanting', -7.52, 110.43);
    expect(namedTrailsHash([a, b, c])).toBe(namedTrailsHash([b, c, a]));
    expect(namedTrailsHash([a, b, c])).toBe(trailsHash([b.pts, c.pts, a.pts])); // urut nama: Selo, Suwanting, Thekelan
    expect(namedTrailsHash([a, b, c])).not.toBe(
      namedTrailsHash([a, b, trail('Suwanting', -7.52, 110.44)]),
    );
  });

  it('bboxCenter = titik tengah kotak pembatas', () => {
    const [lat, lng] = bboxCenter([
      [-7.5, 110.4],
      [-7.4, 110.5],
    ]);
    expect(lat).toBeCloseTo(-7.45, 10);
    expect(lng).toBeCloseTo(110.45, 10);
  });
});
