-- Status verifikasi jalur — dipetakan dari data.statusInfo (data.json).
-- Dijalankan sebelum seed gunung karena trails beralih ke tabel ini.
BEGIN;
INSERT OR IGNORE INTO verification_statuses (code, label, description) VALUES ('resmi', 'Jalur resmi terverifikasi', 'Ada bukti dari pengelola atau dokumen pemerintah.');
INSERT OR IGNORE INTO verification_statuses (code, label, description) VALUES ('terdaftar', 'Jalur terdaftar dengan pengelola', 'Ada tempat registrasi pendakian, tetapi status jalurnya belum cukup terkonfirmasi.');
INSERT OR IGNORE INTO verification_statuses (code, label, description) VALUES ('belum', 'Status belum terkonfirmasi', 'Belum ada bukti kuat bahwa jalur ini diakui sebagai jalur resmi.');
COMMIT;
