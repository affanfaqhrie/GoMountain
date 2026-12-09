// Modal edit/buat data dengan form generik. Field didefinisikan pemanggil.
// `fields`: [{ name, label, type: 'text'|'number'|'select'|'textarea'|'checkbox', options?, required?, step?, placeholder? }]
import { useEffect, useState } from 'react';
import Field from '../components/form/Field.jsx';
import { IconClose } from '../components/icons.jsx';

const emptyFrom = (fields) =>
  Object.fromEntries(
    fields.map((f) => [f.name, f.type === 'checkbox' ? Boolean(f.default) : f.default ?? '']),
  );

export default function EntityModal({ title, fields, initial, error, busy, onClose, onSubmit }) {
  const [values, setValues] = useState(() => (initial ? { ...emptyFrom(fields), ...initial } : emptyFrom(fields)));
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (name, v) => setValues((p) => ({ ...p, [name]: v }));

  const submit = (e) => {
    e.preventDefault();
    onSubmit(values);
  };

  return (
    <div className="admin-modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="admin-card admin-modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label={title}>
        <div className="admin-modal-head">
          <h2>{title}</h2>
          <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="Tutup">
            <IconClose />
          </button>
        </div>

        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}

        {fields.map((f) => {
          if (f.type === 'select') {
            return (
              <div className="field" key={f.name}>
                <label className="field-label" htmlFor={`mf-${f.name}`}>
                  {f.label}
                </label>
                <select id={`mf-${f.name}`} className="admin-select" value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">— pilih —</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          }
          if (f.type === 'textarea') {
            return (
              <div className="field" key={f.name}>
                <label className="field-label" htmlFor={`mf-${f.name}`}>
                  {f.label}
                </label>
                <textarea
                  id={`mf-${f.name}`}
                  rows={f.rows ?? 3}
                  value={values[f.name] ?? ''}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              </div>
            );
          }
          if (f.type === 'checkbox') {
            return (
              <label className="admin-check" key={f.name}>
                <input type="checkbox" checked={Boolean(values[f.name])} onChange={(e) => set(f.name, e.target.checked)} />
                {f.label}
              </label>
            );
          }
          return (
            <Field
              key={f.name}
              label={f.label}
              name={f.name}
              type={f.type ?? 'text'}
              value={values[f.name] ?? ''}
              onChange={(v) => set(f.name, v)}
              placeholder={f.placeholder}
              {...(f.type === 'number' ? { inputMode: 'decimal' } : {})}
            />
          );
        })}

        <div className="admin-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="btn btn-primary" aria-disabled={busy || undefined}>
            {busy ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  );
}
