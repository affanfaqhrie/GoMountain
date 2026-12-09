// Terrain dari heightmap: geometri kisi + material zona + raycast heightfield.
// Kursor di atas terrain melaporkan ketinggian (mdpl); bila dekat garis jalur, juga jarak sepanjang jalur.
import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { GridSpec, Mountain3dConfig, TerrainData } from './types.ts';
import { gridAxis } from './lib/grid.ts';
import { computeOcclusion } from './lib/ao.ts';
import { makeHeightfieldRaycast } from './lib/raycast.ts';
import { createTerrainMaterial } from './terrainMaterial.ts';

type Pt = [number, number, number];

/** Penyaran garis jalur di atas permukaan (meter) — cukup untuk tidak tenggelam di antara simpul kisi. */
export const ROUTE_LIFT_M = 12;

export function buildTerrainGeometry(heights: Int16Array, spec: GridSpec, occlusion: Uint8Array): THREE.BufferGeometry {
  const n = spec.n;
  const axis = gridAxis(spec);
  const count = n * n;
  const positions = new Float32Array(count * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v = j * n + i;
      positions[v * 3] = axis[i];
      positions[v * 3 + 1] = heights[v];
      positions[v * 3 + 2] = axis[j];
    }
  }
  const indices = new Uint32Array((n - 1) * (n - 1) * 6);
  let p = 0;
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      indices[p++] = a;
      indices[p++] = c;
      indices[p++] = b;
      indices[p++] = b;
      indices[p++] = c;
      indices[p++] = d;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aOcclusion', new THREE.BufferAttribute(occlusion, 1, true));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export interface TerrainProbe {
  mdpl: number;
  distM?: number;
}

interface Props {
  data: TerrainData;
  config: Mountain3dConfig;
  /** Titik jalur aktif (sudah terangkat) dan jarak kumulatifnya — untuk kursor di sepanjang jalur. */
  routePts: Pt[];
  routeCum: number[];
  onProbe(probe: TerrainProbe | null): void;
}

export function MountainTerrain({ data, config, routePts, routeCum, onProbe }: Props) {
  const { heights, spec } = data;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const geometry = useMemo(
    () => buildTerrainGeometry(heights, spec, computeOcclusion(heights, spec.n, spec, 6)),
    [heights, spec],
  );
  const material = useMemo(() => createTerrainMaterial(config.zones), [config]);
  const raycastFn = useMemo(() => makeHeightfieldRaycast(heights, spec.n, spec), [heights, spec]);
  const lastEmit = useRef(0);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // Titik terdekat pada garis jalur (proyeksi ke ruas terdekat) → jarak kumulatif + elevasi profilenya.
  const nearestOnRoute = (x: number, z: number) => {
    let bestD2 = Infinity;
    let bestY = 0;
    let bestDist = 0;
    for (let i = 1; i < routePts.length; i++) {
      const a = routePts[i - 1];
      const b = routePts[i];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const len2 = dx * dx + dz * dz;
      const u = len2 > 0 ? THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[2]) * dz) / len2, 0, 1) : 0;
      const d2 = (x - (a[0] + dx * u)) ** 2 + (z - (a[2] + dz * u)) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestY = a[1] + (b[1] - a[1]) * u;
        bestDist = routeCum[i - 1] + (routeCum[i] - routeCum[i - 1]) * u;
      }
    }
    return { d2: bestD2, y: bestY, dist: bestDist };
  };

  const report = (e: { point: THREE.Vector3 }) => {
    const now = performance.now();
    if (now - lastEmit.current < 80) return;
    lastEmit.current = now;
    const p = e.point;
    // Radius "pegang" garis ≈ 18 piksel: dihitung dari jarak kamera dan tinggi kanvas.
    const camDist = camera.position.distanceTo(p);
    const fov = (camera as THREE.PerspectiveCamera).isPerspectiveCamera
      ? THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov)
      : 0.8;
    const grab = ((2 * camDist * Math.tan(fov / 2)) / Math.max(size.height, 1)) * 18;
    const near = routePts.length >= 2 ? nearestOnRoute(p.x, p.z) : null;
    if (near && Math.sqrt(near.d2) <= grab) {
      // Elevasi mengikuti profil jalur agar sama dengan yang tampil di grafik.
      onProbe({ mdpl: Math.round(near.y - ROUTE_LIFT_M), distM: near.dist });
    } else {
      onProbe({ mdpl: Math.round(p.y) });
    }
  };

  return (
    <mesh
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
      raycast={raycastFn}
      onPointerMove={report}
      onClick={report}
      onPointerOut={() => onProbe(null)}
    />
  );
}
