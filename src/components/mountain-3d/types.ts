// Jenis bersama fitur 3D: terrain, data turunan jalur, dan konfigurasi per gunung.
// Dipakai runtime (komponen 3D) dan, lewat berkas di lib/, skrip bake.

/** [lat, lng] — urutan yang sama dengan src/data/data.json */
export type LatLng = [lat: number, lng: number];

export type MarkerKind = 'basecamp' | 'pos' | 'puncak';

/** Kisi non-seragam per sumbu: 2k+1 sampel rapat di tengah dengan jarak cellM, lalu makin jarang dengan rasio growth. */
export interface GridSpec {
  n: number;
  k: number;
  cellM: number;
  growth: number;
}

/** Satu marker yang sudah ditempatkan pada titik jalur. */
export interface PlacedMarker {
  kind: MarkerKind;
  /** Indeks titik pada garis jalur (data.json). */
  vertexIndex: number;
  /** Jarak sepanjang jalur dari titik awal. */
  distM: number;
  /** Ketinggian permukaan terrain di titik itu. */
  surfaceElevM: number;
  /** Indeks pada jalur.pos; null bila jalur tidak punya data pos. */
  posIndex: number | null;
}

export interface ProfilePoint {
  distM: number;
  elevM: number;
}

/** Data turunan satu jalur — hasil skrip bake. */
export interface DerivedRoute {
  totalM: number;
  profile: ProfilePoint[];
  markers: PlacedMarker[];
}

/** Metadata satu gunung — public/terrain/{slug}.json. */
export interface TerrainMeta {
  version: 1;
  slug: string;
  source: string;
  center: { lat: number; lng: number };
  grid: GridSpec;
  halfWidthM: number;
  heightsFile: string;
  verticalOffsetM: number;
  officialPeakM: number;
  demPeakM: number;
  trailHash: string;
  generatedAt: string;
}

/** Terrain yang sudah dimuat: metadata + heightmap + kisi. */
export interface TerrainData {
  meta: TerrainMeta;
  heights: Int16Array;
  spec: GridSpec;
}

export type ZoneKind = 'farmland' | 'forest' | 'grass' | 'rock' | 'sand';

/** Batas atas zona (meter) dan jenis penutupnya; zona terakhir berlaku sampai ke atas. */
export interface Zone {
  untilM: number | null;
  kind: ZoneKind;
  color?: string;
}

/** Konfigurasi 3D per gunung — src/data/terrain3d.json. */
export interface Mountain3dConfig {
  n: number;
  k: number;
  /** Jarak antar sampel di wilayah rapat tengah (meter). */
  cellM: number;
  /** Setengah lebar kisi (kilometer); wilayah luarnya makin jarang menurut rasio growth. */
  halfWidthKm: number;
  /** azimuthDeg = offset dari arah pandang awal (cahaya dari depan-kiri); elevationDeg = tinggi matahari. */
  sun: { azimuthDeg: number; elevationDeg: number };
  zones: Zone[];
}

/** Marker pada koordinat lokal scene (meter; pusat kisi = titik nol). */
export interface SceneMarkerData {
  x: number;
  y: number;
  z: number;
  kind: MarkerKind;
  posIndex: number | null;
  nama: string;
  /** mdpl resmi dari data jalur; null untuk jalur tanpa data pos. */
  mdpl: number | null;
  distFromPrevM: number;
}

export type ViewPresetName = 'default' | 'front' | 'top';
export type RotateSpeed = 'off' | 'slow' | 'medium' | 'fast';

/** Perintah kamera dari tombol atau papan ketik; nonce memicu efek di CameraRig. */
export interface CameraCommand {
  type: 'preset' | 'zoom' | 'orbit';
  nonce: number;
  name?: ViewPresetName;
  factor?: number;
  dAz?: number;
  dPolar?: number;
}
