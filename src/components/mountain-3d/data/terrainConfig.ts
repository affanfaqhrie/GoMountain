// Registry konfigurasi 3D per gunung — dibaca skrip bake dan runtime.
import type { Mountain3dConfig } from '../types.ts';
import raw from '../../../data/terrain3d.json';

export const terrainConfig = raw as unknown as Record<string, Mountain3dConfig>;
