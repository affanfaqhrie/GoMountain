import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from './AdminContext.jsx';
import { IconArrowUpRight } from '../components/icons.jsx';

export default function AdminAvatar() {
  const { admin } = useAdmin();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const label = admin?.name || admin?.username || 'Admin';
  const initial = label.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="adm-avatar-wrap" ref={wrapRef}>
      <button
        type="button"
        className="adm-avatar-btn"
        aria-label={`Akun ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {initial}
      </button>
      {open && (
        <div className="adm-popover" role="menu">
          <div className="adm-popover-name">{label}</div>
          <Link className="adm-popover-link" to="/" onClick={() => setOpen(false)}>
            Lihat situs publik
            <IconArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
