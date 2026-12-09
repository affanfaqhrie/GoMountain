// Halaman Ringkasan admin: banner perhatian jalur, 4 kartu statistik, dan pratinjau data gunung.
import { Link, useNavigate } from 'react-router-dom';
import { useAdminOverview } from './useAdminOverview.js';
import AdminAvatar from './AdminAvatar.jsx';
import { IconMountain } from '../components/icons.jsx';

const formatMdpl = (n) => new Intl.NumberFormat('id-ID').format(n);
const formatToday = () =>
  new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

export default function SummaryPanel() {
  const { mountains, trailsByMountain, stats, statusOfMountain, error } = useAdminOverview();
  const navigate = useNavigate();

  const reviewMountainId =
    mountains?.find((m) => (trailsByMountain[m.id] ?? []).some((t) => t.verification_status !== 'resmi'))?.id ??
    mountains?.[0]?.id;

  const previewRows = mountains ? mountains.slice(0, 4) : [];

  return (
    <div className="adm-container">
      <div className="adm-topbar adm-topbar-desktop-only-wrap">
        <div>
          <h1>Ringkasan</h1>
          <p className="adm-date">{formatToday()}</p>
        </div>
        <div className="adm-topbar-desktop-only">
          <AdminAvatar />
        </div>
      </div>

      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      <section className="adm-banner" aria-label="Status verifikasi jalur">
        <h2>
          {mountains
            ? stats.unconfirmed > 0
              ? `${stats.unconfirmed} jalur masih perlu dikonfirmasi`
              : 'Semua jalur sudah terverifikasi'
            : 'Memuat ringkasan jalur…'}
        </h2>
        <p>Cek ulang harga tiket dan status jalur sebelum musim pendakian.</p>
        <button
          type="button"
          className="adm-banner-btn"
          onClick={() => navigate('/admin/jalur', { state: { mountainId: reviewMountainId } })}
        >
          Tinjau jalur
        </button>
      </section>

      <section className="adm-stats" aria-label="Statistik ringkasan">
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

      <section className="adm-card" aria-label="Pratinjau data gunung">
        <div className="adm-card-head">
          <h2>Data gunung</h2>
          <Link className="adm-link" to="/admin/gunung">
            Lihat semua
          </Link>
        </div>

        <div className="adm-mtn-list">
          {previewRows.map((m) => {
            const st = statusOfMountain(m);
            const trailCount = trailsByMountain[m.id]?.length ?? m.trail_count ?? 0;
            return (
              <div
                key={m.id}
                className="adm-mtn-row"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/admin/gunung/${m.id}`)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate(`/admin/gunung/${m.id}`)}
                style={{ cursor: 'pointer' }}
              >
                <div className="adm-mtn-main">
                  <span className="adm-mtn-thumb" aria-hidden="true">
                    <IconMountain size={18} />
                  </span>
                  <div className="adm-mtn-info">
                    <p className="adm-mtn-name">{m.name}</p>
                    <p className="adm-mtn-meta-mobile">
                      {formatMdpl(m.elevation_mdpl)} mdpl · {trailCount} jalur
                    </p>
                  </div>
                  <div className="adm-mtn-cols">
                    <span className="adm-mtn-col">{formatMdpl(m.elevation_mdpl)} mdpl</span>
                    <span className="adm-mtn-col">{trailCount} jalur</span>
                  </div>
                </div>
                <div className="adm-mtn-right">
                  <span className={`adm-pill-badge ${st.key}`}>{st.label}</span>
                </div>
              </div>
            );
          })}
          {mountains && mountains.length === 0 && <p className="adm-empty">Belum ada data gunung.</p>}
          {!mountains && <p className="adm-empty">Memuat data gunung…</p>}
        </div>
      </section>
    </div>
  );
}
