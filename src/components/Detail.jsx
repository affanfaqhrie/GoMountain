import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import TrailMap from './TrailMap.jsx';
import Elevation from './Elevation.jsx';
import { IconArrowLeft } from './icons.jsx';
import { rupiah } from '../utils.js';
import { useDocumentTitle } from '../hooks.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { hasTerrain3d, loadDerivedRoutes } from './mountain-3d/data/derivedRoutes';

const MountainExplorer = lazy(() => import('./mountain-3d/MountainExplorer'));

export default function Detail({ gunung, statusInfo, trails }) {
  const { t, lang } = useI18n();
  const { slug } = useParams();
  const g = gunung.find((x) => x.slug === slug);
  useDocumentTitle(g ? t('detail.docTitle', { nama: g.nama }) : t('app.docTitle'));

  const [idx, setIdx] = useState(0);
  const [view, setView] = useState('peta'); // 'peta' | 'gunung3d'
  const [mounted3d, setMounted3d] = useState(false); // scene 3D dipasang sekali sejak pertama dibuka
  const [routes3d, setRoutes3d] = useState(null); // data turunan hasil bake per jalur
  const [selMarker, setSelMarker] = useState(null); // indeks marker 3D terpilih
  const [selPos, setSelPos] = useState(null); // indeks pos terpilih (tabel pos & grafik)
  const [probe, setProbe] = useState(null); // pembacaan kursor terrain {mdpl, distM?}
  const tabRefs = useRef([]);
  const viewTabRefs = useRef({});
  const baseId = useId();

  const has3d = Boolean(g && hasTerrain3d(g.slug));

  // Ganti gunung: mulai dari jalur pertama dan peta 2D.
  useEffect(() => {
    setIdx(0);
    setView('peta');
    setMounted3d(false);
    setRoutes3d(null);
  }, [slug]);

  // Ganti jalur: pilihan pos dan kursor dibersihkan.
  useEffect(() => {
    setSelMarker(null);
    setSelPos(null);
    setProbe(null);
  }, [slug, idx]);

  // Data turunan hasil bake (jarak, profil, marker) untuk gunung yang punya terrain 3D.
  useEffect(() => {
    if (!has3d) return;
    let on = true;
    loadDerivedRoutes(slug).then((d) => {
      if (on) setRoutes3d(d);
    });
    return () => {
      on = false;
    };
  }, [slug, has3d]);

  if (!g) return <Navigate to="/" replace />;

  const activeIdx = Math.min(idx, g.jalur.length - 1);
  const j = g.jalur[activeIdx];
  const st = statusInfo[j.status];
  const points = trails[`${g.slug}:${j.nama}`];
  const jalurTutup = j.buka === false;
  const hasRoute = Boolean(points?.length);
  const hasPos = j.pos.length > 0;
  const dRoute = routes3d ? routes3d[j.nama] ?? null : null;
  const has3dRoute = hasRoute && has3d;
  const chips = [
    j.lokasi && `📍 ${j.lokasi}`,
    j.durasi && `🕐 ${j.durasi}`,
    j.tingkat && `⛰ ${t(`tingkat.${j.tingkat.toLowerCase()}`)}`,
  ].filter(Boolean);
  const tabId = (i) => `${baseId}-tab-${i}`;
  const panelId = `${baseId}-panel`;
  const viewTabId = (v) => `${baseId}-view-${v}`;
  const viewPanelId = `${baseId}-viz`;

  // Navigasi tab dengan keyboard (pola tabs WAI-ARIA): panah/Home/End memilih sekaligus memindahkan fokus
  const onTabKey = (e) => {
    const last = g.jalur.length - 1;
    const next = { ArrowRight: activeIdx === last ? 0 : activeIdx + 1, ArrowLeft: activeIdx === 0 ? last : activeIdx - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setIdx(next);
    tabRefs.current[next]?.focus();
  };

  // Tab visualisasi 2D/3D memakai pola yang sama.
  const onViewKey = (e) => {
    const flip = view === 'peta' ? 'gunung3d' : 'peta';
    const next = { ArrowRight: flip, ArrowLeft: flip, Home: 'peta', End: 'gunung3d' }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setView(next);
    if (next === 'gunung3d') setMounted3d(true);
    viewTabRefs.current[next]?.focus();
  };

  // Seleksi marker 3D ↔ pos di tabel pos/grafik (posIndex dari data hasil bake).
  const selectMarker = (mi) => {
    setSelMarker(mi);
    const m = mi === null ? null : dRoute?.markers[mi];
    setSelPos(m ? m.posIndex : null);
  };
  const selectPos = (pi) => {
    setSelPos(pi);
    const mi = pi === null || !dRoute ? -1 : dRoute.markers.findIndex((m) => m.posIndex === pi);
    setSelMarker(mi >= 0 ? mi : null);
  };

  const otherRoutes = has3dRoute
    ? g.jalur
        .filter((r) => r.nama !== j.nama)
        .map((r) => ({ nama: r.nama, pts: trails[`${g.slug}:${r.nama}`] }))
        .filter((r) => Array.isArray(r.pts) && r.pts.length > 0)
    : [];

  const panelProps = { role: 'tabpanel', id: panelId, 'aria-labelledby': tabId(activeIdx), tabIndex: 0 };

  const statusRow = (
    <div className="status-row">
      <span className={`dot ${jalurTutup ? 'belum' : j.status}`} aria-hidden="true" />
      <div>
        <p className="t">{jalurTutup ? t('detail.closedLabel') : st.label}</p>
        <p className="k">
          {jalurTutup ? (j.catatanTutup || t('detail.closedNote')) : st.ket}
          {!jalurTutup && j.catatan ? ` · ${j.catatan}` : ''}
        </p>
      </div>
    </div>
  );

  const vizProps = has3dRoute ? { role: 'tabpanel', id: viewPanelId, 'aria-labelledby': viewTabId(view) } : {};

  const sceneFallback = (
    <div className="scene-loading" role="status">
      <span className="spinner" />
      <p>{t('scene3d.loadingNamed', { nama: g.nama })}</p>
    </div>
  );

  return (
    <>
      <div className="wrap">
        <Link className="back" to="/">
          <IconArrowLeft />
          {t('detail.back')}
        </Link>
      </div>

      <div className="detail">
        <div className="detail-card">
          <p className="kab">{g.kabupaten}</p>
          <h1>{t('detail.h1', { nama: g.nama })}</h1>
          <p className="desc">{g.deskripsi}</p>
          <dl className="stats">
            <div className="stat">
              <dt>{t('detail.statHeight')}</dt>
              <dd>
                {g.tinggi} {t('unit.mdpl')}
              </dd>
            </div>
            <div className="stat">
              <dt>{t('detail.statSeason')}</dt>
              <dd>{g.musim}</dd>
            </div>
            <div className="stat">
              <dt>{t('detail.statStatus')}</dt>
              <dd>{g.status}</dd>
            </div>
          </dl>
        </div>

        <section className="blk">
          <h2 className="sec">{t('detail.htmTitle')}</h2>
          <dl className="htm">
            <div>
              <dt className="lbl">{t('detail.htmDomestik')}</dt>
              <dd className="val">{rupiah(g.htm.domestik, lang === 'en' ? 'en-US' : 'id-ID')}</dd>
            </div>
            <div>
              <dt className="lbl">{t('detail.htmMancanegara')}</dt>
              <dd className="val">{rupiah(g.htm.mancanegara, lang === 'en' ? 'en-US' : 'id-ID')}</dd>
            </div>
          </dl>
          <p className="note">{g.htm.catatan}</p>
        </section>

        <section className="blk">
          <h2 className="sec">{t('detail.trailsTitle')}</h2>
          <ul className="legend">
            {Object.entries(statusInfo).map(([k, v]) => (
              <li key={k}>
                <span className={`dot ${k}`} aria-hidden="true" />
                <b>{v.label}</b>
                <span className="n">· {g.jalur.filter((r) => r.status === k).length}</span>
              </li>
            ))}
          </ul>

          <div className="chip-row" role="tablist" aria-label={t('detail.tabsAria')} onKeyDown={onTabKey}>
            {g.jalur.map((r, i) => (
              <button
                key={r.nama}
                ref={(el) => (tabRefs.current[i] = el)}
                type="button"
                role="tab"
                id={tabId(i)}
                aria-selected={i === activeIdx}
                aria-controls={panelId}
                tabIndex={i === activeIdx ? 0 : -1}
                className={`tab${i === activeIdx ? ' active' : ''}`}
                onClick={() => setIdx(i)}
              >
                <span className={`dot ${r.status}`} aria-hidden="true" />
                {t('detail.tabVia', { nama: r.nama })}
              </button>
            ))}
          </div>

          {hasRoute || hasPos ? (
            <div className="jalur-layout" {...panelProps}>
              <div className="jalur-card">
                {statusRow}
                {chips.length > 0 && (
                  <div className="chips">
                    {chips.map((c) => (
                      <span key={c} className="chip">
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                {has3dRoute && (
                  <div className="viewtabs" role="tablist" aria-label={t('view.tabsAria')} onKeyDown={onViewKey}>
                    <button
                      ref={(el) => (viewTabRefs.current.peta = el)}
                      type="button"
                      role="tab"
                      id={viewTabId('peta')}
                      aria-selected={view === 'peta'}
                      aria-controls={viewPanelId}
                      tabIndex={view === 'peta' ? 0 : -1}
                      className={`tab viewtab${view === 'peta' ? ' active' : ''}`}
                      onClick={() => setView('peta')}
                    >
                      {t('view.peta')}
                    </button>
                    <button
                      ref={(el) => (viewTabRefs.current.gunung3d = el)}
                      type="button"
                      role="tab"
                      id={viewTabId('gunung3d')}
                      aria-selected={view === 'gunung3d'}
                      aria-controls={viewPanelId}
                      tabIndex={view === 'gunung3d' ? 0 : -1}
                      className={`tab viewtab${view === 'gunung3d' ? ' active' : ''}`}
                      onClick={() => {
                        setView('gunung3d');
                        setMounted3d(true);
                      }}
                    >
                      {t('view.gunung')}
                    </button>
                  </div>
                )}

                <div className="viz" {...vizProps}>
                  <div className="viz-2d" hidden={has3dRoute && view !== 'peta'}>
                    {hasRoute ? (
                      <>
                        <TrailMap points={points} nama={j.nama} />
                        <div className="map-meta">
                          <span>
                            <i className="pin-base" aria-hidden="true" />
                            {t('detail.basecamp')}
                          </span>
                          <span>
                            <i className="pin-summit" aria-hidden="true" />
                            {t('detail.trailEnd')}
                          </span>
                        </div>
                        <p className="note map-note">{t('detail.mapNote')}</p>
                      </>
                    ) : (
                      <p className="empty-inline">{t('detail.routeEmpty')}</p>
                    )}
                  </div>

                  {has3dRoute && mounted3d && (
                    <div className="viz-3d" hidden={view !== 'gunung3d'}>
                      <Suspense fallback={sceneFallback}>
                        <MountainExplorer
                          slug={g.slug}
                          gunungName={g.nama}
                          jalurName={j.nama}
                          trail={points}
                          otherRoutes={otherRoutes}
                          pos={j.pos}
                          lokasi={j.lokasi ?? null}
                          durasi={j.durasi ?? null}
                          peak={[g.puncak.lat, g.puncak.lng]}
                          derived={dRoute}
                          selected={selMarker}
                          onSelect={selectMarker}
                          onFallback={() => setView('peta')}
                          probe={probe}
                          onProbe={setProbe}
                        />
                      </Suspense>
                    </div>
                  )}
                </div>
              </div>

              <div className="jalur-side">
                <div>
                  <h3 className="panel-title">{t('detail.elevationTitle')}</h3>
                  <Elevation
                    jalur={j}
                    derived={dRoute}
                    selMarker={selMarker}
                    selPos={selPos}
                    probe={probe}
                    onSelectMarker={selectMarker}
                    onSelectPos={selectPos}
                    onProbe={setProbe}
                  />
                </div>
                {hasPos && (
                  <div>
                    <h3 className="panel-title">{t('detail.posTitle')}</h3>
                    <ol className="pos-table">
                      {j.pos.map((p, i) => (
                        <li key={p.nama} className={selPos === i ? 'sel' : undefined}>
                          <button type="button" aria-pressed={selPos === i} onClick={() => selectPos(selPos === i ? null : i)}>
                            <span className="pos">
                              {p.nama}
                              {p.ket && <span className="ket">{p.ket}</span>}
                            </span>
                            <span className="mdpl">{t('detail.posMdpl', { mdpl: p.mdpl })}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="jalur-empty" {...panelProps}>
              {statusRow}
              <p className="empty-title">{t('detail.emptyTitle')}</p>
              <p className="empty-text">{t('detail.emptyText')}</p>
            </div>
          )}
        </section>
        <p className="footnote">{t('home.footnote')}</p>
      </div>
    </>
  );
}
