import { useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import { elevationAt } from './mountain-3d/lib/profile';

const TOP = 30;
const BOTTOM = 16;

// Profil ketinggian digambar mengikuti lebar kontainernya, jadi label angka tetap terbaca di layar kecil.
// Dua mode: (1) dengan data hasil bake 3D — sumbu jarak (km), tooltip, dan sinkron dua arah dengan
// gunung 3D; (2) tanpa data bake — urutan pos seperti semula, hanya ditambah cincin seleksi & klik.
export default function Elevation({ jalur, derived, selMarker, selPos, probe, onSelectMarker, onSelectPos, onProbe }) {
  const { t, lang } = useI18n();
  const { pos, nama } = jalur;
  const boxRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState(null); // { px, distM, mdpl } — tooltip mode jarak

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => setWidth(Math.round(el.clientWidth));
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const num = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 });
  const km = (m) => num.format(m / 1000);

  // Nama titik marker pada mode jarak.
  const markerName = (m) => {
    if (m.kind === 'basecamp') return t('detail.basecamp');
    if (m.kind === 'pos' && pos[m.posIndex]) return pos[m.posIndex].nama;
    const lastPos = pos[pos.length - 1];
    if (lastPos && /puncak/i.test(lastPos.nama)) return lastPos.nama;
    return t('scene3d.kindPuncak');
  };

  // ---------- Mode jarak: profil dari data hasil bake 3D ----------
  if (derived?.profile?.length >= 2) {
    const w = width || 600;
    const h = 200;
    const axis = 22; // ruang label km di bawah
    const detailed = w >= 260;
    const side = w < 220 ? 16 : 24;
    const bottom = BOTTOM + axis;

    const total = derived.totalM;
    const elevs = derived.profile.map((p) => p.elevM);
    const min = Math.min(...elevs) - 150;
    const max = Math.max(...elevs) + 100;
    const xAt = (dist) => side + (dist / total) * (w - side * 2);
    const yAt = (elev) => TOP + (1 - (elev - min) / (max - min)) * (h - TOP - bottom);
    const elevAt = (dist) => elevationAt(derived.profile, dist);
    const curve = derived.profile
      .map((p, i) => `${i ? 'L' : 'M'}${xAt(p.distM).toFixed(1)},${yAt(p.elevM).toFixed(1)}`)
      .join(' ');

    const mpts = derived.markers.map((m, i) => ({ i, m, x: xAt(m.distM), y: yAt(elevAt(m.distM)) }));
    const selIdx =
      selMarker != null ? selMarker : selPos != null ? derived.markers.findIndex((m) => m.posIndex === selPos) : -1;
    const sel = selIdx >= 0 ? mpts[selIdx] : null;

    // Kursor pada grafik → tooltip + penanda di gunung 3D (jarak sepanjang jalur).
    const readPointer = (e) => {
      const rect = boxRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const px = ((e.clientX - rect.left) / rect.width) * w;
      const dist = Math.min(total, Math.max(0, ((px - side) / (w - side * 2)) * total));
      const elev = Math.round(elevAt(dist));
      setHover({ px: xAt(dist), yPct: (yAt(elev) / h) * 100, dist, mdpl: elev });
      onProbe?.({ mdpl: elev, distM: dist });
    };
    // Sentuhan: biarkan pembacaan menempel sampai ketukan berikutnya (pointerleave mouse saja yang menghapus).
    const onLeave = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      setHover(null);
      onProbe?.(null);
    };

    const probeDist = probe?.distM != null ? probe.distM : null;

    return (
      <>
        <div className="elev-wrap">
          <svg
            ref={boxRef}
            className="elev elev-dist"
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={t('elevation.ariaDist', { nama })}
            onPointerMove={readPointer}
            onPointerDown={readPointer}
            onPointerLeave={onLeave}
          >
            <path d={`${curve} L${w - side} ${h - bottom} L${side} ${h - bottom} Z`} className="elev-area" />
            <path d={curve} className="elev-line" />
            {probeDist != null && (
              <g>
                <line x1={xAt(probeDist)} y1={yAt(elevAt(probeDist))} x2={xAt(probeDist)} y2={h - bottom} className="elev-guide" />
                <circle cx={xAt(probeDist)} cy={yAt(elevAt(probeDist))} r={5} className="elev-probe" />
              </g>
            )}
            {mpts.map((p) => {
              const endpoint = p.m.kind !== 'pos';
              return (
                <g key={p.i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={p.m.kind === 'puncak' ? 6.5 : 5}
                    className={`elev-dot k-${p.m.kind}${p.i === selIdx ? ' is-sel' : ''}`}
                  />
                  {p.i === selIdx && <circle cx={p.x} cy={p.y} r={11} className="elev-ring" />}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={14}
                    className="elev-hit"
                    onClick={() => onSelectMarker?.(selIdx === p.i ? null : p.i)}
                  />
                  {(detailed || endpoint || p.i === selIdx) && (
                    <text
                      x={p.x}
                      y={p.y - 12}
                      textAnchor={p.x <= side + 4 ? 'start' : p.x >= w - side - 4 ? 'end' : 'middle'}
                      className="elev-label"
                      fontSize={detailed ? 10.5 : 10}
                    >
                      {markerName(p.m)}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Sumbu jarak: 0, tengah, total */}
            {[0, total / 2, total].map((d, i) => (
              <text
                key={i}
                x={xAt(d)}
                y={h - 5}
                textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
                className="elev-axis"
              >
                {i === 2 ? `${km(total)} km` : km(d)}
              </text>
            ))}
          </svg>
          {hover && (
            <div className="elev-tip" style={{ left: `${(hover.px / w) * 100}%`, top: `${hover.yPct}%` }}>
              {t('elevation.tip', { km: km(hover.dist), mdpl: num.format(hover.mdpl) })}
            </div>
          )}
        </div>
        <p className="note">{t('elevation.noteKm')}</p>
      </>
    );
  }

  if (pos.length < 2) return <p className="note">{t('elevation.empty')}</p>;

  // ---------- Mode urutan pos (tanpa data bake — tampilan lama + seleksi) ----------
  const w = width || 600;
  const h = 200;
  // Di kartu yang sempit (kolom kanan di ponsel), label hanya di titik awal & puncak supaya tidak bertumpuk
  const detailed = w >= 260;
  const side = w < 220 ? 14 : 20;

  const m = pos.map((p) => p.mdpl);
  const min = Math.min(...m) - 150;
  const max = Math.max(...m) + 100;
  const pts = pos.map((p, i) => [
    side + (i * (w - side * 2)) / (pos.length - 1),
    TOP + (1 - (p.mdpl - min) / (max - min)) * (h - TOP - BOTTOM),
  ]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const last = pts.length - 1;

  return (
    <>
      <svg ref={boxRef} className="elev" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={t('elevation.aria', { nama })}>
        <path d={`${d} L${w - side} ${h} L${side} ${h} Z`} className="elev-area" />
        <path d={d} className="elev-line" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p[0]} cy={p[1]} r={i === last ? 8 : 5.5} className={`elev-dot${i === last ? ' is-summit' : ''}${selPos === i ? ' is-sel' : ''}`} />
            {selPos === i && <circle cx={p[0]} cy={p[1]} r={i === last ? 12.5 : 9.5} className="elev-ring" />}
            <circle cx={p[0]} cy={p[1]} r={16} className="elev-hit" onClick={() => onSelectPos?.(selPos === i ? null : i)} />
            {(detailed || i === 0 || i === last) && (
              <text
                x={p[0]}
                y={p[1] - 12}
                textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}
                className="elev-label"
                fontSize={detailed ? 11 : 10}
              >
                {pos[i].mdpl}
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="note">{t('elevation.note')}</p>
    </>
  );
}
