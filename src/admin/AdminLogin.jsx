// Halaman login admin (username/email + kata sandi, tanpa pendaftaran publik).
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdmin } from './AdminContext.jsx';
import Field from '../components/form/Field.jsx';
import SubmitButton from '../components/form/SubmitButton.jsx';
import FormAlert from '../components/form/FormAlert.jsx';
import { LogoMark } from '../components/icons.jsx';

export default function AdminLogin() {
  const { admin, ready, login } = useAdmin();
  const navigate = useNavigate();
  const [values, setValues] = useState({ username: '', password: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Login Admin — GoMountain';
  }, []);

  if (ready && admin) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    setError('');
    const err = await login(values.username.trim(), values.password);
    if (err) {
      setError(err);
      setStatus('idle');
      return;
    }
    setStatus('success');
    setTimeout(() => navigate('/admin', { replace: true }), 500);
  };

  return (
    <div className="admin-login-wrap">
      <form className="admin-card admin-login" onSubmit={submit} noValidate>
        <div className="admin-brand">
          <LogoMark />
          <span>GoMountain</span>
        </div>
        <h1>Masuk Admin</h1>
        <p className="admin-desc">Dashboard pengelolaan data gunung, jalur, dan pos. Masuk dengan email @gmail.com.</p>
        <FormAlert>{error}</FormAlert>
        <Field
          label="Email admin"
          name="username"
          value={values.username}
          onChange={(v) => setValues((p) => ({ ...p, username: v }))}
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="admin@gmail.com"
        />
        <Field
          label="Kata sandi"
          name="password"
          type="password"
          value={values.password}
          onChange={(v) => setValues((p) => ({ ...p, password: v }))}
          autoComplete="current-password"
          placeholder="••••••••"
        />
        <SubmitButton
          status={status}
          idleLabel="Masuk"
          submittingLabel="Memproses…"
          successLabel="Berhasil masuk"
        />
        <p className="admin-hint">
          Akun admin dibuat otomatis di mode pengembangan atau lewat env
          <code> ADMIN_USERNAME</code> (email @gmail.com)/<code>ADMIN_PASSWORD</code>.
        </p>
      </form>
    </div>
  );
}
