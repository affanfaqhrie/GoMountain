// Susunan scene: cahaya, langit, kabut, terrain, jalur, marker, penanda kursor, kamera.
// Cahaya datang dari depan-kiri tampilan awal supaya relief gunung terbentuk (sisi terang/gelap),
// dan kabut menipis di sekitar gunung lalu menebal ke horizon (perspektif udara).
import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraCommand, Mountain3dConfig, RotateSpeed, SceneMarkerData, TerrainData } from './types.ts';
import { MountainModel } from './MountainModel.tsx';
import { HORIZON_COLOR, SkyDome } from './SkyDome.tsx';
import { CameraRig, computeFrame } from './CameraRig.tsx';
import { HikingRoute } from './HikingRoute.tsx';
import { HikingMarkers } from './HikingMarkers.tsx';
import { ProbeDot } from './ProbeDot.tsx';
import type { TerrainProbe } from './MountainTerrain.tsx';

type Pt = [number, number, number];

interface SceneProps {
  data: TerrainData;
  config: Mountain3dConfig;
  quality: 'low' | 'high';
  routePts: Pt[];
  routeCum: number[];
  otherRoutes: Pt[][];
  markers: SceneMarkerData[];
  selected: number | null;
  onSelect(index: number | null): void;
  labelsWide: boolean;
  probePoint: Pt | null;
  base: THREE.Vector3;
  summit: THREE.Vector3;
  command: CameraCommand | null;
  rotate: RotateSpeed;
  routeAnim: boolean;
  onRouteAnimDone(): void;
  onProbe(probe: TerrainProbe | null): void;
  reducedMotion: boolean;
}

export function MountainScene(props: SceneProps) {
  const { data, config, quality } = props;
  const half = data.meta.halfWidthM;
  const size = useThree((s) => s.size);

  // Arah cahaya: azimut tampilan awal dikurangi offset konfigurasi → matahari dari depan-kiri.
  const sun = useMemo(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const viewAzimuth = computeFrame(props.base, props.summit, aspect).azimuth;
    const az = viewAzimuth - THREE.MathUtils.degToRad(config.sun.azimuthDeg);
    const el = THREE.MathUtils.degToRad(config.sun.elevationDeg);
    const dist = half * 2.1;
    // Sumbu scene: x = timur, z = selatan.
    return new THREE.Vector3(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
  }, [props.base, props.summit, config, half, size.width, size.height]);
  const shadowSpan = half * 0.4;

  return (
    <>
      <hemisphereLight args={['#cfe0f3', '#57604d', 0.62]} />
      <directionalLight
        position={sun}
        intensity={3.1}
        color="#fff1dc"
        castShadow={quality === 'high'}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-shadowSpan}
        shadow-camera-right={shadowSpan}
        shadow-camera-top={shadowSpan}
        shadow-camera-bottom={-shadowSpan}
        shadow-camera-near={200}
        shadow-camera-far={half * 4.6}
        shadow-normalBias={12}
        shadow-bias={-0.0004}
      />
      <fogExp2 attach="fog" args={[HORIZON_COLOR, 3e-5]} />
      <SkyDome radius={half * 3} />
      <MountainModel data={data} config={config} routePts={props.routePts} routeCum={props.routeCum} onProbe={props.onProbe} />
      {props.routePts.length >= 2 && (
        <HikingRoute main={props.routePts} others={props.otherRoutes} animate={props.routeAnim} onDone={props.onRouteAnimDone} />
      )}
      <HikingMarkers
        markers={props.markers}
        selected={props.selected}
        onSelect={props.onSelect}
        wide={props.labelsWide}
      />
      <ProbeDot point={props.probePoint} />
      <CameraRig
        data={data}
        base={props.base}
        summit={props.summit}
        command={props.command}
        rotate={props.rotate}
        reducedMotion={props.reducedMotion}
      />
    </>
  );
}
