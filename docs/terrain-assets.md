# Kebutuhan aset terrain untuk peningkatan lanjutan

Fitur 3D saat ini membangun terrain dari heightmap hasil bake (`scripts/build-terrain.mjs`) yang
bersumber dari DEM publik SRTM 30 m (AWS Open Data Terrain Tiles, format Terrarium). Untuk
menaikkan ketepatan visual di kemudian hari, berikut kebutuhan asetnya.

## 1. DEM lebih detail

- **Kandidat:** DEMNAS (±8 m, Badan Informasi Geospasial) atau Copernicus GLO-30.
- **Format yang diterima skrip bake:** tile Terrarium PNG (RGB, pengodean `elev = R·256 + G + B/256 − 32768`)
  atau konversi sendiri ke heightmap Int16 dengan kisi yang sama (`TerrainMeta.grid`).
- **Sistem koordinat:** WGS84 (lat/lng), tinggi dalam meter di atas permukaan laut.
- **Cakupan:** minimal sama dengan kisi sekarang — `center ± halfWidthM` pada `public/terrain/{slug}.json`.

## 2. Model GLB per gunung

Batas komponen sudah disiapkan di `MountainModel.tsx` (pemuat aset). Bila ada model yang lebih detail:

- Acuan koordinat: WGS84; sertakan titik puncak dan pusat kisi (`TerrainMeta.center`) di metadata model.
- Skala 1 unit = 1 meter, sumbu **y ke atas**, x = timur, z = selatan (senada dengan proyeksi `lib/geo.ts`).
- Tekstur ≤ 2048², terkompresi (Draco atau meshopt).
- Pemuatan lewat `useGLTF` (drei) dan tetap lewat chunk lazy — beranda tidak boleh ikut memuat.

## 3. Tutupan lahan nyata (opsional)

Sebaran zona material saat ini adalah **stilasi** dari ketinggian + kemiringan (lihat desain bagian 4.4).
Untuk menggantinya dengan data nyata:

- ESA WorldCover (CC BY 4.0, 10 m) — perlu pembaca window GeoTIFF teroptimasi cloud di skrip bake,
  lalu peta zona per gunung diganti raster tutupan lahan.
- Ambang `zones` di `src/data/terrain3d.json` tetap dipakai sebagai fallback.
