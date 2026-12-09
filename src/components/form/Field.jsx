import { useId, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { IconAlert, IconEye, IconEyeOff } from '../icons.jsx';

// Input teks/email/kata sandi dengan label, hint, dan pesan error yang terhubung via aria-describedby.
// Untuk type="password" ada tombol tampilkan/sembunyikan.
export default function Field({ label, name, type = 'text', value, error, hint, onChange, onBlur, ...inputProps }) {
  const { t } = useI18n();
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [error && `${id}-error`, hint && !error && `${id}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`field${isPassword ? ' has-password' : ''}${error ? ' has-error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="field-control">
        <input
          {...inputProps}
          id={id}
          name={name}
          type={isPassword && show ? 'text' : type}
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        {isPassword && (
          <button type="button" className="field-action" onClick={() => setShow((s) => !s)} aria-label={show ? t('field.hidePassword') : t('field.showPassword')}>
            {show ? <IconEyeOff /> : <IconEye />}
          </button>
        )}
      </div>
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          <IconAlert size={16} />
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
