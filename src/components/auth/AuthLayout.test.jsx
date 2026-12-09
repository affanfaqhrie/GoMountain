import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it, vi } from 'vitest';
import AuthLayout from './AuthLayout.jsx';

vi.mock('../../i18n/I18nContext.jsx', () => ({
  useI18n: () => ({
    t: (key) =>
      ({
        'home.heroTitle1': 'Gunung-gunung',
        'home.heroTitle2': 'Jawa Tengah',
        'home.heroSub': 'Pilih gunung, cek harga tiket, lalu lihat jalurnya.',
        'auth.visualAlt': 'Gunung Sindoro',
        'auth.caption': 'Gunung Sindoro · Jawa Tengah',
        'auth.brandAria': 'GoMountain — kembali ke beranda',
        'lang.aria': 'Pilih bahasa',
        'lang.label': 'Bahasa',
      })[key] ?? key,
    lang: 'id',
    setLang: () => {},
    languages: [
      { code: 'id', flag: 'ID', label: 'Bahasa Indonesia' },
      { code: 'en', flag: 'EN', label: 'English' },
    ],
  }),
}));

describe('AuthLayout', () => {
  it('renders the localized mountain story with the supplied auth content', () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/">
        <AuthLayout title="Masuk" description="Lanjutkan eksplorasi." footer="Belum punya akun?">
          <form aria-label="Masuk" />
        </AuthLayout>
      </StaticRouter>,
    );

    expect(markup).toContain('Gunung-gunung');
    expect(markup).toContain('Jawa Tengah');
    expect(markup).toContain('Pilih gunung, cek harga tiket, lalu lihat jalurnya.');
    expect(markup).toContain('Lanjutkan eksplorasi.');
    expect(markup).not.toContain('auth--login');
  });

  it('adds the login variant without removing auth content or language controls', () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/">
        <AuthLayout variant="login" title="Masuk" description="Lanjutkan eksplorasi." footer="Belum punya akun?">
          <form aria-label="Masuk" />
        </AuthLayout>
      </StaticRouter>,
    );

    expect(markup).toContain('class="auth auth--login"');
    expect(markup).toContain('aria-label="Pilih bahasa"');
    expect(markup).toContain('Lanjutkan eksplorasi.');
    expect(markup).toContain('aria-label="Masuk"');
  });
});
