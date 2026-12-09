import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { makeHeightfieldRaycast } from './raycast.ts';
import { gridAxis } from './grid.ts';
import type { GridSpec } from '../types.ts';

// Kisi datar ketinggian 100 m dengan bukit 500 m tepat di pusat kisi.
const spec: GridSpec = { n: 129, k: 32, cellM: 10, growth: 1.05 };
const n = spec.n;
const heights = new Int16Array(n * n).fill(100);
{
  const axis = gridAxis(spec);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(axis[i], axis[j]);
      const bump = Math.max(0, 1 - r / 200);
      heights[j * n + i] = Math.round(100 + 400 * bump * bump);
    }
  }
}
const raycast = makeHeightfieldRaycast(heights, n, spec);
const mesh = { raycast } as unknown as THREE.Mesh;

function intersect(origin: [number, number, number], dir: [number, number, number]): THREE.Intersection | null {
  const raycaster = new THREE.Raycaster();
  raycaster.ray.set(new THREE.Vector3(...origin), new THREE.Vector3(...dir).normalize());
  raycaster.near = 0;
  raycaster.far = 1e7;
  const hits: THREE.Intersection[] = [];
  mesh.raycast(raycaster, hits);
  return hits[0] ?? null;
}

describe('makeHeightfieldRaycast', () => {
  it('sinar lurus dari atas mengenai puncak bukit', () => {
    const hit = intersect([0, 5000, 0], [0, -1, 0]);
    expect(hit).not.toBeNull();
    expect(hit!.point.y).toBeCloseTo(500, 0);
    expect(hit!.point.x).toBeCloseTo(0, 0);
    expect(hit!.point.z).toBeCloseTo(0, 0);
  });

  it('sinar miring yang menabrak lereng mendarat di ketinggian di atas dataran', () => {
    const hit = intersect([-600, 900, 0], [1, -0.6, 0]);
    expect(hit).not.toBeNull();
    expect(hit!.point.y).toBeGreaterThan(100);
    expect(hit!.point.y).toBeLessThanOrEqual(500);
  });

  it('sinar yang menjauh dari terrain tidak menghasilkan titik', () => {
    expect(intersect([0, 5000, 0], [0, 1, 0])).toBeNull();
  });

  it('sinar mendatar di atas puncak terrain tidak mengenai apa pun', () => {
    expect(intersect([0, 2000, 0], [1, 0, 0])).toBeNull();
  });
});
