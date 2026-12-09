// Raycast khusus heightfield: menyinari permukaan terrain dengan ray-marching + bisection,
// jauh lebih murah daripada menguji ratusan ribu segitiga mesh. Mesh harus berada pada
// transform identitas (terrain dipasang di titik nol scene).
import * as THREE from 'three';
import type { GridSpec } from '../types.ts';
import { gridAxis } from './grid.ts';
import { heightAtLocalM } from './heightfield.ts';

const BISECT_ITER = 24;

export function makeHeightfieldRaycast(heights: Int16Array, n: number, spec: GridSpec) {
  const axis = gridAxis(spec);
  const half = axis[n - 1];
  let minH = Infinity;
  let maxH = -Infinity;
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] < minH) minH = heights[i];
    if (heights[i] > maxH) maxH = heights[i];
  }
  const box = new THREE.Box3(
    new THREE.Vector3(-half, minH - 50, -half),
    new THREE.Vector3(half, maxH + 50, half),
  );
  const step = Math.max(spec.cellM * 0.5, 6);
  const hitPoint = new THREE.Vector3();

  return function raycast(this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]): void {
    const ray = raycaster.ray;
    const origin = ray.origin;
    const dir = ray.direction;
    if (dir.y > 0 && origin.y > maxH) return; // mengarah ke atas di atas terrain — tidak mungkin mengenai

    const entry = ray.intersectBox(box, hitPoint);
    let t = entry ? entry.distanceTo(origin) : 0;
    if (!box.containsPoint(origin) && !entry) return;
    const span = (box.max.x - box.min.x) + (box.max.y - box.min.y) + (box.max.z - box.min.z);
    const tMax = t + span;

    // f(t) = ketinggian sinar − ketinggian terrain; positif di atas permukaan.
    const f = (tt: number) => {
      const px = origin.x + dir.x * tt;
      const py = origin.y + dir.y * tt;
      const pz = origin.z + dir.z * tt;
      return py - heightAtLocalM(heights, spec, px, pz);
    };

    let prev = f(t);
    if (prev <= 0) {
      pushHit(origin, dir, t, raycaster, intersects, this, spec, heights, n);
      return;
    }
    for (let cur = t + step; cur <= tMax; cur += step) {
      const val = f(cur);
      if (val <= 0) {
        // bisection di selang [cur - step, cur]
        let lo = cur - step;
        let hi = cur;
        for (let i = 0; i < BISECT_ITER; i++) {
          const mid = (lo + hi) / 2;
          if (f(mid) > 0) lo = mid;
          else hi = mid;
        }
        pushHit(origin, dir, (lo + hi) / 2, raycaster, intersects, this, spec, heights, n);
        return;
      }
      if (origin.y + dir.y * cur < minH - 60) return; // sudah jauh di bawah terrain
      prev = val;
    }
  };
}

function pushHit(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  t: number,
  _raycaster: THREE.Raycaster,
  intersects: THREE.Intersection[],
  object: THREE.Mesh,
  spec: GridSpec,
  heights: Int16Array,
  _n: number,
): void {
  const px = origin.x + dir.x * t;
  const py = origin.y + dir.y * t;
  const pz = origin.z + dir.z * t;
  // Normal dari gradien tinggi (central differences).
  const d = Math.max(spec.cellM, 8);
  const dhdx = (heightAtLocalM(heights, spec, px + d, pz) - heightAtLocalM(heights, spec, px - d, pz)) / (2 * d);
  const dhdz = (heightAtLocalM(heights, spec, px, pz + d) - heightAtLocalM(heights, spec, px, pz - d)) / (2 * d);
  const normal = new THREE.Vector3(-dhdx, 1, -dhdz).normalize();
  intersects.push({
    distance: t,
    point: new THREE.Vector3(px, py, pz),
    face: { a: 0, b: 0, c: 0, normal, materialIndex: 0 } as THREE.Face,
    faceIndex: 0,
    object,
  });
}
