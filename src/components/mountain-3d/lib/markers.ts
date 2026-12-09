// Penempatan marker pos pada garis jalur. Data pos di data.json hanya punya ketinggian (mdpl),
// jadi posisi diturunkan dari jalur: aturan yang sama dipakai skrip bake dan bisa diuji unit.
// Koordinat resmi dapat menggantikan perkiraan kelak lewat field lat/lng opsional.
import type { LatLng, PlacedMarker } from '../types.ts';
import { haversineM } from './geo.ts';

export interface TrailPos {
  nama: string;
  mdpl: number;
  lat?: number;
  lng?: number;
}

export interface PlaceMarkersInput {
  trail: readonly LatLng[];
  cum: readonly number[];
  elev: readonly number[];
  pos: readonly TrailPos[];
  /** Koordinat puncak resmi gunung (data.json). */
  peak: LatLng;
}

/** Jarak maksimum koordinat puncak resmi ke titik jalur agar puncak diambil dari koordinat, bukan elevasi. */
const PEAK_SNAP_M = 500;

export function placeMarkers({ trail, cum, elev, pos, peak }: PlaceMarkersInput): PlacedMarker[] {
  const n = trail.length;
  if (n === 0 || cum.length === 0) return [];

  const nearestTo = (target: LatLng, from = 0, to = n - 1) => {
    let index = from;
    let best = Infinity;
    for (let i = from; i <= to; i++) {
      const d = haversineM(trail[i], target);
      if (d < best) {
        best = d;
        index = i;
      }
    }
    return { index, distanceM: best };
  };

  // Puncak: titik jalur terdekat ke koordinat resmi; bila terlalu jauh, titik tertinggi 40% akhir jalur.
  const near = nearestTo(peak);
  let summitIndex: number;
  if (near.distanceM <= PEAK_SNAP_M) {
    summitIndex = near.index;
  } else {
    const from = Math.ceil(n * 0.6);
    summitIndex = Math.min(n - 1, from);
    for (let i = from; i < n; i++) if (elev[i] > elev[summitIndex]) summitIndex = i;
  }

  const hasPos = pos.length > 0;
  if (!hasPos) {
    return [
      { kind: 'basecamp', vertexIndex: 0, distM: cum[0], surfaceElevM: elev[0], posIndex: null },
      { kind: 'puncak', vertexIndex: summitIndex, distM: cum[summitIndex], surfaceElevM: elev[summitIndex], posIndex: null },
    ];
  }

  const markers: PlacedMarker[] = [];
  let cursor = 0;
  for (let p = 0; p < pos.length; p++) {
    if (p === 0) {
      markers.push({ kind: 'basecamp', vertexIndex: 0, distM: cum[0], surfaceElevM: elev[0], posIndex: 0 });
      continue;
    }
    if (p === pos.length - 1) {
      markers.push({
        kind: 'puncak',
        vertexIndex: summitIndex,
        distM: cum[summitIndex],
        surfaceElevM: elev[summitIndex],
        posIndex: p,
      });
      break;
    }

    // Koordinat resmi menang bila tersedia; selain itu titik pertama yang elevasinya mencapai mdpl.
    const p0 = pos[p];
    if (typeof p0.lat === 'number' && typeof p0.lng === 'number') {
      const hit = nearestTo([p0.lat, p0.lng], cursor + 1, summitIndex - 1);
      cursor = hit.index;
      markers.push({ kind: 'pos', vertexIndex: hit.index, distM: cum[hit.index], surfaceElevM: elev[hit.index], posIndex: p });
      continue;
    }

    let i = cursor + 1;
    while (i < summitIndex && elev[i] < p0.mdpl) i++;
    let idx: number;
    if (i < summitIndex) {
      idx = i;
    } else {
      // mdpl tidak pernah tercapai (DEM lebih rendah dari data): titik tertinggi sebelum puncak.
      idx = Math.min(cursor + 1, summitIndex - 1);
      for (let k = cursor + 1; k < summitIndex; k++) if (elev[k] > elev[idx]) idx = k;
    }
    cursor = idx;
    markers.push({ kind: 'pos', vertexIndex: idx, distM: cum[idx], surfaceElevM: elev[idx], posIndex: p });
  }
  return markers;
}

/** Jarak sepanjang jalur dari marker sebelumnya (meter); basecamp → 0. */
export function distanceFromPrevious(markers: readonly PlacedMarker[], index: number): number {
  if (index <= 0) return 0;
  return markers[index].distM - markers[index - 1].distM;
}
