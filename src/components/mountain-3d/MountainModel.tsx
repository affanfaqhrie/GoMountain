// Batas pemuat aset terrain: saat ini terrain dibangun dari heightmap DEM;
// model GLB yang lebih detail dapat dipasang di sini tanpa menyentuh komponen lain
// (lihat docs/terrain-assets.md).
import type { Mountain3dConfig, TerrainData } from './types.ts';
import { MountainTerrain, type TerrainProbe } from './MountainTerrain.tsx';

type Pt = [number, number, number];

interface Props {
  data: TerrainData;
  config: Mountain3dConfig;
  routePts: Pt[];
  routeCum: number[];
  onProbe(probe: TerrainProbe | null): void;
}

export function MountainModel({ data, config, routePts, routeCum, onProbe }: Props) {
  return <MountainTerrain data={data} config={config} routePts={routePts} routeCum={routeCum} onProbe={onProbe} />;
}
