import { describe, expect, it } from 'vitest';
import { placeMarkers } from './markers.ts';
import type { LatLng } from '../types.ts';

// Jalur sintetis: 11 titik membentang 1 km ke utara, naik monoton 1000 → 3000 m.
const trail: LatLng[] = Array.from({ length: 11 }, (_, i) => [-7.5 + i * 0.0009, 110.4]);
const cum = Array.from({ length: 11 }, (_, i) => i * 100);
const elev = Array.from({ length: 11 }, (_, i) => 1000 + i * 200);
const pos = [
  { nama: 'Basecamp', mdpl: 1000 },
  { nama: 'Pos 1', mdpl: 1600 },
  { nama: 'Pos 2', mdpl: 2400 },
  { nama: 'Puncak', mdpl: 3000 },
];
const peak = trail[10];

describe('placeMarkers', () => {
  it('basecamp = titik awal jalur', () => {
    const [base] = placeMarkers({ trail, cum, elev, pos, peak });
    expect(base).toEqual({ kind: 'basecamp', vertexIndex: 0, distM: 0, surfaceElevM: 1000, posIndex: 0 });
  });

  it('pos antara = titik pertama yang ketinggiannya mencapai mdpl', () => {
    const markers = placeMarkers({ trail, cum, elev, pos, peak });
    expect(markers[1].vertexIndex).toBe(3);
    expect(markers[1].distM).toBe(300);
    expect(markers[1].surfaceElevM).toBe(1600);
    expect(markers[2].vertexIndex).toBe(7);
    expect(markers.map((m) => m.kind)).toEqual(['basecamp', 'pos', 'pos', 'puncak']);
  });

  it('puncak = titik jalur terdekat ke koordinat puncak resmi', () => {
    const [summit] = placeMarkers({ trail, cum, elev, pos, peak: trail[9] }).slice(-1);
    expect(summit.vertexIndex).toBe(9);
    expect(summit.posIndex).toBe(3);
  });

  it('puncak resmi jauh dari jalur → titik tertinggi pada 40% akhir jalur', () => {
    const [summit] = placeMarkers({ trail, cum, elev, pos, peak: [-7.1, 110.9] }).slice(-1);
    expect(summit.vertexIndex).toBe(10);
  });

  it('mdpl yang tak pernah tercapai → titik tertinggi sebelum puncak', () => {
    const markers = placeMarkers({ trail, cum, elev, pos: [pos[0], { nama: 'Pos X', mdpl: 5000 }, pos[3]], peak });
    expect(markers[1].vertexIndex).toBe(9);
    expect(markers[1].surfaceElevM).toBe(2800);
  });

  it('pos kosong → hanya basecamp dan puncak, tanpa posIndex', () => {
    const markers = placeMarkers({ trail, cum, elev, pos: [], peak });
    expect(markers.map((m) => m.kind)).toEqual(['basecamp', 'puncak']);
    expect(markers.every((m) => m.posIndex === null)).toBe(true);
    expect(markers[1].vertexIndex).toBe(10);
  });
});
