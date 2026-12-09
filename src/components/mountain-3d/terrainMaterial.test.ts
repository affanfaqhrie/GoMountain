import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createTerrainMaterial, zoneChainGLSL } from './terrainMaterial.ts';
import type { Zone } from './types.ts';

// Kata cadangan GLSL ES yang tidak boleh dipakai sebagai nama variabel (shader gagal dikompilasi).
const RESERVED =
  /\b(patch|sample|subroutine|common|partition|active|filter|input|output|half|fixed|long|short|double|superp|class|union|enum|typedef|template|this|goto|inline|noinline|public|static|extern|external|interface|asm|namespace|using|resource|sizeof|cast)\b/;

const ZONES: Zone[] = [
  { untilM: 2950, kind: 'grass' },
  { untilM: null, kind: 'rock' },
  { untilM: 1500, kind: 'farmland' },
  { untilM: 2300, kind: 'forest' },
];

describe('terrainMaterial', () => {
  it('rantai zona diurutkan menaik; batas bawah zona = untilM zona sebelumnya', () => {
    const glsl = zoneChainGLSL(ZONES);
    const lines = glsl.split('\n').map((l) => l.trim());
    const forest = lines.findIndex((l) => l.includes('if (h > 1500.0'));
    const grass = lines.findIndex((l) => l.includes('if (h > 2300.0'));
    const rock = lines.findIndex((l) => l.includes('if (h > 2950.0'));
    expect(forest, 'hutan berlaku di atas 1500 m').toBeGreaterThan(-1);
    expect(grass, 'sabana berlaku di atas 2300 m').toBeGreaterThan(forest);
    expect(rock, 'batu berlaku di atas 2950 m').toBeGreaterThan(grass);
    // zona pertama (sawah) tanpa syarat; tidak ada zona yang memakai untilM sendiri sebagai batas bawah
    expect(lines.findIndex((l) => l.startsWith('if (true)'))).toBeGreaterThanOrEqual(0);
    expect(lines.findIndex((l) => l.startsWith('if (true)'))).toBeLessThan(forest);
    expect(glsl).not.toMatch(/h > 0\.0/);
    // lereng curam di bawah batas pohon → hutan; tebing → batu; butir halus memudar di kejauhan.
    // Warna hutan/batu harus sudah terinterpolasi (vec3(...)) — bukan nama variabel JS yang lolos ke GLSL.
    // kedua pola memakai escape regex: skala derau, benih, lalu ekspresi pembobotnya
    const tonePattern = (scale: string, seed: string, tail: string) =>
      new RegExp(
        `terrainBase = mix\\(terrainBase, mix\\(vec3\\([0-9., ]+\\), vec3\\([0-9., ]+\\), fbm\\(vTPos\\.xz \\* ${scale} \\+ ${seed}\\)\\), ${tail}`,
      );
    expect(glsl).toMatch(tonePattern('0\\.011', '3\\.7', 'steep \\* belowTreeLine\\);'));
    expect(glsl).toMatch(tonePattern('0\\.03', '5\\.3', 'smoothstep\\(0\\.16, 0\\.34, slopeN\\)\\);'));
    expect(glsl).not.toMatch(/\b(forestTone|rockTone)\b/);
    expect(glsl).toContain('detailFade');
  });

  it('GLSL hasil injeksi tidak memakai kata cadangan sebagai nama variabel', () => {
    expect(zoneChainGLSL(ZONES)).not.toMatch(RESERVED);
    const material = createTerrainMaterial(ZONES);
    // renderer tidak dipakai oleh injeksi ini — shader tiruan cukup berisi kedua penanda include
    type CompileParams = Parameters<THREE.MeshStandardMaterial['onBeforeCompile']>[0];
    const shader = {
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
      fragmentShader: '#include <common>\nvoid main() {\n#include <color_fragment>\n}',
    } as unknown as CompileParams;
    material.onBeforeCompile(shader, undefined as unknown as THREE.WebGLRenderer);
    const injected = (src: string) => src.split('\n').filter((l) => !l.trimStart().startsWith('#include')).join('\n');
    expect(injected(shader.vertexShader)).not.toMatch(RESERVED);
    expect(injected(shader.fragmentShader)).not.toMatch(RESERVED);
    expect(shader.vertexShader).toContain('attribute float aOcclusion;');
    expect(shader.fragmentShader).toContain('varying float vOcclusion;');
    expect(shader.fragmentShader).toContain('diffuseColor.rgb = terrainBase');
  });
});
