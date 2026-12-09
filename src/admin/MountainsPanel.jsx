// CRUD gunung (mountains). Klik baris → kelola jalur gunung itu.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, apiErrorMessage } from '../services/api.js';
import EntityModal from './EntityModal.jsx';
import { IconEdit, IconPlus, IconRoute, IconTrash } from '../components/icons.jsx';

const FIELDS = [
  { name: 'slug', label: 'Slug URL (mis. merbabu)', required: true, placeholder: 'merbabu' },
  { name: 'name', label: 'Nama gunung', required: true },
  { name: 'regency', label: 'Kabupaten/kota', required: true, placeholder: 'Magelang · Boyolali' },
  { name: 'elevation_mdpl', label: 'Ketinggian puncak (mdpl)', type: 'number', required: true },
  { name: 'peak_lat', label: 'Latitude puncak', type: 'number' },
  { name: 'peak_lng', label: 'Longitude puncak', type: 'number' },
  { name: 'tagline', label: 'Tagline' },
  { name: 'description', label: 'Deskripsi', type: 'textarea', rows: 4 },
  { name: 'climb_status', label: 'Status pendakian', placeholder: 'Buka / Tutup / dll.' },
  { name: 'best_season', label: 'Musim terbaik', placeholder: 'Apr – Okt' },
  { name: 'ticket_domestic', label: 'HTM domestik' },
  { name: 'ticket_foreign', label: 'HTM mancanegara' },
  { name: 'ticket_note', label: 'Catatan tiket', type: 'textarea', rows: 2 },
  { name: 'photo_url', label: 'URL foto', placeholder: '/merbabu.jpg' },
  { name: 'model_3d_url', label: 'URL terrain 3D', placeholder: '/terrain/merbabu.json' },
  { name: 'sort_order', label: 'Urutan tampil', type: 'number' },
  { name: 'is_published', label: 'Tampilkan di halaman publik', type: 'checkbox', default: true },
];

const numberFields = new Set(['elevation_mdpl', 'peak_lat', 'peak_lng', 'sort_order']);
const toPayload = (v) =>
  Object.fromEntries(
    Object.entries(v).map(([k, val]) => {
      if (k === 'is_published') return [k, val ? 1 : 0];
      if (numberFields.has(k)) return [k, val === '' || val == null ? null : Number(val)];
      return [k, val];
    }),
  );

export default function MountainsPanel() {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi.mountains
      .list(true)
      .then(setRows)
      .catch((err) => setError(apiErrorMessage(err)));
  }, []);
  useEffect(load, [load]);

  const save = async (values) => {
    setBusy(true);
    setError('');
    try {
      if (editing === 'new') await adminApi.mountains.create(toPayload(values));
      else await adminApi.mountains.update(editing.id, toPayload(values));
      setEditing(null);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!confirm(`Hapus gunung "${row.name}" beserta semua jalur dan posnya?`)) return;
    setError('');
    try {
      await adminApi.mountains.remove(row.id);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <main className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Gunung</h1>
          <p className="admin-sub">{rows ? `${rows.length} gunung terdaftar` : 'Memuat…'}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setError(''); setEditing('new'); }}>
          <IconPlus size={18} />
          Tambah gunung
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
              <th>Slug</th>
              <th>Wilayah</th>
              <th className="num">Tinggi</th>
              <th className="num">Jalur</th>
              <th>Status</th>
              <th aria-label="Aksi"></th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.name}</strong>
                </td>
                <td>
                  <code>{r.slug}</code>
                </td>
                <td>{r.regency}</td>
                <td className="num">{r.elevation_mdpl} mdpl</td>
                <td className="num">{r.trail_count}</td>
                <td>
                  <span className={`admin-badge ${r.is_published ? 'on' : 'off'}`}>
                    {r.is_published ? 'Tampil' : 'Draft'}
                  </span>
                </td>
                <td className="row-actions">
                  <Link className="admin-icon-btn" to={`/admin/gunung/${r.id}`} title="Kelola jalur" aria-label={`Kelola jalur ${r.name}`}>
                    <IconRoute />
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
        {rows && rows.length === 0 && <p className="admin-empty">Belum ada gunung. Tambahkan yang pertama.</p>}
      </div>

      {editing && (
        <EntityModal
          title={editing === 'new' ? 'Tambah gunung' : `Edit ${editing.name}`}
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
