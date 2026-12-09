// Panel Jalur Pendakian: pemilih gunung & jalur, status verifikasi, peta 2D/3D,
// profil ketinggian, daftar pos, serta CRUD jalur & pos.
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { adminApi, apiErrorMessage } from '../services/api.js';
import EntityModal from './EntityModal.jsx';
import TrailMap from '../components/TrailMap.jsx';
import Elevation from '../components/Elevation.jsx';
import { hasTerrain3d, loadDerivedRoutes } from '../components/mountain-3d/data/derivedRoutes';
import { IconEdit, IconPlus, IconTrash } from '../components/icons.jsx';

const MountainExplorer = lazy(() => import('../components/mountain-3d/MountainExplorer'));

const STATUS_OPTS = [
  { value: 'resmi', label: 'Resmi' },
  { value: 'terdaftar', label: 'Terdaftar' },
  { value: 'belum', label: 'Belum terverifikasi' },
];
const DIFF_OPTS = [
  { value: 'Mudah', label: 'Mudah' },
  { value: 'Sedang', label: 'Sedang' },
  { value: 'Sulit', label: 'Sulit' },
];
const KIND_OPTS = [
  { value: 'basecamp', label: 'Basecamp' },
  { value: 'pos', label: 'Pos' },
  { value: 'puncak', label: 'Puncak' },
];

const TRAIL_FIELDS = [
  { name: 'name', label: 'Nama jalur', required: true, placeholder: 'Selo' },
  { name: 'regency', label: 'Lokasi basecamp', placeholder: 'Boyolali' },
  { name: 'verification_status', label: 'Status verifikasi', type: 'select', options: STATUS_OPTS },
  { name: 'is_open', label: 'Jalur sedang buka', type: 'checkbox', default: true },
  { name: 'closed_note', label: 'Keterangan penutupan (bila tutup)' },
  { name: 'estimated_duration', label: 'Estimasi waktu', placeholder: '7–8 jam' },
  { name: 'difficulty', label: 'Tingkat kesulitan', type: 'select', options: DIFF_OPTS },
  { name: 'basecamp_lat', label: 'Latitude basecamp', type: 'number' },
  { name: 'basecamp_lng', label: 'Longitude basecamp', type: 'number' },
  { name: 'notes', label: 'Catatan', type: 'textarea', rows: 3 },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' },
];

const POST_FIELDS = [
  { name: 'seq', label: 'Urutan (seq)', type: 'number', required: true },
  { name: 'kind', label: 'Jenis titik', type: 'select', options: KIND_OPTS },
  { name: 'name', label: 'Nama pos', required: true, placeholder: 'Pos 1 Dok Malang' },
  { name: 'elevation_mdpl', label: 'Ketinggian (mdpl)', type: 'number', required: true },
  { name: 'distance_km', label: 'Jarak dari basecamp (km)', type: 'number' },
  { name: 'note', label: 'Keterangan', type: 'textarea', rows: 2 },
  { name: 'lat', label: 'Latitude (opsional)', type: 'number' },
  { name: 'lng', label: 'Longitude (opsional)', type: 'number' },
];

const numTrailFields = new Set(['basecamp_lat', 'basecamp_lng', 'sort_order']);
const toTrailPayload = (v) =>
  Object.fromEntries(
    Object.entries(v).map(([k, val]) => {
      if (k === 'is_open') return [k, val ? 1 : 0];
      if (numTrailFields.has(k)) return [k, val === '' || val == null ? null : Number(val)];
      return [k, val];
    }),
  );

const numPostFields = new Set(['seq', 'elevation_mdpl', 'distance_km', 'lat', 'lng']);
const intPostFields = new Set(['seq', 'elevation_mdpl']);
const toPostPayload = (v) =>
  Object.fromEntries(
    Object.entries(v).map(([k, val]) => {
      if (!numPostFields.has(k)) return [k, val];
      if (val === '' || val == null) return [k, null];
      const n = Number(val);
      return [k, intPostFields.has(k) ? Math.round(n) : n];
    }),
  );

const FALLBACK_STATUS = {
  resmi: { label: 'Jalur resmi terverifikasi', ket: 'Ada bukti dari pengelola atau dokumen pemerintah.' },
  terdaftar: { label: 'Terdaftar dengan pengelola', ket: 'Ada tempat registrasi pendakian, status jalur belum terkonfirmasi.' },
  belum: { label: 'Status belum terkonfirmasi', ket: 'Belum ada bukti kuat bahwa jalur ini diakui sebagai jalur resmi.' },
};

export default function TrailsPanel({ data }) {
  const { mountainId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [mountains, setMountains] = useState([]);
  const [selectedMountainId, setSelectedMountainId] = useState(mountainId || location.state?.mountainId || '');
  const [mountain, setMountain] = useState(null);
  const [trails, setTrails] = useState(null);
  const [selectedTrailId, setSelectedTrailId] = useState(null);
  const [posts, setPosts] = useState([]);
  const [viewMode, setViewMode] = useState('peta'); // 'peta' | 'gunung3d'
  const [routes3d, setRoutes3d] = useState(null);
  const [selMarker, setSelMarker] = useState(null);
  const [selPos, setSelPos] = useState(null);
  const [probe, setProbe] = useState(null);

  const [editingTrail, setEditingTrail] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Sinkronkan mountainId dari URL / state navigasi
  useEffect(() => {
    if (mountainId) {
      setSelectedMountainId(mountainId);
    } else if (location.state?.mountainId) {
      setSelectedMountainId(String(location.state.mountainId));
    }
  }, [mountainId, location.state]);

  // Muat daftar semua gunung untuk dropdown pemilih gunung
  useEffect(() => {
    let on = true;
    adminApi.mountains
      .list(true)
      .then((list) => {
        if (!on) return;
        setMountains(list);
        setSelectedMountainId((cur) => cur || (list[0]?.id ? String(list[0].id) : ''));
      })
      .catch((err) => on && setError(apiErrorMessage(err)));
    return () => {
      on = false;
    };
  }, []);

  const loadMountainTrails = useCallback(() => {
    if (!selectedMountainId) return;
    setError('');
    adminApi.mountains
      .get(selectedMountainId)
      .then(setMountain)
      .catch((err) => setError(apiErrorMessage(err)));
    adminApi.trails
      .list(selectedMountainId)
      .then((list) => {
        setTrails(list);
        setSelectedTrailId((prev) => (list.some((t) => t.id === prev) ? prev : list[0]?.id ?? null));
      })
      .catch((err) => setError(apiErrorMessage(err)));
  }, [selectedMountainId]);

  useEffect(() => {
    loadMountainTrails();
  }, [loadMountainTrails]);

  const loadPosts = useCallback(() => {
    if (!selectedTrailId) {
      setPosts([]);
      return;
    }
    adminApi.posts
      .list(selectedTrailId)
      .then(setPosts)
      .catch((err) => setError(apiErrorMessage(err)));
  }, [selectedTrailId]);

  useEffect(() => {
    loadPosts();
    setViewMode('peta');
    setSelMarker(null);
    setSelPos(null);
    setProbe(null);
  }, [loadPosts]);

  const has3d = Boolean(mountain?.slug && hasTerrain3d(mountain.slug));
  useEffect(() => {
    if (!has3d || !mountain?.slug) {
      setRoutes3d(null);
      return;
    }
    let on = true;
    loadDerivedRoutes(mountain.slug).then((d) => on && setRoutes3d(d));
    return () => {
      on = false;
    };
  }, [mountain?.slug, has3d]);

  const activeTrail = useMemo(
    () => trails?.find((t) => t.id === selectedTrailId) ?? trails?.[0] ?? null,
    [trails, selectedTrailId],
  );

  const statusInfo = data?.statusInfo ?? FALLBACK_STATUS;
  const points = mountain && activeTrail ? data?.trails?.[`${mountain.slug}:${activeTrail.name}`] : null;
  const hasRoute = Boolean(points?.length);
  const has3dRoute = hasRoute && has3d;
  const dRoute = routes3d && activeTrail ? routes3d[activeTrail.name] ?? null : null;

  const adaptedJalur = useMemo(
    () => ({
      nama: activeTrail?.name ?? '',
      pos: posts.map((p) => ({
        nama: p.name,
        mdpl: p.elevation_mdpl,
        ket: p.note ?? '',
        jarakKm: p.distance_km ?? undefined,
      })),
    }),
    [activeTrail?.name, posts],
  );

  const otherRoutes = useMemo(() => {
    if (!has3dRoute || !trails || !mountain || !activeTrail) return [];
    return trails
      .filter((r) => r.name !== activeTrail.name)
      .map((r) => ({ nama: r.name, pts: data?.trails?.[`${mountain.slug}:${r.name}`] }))
      .filter((r) => Array.isArray(r.pts) && r.pts.length > 0);
  }, [has3dRoute, trails, mountain, activeTrail, data?.trails]);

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

  const saveTrail = async (values) => {
    if (!selectedMountainId) return;
    setBusy(true);
    setError('');
    try {
      let saved;
      if (editingTrail === 'new') {
        saved = await adminApi.trails.create(selectedMountainId, toTrailPayload(values));
      } else {
        saved = await adminApi.trails.update(editingTrail.id, toTrailPayload(values));
      }
      setEditingTrail(null);
      loadMountainTrails();
      if (saved?.id) setSelectedTrailId(saved.id);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removeTrail = async (row) => {
    if (!confirm(`Hapus jalur "${row.name}" beserta semua posnya?`)) return;
    setError('');
    try {
      await adminApi.trails.remove(row.id);
      loadMountainTrails();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const savePost = async (values) => {
    if (!activeTrail) return;
    setBusy(true);
    setError('');
    try {
      if (editingPost === 'new') await adminApi.posts.create(activeTrail.id, toPostPayload(values));
      else await adminApi.posts.update(editingPost.id, toPostPayload(values));
      setEditingPost(null);
      loadPosts();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removePost = async (row) => {
    if (!confirm(`Hapus pos "${row.name}"?`)) return;
    setError('');
    try {
      await adminApi.posts.remove(row.id);
      loadPosts();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const st = activeTrail ? statusInfo[activeTrail.verification_status] ?? FALLBACK_STATUS.belum : null;
  const statusKey = activeTrail?.is_open === 0 ? 'belum' : activeTrail?.verification_status ?? 'belum';
  const chips = activeTrail
    ? [
        activeTrail.regency && `📍 ${activeTrail.regency}`,
        activeTrail.estimated_duration && `🕐 ${activeTrail.estimated_duration}`,
        activeTrail.difficulty && `⛰ ${activeTrail.difficulty}`,
      ].filter(Boolean)
    : [];

  return (
    <div className="adm-container">
      <div className="adm-trails-head">
        <div>
          <h1>Jalur Pendakian {mountain?.name ?? ''}</h1>
        </div>

        <div className="adm-trails-controls">
          {mountains.length > 0 && (
            <select
              aria-label="Pilih gunung"
              className="adm-mtn-select"
              value={selectedMountainId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedMountainId(nextId);
                if (mountainId) navigate(`/admin/gunung/${nextId}`);
              }}
            >
              {mountains.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  Gunung {m.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!selectedMountainId}
            onClick={() => {
              setError('');
              setEditingTrail('new');
            }}
          >
            <IconPlus size={16} />
            Tambah jalur
          </button>
        </div>
      </div>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <ul className="adm-legend">
        {['resmi', 'terdaftar', 'belum'].map((k) => (
          <li key={k}>
            <span className={`dot ${k}`} aria-hidden="true" />
            <b>{statusInfo[k]?.label ?? FALLBACK_STATUS[k].label}</b>
            <span className="n">
              · {trails ? trails.filter((t) => t.verification_status === k).length : 0}
            </span>
          </li>
        ))}
      </ul>

      {trails && trails.length > 0 && (
        <div className="adm-trail-pills" role="tablist" aria-label="Pilih jalur pendakian">
          {trails.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={r.id === activeTrail?.id}
              className={`adm-tpill${r.id === activeTrail?.id ? ' active' : ''}`}
              onClick={() => setSelectedTrailId(r.id)}
            >
              <span className={`dot ${r.verification_status}`} aria-hidden="true" />
              Via {r.name}
            </button>
          ))}
        </div>
      )}

      {activeTrail ? (
        <div className="adm-trail-card">
          <div className="adm-trail-card-top">
            <div className="status-row">
              <span className={`dot ${statusKey}`} aria-hidden="true" />
              <div>
                <p className="t">
                  {activeTrail.is_open === 0 ? 'Jalur sedang tutup' : st?.label}
                </p>
                <p className="k">
                  {activeTrail.is_open === 0
                    ? activeTrail.closed_note || 'Penutupan sementara'
                    : st?.ket}
                  {activeTrail.notes ? ` · ${activeTrail.notes}` : ''}
                </p>
              </div>
            </div>

            <div className="adm-row-actions">
              <Link
                className="admin-btn-sm"
                to={`/admin/gunung/${selectedMountainId}/jalur/${activeTrail.id}`}
                style={{ marginRight: 4 }}
              >
                Kelola pos
              </Link>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => {
                  setError('');
                  setEditingTrail(activeTrail);
                }}
                aria-label={`Edit jalur ${activeTrail.name}`}
              >
                <IconEdit size={18} />
              </button>
              <button
                type="button"
                className="admin-icon-btn danger"
                onClick={() => removeTrail(activeTrail)}
                aria-label={`Hapus jalur ${activeTrail.name}`}
              >
                <IconTrash size={18} />
              </button>
            </div>
          </div>

          <div className="adm-chips-row">
            {chips.map((c) => (
              <span key={c} className="adm-chip">
                {c}
              </span>
            ))}
            {has3dRoute && (
              <>
                <button
                  type="button"
                  className={`adm-view-chip${viewMode === 'peta' ? ' active' : ''}`}
                  onClick={() => setViewMode('peta')}
                >
                  Peta 2D
                </button>
                <button
                  type="button"
                  className={`adm-view-chip${viewMode === 'gunung3d' ? ' active' : ''}`}
                  onClick={() => setViewMode('gunung3d')}
                >
                  Gunung 3D
                </button>
              </>
            )}
          </div>

          <div className="adm-map-wrap">
            {viewMode === 'gunung3d' && has3dRoute ? (
              <Suspense fallback={<div className="adm-empty">Memuat gunung 3D…</div>}>
                <MountainExplorer
                  slug={mountain.slug}
                  gunungName={mountain.name}
                  jalurName={activeTrail.name}
                  trail={points}
                  otherRoutes={otherRoutes}
                  pos={adaptedJalur.pos}
                  lokasi={activeTrail.regency ?? null}
                  durasi={activeTrail.estimated_duration ?? null}
                  peak={mountain.peak_lat != null ? [mountain.peak_lat, mountain.peak_lng] : undefined}
                  derived={dRoute}
                  selected={selMarker}
                  onSelect={selectMarker}
                  onFallback={() => setViewMode('peta')}
                  probe={probe}
                  onProbe={setProbe}
                />
              </Suspense>
            ) : (
              <TrailMap points={points} nama={activeTrail.name} />
            )}
            <p className="note" style={{ marginTop: 8 }}>
              Garis merah = jalur pendakian dari data OpenStreetMap. Tetap ikuti penanda resmi di lapangan.
            </p>
          </div>

          <div className="adm-elev-box">
            <h3>Profil ketinggian</h3>
            <Elevation
              jalur={adaptedJalur}
              derived={dRoute}
              selMarker={selMarker}
              selPos={selPos}
              probe={probe}
              onSelectMarker={selectMarker}
              onSelectPos={selectPos}
              onProbe={setProbe}
            />
          </div>

          <div>
            <div className="adm-posts-head">
              <h3>Titik pos pendakian</h3>
              <button
                type="button"
                className="admin-btn-sm"
                onClick={() => {
                  setError('');
                  setEditingPost('new');
                }}
              >
                <IconPlus size={14} />
                Tambah pos
              </button>
            </div>

            {posts.length > 0 ? (
              <ol className="adm-timeline" style={{ marginTop: 14 }}>
                {posts.map((p) => (
                  <li key={p.id}>
                    <div className="adm-timeline-info">
                      <p className="adm-timeline-pos">
                        {p.name} <span>· {p.elevation_mdpl} mdpl</span>
                      </p>
                      {p.note && <p className="adm-timeline-ket">{p.note}</p>}
                    </div>
                    <div className="adm-row-actions">
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => {
                          setError('');
                          setEditingPost(p);
                        }}
                        aria-label={`Edit ${p.name}`}
                      >
                        <IconEdit size={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn danger"
                        onClick={() => removePost(p)}
                        aria-label={`Hapus ${p.name}`}
                      >
                        <IconTrash size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="adm-empty">Belum ada pos untuk jalur ini.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="adm-card">
          <p className="adm-empty">
            {trails ? 'Belum ada jalur untuk gunung ini. Tambahkan jalur pertama.' : 'Memuat data jalur…'}
          </p>
        </div>
      )}

      {editingTrail && (
        <EntityModal
          title={editingTrail === 'new' ? 'Tambah jalur' : `Edit jalur ${editingTrail.name}`}
          fields={TRAIL_FIELDS}
          initial={editingTrail === 'new' ? null : editingTrail}
          error={error}
          busy={busy}
          onClose={() => setEditingTrail(null)}
          onSubmit={saveTrail}
        />
      )}

      {editingPost && (
        <EntityModal
          title={editingPost === 'new' ? 'Tambah pos' : `Edit ${editingPost.name}`}
          fields={POST_FIELDS}
          initial={
            editingPost === 'new'
              ? { seq: (posts[posts.length - 1]?.seq ?? 0) + 1, kind: 'pos' }
              : editingPost
          }
          error={error}
          busy={busy}
          onClose={() => setEditingPost(null)}
          onSubmit={savePost}
        />
      )}
    </div>
  );
}
