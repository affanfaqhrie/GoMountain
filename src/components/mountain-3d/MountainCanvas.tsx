// Kanvas R3F: merender sesuai permintaan (frameloop demand) — tidak ada loop yang menguras
// baterai saat diam. DPR dan bayangan mengikuti tingkat kualitas perangkat.
import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import type { QualityTier } from './lib/quality.ts';

export function MountainCanvas({ quality, children }: { quality: QualityTier; children: ReactNode }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={quality === 'low' ? [1, 1.25] : [1, 2]}
      shadows={quality === 'high'}
      camera={{ fov: 45, near: 30, far: 400000, position: [0, 15000, 16000] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      {children}
    </Canvas>
  );
}
