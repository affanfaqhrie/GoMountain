// Material terrain: MeshStandardMaterial dengan injeksi shader — warna dasar per fragmen dari
// ketinggian (zona per gunung), kemiringan (batu terbuka / hutan di lereng), derau multi-oktaf,
// dan oklusi langit per simpul. Warna di sini melalui pipeline standar three (ruang linear + tone
// mapping), jadi THREE.Color(hex) benar.
// Catatan: nama variabel GLSL tidak boleh memakai kata cadangan (mis. "patch", "sample") — shader
// gagal dikompilasi dan terrain tidak tergambar. terrainMaterial.test.ts menjaga ini.
import * as THREE from 'three';
import type { Zone } from './types.ts';

const PALETTE: Record<Zone['kind'], [string, string]> = {
  farmland: ['#c9c178', '#8fa75e'],
  forest: ['#2e4a2a', '#577e3f'],
  grass: ['#b6ad66', '#7f9752'],
  rock: ['#968d7e', '#615d54'],
  sand: ['#cfc09a', '#b7a87e'],
};

/** Skala derau tiap jenis zona (per meter): luas untuk tutupan vegetasi, rapat untuk batu. */
const NOISE_SCALE: Record<Zone['kind'], number> = {
  farmland: 0.012,
  forest: 0.011,
  grass: 0.016,
  rock: 0.03,
  sand: 0.025,
};

function glslColor(hex: string): string {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
}

function glslPairMix(zone: Zone, seed = 0): string {
  const [a, b] = PALETTE[zone.kind];
  return `mix(${glslColor(a)}, ${glslColor(b)}, fbm(vTPos.xz * ${NOISE_SCALE[zone.kind]}${seed ? ` + ${seed.toFixed(1)}` : ''}))`;
}

/**
 * Rantai zona menaik: zona berikutnya menimpa zona sebelumnya di atas `untilM` zona sebelumnya
 * (plus derau agar garis batas tidak kaku). Di akhir: lereng curam di bawah batas pohon → hutan,
 * tebing terbuka → batu, lalu butir halus yang memudar di kejauhan.
 */
export function zoneChainGLSL(zones: Zone[]): string {
  const sorted = [...zones].sort((x, y) => (x.untilM ?? Infinity) - (y.untilM ?? Infinity));
  const forestZone = zones.find((z) => z.kind === 'forest');
  const rockZone = zones.find((z) => z.kind === 'rock');
  const forestTone = forestZone ? glslPairMix(forestZone, 3.7) : 'vec3(0.03, 0.07, 0.03)';
  const rockTone = rockZone ? glslPairMix(rockZone, 5.3) : 'vec3(0.30, 0.28, 0.25)';
  // Batas pohon = batas bawah zona tertinggi (berbatu di Merbabu/Sindoro; sabana di Prau/Andong).
  const treeLineM = sorted.length > 1 ? sorted[sorted.length - 2].untilM ?? 0 : 0;

  const lines: string[] = [
    'float steep = smoothstep(0.10, 0.26, slopeN);',
    'float detailFade = 1.0 - smoothstep(6000.0, 16000.0, length(vTPos - cameraPosition));',
    'vec3 terrainBase;',
  ];
  sorted.forEach((zone, idx) => {
    const lowerM = idx === 0 ? null : sorted[idx - 1].untilM ?? 0;
    const cond = lowerM == null ? 'true' : `h > ${lowerM.toFixed(1)} + zoneJitter`;
    if (zone.kind === 'farmland') {
      // Sawah/ladang: petak bata ±240 m (baris bergeser setengah petak), jenis lahan bervariasi
      // per petak, sekat tipis di tepinya, dan bercak pepohonan/pemukiman dari derau luas.
      lines.push(`if (${cond}) {`);
      lines.push('  vec2 fieldCoord = vTPos.xz * 0.0042;');
      lines.push('  fieldCoord.x += mod(floor(fieldCoord.y), 2.0) * 0.5;');
      lines.push('  vec2 cell = floor(fieldCoord);');
      lines.push('  vec2 inCell = fract(fieldCoord);');
      lines.push('  float farm = hash(cell);');
      lines.push('  float inner = smoothstep(0.0, 0.05, inCell.x) * smoothstep(0.0, 0.05, inCell.y) * smoothstep(1.0, 0.95, inCell.x) * smoothstep(1.0, 0.95, inCell.y);');
      lines.push(`  terrainBase = mix(${glslColor(PALETTE.farmland[0])}, ${glslColor(PALETTE.farmland[1])}, smoothstep(0.28, 0.72, farm)) * (0.84 + 0.30 * hash(cell + 11.1));`);
      lines.push(`  terrainBase = mix(terrainBase, ${forestTone}, smoothstep(0.58, 0.72, fbm(vTPos.xz * 0.0021 + 2.5)));`);
      lines.push('  terrainBase = mix(terrainBase * 0.78, terrainBase, mix(1.0, inner, detailFade));');
      lines.push('}');
    } else if (zone.kind === 'rock') {
      lines.push(`if (${cond}) terrainBase = ${glslPairMix(zone)} * (0.95 + 0.05 * sin(h * 0.045));`);
    } else {
      lines.push(`if (${cond}) terrainBase = ${glslPairMix(zone)};`);
    }
  });
  lines.push(`float belowTreeLine = 1.0 - smoothstep(${(treeLineM - 250).toFixed(1)}, ${(treeLineM + 150).toFixed(1)}, h);`);
  lines.push(`terrainBase = mix(terrainBase, ${forestTone}, steep * belowTreeLine);`);
  lines.push(`terrainBase = mix(terrainBase, ${rockTone}, smoothstep(0.16, 0.34, slopeN));`);
  lines.push('terrainBase *= 1.0 + (grain - 0.5) * 0.36 * detailFade;');
  return lines.join('\n    ');
}

export function createTerrainMaterial(zones: Zone[]): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aOcclusion;
varying float vOcclusion;
varying vec3 vTPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vOcclusion = aOcclusion;
vTPos = position;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTPos;
varying float vOcclusion;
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
  for (int k = 0; k < 4; k++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.5;
  }
  return v / 0.9375;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 gn = normalize(cross(dFdx(vTPos), dFdy(vTPos)));
  float h = vTPos.y;
  float slopeN = 1.0 - clamp(gn.y, 0.0, 1.0);
  float zoneJitter = (fbm(vTPos.xz * 0.02) - 0.5) * 140.0;
  float grain = noise(vTPos.xz * 0.07);
    ${zoneChainGLSL(zones)}
  diffuseColor.rgb = terrainBase * (0.52 + 0.48 * vOcclusion);
}`,
      );
  };
  material.customProgramCacheKey = () => `terrain2:${zones.map((z) => `${z.kind}:${z.untilM ?? 'top'}`).join('|')}`;
  return material;
}
