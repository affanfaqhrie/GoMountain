// Kubah langit: gradien zenith → cakrawala (warna cakrawala = warna kabut, jadi terrain jauh
// melebul tanpa jahitan) ditambah lapisan awan semu prosedural. Kubah mengikuti kamera supaya
// garis cakrawala stabil saat kamera digeser/di-zoom.
// Warna uniform dalam ruang linear (THREE.Color), lalu melewati tone mapping + konversi warna
// renderer lewat include bawaan three — sama seperti material terrain.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/** Warna cakrawala langit — dipakai juga sebagai warna kabut scene (lihat MountainScene). */
export const HORIZON_COLOR = '#d8e1ea';

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uBelow;
uniform vec3 uCloudDark;
uniform vec3 uCloudLight;
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int k = 0; k < 5; k++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.5;
  }
  return v / 0.96875;
}
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = y > 0.0
    ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.16, y)), uTop, smoothstep(0.10, 0.72, y))
    : mix(uHorizon, uBelow, smoothstep(0.0, 0.10, -y));
  if (y > 0.012) {
    // Awan semu: arah pandang diproyeksikan ke sebuah bidang, lalu derau fbm = tutupan awan
    float n = fbm(d.xz / (y + 0.09) * 1.7 + vec2(4.2, 1.3));
    float cover = smoothstep(0.54, 0.80, n);
    cover *= smoothstep(0.012, 0.16, y) * (1.0 - smoothstep(0.55, 0.95, y));
    vec3 cloud = mix(uCloudDark, uCloudLight, smoothstep(0.50, 0.86, n + 0.10));
    c = mix(c, cloud, cover * 0.88);
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function SkyDome({ radius }: { radius: number }) {
  const mesh = useRef<THREE.Mesh | null>(null);
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#3d77c2') },
      uMid: { value: new THREE.Color('#9ec2e6') },
      uHorizon: { value: new THREE.Color(HORIZON_COLOR) },
      uBelow: { value: new THREE.Color('#c9c5b4') },
      uCloudDark: { value: new THREE.Color('#aab6c4') },
      uCloudLight: { value: new THREE.Color('#ffffff') },
    }),
    [],
  );
  // Ikuti kamera (hanya dirender saat ada frame diminta — frameloop demand).
  useFrame(({ camera }) => {
    if (mesh.current) mesh.current.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} scale={[radius, radius, radius]} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
