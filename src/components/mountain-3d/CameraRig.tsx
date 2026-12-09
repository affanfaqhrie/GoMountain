// Preset dan transisi kamera: tampilan awal menghadap sisi basecamp jalur aktif,
// preset Depan/Atas, zoom, putar otomatis dengan jeda saat pengguna berinteraksi,
// dan penjagaan agar kamera tidak menembus terrain.
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraCommand, RotateSpeed, TerrainData, ViewPresetName } from './types.ts';
import { heightAtLocalM } from './lib/heightfield.ts';

export interface CameraFrame {
  target: THREE.Vector3;
  azimuth: number;
  distance: number;
  polar: number;
}

const FOV_DEG = 45;
const MIN_DISTANCE = 900;
const TWEEN_MS = 700;
const MIN_POLAR = 0.02;
const MAX_POLAR = THREE.MathUtils.degToRad(88);
const RESUME_AFTER_MS = 3000;
const ROTATE_SPEED: Record<RotateSpeed, number> = { off: 0, slow: 0.7, medium: 2, fast: 6 };
const PRESET_POLAR: Record<ViewPresetName, number> = {
  default: THREE.MathUtils.degToRad(78),
  front: THREE.MathUtils.degToRad(82),
  top: 0.03,
};
/** Kekuatan kabut: bagian tertutup kabut pada jarak sasaran kamera ≈ 1 − e^(−0,28²) ≈ 8%. */
const FOG_STRENGTH = 0.28;

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Bingkai kamera agar seluruh jalur (basecamp → puncak) dan badan gunung muat dalam frustum.
 * Dilihat dari sisi basecamp dengan sudut 3/4 (jalur terlihat diagonal, bukan menghadap ujungnya);
 * di kanvas sempit sudutnya diperkecil agar memanfaatkan tinggi bingkai.
 */
export function computeFrame(base: THREE.Vector3, summit: THREE.Vector3, aspect: number): CameraFrame {
  // Sasaran sedikit di bawah puncak: puncak berakhir di sepertiga atas bingkai, langit tidak mendominasi.
  const target = summit.clone().lerp(base, 0.36);
  const flat = base.clone().sub(summit);
  flat.y = 0;
  const baseDist = flat.length() || 1;
  const wide = THREE.MathUtils.clamp((aspect - 0.35) / 0.65, 0, 1);
  const azimuth = Math.atan2(flat.x, flat.z) + THREE.MathUtils.degToRad(22 + 13 * wide);
  // Radius bingkai: badan gunung dari basecamp sampai puncak + ruang di sekelilingnya.
  const relief = Math.max(summit.y - base.y, 0);
  const radius = Math.max(2300, relief * 1.7, baseDist * 0.8);
  const halfY = THREE.MathUtils.degToRad(FOV_DEG) / 2;
  const halfX = Math.atan(Math.tan(halfY) * Math.max(aspect, 0.4));
  const distance = (radius / Math.sin(Math.min(halfX, halfY))) * 1.04;
  return { target, azimuth, distance, polar: PRESET_POLAR.default };
}

function positionOf(frame: CameraFrame, polar = frame.polar, distance = frame.distance, azimuth = frame.azimuth) {
  return new THREE.Vector3(
    frame.target.x + Math.sin(azimuth) * Math.sin(polar) * distance,
    frame.target.y + Math.cos(polar) * distance,
    frame.target.z + Math.cos(azimuth) * Math.sin(polar) * distance,
  );
}

interface RigProps {
  data: TerrainData;
  base: THREE.Vector3;
  summit: THREE.Vector3;
  command: CameraCommand | null;
  rotate: RotateSpeed;
  reducedMotion: boolean;
}

export function CameraRig({ data, base, summit, command, rotate, reducedMotion }: RigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size, invalidate, scene } = useThree();
  const tween = useRef<{
    fromPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
    t: number;
  } | null>(null);
  const resumeTimer = useRef<number | null>(null);
  const half = data.meta.halfWidthM;
  const maxDistance = half * 2.2;
  const sizeRef = useRef(size);
  sizeRef.current = size;

  // Kamera minimal 150 m di atas permukaan terrain; sasaran geser dibatasi di sekitar gunung.
  const clampCamera = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    const ground = heightAtLocalM(data.heights, data.spec, camera.position.x, camera.position.z);
    if (camera.position.y < ground + 150) camera.position.y = ground + 150;
    const lim = half * 0.55;
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -lim, lim);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -lim, lim);
    // Kabut menipis di sekitar sasaran dan menebal ke horizon; mengikuti jarak kamera saat di-zoom
    // agar gunung tetap jelas baik dilihat dari dekat maupun jauh.
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.density = FOG_STRENGTH / Math.max(camera.position.distanceTo(controls.target), 5000);
  };

  const flyTo = (frame: CameraFrame, animate: boolean) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const toPos = positionOf(frame);
    if (animate && !reducedMotion) {
      tween.current = { fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos, toTarget: frame.target.clone(), t: 0 };
      invalidate();
    } else {
      camera.position.copy(toPos);
      controls.target.copy(frame.target);
      clampCamera();
      controls.update();
      invalidate();
    }
  };

  const defaultFrame = () => computeFrame(base, summit, sizeRef.current.width / Math.max(sizeRef.current.height, 1));

  // Tampilan awal, dan ulang setiap kali jalur berganti (basecamp/puncak baru).
  const mounted = useRef(false);
  useEffect(() => {
    flyTo(defaultFrame(), mounted.current);
    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, summit]);

  // Perintah dari tombol dan papan ketik.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!command || !controls) return;
    if (command.type === 'preset' && command.name) {
      const frame = defaultFrame();
      if (command.name === 'top') {
        // Tampak atas: kamera tepat di atas sasaran, utara di atas layar (azimut 0).
        const top: CameraFrame = { ...frame, azimuth: 0, polar: PRESET_POLAR.top, distance: frame.distance * 0.78 };
        flyTo(top, true);
      } else {
        flyTo({ ...frame, polar: PRESET_POLAR[command.name], distance: frame.distance * (command.name === 'front' ? 0.85 : 1) }, true);
      }
    } else if (command.type === 'zoom' && command.factor) {
      const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      sph.radius = THREE.MathUtils.clamp(sph.radius / command.factor, MIN_DISTANCE, maxDistance);
      camera.position.setFromSpherical(sph).add(controls.target);
      clampCamera();
      controls.update();
      invalidate();
    } else if (command.type === 'orbit') {
      const sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      sph.theta += command.dAz ?? 0;
      sph.phi = THREE.MathUtils.clamp(sph.phi + (command.dPolar ?? 0), MIN_POLAR, MAX_POLAR);
      camera.position.setFromSpherical(sph).add(controls.target);
      clampCamera();
      controls.update();
      invalidate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  // Transisi kamera (700 ms); berhenti sendiri saat selesai.
  useFrame((_, dt) => {
    const controls = controlsRef.current;
    const tw = tween.current;
    if (!controls || !tw) return;
    tw.t = Math.min(1, tw.t + (dt * 1000) / TWEEN_MS);
    const s = easeInOut(tw.t);
    camera.position.lerpVectors(tw.fromPos, tw.toPos, s);
    controls.target.lerpVectors(tw.fromTarget, tw.toTarget, s);
    clampCamera();
    controls.update();
    invalidate();
    if (tw.t >= 1) tween.current = null;
  });

  // Putar otomatis mengikuti pilihan kecepatan.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (resumeTimer.current != null) {
      window.clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
    controls.autoRotate = rotate !== 'off';
    controls.autoRotateSpeed = ROTATE_SPEED[rotate];
    invalidate();
  }, [rotate, invalidate]);

  useEffect(
    () => () => {
      if (resumeTimer.current != null) window.clearTimeout(resumeTimer.current);
    },
    [],
  );

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={MIN_DISTANCE}
      maxDistance={maxDistance}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      panSpeed={0.8}
      screenSpacePanning={false}
      onStart={() => {
        tween.current = null; // sentuhan pengguna membatalkan transisi
        const controls = controlsRef.current;
        if (controls) controls.autoRotate = false;
      }}
      onEnd={() => {
        // Putar otomatis lanjut 3 detik setelah pengguna berhenti berinteraksi.
        if (rotate === 'off') return;
        if (resumeTimer.current != null) window.clearTimeout(resumeTimer.current);
        resumeTimer.current = window.setTimeout(() => {
          const controls = controlsRef.current;
          if (controls) {
            controls.autoRotate = true;
            invalidate();
          }
        }, RESUME_AFTER_MS);
      }}
      onChange={() => {
        clampCamera();
        invalidate();
      }}
    />
  );
}
