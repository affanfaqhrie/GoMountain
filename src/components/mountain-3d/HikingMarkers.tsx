// Marker pos 3D: pin hijau (basecamp), biru (pos), piramida oranye (puncak).
// Ukuran pin & area sentuh mengikuti jarak kamera agar tetap terlihat dan mudah diklik
// pada semua tingkat zoom. Bila satu klik menyentuh beberapa marker (sphere tumpang
// tindih di lereng curam), yang dipilih adalah marker terdekat ke titik klik di layar.
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { SceneMarkerData } from './types.ts';

const COLOR = { basecamp: '#3f5c3a', pos: '#2f6fb0', puncak: '#c97b3f' } as const;
const FOV_TAN2 = 2 * Math.tan(THREE.MathUtils.degToRad(45 / 2));
/** Radius area sentuh yang diinginkan pada layar (piksel). */
const HIT_PX = 24;
const HIT_R = 95;

interface Props {
  markers: SceneMarkerData[];
  /** Indeks marker terpilih, atau null. */
  selected: number | null;
  onSelect(index: number | null): void;
  /** Kanvas lebar: label basecamp/puncak/terpilih tampil; kanvas sempit: hanya terpilih. */
  wide: boolean;
}

export function HikingMarkers({ markers, selected, onSelect, wide }: Props) {
  const pinRefs = useRef<(THREE.Group | null)[]>([]);
  const hitRefs = useRef<(THREE.Mesh | null)[]>([]);
  const { camera, size, gl } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const proj = useMemo(() => new THREE.Vector3(), []);

  // Area sentuh ≈ 24 px layar di semua zoom; pin membesar sedikit saat zoom-out agar tetap terbaca.
  useFrame(() => {
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const d = camera.position.distanceTo(tmp.set(m.x, m.y, m.z));
      const px = (d * FOV_TAN2) / Math.max(size.height, 1);
      const pin = pinRefs.current[i];
      if (pin) pin.scale.setScalar(THREE.MathUtils.clamp(d * 0.00025, 1, 2.4) * (i === selected ? 1.3 : 1));
      const hit = hitRefs.current[i];
      if (hit) hit.scale.setScalar(THREE.MathUtils.clamp((HIT_PX * px) / HIT_R, 1, 5));
    }
  });

  // Pilih marker terdekat ke titik klik di ruang layar di antara semua yang tersentuh sinar.
  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const rect = gl.domElement.getBoundingClientRect();
    const px = e.nativeEvent.clientX - rect.left;
    const py = e.nativeEvent.clientY - rect.top;
    let best = -1;
    let bestD = Infinity;
    for (const it of e.intersections) {
      const idx = it.object.userData.markerIndex as number | undefined;
      if (idx == null) continue;
      const m = markers[idx];
      proj.set(m.x, m.y + 70, m.z).project(camera);
      const sx = ((proj.x + 1) / 2) * rect.width;
      const sy = ((1 - proj.y) / 2) * rect.height;
      const d = Math.hypot(sx - px, sy - py);
      if (d < bestD) {
        bestD = d;
        best = idx;
      }
    }
    if (best < 0) return;
    onSelect(best === selected ? null : best);
  };

  const over = (e: { stopPropagation(): void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };
  const out = () => {
    document.body.style.cursor = '';
  };

  return (
    <group>
      {markers.map((m, i) => {
        const isSelected = i === selected;
        const color = COLOR[m.kind];
        const showLabel = isSelected || (wide && m.kind !== 'pos');
        return (
          <group key={i} position={[m.x, m.y, m.z]}>
            <group ref={(el) => (pinRefs.current[i] = el)}>
              {isSelected && (
                <mesh position={[0, 3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[52, 68, 28]} />
                  <meshBasicMaterial color={color} transparent opacity={0.9} side={THREE.DoubleSide} />
                </mesh>
              )}
              {m.kind === 'puncak' ? (
                <mesh position={[0, 62, 0]} userData={{ markerIndex: i }} onClick={pick} onPointerOver={over} onPointerOut={out}>
                  <coneGeometry args={[44, 100, 4]} />
                  <meshStandardMaterial color={color} roughness={0.55} />
                </mesh>
              ) : (
                <group onClick={pick} onPointerOver={over} onPointerOut={out}>
                  <mesh position={[0, 96, 0]} userData={{ markerIndex: i }}>
                    <sphereGeometry args={[36, 16, 12]} />
                    <meshStandardMaterial color={color} roughness={0.5} />
                  </mesh>
                  <mesh position={[0, 34, 0]} userData={{ markerIndex: i }}>
                    <cylinderGeometry args={[7, 7, 62, 8]} />
                    <meshStandardMaterial color="#f7f5ee" roughness={0.6} />
                  </mesh>
                </group>
              )}
            </group>
            {/* Area sentuh lebih luas, tak terlihat — skala diatur useFrame */}
            <mesh
              ref={(el) => (hitRefs.current[i] = el)}
              position={[0, 70, 0]}
              userData={{ markerIndex: i }}
              onClick={pick}
              onPointerOver={over}
              onPointerOut={out}
            >
              <sphereGeometry args={[HIT_R, 8, 6]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {showLabel && (
              <Html position={[0, 158, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
                <span className={`scene-label${isSelected ? ' sel' : ''}`}>
                  {m.nama}
                  {m.mdpl != null ? <small> {m.mdpl}</small> : null}
                </span>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
