import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useForm, useDocumentTitle } from '../../hooks.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { auth, isAuthError } from '../../services/auth.js';
import { emailError, passwordError } from '../../validation.js';
import AuthLayout from './AuthLayout.jsx';
import Field from '../form/Field.jsx';
import SubmitButton from '../form/SubmitButton.jsx';
import FormAlert from '../form/FormAlert.jsx';

export default function ResetPassword() {
  const { t } = useI18n();
  useDocumentTitle(t('auth.resetDoc'));
  const { user } = useAuth();
  const navigate = useNavigate();

  const form = useForm({
    initial: { email: '', password: '' },
    validate: ({ email, password }) => ({ email: emailError(email, t), password: passwordError(password, t) }),
    onSubmit: (values) => auth.resetPassword(values),
    resolveError: (err) => t(`authErrors.${isAuthError(err) ? err.code : 'unknown'}`),
  });
  const { values, errors, status, formError } = form;

  useEffect(() => {
    if (status !== 'success') return;
    const timer = setTimeout(() => navigate('/', { replace: true }), 700);
    return () => clearTimeout(timer);
  }, [status, navigate]);

  if (user && status !== 'success') return <Navigate to="/" replace />;

  return (
    <AuthLayout
      title={t('auth.resetTitle')}
      description={t('auth.resetDesc')}
      footer={
        <>
          {t('auth.hasPassword')}
          <Link to="/masuk">{t('auth.toLogin')}</Link>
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
          label={t('auth.labelNewPassword')}
          name="password"
          type="password"
          value={values.password}
          error={errors.password}
          hint={t('auth.hintMin')}
          onChange={(v) => form.setField('password', v)}
          onBlur={() => form.blurField('password')}
          autoComplete="new-password"
          placeholder={t('auth.phNewPassword')}
        />

        <SubmitButton
          status={status}
          idleLabel={t('auth.resetSubmit')}
          submittingLabel={t('auth.resetSubmitting')}
          successLabel={t('auth.resetSuccess')}
        />
        <p className="auth-note">{t('auth.resetNote')}</p>
      </form>
    </AuthLayout>
  );
}
