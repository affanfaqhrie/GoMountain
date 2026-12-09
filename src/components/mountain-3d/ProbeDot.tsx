// Penanda kecil di titik jalur yang sedang disorot kursor pada grafik elevasi (grafik → gunung 3D).
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

type Pt = [number, number, number];

export function ProbeDot({ point }: { point: Pt | null }) {
  const group = useRef<THREE.Group | null>(null);
  const ring = useRef<THREE.MeshBasicMaterial | null>(null);
  const { invalidate } = useThree();

  // Berdenyut lembut; ukuran mengikuti jarak kamera agar tetap terlihat di semua zoom.
  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    g.scale.setScalar(camera.position.distanceTo(g.position) * 0.005);
    if (ring.current) ring.current.opacity = 0.7 + 0.3 * Math.sin(performance.now() / 160);
    invalidate();
  });

  if (!point) return null;
  return (
    <group ref={group} position={point}>
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 1, 0]} scale={1.7}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial ref={ring} color="#d0452f" transparent />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 2.4, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
    </group>
  );
}
