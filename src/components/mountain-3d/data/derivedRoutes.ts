// Pemuat data turunan jalur hasil bake (jarak, profil, marker) per gunung.
// Berkas di-bake ke src/data/derived/routes3d/{slug}.json; beranda tidak pernah memuatnya.
import type { DerivedRoute } from '../types.ts';

type RouteFile = { default: Record<string, DerivedRoute> };

const modules = import.meta.glob<RouteFile>('../../../data/derived/routes3d/*.json');

/** Gunung ini sudah di-bake (memiliki data terrain 3D)? Sinkron — menentukan tab Gunung 3D tampil atau tidak. */
export function hasTerrain3d(slug: string): boolean {
  return `../../../data/derived/routes3d/${slug}.json` in modules;
}

export async function loadDerivedRoutes(slug: string): Promise<Record<string, DerivedRoute> | null> {
  const loader = modules[`../../../data/derived/routes3d/${slug}.json`];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}
