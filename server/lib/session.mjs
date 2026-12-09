// Sesi login admin: token acak di cookie, hash sha256 disimpan di database.
// Pembersihan sesi kedaluwarsa dijalankan saat sesi baru dibuat.
import { randomBytes } from 'node:crypto';
import { sha256 } from '../db/index.mjs';

export function createSession(db, adminId, { userAgent, ttlHours }) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = Date.now() + ttlHours * 3600_000;
  db.prepare('INSERT INTO admin_sessions (admin_id, token_hash, user_agent, expires_at) VALUES (?, ?, ?, ?)').run(
    adminId,
    sha256(token),
    String(userAgent ?? '').slice(0, 200) || null,
    expiresAt,
  );
  // Sesi kedaluwarsa tidak ada gunanya lagi.
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());
  return { token, expiresAt };
}

export function getSessionAdmin(db, token) {
  if (!token || typeof token !== 'string' || token.length > 128) return null;
  return (
    db
      .prepare(
        `SELECT a.id, a.username, a.name
         FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND a.is_active = 1`,
      )
      .get(sha256(token), Date.now()) ?? null
  );
}

export function deleteSession(db, token) {
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha256(token));
}
