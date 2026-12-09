import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';

const TILE_SIZE = 256;

function project(lat, lng, zoom) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return [x, y];
}

function unproject(x, y, zoom) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [lat, lng];
}

function fitBounds(points, w, h) {
  const lats = points.map((p) => p[0]);
  const lngs = points.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const center = [(minLat + maxLat) / 2, (minLng + maxLng) / 2];

  let bestZoom = 13;
  for (let z = 15; z >= 10; z--) {
    const [x0, y1] = project(minLat, minLng, z);
    const [x1, y0] = project(maxLat, maxLng, z);
    if (x1 - x0 <= w * 0.72 && y1 - y0 <= h * 0.68) {
      bestZoom = z;
      break;
    }
  }
  return { center, zoom: bestZoom };
}

// Pin lokasi berbentuk marker; ujung bawah (0,0) tepat di titik jalur
function MapPin({ x, y, color }) {
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <path d="M0 0C-5.2-6.6-8-10.2-8-13.6a8 8 0 1 1 16 0C8-10.2 5.2-6.6 0 0Z" fill={color} stroke="#fff" strokeWidth="1.5" />
      <circle cy="-13.6" r="3" fill="#fff" />
    </g>
  );
}

// Jalur dari titik koordinat OpenStreetMap; tile citra satelit dari Esri World Imagery
export default function TrailMap({ points, nama }) {
  const { t } = useI18n();
  const boxRef = useRef(null);
  const sizeRef = useRef({ w: 300, h: 220 });
  const [, forceRender] = useState(0);
  const [zoom, setZoom] = useState(13);
  const [center, setCenter] = useState(null);
  const dragRef = useRef(null);
  const initedRef = useRef(null); // track which `points` we already fitted
  const helpId = useId();

  // Measure the container once on mount + when resized
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        const prev = sizeRef.current;
        if (prev.w !== Math.round(width) || prev.h !== Math.round(height)) {
          sizeRef.current = { w: Math.round(width), h: Math.round(height) };
          forceRender((n) => n + 1);
        }
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  // Fit bounds when points change
  useEffect(() => {
    if (!points || !points.length) return;
    if (initedRef.current === points) return; // already fitted these points
    initedRef.current = points;
    const { w, h } = sizeRef.current;
    const fitted = fitBounds(points, w, h);
    setCenter(fitted.center);
    setZoom(fitted.zoom);
  }, [points]);

  const size = sizeRef.current;

  // Compute tiles + projected trail
  const view = useMemo(() => {
    if (!points || !points.length || !center) return null;
    const [cx, cy] = project(center[0], center[1], zoom);
    const originX = cx - size.w / 2;
    const originY = cy - size.h / 2;
    const maxTile = Math.pow(2, zoom);

    const txMin = Math.floor(originX / TILE_SIZE);
    const txMax = Math.floor((originX + size.w) / TILE_SIZE);
    const tyMin = Math.floor(originY / TILE_SIZE);
    const tyMax = Math.floor((originY + size.h) / TILE_SIZE);

    const tiles = [];
    for (let tx = txMin; tx <= txMax; tx++) {
      for (let ty = tyMin; ty <= tyMax; ty++) {
        if (ty < 0 || ty >= maxTile) continue;
        const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
        tiles.push({
          key: `${zoom}/${wrappedX}/${ty}`,
          left: tx * TILE_SIZE - originX,
          top: ty * TILE_SIZE - originY,
          z: zoom,
          x: wrappedX,
          y: ty,
        });
      }
    }

    const projected = points.map(([lat, lng]) => {
      const [px, py] = project(lat, lng, zoom);
      return [px - originX, py - originY];
    });

    return { tiles, projected };
  }, [points, center, zoom, size]);

  // ---- drag handling (uses refs, no state during drag) ----
  const onPointerDown = useCallback((e) => {
    // Tombol zoom dan tautan atribusi tetap bisa diklik tanpa memicu drag
    if (e.target.closest('a, button')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, center };
  }, [center]);

  const onPointerMove = useCallback((e) => {
    const d = dragRef.current;
    if (!d || !d.center) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return; // dead zone
    const [cx, cy] = project(d.center[0], d.center[1], zoom);
    setCenter(unproject(cx - dx, cy - dy, zoom));
  }, [zoom]);

  const onPointerUp = useCallback(() => { dragRef.current = null; }, []);

  // Pan dengan tombol panah supaya peta tetap bisa dioperasikan tanpa mouse/sentuh
  const onKeyDown = useCallback((e) => {
    const step = 80;
    const shift = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!shift || !center) return;
    e.preventDefault();
    const [cx, cy] = project(center[0], center[1], zoom);
    setCenter(unproject(cx + shift[0], cy + shift[1], zoom));
  }, [center, zoom]);

  // ---- fallback SVG (no tiles) ----
  if (!points || !points.length) {
    return (
      <div className="map">
        <p className="map-empty">{t('map.empty')}</p>
      </div>
    );
  }

  const startPt = view?.projected[0];
  const endPt = view?.projected[view.projected.length - 1];

  return (
    <div
      className="map map-interactive"
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="region"
      aria-label={t('map.aria', { nama })}
      aria-describedby={helpId}
    >
      <p id={helpId} className="visually-hidden">
        {t('map.help')}
      </p>
      {/* Fallback background */}
      <svg className="map-fallback-bg" viewBox="0 0 500 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="none" stroke="#7d8f6e" opacity=".3" strokeWidth="1.5">
          <path d="M-20 110Q100-20 250 90T520 80M-20 170Q100 40 270 150T520 140M-20 240Q130 100 260 200T520 200M-20 310Q130 170 260 270T520 270" />
        </g>
      </svg>

      {view && (
        <>
          <div className="map-tiles" aria-hidden="true">
            {view.tiles.map((t) => (
              <img
                key={t.key}
                src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${t.z}/${t.y}/${t.x}`}
                alt=""
                draggable={false}
                style={{ left: t.left, top: t.top }}
              />
            ))}
          </div>

          <svg className="map-overlay" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
            <polyline
              points={view.projected.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
              fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity="0.7"
            />
            <polyline
              points={view.projected.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
              fill="none" stroke="#d0452f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"
            />
            {startPt && <MapPin x={startPt[0]} y={startPt[1]} color="#3f5c3a" />}
            {endPt && <MapPin x={endPt[0]} y={endPt[1]} color="#d0452f" />}
          </svg>
        </>
      )}

      <div className="map-credit">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          {t('map.creditTrails')}
        </a>
        <span>{t('map.creditMap')}</span>
      </div>

      <div className="map-zoom">
        <button type="button" aria-label={t('map.zoomIn')} onClick={() => setZoom((z) => Math.min(17, z + 1))}>+</button>
        <button type="button" aria-label={t('map.zoomOut')} onClick={() => setZoom((z) => Math.max(10, z - 1))}>−</button>
      </div>
    </div>
  );
}
