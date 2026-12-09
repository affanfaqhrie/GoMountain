// CRUD gunung (mountains). Tampilan mengikuti desain Data Gunung admin dengan 4 kartu statistik.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi, apiErrorMessage } from '../services/api.js';
import { useAdminOverview } from './useAdminOverview.js';
import EntityModal from './EntityModal.jsx';
import { IconEdit, IconMountain, IconPlus, IconRoute, IconTrash } from '../components/icons.jsx';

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

const formatMdpl = (n) => new Intl.NumberFormat('id-ID').format(n);

export default function MountainsPanel() {
  const { mountains, trailsByMountain, stats, statusOfMountain, error, setError, reload } = useAdminOverview();
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const save = async (values) => {
    setBusy(true);
    setError('');
    try {
      if (editing === 'new') await adminApi.mountains.create(toPayload(values));
      else await adminApi.mountains.update(editing.id, toPayload(values));
      setEditing(null);
      await reload();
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
      await reload();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <div className="adm-container">
      <section className="adm-stats" aria-label="Statistik gunung dan jalur">
        <div className="adm-stat-card">
          <p className="adm-stat-label">Total gunung</p>
          <p className="adm-stat-val green">{mountains ? stats.mountains : '—'}</p>
        </div>
        <div className="adm-stat-card">
          <p className="adm-stat-label">Total jalur</p>
          <p className="adm-stat-val">{mountains ? stats.trails : '—'}</p>
        </div>
        <div className="adm-stat-card">
          <p className="adm-stat-label">Terverifikasi</p>
          <p className="adm-stat-val green">{mountains ? stats.verified : '—'}</p>
        </div>
        <div className="adm-stat-card">
          <p className="adm-stat-label">Belum dikonfirmasi</p>
          <p className="adm-stat-val amber">{mountains ? stats.unconfirmed : '—'}</p>
        </div>
      </section>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <section className="adm-card" aria-label="Daftar data gunung">
        <div className="adm-card-head">
          <h2>Data gunung</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setError('');
              setEditing('new');
            }}
          >
            <IconPlus size={16} />
            Tambah gunung
          </button>
        </div>

        <div className="adm-mtn-list">
          {mountains?.map((r) => {
            const st = statusOfMountain(r);
            const trailCount = trailsByMountain[r.id]?.length ?? r.trail_count ?? 0;
            return (
              <div key={r.id} className="adm-mtn-row">
                <div
                  className="adm-mtn-main"
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/admin/gunung/${r.id}`)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate(`/admin/gunung/${r.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <span className="adm-mtn-thumb" aria-hidden="true">
                    <IconMountain size={18} />
                  </span>
                  <div className="adm-mtn-info">
                    <p className="adm-mtn-name">{r.name}</p>
                    <p className="adm-mtn-meta-mobile">
                      {formatMdpl(r.elevation_mdpl)} mdpl · {trailCount} jalur
                    </p>
                  </div>
                  <div className="adm-mtn-cols">
                    <span className="adm-mtn-col">{formatMdpl(r.elevation_mdpl)} mdpl</span>
                    <span className="adm-mtn-col">{trailCount} jalur</span>
                  </div>
                </div>

                <div className="adm-mtn-right">
                  <span className={`adm-pill-badge ${st.key}`}>{st.label}</span>
                  <div className="adm-row-actions">
                    <Link
                      className="admin-icon-btn"
                      to={`/admin/gunung/${r.id}`}
                      title="Kelola jalur"
                      aria-label={`Kelola jalur ${r.name}`}
                    >
                      <IconRoute size={18} />
                    </Link>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => {
                        setError('');
                        setEditing(r);
                      }}
                      aria-label={`Edit ${r.name}`}
                    >
                      <IconEdit size={18} />
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      onClick={() => remove(r)}
                      aria-label={`Hapus ${r.name}`}
                    >
                      <IconTrash size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {mountains && mountains.length === 0 && (
            <p className="adm-empty">Belum ada gunung. Tambahkan yang pertama.</p>
          )}
          {!mountains && <p className="adm-empty">Memuat data gunung…</p>}
        </div>
      </section>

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
    </div>
  );
}
