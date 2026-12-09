// Guard sesi admin: cocokkan cookie dengan tabel admin_sessions, isi req.admin, atau tolak 401.
import { config } from '../config.mjs';
import { getSessionAdmin } from '../lib/session.mjs';
import { parseCookie, sendError } from '../lib/http.mjs';

export function requireAdmin(db) {
  return (req, res, next) => {
    const token = parseCookie(req.headers.cookie)[config.cookieName];
    const admin = getSessionAdmin(db, token);
    if (!admin) return sendError(res, 401, 'unauthorized');
    req.admin = admin;
    next();
  };
}
