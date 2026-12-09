// Garis jalur di permukaan terrain: casing putih + garis merah (bahasa visual peta 2D),
// dengan animasi "menggambar" sekali saat muncul. Jalur lain digambar samar sebagai konteks.
import { Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Line2 } from 'three-stdlib';

type Pt = [number, number, number];

interface Props {
  main: Pt[];
  others: Pt[][];
  animate: boolean;
  onDone(): void;
}

export function HikingRoute({ main, others, animate, onDone }: Props) {
  const casingRef = useRef<Line2 | null>(null);
  const mainRef = useRef<Line2 | null>(null);
  const progress = useRef(1);
  const doneRef = useRef(false);
  const { invalidate } = useThree();
  const segments = Math.max(0, main.length - 1);

  useEffect(() => {
    progress.current = animate ? 0 : 1;
    doneRef.current = false;
    for (const ref of [casingRef, mainRef]) {
      const geo = ref.current?.geometry;
      if (geo) geo.instanceCount = animate ? 0 : segments;
    }
    invalidate();
  }, [main, animate, segments, invalidate]);

  useFrame((_, dt) => {
    if (progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + dt / 2);
    const count = Math.max(1, Math.floor(progress.current * segments));
    for (const ref of [casingRef, mainRef]) {
      const geo = ref.current?.geometry;
      if (geo) geo.instanceCount = count;
    }
    invalidate();
    if (progress.current >= 1 && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  });

  if (main.length < 2) return null;
  return (
    <group>
      <Line ref={casingRef} points={main} color="#ffffff" lineWidth={6} transparent opacity={0.55} depthWrite={false} />
      <Line ref={mainRef} points={main} color="#d0452f" lineWidth={3.5} />
      {others.map((pts, i) =>
        pts.length >= 2 ? (
          <Line key={i} points={pts} color="#d0452f" lineWidth={1.5} transparent opacity={0.3} depthWrite={false} />
        ) : null,
      )}
    </group>
  );
}
