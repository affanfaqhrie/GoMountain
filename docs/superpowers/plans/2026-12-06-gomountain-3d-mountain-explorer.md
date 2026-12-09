# GoMountain 3D Mountain Explorer — Rencana Implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan tab `[ Peta 2D ] [ Gunung 3D ]` di slot peta halaman detail, dengan terrain dari DEM nyata, jalur di permukaan, marker pos yang bisa diklik, dan profil elevasi yang tersinkron — Merbabu lebih dulu.

**Architecture:** Skrip bake (Node) mengubah tile DEM SRTM menjadi satu heightmap Int16 per gunung (kisi non-seragam: rapat di tengah, makin jarang ke tepi) plus data turunan jalur. Runtime (React Three Fiber) membangun mesh dari heightmap, memakai proyeksi lat/lng → meter yang sama dengan skrip, dan merender sesuai permintaan (`frameloop="demand"`). Komponen 3D berada di chunk lazy; beranda dan mode Peta 2D tidak memuatnya.

**Tech Stack:** Vite 6.4, React 18.3, TypeScript (kode baru), three 0.176.0, @react-three/fiber 8.18.0, @react-three/drei 9.122.0, Vitest 4.

**Spec:** `docs/superpowers/specs/2026-12-06-gomountain-3d-mountain-explorer-design.md`

## Global Constraints

- React tetap 18.3.1; `@react-three/fiber` v8, `@react-three/drei` v9, `three` dikunci `0.176.0` + `@types/three@0.176.0`.
- `src/data/data.json` **tidak diubah**. Nilai gunung, jalur, dan pos dipakai apa adanya.
- Kode baru `.ts`/`.tsx` strict; file lama tetap `.jsx`/`.js`. Berkas lama yang boleh diubah: `Detail.jsx`, `Elevation.jsx`, `index.css`, `i18n/id.js`, `i18n/en.js`, `package.json`, `README.md`.
- Berkas di `lib/` hanya memakai sintaks TypeScript yang bisa dihapus (tanpa `enum`/`namespace`), dan import relatif antar-modul `lib/` memakai ekstensi `.ts` — skrip bake memuatnya lewat penghapusan tipe bawaan Node ≥ 22.18.
- Semua teks UI lewat `t()`; kunci ditulis di `id.js` (sumber) dan `en.js` (cermin).
- Aset terrain di `public/terrain/`, dipanggil dengan path absolut (`/terrain/...`), sama seperti foto yang ada.
- Folder bukan repositori git: tidak ada langkah commit. Cadangan sebelum perubahan: `.zcode/backup-sebelum-3d-2026-12-06.tgz`.
- Ponsel: layout dua kolom yang ada tidak diubah; scene 3D menempati slot peta dengan tinggi yang sama (230 px). Desktop (≥768 px): scene setinggi 460 px di kolom yang sama.
- Bawaan tab: Peta 2D. Chunk 3D dimuat saat tab pertama kali dibuka.
- Skrip bake tanpa dependensi baru (dekoder PNG tertanam).

## Review Focus

Kondisi yang tidak diuji unit dan paling mungkin mengganggu pemakai — masing-masing diverifikasi di peramban pada Task 12:

1. WebGL tidak tersedia → pesan jelas + tombol "Buka Peta 2D", bukan layar kosong.
2. Terrain gagal dimuat (jaringan mati) → pesan + "Coba lagi" + "Buka Peta 2D".
3. Jalur tanpa garis (mis. Prau → Via Campurejo) → panel "belum tersedia" yang lama, tanpa tab visualisasi.
4. `data.json` berubah tanpa bake ulang → peringatan konsol di mode pengembangan (hash jalur tidak cocok).
5. Ponsel 360 px dan 375 px → tab dan kontrol muat di kolom sempit, tidak ada gulir horizontal.

---

### Task 1: Fondasi

**Files:** Create `tsconfig.json`, `vitest.config.js`, `src/components/mountain-3d/types.ts`; Modify `package.json`.

- [ ] Buat cadangan: `tar czf .zcode/backup-sebelum-3d-2026-12-06.tgz src index.html package.json package-lock.json vite.config.js README.md`
- [ ] `npm i three@0.176.0 @react-three/fiber@8.18.0 @react-three/drei@9.122.0` dan `npm i -D @types/three@0.176.0 vitest@^4.1.12`
- [ ] `tsconfig.json`: `strict`, `noEmit`, `moduleResolution: bundler`, `jsx: react-jsx`, `allowJs: true`, `checkJs: false`, `verbatimModuleSyntax: true`, `allowImportingTsExtensions: true`, `resolveJsonModule: true`, `types: ["vite/client"]`, `include: ["src/components/mountain-3d"]`
- [ ] Skrip: `"typecheck": "tsc -p tsconfig.json"`, `"test": "vitest run"`, `"terrain:build": "node scripts/build-terrain.mjs"`
- [ ] `types.ts`: `LatLng`, `MarkerKind`, `PlacedMarker`, `ProfilePoint`, `DerivedRoute`, `TerrainMeta`, `GridSpec`, `Zone`, `Mountain3dConfig`
- [ ] Verifikasi: `npx tsc -p tsconfig.json` → tanpa galat.

### Task 2: `lib/geo.ts` dan `lib/grid.ts`

**Files:** Create `src/components/mountain-3d/lib/geo.ts`, `grid.ts`, `geo.test.ts`, `grid.test.ts`.

**Interfaces — Produces:**
- `M_PER_DEG_LAT: number` (111194.93), `mPerDegLng(lat): number`
- `haversineM(a: LatLng, b: LatLng): number`
- `cumulativeDistanceM(points: LatLng[]): number[]` — panjang sama dengan `points`, `[0] === 0`
- `bboxCenter(points: readonly LatLng[]): LatLng`
- `GridSpec { n; k; cellM; growth }`
- `gridAxis(spec): Float64Array` — posisi meter tiap indeks, simetris, monoton naik
- `gridHalfWidth(spec): number`
- `gridIndexOf(spec, posM): number` — indeks pecahan, di-clamp `[0, n-1]`
- `solveGrowth(n, k, cellM, halfWidthM): number` — `1` bila target ≤ lebar seragam

- [ ] Tes `geo.test.ts`: `haversineM([0,0],[0,1]) ≈ 111194.93`; `haversineM([-7.45,110.44],[-7.45,110.44]) === 0`; `cumulativeDistanceM([[0,0],[0,0.001],[0,0.003]])` → `[0, ≈111.19, ≈333.58]`.
- [ ] Tes `grid.test.ts`: `gridAxis({n:385,k:128,cellM:32,growth:1.06})` → `axis[192] === 0`, `axis[320] === 4096`, `axis[384] > axis[320]`; `gridIndexOf` membalik `gridAxis` (galat < 1e-6) untuk 200 indeks acak; `solveGrowth(385,128,32,30000)` menghasilkan `gridHalfWidth ≈ 30000` (±1 m); `solveGrowth(257,64,32,1000) === 1`.
- [ ] Implementasi, jalankan `npm test` → lolos.

### Task 3: `lib/heightfield.ts`, `lib/profile.ts`, `lib/markers.ts`

**Files:** Create ketiga modul + `heightfield.test.ts`, `profile.test.ts`, `markers.test.ts`.

**Interfaces — Produces:**
- `decodeHeights(buffer: ArrayBuffer, n: number): Int16Array` — little-endian, melempar `Error` bila `byteLength !== n*n*2`
- `sampleHeight(h: ArrayLike<number>, n: number, fi: number, fj: number): number` — bilinear, indeks di-clamp
- `buildProfile(cum: number[], elev: number[], maxPoints = 96): ProfilePoint[]`
- `elevationAt(profile: ProfilePoint[], distM: number): number`
- `vertexAtDistance(cum: number[], distM: number): number` — indeks pecahan
- `placeMarkers({ trail, cum, elev, pos, peak }): PlacedMarker[]`

- [ ] Tes `heightfield.test.ts`: kisi 3×3 `[0,10,0, 10,50,10, 0,10,0]` → `sampleHeight(…,0,0) === 0`, `sampleHeight(…,1,1) === 50`, `sampleHeight(…,0.5,0.5) === 20`; buffer salah ukuran melempar.
- [ ] Tes `profile.test.ts`: `buildProfile` membatasi jumlah titik ≤ `maxPoints`, titik pertama `distM === 0`, titik terakhir `distM === cum terakhir`; `elevationAt` interpolasi linier di antara dua titik.
- [ ] Tes `markers.test.ts` (jalur sintetis naik monoton): basecamp = indeks 0; pos antara = titik pertama yang elevasinya ≥ `mdpl`; puncak = titik terdekat ke `peak`; bila `mdpl` tak pernah tercapai → titik tertinggi sebelum puncak; `pos` kosong → `[basecamp, puncak]` dengan `posIndex === null`.
- [ ] Implementasi, `npm test` → lolos.

### Task 4: `lib/quality.ts`, `lib/ao.ts`, `lib/raycast.ts`

**Files:** Create ketiga modul + `quality.test.ts`, `raycast.test.ts`.

**Interfaces — Produces:**
- `type QualityTier = 'low' | 'high'`; `pickQualityTier(env?): QualityTier`
- `computeOcclusion(h, n, spec, step = 4): Uint8Array` — panjang `n*n`, 0–255 (255 = langit penuh)
- `makeHeightfieldRaycast(h, n, spec): THREE.Mesh['raycast']`

- [ ] Tes `quality.test.ts`: `deviceMemory ≤ 4` → `low`; `hardwareConcurrency ≤ 4` → `low`; mesin kaya → `high`.
- [ ] Tes `raycast.test.ts`: kisi datar tinggi 100 dengan bukit 500 di tengah; sinar dari atas ke bukit → `point.y === 500`; sinar miring yang melewati bukit → kena sisi bukit (`point.y > 100`); sinar menjauh → tanpa hasil.
- [ ] Implementasi, `npm test` → lolos.

### Task 5: Skrip bake + Merbabu

**Files:** Create `scripts/build-terrain.mjs`, `src/data/terrain3d.json`, `docs/terrain-assets.md`; hasil: `public/terrain/merbabu.bin`, `public/terrain/merbabu.json`, `src/data/derived/routes3d/merbabu.json`.

- [ ] Skrip: unduh tile Terrarium z13 (wilayah rapat) + z11 (luasan) dengan cache `node_modules/.cache/gomountain-terrain/` dan percobaan ulang → mosai → `elev = (R*256 + G + B/256) - 32768` → kisi `gridAxis` → koreksi seragam `offset = tinggi resmi − maksimum kisi` → Int16 LE → `.bin` + meta `.json`; lalu per jalur: `cumulativeDistanceM`, elevasi per titik (bilinear kisi), `buildProfile`, `placeMarkers` → data turunan; `trailHash` (FNV-1a 32-bit atas koordinat pembulatan 6 desimal).
- [ ] `terrain3d.json` per gunung: `n`, `k`, `halfWidthKm: 30`, `sun { azimuthDeg: 135, elevationDeg: 48 }`, `zones` (Merbabu: farmland < 1500, forest < 2300, grass < 2950, rock ≥ 2950). Pusat dan `cellM` dihitung skrip dari bbox titik jalur ∪ puncak (+500 m).
- [ ] `npm run terrain:build merbabu` → laporan: puncak setelah koreksi `=== 3145`; 5 jalur terurai; setiap pos memperoleh indeks; ukuran `.bin` = `385*385*2` byte.
- [ ] Tulis `docs/terrain-assets.md` (kebutuhan aset lanjutan).

### Task 6: Data & hook runtime

**Files:** Create `data/terrainConfig.ts`, `data/derivedRoutes.ts`, `hooks/useWebGL.ts`, `hooks/useTerrain.ts`.

**Interfaces — Produces:**
- `terrainConfig: Record<string, Mountain3dConfig>`
- `derivedRoutes: Record<string, Record<string, DerivedRoute>>`
- `useWebGL(): boolean | null`
- `useTerrain(slug): { status: 'idle' | 'loading' | 'ready' | 'error'; progress: number; data: TerrainData | null; retry(): void }` dengan `TerrainData { meta: TerrainMeta; heights: Int16Array; spec: GridSpec }`; cache LRU 2 gunung.

- [ ] Verifikasi: `npx tsc -p tsconfig.json` → lolos.

### Task 7: Terrain, material, langit

**Files:** Create `terrainMaterial.ts`, `MountainTerrain.tsx`, `SkyDome.tsx`, `MountainModel.tsx`, `MountainScene.tsx`, `MountainCanvas.tsx`.

- [ ] `createTerrainMaterial(zones: Zone[], rockSlope = 0.21): THREE.MeshStandardMaterial` — `onBeforeCompile`: warna dasar menurut ketinggian (zona, batas diombang-ambingkan derau), kemiringan → batuan, mozaik sawah di zona `farmland`, derau detail, dikali oklusi (`aOcclusion`).
- [ ] `buildTerrainGeometry(heights, spec, stride): THREE.BufferGeometry` — posisi dari `gridAxis`, normal dihitung, indeks `Uint32`; `raycast` = `makeHeightfieldRaycast`.
- [ ] `MountainCanvas`: `dpr=[1, low ? 1.25 : 2]`, `shadows` kecuali tingkat rendah, ACES + sRGB, kamera `fov 45, near 30, far 400000`, `frameloop` `always` saat animasi/putar otomatis, selain itu `demand`.
- [ ] `MountainScene`: `hemisphereLight`, `directionalLight` (bayangan), `SkyDome` (gradien, `toneMapped`), `THREE.Fog` warna cakrawala dengan near/far mengikuti jarak kamera.

### Task 8: Kamera dan kontrol

**Files:** Create `CameraRig.tsx`, `MountainControls.tsx`, `SceneIcons.tsx`.

**Interfaces — Consumes:** state dari `MountainExplorer`: `preset { name: 'default'|'front'|'top'; nonce }`, `zoom { factor; nonce }`, `orbit { dAz; dPolar; nonce }`, `autoRotate: 'off'|'slow'|'medium'|'fast'`, `interacting: boolean`.

- [ ] `computeFrame(base, summit, aspect): { target: Vector3; azimuth: number; distance: number }` — azimuth dari puncak ke basecamp; `R = max(3200, 0.5*|base−summit| + 900)`; `distance = R / sin(min(setengah-FOV-dat, setengah-FOV-teg)) * 1.1`.
- [ ] `CameraRig`: `OrbitControls` damping; preset polar `62°`/`72°`/`0.02 rad` (atas: utara di atas); transisi 700 ms; zoom ×1,45 per langkah; kamera ≥ 150 m di atas terrain; putar otomatis berhenti saat interaksi, lanjut 3 s setelahnya.
- [ ] `MountainControls`: tombol `＋` `－` (tumpukan kanan atas, 44 px pada layar sentuh), `[⛶][Depan][Atas][⟳][⌂]` (kanan bawah), popover kecepatan putar (`menuitemradio`), layar penuh, pintasan papan ketik pada pembungkus kanvas.

### Task 9: Jalur, marker, info, perakitan

**Files:** Create `HikingRoute.tsx`, `HikingMarkers.tsx`, `MarkerInfo.tsx`, `TerrainLegend.tsx`, `MountainExplorer.tsx`.

- [ ] `HikingRoute`: casing putih 6 px (opasitas 0,55) + merah `#d0452f` 3 px (4 px layar sentuh), digeser +12 m; animasi "menggambar" 2 s (`geometry.instanceCount`), tanpa animasi bila reduced motion; jalur lain opasitas 0,3.
- [ ] `HikingMarkers`: kepala bulat hijau/biru, segitiga oranye; skala mengikuti jarak kamera; label `Html`; di kanvas < 240 px hanya label terpilih; seleksi → `onSelect(index)`.
- [ ] `MarkerInfo`: ringkasan jalur / rincian marker / pembacaan kursor.
- [ ] `MountainExplorer` (default export): cek WebGL → `useTerrain` → keadaan muat/galat → `MountainCanvas`; `onProbe` dari kursor di terrain dan di jalur.

### Task 10: Integrasi `Detail.jsx`, CSS, i18n

**Files:** Modify `Detail.jsx`, `index.css`, `id.js`, `en.js`.

- [ ] `Detail.jsx`: `lazy(() => import('./mountain-3d/MountainExplorer'))`; state `view`, `selected`, `probe`; tab visualisasi (pola tabs WAI-ARIA) hanya bila `hasRoute`; `TrailMap` tetap terpasang, disembunyikan saat mode 3D; timeline pos jadi tombol; pilihan & kursor dihapus saat ganti jalur.
- [ ] CSS: `.viewtabs`, `.scene`, `.scene-stack`, `.scene-views`, `.scene-info`, `.scene-label`, `.scene-tip`, `.elev-tip`, `.elev-dot.is-sel`, tombol timeline; `@container scene (max-width: 240px)` untuk tata letak ringkas (baris kontrol di dasar scene, kartu info di bawah scene, tombol Depan/Atas disembunyikan).
- [ ] i18n: `view.*`, `scene3d.*`, tambahan `elevation.*` di dua kamus.

### Task 11: Profil elevasi dan timeline

**Files:** Modify `Elevation.jsx`.

**Interfaces — Consumes:** prop baru `derived`, `selected`, `probe`, `onProbe`, `onSelect` (semua opsional).

- [ ] Bila `derived` ada: posisi titik menurut jarak sepanjang jalur; sumbu "0 km" → total; tooltip kursor; cincin pada titik terpilih; garis penunjuk untuk `probe` jalur. Tanpa `derived`: kode yang sekarang tidak berubah.
- [ ] Jalur tanpa pos: kurva dari `derived.profile`, label "Basecamp"/"Ujung jalur".
- [ ] Verifikasi: peta 2D + grafik lama tetap tampil saat `derived` kosong.

### Task 12: Verifikasi menyeluruh dan review

- [ ] `npm run typecheck`, `npm test`, `npm run build` → lolos; chunk 3D terpisah dari chunk beranda.
- [ ] Peramban (server dev): Review Focus 1–5; rotasi 360°, zoom, preset, layar penuh, klik marker, sinkronisasi grafik ↔ 3D, ganti bahasa, viewport 375 px dan 1280 px, reduced motion.
- [ ] Review mandiri perubahan (subagent reviewer tidak tersedia: kuota).
- [ ] Hentikan sesi pratinjau mockup.

**Gerbang setelah Task 12:** prototipe Merbabu ditunjukkan kepada pengguna. Lima gunung lain (bake + zona per gunung + registry) dikerjakan setelah prototipe disetujui, sesuai spesifikasi.
