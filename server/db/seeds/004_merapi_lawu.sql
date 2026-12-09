-- Merapi & Lawu — data umum yang ditambahkan lewat dashboard kelak.
-- Sumber: pengetahuan umum pendakian, BUKAN data terverifikasi.
-- Semua tinggi pos, durasi, dan koordinat di bawah ini PERKIRAAN (ditandai pada notes);
-- garis jalur (route_json) belum tersedia. Verifikasi ke pengelola/basecamp sebelum dipublikasikan
-- sebagai data final. Merapi: Taman Nasional Gunung Merapi. Lawu: perbatasan Jawa Tengah–Jawa Timur.
BEGIN;

INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('merapi', 'Merapi', 'Boyolali · Magelang · Sleman', 2930, -7.5407, 110.4457, 'Gunung paling aktif di Indonesia', 'Gunung strato sangat aktif di perbatasan Jawa Tengah–DIY. Pendakian dikelola Taman Nasional Gunung Merapi dan dapat ditutup sewaktu-waktu sesuai status vulkanik.', 'Tergantung status vulkanik', 'Apr – Okt', 'Rp 25.000 – 50.000', 'Rp 350.000', 'Perkiraan; ikuti ketentuan TNGM dan status vulkanik PVMBG', NULL, NULL, 1, 6);

INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('lawu', 'Lawu', 'Karanganyar · Magetan · Ngawi', 3265, -7.6257, 111.1924, 'Puncak tiga kabupaten', 'Gunung strato di perbatasan Jawa Tengah–Jawa Timur dengan puncak Hargo Dumilah serta jejak sejarah Majapahit di lerengnya. Jalur terkenal dimulai dari Tawangmangu (Karanganyar).', 'Buka', 'Apr – Okt', 'Rp 25.000 – 30.000', 'Rp 150.000', 'Perkiraan; cek basecamp terkait tiket dan registrasi', NULL, NULL, 1, 7);

-- ---- Merapi ----
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order)
VALUES ((SELECT id FROM mountains WHERE slug = 'merapi'), 'Selo', 'Boyolali', 'resmi', 1, '6–7 jam', 'Sedang', 'Jalur utama resmi TNGM dari sisi utara; tinggi pos adalah perkiraan', -7.5157, 110.4480, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note) VALUES
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Selo'), 1, 'basecamp', 'Basecamp Selo',   1750, 0,   'Perkiraan; registrasi TNGM'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Selo'), 2, 'pos',     'Pos 1',           2100, 1.0, 'Perkiraan; hutan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Selo'), 3, 'pos',     'Pos 2',           2500, 2.0, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Selo'), 4, 'pos',     'Pasar Bubrah',    2700, 2.8, 'Perkiraan; area pasir'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Selo'), 5, 'puncak',  'Puncak Merapi',   2930, 3.2, 'Perkiraan; kawah aktif');

INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order)
VALUES ((SELECT id FROM mountains WHERE slug = 'merapi'), 'Deles', 'Sleman', 'terdaftar', 1, '7–8 jam', 'Sulit', 'Jalur selatan dari Kaliadem; tinggi pos adalah perkiraan', -7.5410, 110.4360, 1);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note) VALUES
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Deles'), 1, 'basecamp', 'Basecamp Deles', 1600, 0,   'Perkiraan; Kaliadem'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Deles'), 2, 'pos',      'Pos 1',          2000, 1.2, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Deles'), 3, 'pos',      'Pos 2',          2400, 2.2, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merapi') AND name = 'Deles'), 4, 'puncak',   'Puncak Merapi',  2930, 3.0, 'Perkiraan; kawah aktif');

-- ---- Lawu ----
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order)
VALUES ((SELECT id FROM mountains WHERE slug = 'lawu'), 'Cemoro Sewu', 'Karanganyar', 'resmi', 1, '8–10 jam', 'Sulit', 'Jalur resmi dari Tawangmangu; tinggi pos adalah perkiraan', -7.6530, 111.1700, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note) VALUES
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 1, 'basecamp', 'Basecamp Cemoro Sewu', 1600, 0,   'Perkiraan; registrasi'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 2, 'pos',      'Pos 1',                1800, 0.8, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 3, 'pos',      'Pos 2',                2100, 1.6, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 4, 'pos',      'Pos 3',                2450, 2.6, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 5, 'pos',      'Pos 4',                2800, 3.4, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Sewu'), 6, 'puncak',   'Puncak Hargo Dumilah', 3265, 4.0, 'Perkiraan');

INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order)
VALUES ((SELECT id FROM mountains WHERE slug = 'lawu'), 'Cemoro Kandang', 'Magetan', 'terdaftar', 1, '9–11 jam', 'Sulit', 'Jalur sisi barat dari Magetan; tinggi pos adalah perkiraan', -7.6360, 111.1550, 1);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note) VALUES
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Kandang'), 1, 'basecamp', 'Basecamp Cemoro Kandang', 1700, 0,   'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Kandang'), 2, 'pos',      'Pos 1',                   2000, 1.0, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Kandang'), 3, 'pos',      'Pos 2',                   2400, 2.0, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Kandang'), 4, 'pos',      'Pos 3',                   2800, 3.0, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Cemoro Kandang'), 5, 'puncak',   'Puncak Hargo Dumilah',    3265, 3.6, 'Perkiraan');

INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order)
VALUES ((SELECT id FROM mountains WHERE slug = 'lawu'), 'Candi Cetho', 'Karanganyar', 'terdaftar', 1, '10–12 jam', 'Sulit', 'Dimulai dari kompleks Candi Cetho; tinggi pos adalah perkiraan', -7.6180, 111.1690, 2);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, distance_km, note) VALUES
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Candi Cetho'), 1, 'basecamp', 'Candi Cetho',          1450, 0,   'Perkiraan; area candi'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Candi Cetho'), 2, 'pos',      'Pos 1',                1900, 1.2, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Candi Cetho'), 3, 'pos',      'Pos 2',                2400, 2.4, 'Perkiraan'),
  ((SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'lawu') AND name = 'Candi Cetho'), 4, 'puncak',   'Puncak Hargo Dumilah', 3265, 3.2, 'Perkiraan');

COMMIT;
