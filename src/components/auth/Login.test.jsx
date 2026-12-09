/** @vitest-environment jsdom */
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loginWithFallback } from '../../services/login.js';
import Login from './Login.jsx';

const mocks = vi.hoisted(() => ({
  adminLogin: vi.fn(),
  publicLogin: vi.fn(),
}));

vi.mock('../../services/api.js', () => ({
  adminAuth: { login: mocks.adminLogin },
}));

vi.mock('../../services/auth.js', () => ({
  auth: { login: mocks.publicLogin },
  isAuthError: (err) => err?.name === 'AuthError',
}));

vi.mock('../../auth/AuthContext.jsx', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../../i18n/I18nContext.jsx', () => ({
  useI18n: () => ({
    t: (key) => key,
    lang: 'id',
    setLang: () => {},
    languages: [{ code: 'id', flag: 'ID', label: 'Bahasa Indonesia' }],
  }),
}));

describe('public login admin routing', () => {
  beforeEach(() => {
    mocks.adminLogin.mockReset();
    mocks.publicLogin.mockReset().mockResolvedValue({});
  });

  it('uses admin auth first and skips public auth when admin credentials succeed', async () => {
    mocks.adminLogin.mockResolvedValue({ id: 1 });
    const values = { email: ' Admin@GMAIL.com ', password: 'secret', remember: true };

    await expect(loginWithFallback(values)).resolves.toBe('admin');

    expect(mocks.adminLogin).toHaveBeenCalledWith('admin@gmail.com', 'secret');
    expect(mocks.publicLogin).not.toHaveBeenCalled();
  });

  it('falls back to public auth when the admin API rejects the credentials', async () => {
    mocks.adminLogin.mockRejectedValue(new Error('invalid_credentials'));
    const values = { email: 'user@gmail.com', password: 'secret', remember: false };

    await expect(loginWithFallback(values)).resolves.toBe('user');

    expect(mocks.publicLogin).toHaveBeenCalledWith(values);
  });

  it('skips admin auth for non-Gmail addresses', async () => {
    const values = { email: 'hiker@example.com', password: 'secret', remember: true };

    await expect(loginWithFallback(values)).resolves.toBe('user');

    expect(mocks.adminLogin).not.toHaveBeenCalled();
    expect(mocks.publicLogin).toHaveBeenCalledWith(values);
  });

  it('propagates public auth errors after the admin check fails', async () => {
    const error = new Error('invalid_credentials');
    mocks.adminLogin.mockRejectedValue(new Error('admin API unavailable'));
    mocks.publicLogin.mockRejectedValue(error);

    await expect(loginWithFallback({ email: 'user@gmail.com', password: 'wrong', remember: true })).rejects.toBe(error);
  });

  it('navigates to the admin dashboard after admin login succeeds', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    mocks.adminLogin.mockResolvedValue({ id: 1 });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mountedRoots.push({ container, root });

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={['/masuk']}>
          <Routes>
            <Route path="/masuk" element={<Login />} />
            <Route path="/admin" element={<p>Admin dashboard</p>} />
          </Routes>
        </MemoryRouter>,
      );
    });

    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    await act(async () => {
      for (const [name, value] of [['email', 'admin@gmail.com'], ['password', 'secret']]) {
        const input = container.querySelector(`input[name="${name}"]`);
        setValue.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(container.textContent).toContain('Admin dashboard');
    expect(mocks.publicLogin).not.toHaveBeenCalled();
  });
});

const mountedRoots = [];

afterEach(() => {
  for (const { container, root } of mountedRoots.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
