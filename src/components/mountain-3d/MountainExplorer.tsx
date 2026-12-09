// Pintu masuk fitur Gunung 3D (diimpor lazy dari Detail.jsx): cek WebGL, memuat terrain,
// menjalankan scene + kontrol + kartu informasi, dan menyinkronkan pilihan pos serta
// pembacaan kursor dengan grafik elevasi.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import * as THREE from 'three';
import { useT } from './hooks/useT.ts';
import { useWebGL } from './hooks/useWebGL.ts';
import { useTerrain } from './hooks/useTerrain.ts';
import { pickQualityTier } from './lib/quality.ts';
import { heightAtLocalM } from './lib/heightfield.ts';
import { cumulativeDistanceM, mPerDegLng, M_PER_DEG_LAT, namedTrailsHash } from './lib/geo.ts';
import { buildProfile } from './lib/profile.ts';
import { placeMarkers } from './lib/markers.ts';
import { terrainConfig } from './data/terrainConfig.ts';
import { MountainCanvas } from './MountainCanvas.tsx';
import { MountainScene } from './MountainScene.tsx';
import { MountainControls } from './MountainControls.tsx';
import { MarkerInfo, type MarkerDetail, type RouteSummary } from './MarkerInfo.tsx';
import { TerrainLegend } from './TerrainLegend.tsx';
import { ROUTE_LIFT_M, type TerrainProbe } from './MountainTerrain.tsx';
import type { CameraCommand, DerivedRoute, LatLng, RotateSpeed, SceneMarkerData, ViewPresetName } from './types.ts';

type Pt = [number, number, number];

export interface MountainExplorerProps {
  slug: string;
  gunungName: string;
  jalurName: string;
  trail: LatLng[] | undefined;
  /** Jalur lain gunung ini yang punya geometri (digambar samar; namanya dipakai untuk cek hash bake). */
  otherRoutes: { nama: string; pts: LatLng[] }[];
  pos: readonly { nama: string; mdpl: number; ket?: string }[];
  lokasi: string | null;
  durasi: string | null;
  /** Koordinat puncak resmi gunung. */
  peak: LatLng;
  derived: DerivedRoute | null;
  /** Indeks marker/pos terpilih; null = tidak ada. */
  selected: number | null;
  onSelect(index: number | null): void;
  onFallback(): void;
  probe: TerrainProbe | null;
  onProbe(probe: TerrainProbe | null): void;
}

/** Titik jalur dipjarangkan minimal sejauh ini agar garis tetap ringan. */
const MIN_ROUTE_STEP_M = 14;

export default function MountainExplorer(props: MountainExplorerProps) {
  const { t } = useT();
  const { slug, trail, otherRoutes, pos, derived: baked, selected, probe } = props;
  const webgl = useWebGL();
  const { status, progress, data, retry } = useTerrain(slug);

  const [command, setCommand] = useState<CameraCommand | null>(null);
  const [rotate, setRotate] = useState<RotateSpeed>('off');
  const [routeAnim, setRouteAnim] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const nonce = useRef(0);

  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const quality = useMemo(() => pickQualityTier({ coarsePointer: window.matchMedia('(pointer: coarse)').matches }), []);
  const fullscreenSupported = useMemo(() => Boolean(document.fullscreenEnabled), []);
  const config = terrainConfig[slug];

  // Data turunan hasil bake; bila belum ada, dihitung saat runtime dari heightmap yang sama.
  const derived = useMemo<DerivedRoute | null>(() => {
    if (baked) return baked;
    if (!data || !trail?.length) return null;
    const cum = cumulativeDistanceM(trail);
    const { center } = data.meta;
    const mLng = mPerDegLng(center.lat);
    const elevs = trail.map(([lat, lng]) =>
      heightAtLocalM(data.heights, data.spec, (lng - center.lng) * mLng, (center.lat - lat) * M_PER_DEG_LAT),
    );
    return {
      totalM: cum[cum.length - 1],
      profile: buildProfile(cum, elevs, 96),
      markers: placeMarkers({ trail, cum, elev: elevs, pos, peak: props.peak }),
    };
  }, [baked, data, trail, pos, props.peak]);

  // Mode pengembangan: ingatkan bila data.json berubah tanpa bake ulang.
  useEffect(() => {
    if (!data || !trail || !import.meta.env.DEV) return;
    if (namedTrailsHash([{ nama: props.jalurName, pts: trail }, ...otherRoutes]) !== data.meta.trailHash) {
      console.warn(`terrain "${slug}": koordinat jalur berubah tanpa bake ulang — jalankan: npm run terrain:build ${slug}`);
    }
  }, [data, trail, otherRoutes, props.jalurName, slug]);

  // lat/lng → koordinat lokal meter (x timur, z selatan), diangkat sedikit di atas permukaan.
  const project = useCallback(
    (pts: LatLng[]): { pts: Pt[]; cum: number[] } => {
      if (!data || pts.length === 0) return { pts: [], cum: [] };
      const { center } = data.meta;
      const mLng = mPerDegLng(center.lat);
      const cum = cumulativeDistanceM(pts);
      const out: Pt[] = [];
      const outCum: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [lat, lng] = pts[i];
        const x = (lng - center.lng) * mLng;
        const z = (center.lat - lat) * M_PER_DEG_LAT;
        const last = out[out.length - 1];
        if (last && i < pts.length - 1 && Math.hypot(x - last[0], z - last[2]) < MIN_ROUTE_STEP_M) continue;
        out.push([x, heightAtLocalM(data.heights, data.spec, x, z) + ROUTE_LIFT_M, z]);
        outCum.push(cum[i]);
      }
      return { pts: out, cum: outCum };
    },
    [data],
  );

  const mainRoute = useMemo(() => project(trail ?? []), [project, trail]);
  const otherRouteLines = useMemo(() => otherRoutes.map((r) => project(r.pts).pts), [project, otherRoutes]);

  const sceneMarkers = useMemo<SceneMarkerData[]>(() => {
    if (!data || !derived || !trail) return [];
    const { center } = data.meta;
    const mLng = mPerDegLng(center.lat);
    return derived.markers.map((m, i) => {
      const [lat, lng] = trail[m.vertexIndex];
      const x = (lng - center.lng) * mLng;
      const z = (center.lat - lat) * M_PER_DEG_LAT;
      const posData = m.posIndex != null ? pos[m.posIndex] : undefined;
      return {
        x,
        y: heightAtLocalM(data.heights, data.spec, x, z),
        z,
        kind: m.kind,
        posIndex: m.posIndex,
        nama: posData?.nama ?? (m.kind === 'basecamp' ? t('detail.basecamp') : t('detail.trailEnd')),
        mdpl: posData?.mdpl ?? null,
        distFromPrevM: Math.max(0, m.distM - (i > 0 ? derived.markers[i - 1].distM : 0)),
      };
    });
  }, [data, derived, trail, pos, t]);

  const baseVec = useMemo(() => {
    const m = sceneMarkers[0];
    return m ? new THREE.Vector3(m.x, m.y, m.z) : new THREE.Vector3(0, 2000, 8000);
  }, [sceneMarkers]);
  const summitVec = useMemo(() => {
    const m = sceneMarkers[sceneMarkers.length - 1];
    return m ? new THREE.Vector3(m.x, m.y, m.z) : new THREE.Vector3(0, 3000, 0);
  }, [sceneMarkers]);

  // Kursor pada grafik elevasi → titik pada garis jalur 3D.
  const probePoint = useMemo<Pt | null>(() => {
    const d = probe?.distM;
    const { pts, cum } = mainRoute;
    if (d == null || pts.length < 2) return null;
    if (d <= cum[0]) return pts[0];
    if (d >= cum[cum.length - 1]) return pts[pts.length - 1];
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1]);
    const a = pts[i - 1];
    const b = pts[i];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }, [probe, mainRoute]);

  useEffect(() => {
    setRouteAnim(!reducedMotion);
  }, [mainRoute, reducedMotion]);

  const sceneReady = Boolean(webgl && status === 'ready' && data && derived && config);

  // Kanvas sempit (kolom kiri di ponsel): label dikurangi, kartu info pindah ke bawah scene.
  useEffect(() => {
    const el = wrapRef.current;
    if (!sceneReady || !el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setNarrow(el.clientWidth < 240);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sceneReady]);

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const send = useCallback((c: Omit<CameraCommand, 'nonce'>) => {
    nonce.current += 1;
    setCommand({ ...c, nonce: nonce.current });
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => setFullscreen(false));
  }, []);

  // Papan ketik pada kanvas: panah memutar, +/− zoom, Home mereset.
  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent) => {
      const orbit: Record<string, { type: 'orbit'; dAz?: number; dPolar?: number }> = {
        ArrowLeft: { type: 'orbit', dAz: 0.4 },
        ArrowRight: { type: 'orbit', dAz: -0.4 },
        ArrowUp: { type: 'orbit', dPolar: -0.15 },
        ArrowDown: { type: 'orbit', dPolar: 0.15 },
      };
      const o = orbit[e.key];
      if (o) {
        e.preventDefault();
        send(o);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        send({ type: 'zoom', factor: 1.45 });
      } else if (e.key === '-') {
        e.preventDefault();
        send({ type: 'zoom', factor: 1 / 1.45 });
      } else if (e.key === 'Home') {
        e.preventDefault();
        send({ type: 'preset', name: 'default' });
      }
    },
    [send],
  );

  const markerDetail = useMemo<MarkerDetail | null>(() => {
    if (selected == null || !derived) return null;
    const m = derived.markers[selected];
    if (!m) return null;
    const posData = m.posIndex != null ? pos[m.posIndex] : undefined;
    return {
      nama: posData?.nama ?? (m.kind === 'basecamp' ? t('detail.basecamp') : t('detail.trailEnd')),
      kind: m.kind,
      mdpl: posData?.mdpl ?? null,
      surfaceElevM: m.surfaceElevM,
      distFromPrevM: Math.max(0, m.distM - (selected > 0 ? derived.markers[selected - 1].distM : 0)),
      ket: posData?.ket ?? null,
      lokasi: props.lokasi,
    };
  }, [selected, derived, pos, props.lokasi, t]);

  if (webgl === false) {
    return (
      <div className="scene-error" role="alert">
        <p className="empty-title">{t('scene3d.webglTitle')}</p>
        <p className="empty-text">{t('scene3d.webglText')}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={props.onFallback}>
          {t('scene3d.use2d')}
        </button>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="scene-error" role="alert">
        <p className="empty-title">{t('scene3d.errorTitle')}</p>
        <p className="empty-text">{t('scene3d.errorText')}</p>
        <div className="scene-error-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>
            {t('scene3d.retry')}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={props.onFallback}>
            {t('scene3d.use2d')}
          </button>
        </div>
      </div>
    );
  }
  if (!sceneReady || !data || !derived || !config) {
    return (
      <div className="scene-loading" role="status">
        <span className="spinner" />
        <p>
          {progress > 0
            ? t('scene3d.loadingPercent', { percent: Math.round(progress * 100) })
            : t('scene3d.loadingNamed', { nama: props.gunungName })}
        </p>
      </div>
    );
  }

  const routeSummary: RouteSummary = {
    nama: props.jalurName,
    totalM: derived.totalM,
    durasi: props.durasi,
    // Ketinggian memakai mdpl resmi dari data pos bila ada; jalur tanpa pos memakai elevasi model.
    elevStart: pos[0]?.mdpl ?? Math.round(derived.markers[0]?.surfaceElevM ?? 0),
    elevMax: pos[pos.length - 1]?.mdpl ?? Math.round(derived.markers[derived.markers.length - 1]?.surfaceElevM ?? 0),
  };

  return (
    <>
      <div
        className={`scene${narrow ? ' narrow' : ''}${fullscreen ? ' is-full' : ''}`}
        ref={wrapRef}
        tabIndex={0}
        role="application"
        aria-label={t('scene3d.canvasAria', { nama: props.gunungName })}
        aria-describedby={`scene-help-${slug}`}
        onKeyDown={onKeyDown}
      >
        <p id={`scene-help-${slug}`} className="visually-hidden">
          {t('scene3d.canvasHelp')}
        </p>
        <MountainCanvas quality={quality}>
          <MountainScene
            data={data}
            config={config}
            quality={quality}
            routePts={mainRoute.pts}
            routeCum={mainRoute.cum}
            otherRoutes={otherRouteLines}
            markers={sceneMarkers}
            selected={selected}
            onSelect={props.onSelect}
            labelsWide={!narrow || fullscreen}
            probePoint={probePoint}
            base={baseVec}
            summit={summitVec}
            command={command}
            rotate={rotate}
            routeAnim={routeAnim}
            onRouteAnimDone={() => setRouteAnim(false)}
            onProbe={props.onProbe}
            reducedMotion={reducedMotion}
          />
        </MountainCanvas>
        <MountainControls
          rotate={rotate}
          onRotate={setRotate}
          onZoom={(factor) => send({ type: 'zoom', factor })}
          onPreset={(name: ViewPresetName) => send({ type: 'preset', name })}
          fullscreen={fullscreen}
          fullscreenSupported={fullscreenSupported}
          onFullscreen={toggleFullscreen}
        />
        {!narrow && (
          <MarkerInfo route={routeSummary} marker={markerDetail} probe={probe} onClose={() => props.onSelect(null)} />
        )}
        <div className="scene-credit">{t('scene3d.credit')}</div>
      </div>
      {/* Kanvas sempit: rincian pos tampil sebagai kartu di bawah scene agar tidak menutup gunung */}
      {narrow && markerDetail && (
        <MarkerInfo route={routeSummary} marker={markerDetail} probe={null} below onClose={() => props.onSelect(null)} />
      )}
      <TerrainLegend />
    </>
  );
}
