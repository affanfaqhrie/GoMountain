import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useForm, useDocumentTitle } from '../../hooks.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { isAuthError } from '../../services/auth.js';
import { loginWithFallback } from '../../services/login.js';
import { emailError, passwordError, safeRedirect } from '../../validation.js';
import AuthLayout from './AuthLayout.jsx';
import Field from '../form/Field.jsx';
import Checkbox from '../form/Checkbox.jsx';
import SubmitButton from '../form/SubmitButton.jsx';
import FormAlert from '../form/FormAlert.jsx';

export default function Login() {
  const { t } = useI18n();
  useDocumentTitle(t('auth.loginDoc'));
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [loginKind, setLoginKind] = useState('user');
  const redirect = safeRedirect(params.get('redirect'));

  const form = useForm({
    initial: { email: '', password: '', remember: true },
    validate: ({ email, password }) => ({ email: emailError(email, t), password: passwordError(password, t, { min: 1 }) }),
    onSubmit: async (values) => {
      setLoginKind(await loginWithFallback(values));
    },
    resolveError: (err) => t(`authErrors.${isAuthError(err) ? err.code : 'unknown'}`),
  });
  const { values, errors, status, formError } = form;

  // Tahan sejenak pada state sukses agar perubahan tombol terlihat sebelum pindah halaman
  useEffect(() => {
    if (status !== 'success') return;
    if (loginKind === 'admin') {
      navigate('/admin', { replace: true });
      return;
    }
    const timer = setTimeout(() => navigate(redirect, { replace: true }), 700);
    return () => clearTimeout(timer);
  }, [status, loginKind, redirect, navigate]);

  if (user && status !== 'success') return <Navigate to={redirect} replace />;

  return (
    <AuthLayout
      variant="login"
      title={t('auth.loginTitle')}
      description={t('auth.loginDesc')}
      footer={
        <>
          {t('auth.noAccount')}
          <Link to="/daftar">{t('auth.toRegister')}</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={form.submit} noValidate>
        <FormAlert>{formError}</FormAlert>

        <Field
          label={t('auth.labelEmail')}
          name="email"
          type="email"
          value={values.email}
          error={errors.email}
          onChange={(v) => form.setField('email', v)}
          onBlur={() => form.blurField('email')}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t('auth.phEmail')}
        />
        <Field
          label={t('auth.labelPassword')}
          name="password"
          type="password"
          value={values.password}
          error={errors.password}
          onChange={(v) => form.setField('password', v)}
          onBlur={() => form.blurField('password')}
          autoComplete="current-password"
          placeholder={t('auth.phPassword')}
        />

        <div className="form-row">
          <Checkbox name="remember" label={t('auth.remember')} checked={values.remember} onChange={(v) => form.setField('remember', v)} />
          <Link className="link" to="/lupa-kata-sandi">
            {t('auth.forgot')}
          </Link>
        </div>

        <SubmitButton status={status} idleLabel={t('auth.loginSubmit')} submittingLabel={t('common.processing')} successLabel={t('auth.loginSuccess')} />
      </form>
    </AuthLayout>
  );
}
