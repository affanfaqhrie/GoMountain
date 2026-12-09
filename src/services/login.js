import { adminAuth } from './api.js';
import { auth } from './auth.js';

const ADMIN_EMAIL_RE = /^[\w.+-]+@gmail\.com$/i;

export async function loginWithFallback(values) {
  const email = values.email.trim();
  if (ADMIN_EMAIL_RE.test(email)) {
    try {
      await adminAuth.login(email.toLowerCase(), values.password);
      return 'admin';
    } catch {
      // Admin credentials are only a probe; public auth decides whether this login succeeds.
    }
  }

  await auth.login(values);
  return 'user';
}
