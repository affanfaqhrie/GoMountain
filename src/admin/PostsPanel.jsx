// CRUD titik pos/ketinggian (trail_posts) untuk satu jalur.
// kind: basecamp | pos | puncak; seq = urutan dari basecamp ke puncak.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi, apiErrorMessage } from '../services/api.js';
import EntityModal from './EntityModal.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/icons.jsx';

const KIND_OPTS = [
  { value: 'basecamp', label: 'Basecamp' },
  { value: 'pos', label: 'Pos' },
  { value: 'puncak', label: 'Puncak' },
];

const FIELDS = [
  { name: 'seq', label: 'Urutan (seq)', type: 'number', required: true },
  { name: 'kind', label: 'Jenis titik', type: 'select', options: KIND_OPTS },
  { name: 'name', label: 'Nama pos', required: true, placeholder: 'Pos 1 Dok Malang' },
  { name: 'elevation_mdpl', label: 'Ketinggian (mdpl)', type: 'number', required: true },
  { name: 'distance_km', label: 'Jarak dari basecamp (km)', type: 'number' },
  { name: 'note', label: 'Keterangan', type: 'textarea', rows: 2 },
  { name: 'lat', label: 'Latitude (opsional)', type: 'number' },
  { name: 'lng', label: 'Longitude (opsional)', type: 'number' },
];

const numFields = new Set(['seq', 'elevation_mdpl', 'distance_km', 'lat', 'lng']);
const intFields = new Set(['seq', 'elevation_mdpl']);
const toPayload = (v) =>
  Object.fromEntries(
    Object.entries(v).map(([k, val]) => {
      if (!numFields.has(k)) return [k, val];
      if (val === '' || val == null) return [k, null];
      const n = Number(val);
      return [k, intFields.has(k) ? Math.round(n) : n];
    }),
  );

const kindLabel = (k) => KIND_OPTS.find((o) => o.value === k)?.label ?? k;

export default function PostsPanel() {
  const { mountainId, trailId } = useParams();
  const [mountain, setMountain] = useState(null);
  const [trail, setTrail] = useState(null);
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi.mountains
      .get(mountainId)
      .then(setMountain)
      .catch(() => {});
    adminApi.trails
      .list(mountainId)
      .then((all) => setTrail(all.find((t) => String(t.id) === String(trailId)) ?? null))
      .catch(() => {});
    adminApi.posts
      .list(trailId)
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err)));
  }, [mountainId, trailId]);
  useEffect(load, [load]);

  const save = async (values) => {
    setBusy(true);
    setError('');
    try {
      if (editing === 'new') await adminApi.posts.create(trailId, toPayload(values));
      else await adminApi.posts.update(editing.id, toPayload(values));
      setEditing(null);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!confirm(`Hapus "${row.name}"?`)) return;
    setError('');
    try {
      await adminApi.posts.remove(row.id);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <div className="adm-container">
      <nav className="admin-crumbs">
        <Link to="/admin/gunung">Data Gunung</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/admin/gunung/${mountainId}`}>{mountain?.name ?? '…'}</Link>
        <span aria-hidden="true">/</span>
        <strong>{trail?.name ?? '…'}</strong>
      </nav>

      <div className="adm-trails-head">
        <div>
          <h1>Pos — {trail?.name ?? ''}</h1>
          <p className="adm-date">
            {rows ? `${rows.length} titik` : 'Memuat…'} · urutan seq dari basecamp ke puncak
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setError('');
            setEditing('new');
          }}
        >
          <IconPlus size={16} />
          Tambah pos
        </button>
      </div>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <div className="adm-card admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="num">Seq</th>
              <th>Jenis</th>
              <th>Nama</th>
              <th className="num">Ketinggian</th>
              <th className="num">Jarak</th>
              <th>Keterangan</th>
              <th aria-label="Aksi"></th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.id}>
                <td className="num">{r.seq}</td>
                <td>{kindLabel(r.kind)}</td>
                <td>
                  <strong>{r.name}</strong>
                </td>
                <td className="num">{r.elevation_mdpl} mdpl</td>
                <td className="num">{r.distance_km != null ? `${r.distance_km} km` : '—'}</td>
                <td>{r.note ?? '—'}</td>
                <td className="row-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => {
                      setError('');
                      setEditing(r);
                    }}
                    aria-label={`Edit ${r.name}`}
                  >
                    <IconEdit />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn danger"
                    onClick={() => remove(r)}
                    aria-label={`Hapus ${r.name}`}
                  >
                    <IconTrash />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <p className="adm-empty">Belum ada pos untuk jalur ini.</p>}
      </div>

      {editing && (
        <EntityModal
          title={editing === 'new' ? 'Tambah pos' : `Edit ${editing.name}`}
          fields={FIELDS}
          initial={editing === 'new' ? null : editing}
          error={error}
          busy={busy}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
    </div>
  );
}
