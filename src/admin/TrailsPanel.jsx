// CRUD jalur pendakian (trails) untuk satu gunung. Klik "Pos" → kelola pos jalur itu.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi, apiErrorMessage } from '../services/api.js';
import EntityModal from './EntityModal.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/icons.jsx';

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

const FIELDS = [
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

const numFields = new Set(['basecamp_lat', 'basecamp_lng', 'sort_order']);
const toPayload = (v) =>
  Object.fromEntries(
    Object.entries(v).map(([k, val]) => {
      if (k === 'is_open') return [k, val ? 1 : 0];
      if (numFields.has(k)) return [k, val === '' || val == null ? null : Number(val)];
      return [k, val];
    }),
  );

const statusLabel = (s) => STATUS_OPTS.find((o) => o.value === s)?.label ?? s;

export default function TrailsPanel() {
  const { mountainId } = useParams();
  const [mountain, setMountain] = useState(null);
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi.mountains
      .get(mountainId)
      .then(setMountain)
      .catch((err) => setError(apiErrorMessage(err)));
    adminApi.trails
      .list(mountainId)
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err)));
  }, [mountainId]);
  useEffect(load, [load]);

  const save = async (values) => {
    setBusy(true);
    setError('');
    try {
      if (editing === 'new') await adminApi.trails.create(mountainId, toPayload(values));
      else await adminApi.trails.update(editing.id, toPayload(values));
      setEditing(null);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!confirm(`Hapus jalur "${row.name}" beserta semua posnya?`)) return;
    setError('');
    try {
      await adminApi.trails.remove(row.id);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <main className="admin-panel">
      <nav className="admin-crumbs">
        <Link to="/admin">Gunung</Link>
        <span aria-hidden="true">/</span>
        <strong>{mountain?.name ?? '…'}</strong>
      </nav>
      <div className="admin-panel-head">
        <div>
          <h1>Jalur — {mountain?.name ?? ''}</h1>
          <p className="admin-sub">{rows ? `${rows.length} jalur` : 'Memuat…'}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setError(''); setEditing('new'); }}>
          <IconPlus size={18} />
          Tambah jalur
        </button>
      </div>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <div className="admin-table-wrap admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Basecamp</th>
              <th>Verifikasi</th>
              <th>Buka</th>
              <th>Durasi</th>
              <th>Tingkat</th>
              <th aria-label="Aksi"></th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.name}</strong>
                </td>
                <td>{r.regency ?? '—'}</td>
                <td>{statusLabel(r.verification_status)}</td>
                <td>
                  <span className={`admin-badge ${r.is_open ? 'on' : 'off'}`}>{r.is_open ? 'Buka' : 'Tutup'}</span>
                </td>
                <td>{r.estimated_duration ?? '—'}</td>
                <td>{r.difficulty ?? '—'}</td>
                <td className="row-actions">
                  <Link className="admin-btn-sm" to={`/admin/gunung/${mountainId}/jalur/${r.id}`}>
                    Pos
                  </Link>
                  <button type="button" className="admin-icon-btn" onClick={() => { setError(''); setEditing(r); }} aria-label={`Edit ${r.name}`}>
                    <IconEdit />
                  </button>
                  <button type="button" className="admin-icon-btn danger" onClick={() => remove(r)} aria-label={`Hapus ${r.name}`}>
                    <IconTrash />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <p className="admin-empty">Belum ada jalur untuk gunung ini.</p>}
      </div>

      {editing && (
        <EntityModal
          title={editing === 'new' ? 'Tambah jalur' : `Edit jalur ${editing.name}`}
          fields={FIELDS}
          initial={editing === 'new' ? null : editing}
          error={error}
          busy={busy}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
    </main>
  );
}
