-- Gunung, jalur, dan pos Jawa Tengah — dipetakan persis dari data.json.
-- kind pos: pos pertama = basecamp, pos terakhir = puncak (konvensi penempatan marker 3D).
BEGIN;
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('merbabu', 'Merbabu', 'Magelang · Boyolali · Semarang', 3145, -7.4536086, 110.4407756, 'Sabana luas di atas awan', 'Gunung tidur dengan padang sabana bergelombang dan pemandangan langsung ke Merapi.', 'Buka (cek penutupan musiman)', 'Apr – Okt', 'Rp 25.000 / hari', 'Rp 255.000 / hari', 'Booking online wajib via sistem TN Gunung Merbabu', '/merbabu.jpg', '/terrain/merbabu.json', 1, 0);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'merbabu'), 'Selo', 'Boyolali', 'resmi', 1, '7–8 jam', 'Sedang', NULL, -7.4846697, 110.4601544, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  0, 'basecamp', 'Basecamp', 1800, 'Registrasi & parkir');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  1, 'pos', 'Pos 1 Dok Malang', 2100, 'Hutan pinus');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  2, 'pos', 'Pos 2 Pandean', 2400, 'Mulai terbuka');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  3, 'pos', 'Sabana 1', 2700, 'Area camp populer');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  4, 'pos', 'Sabana 2', 2900, 'Camp, view Merapi');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Selo'),
  5, 'puncak', 'Puncak Kenteng Songo', 3142, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'merbabu'), 'Suwanting', 'Magelang', 'resmi', 1, '8–9 jam', 'Sulit', NULL, -7.4741432, 110.3975849, 1);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Suwanting'),
  0, 'basecamp', 'Basecamp', 1300, 'Desa Suwanting');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Suwanting'),
  1, 'pos', 'Pos 1 Lembah Lempong', 1700, 'Ladang warga');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Suwanting'),
  2, 'pos', 'Pos 2 Bendera', 2150, 'Tanjakan terjal');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Suwanting'),
  3, 'pos', 'Pos 3 Dampo Awang', 2700, 'Camp & sumber air');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Suwanting'),
  4, 'puncak', 'Puncak Trianggulasi', 3142, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'merbabu'), 'Thekelan', 'Semarang', 'resmi', 1, '7–8 jam', 'Sedang', NULL, -7.426761, 110.462738, 2);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Thekelan'),
  0, 'basecamp', 'Basecamp', 1650, 'Dusun Thekelan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Thekelan'),
  1, 'pos', 'Pos 1 Pending', 1900, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Thekelan'),
  2, 'pos', 'Pos 3 Gumuk Mentul', 2400, 'Camp');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Thekelan'),
  3, 'pos', 'Pos 4 Lempong Sampan', 2650, 'Sumber air');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Thekelan'),
  4, 'puncak', 'Puncak Syarif', 3119, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'merbabu'), 'Wekas', 'Magelang', 'resmi', 1, '6–7 jam', 'Sedang', NULL, -7.433112, 110.413154, 3);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Wekas'),
  0, 'basecamp', 'Basecamp', 1700, 'Desa Kaponan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Wekas'),
  1, 'pos', 'Pos 1', 2000, 'Hutan pinus');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Wekas'),
  2, 'pos', 'Pos 2', 2500, 'Camp & sumber air');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Wekas'),
  3, 'puncak', 'Puncak Kenteng Songo', 3142, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'merbabu'), 'Cuntel', 'Semarang', 'resmi', 1, '7–8 jam', 'Sedang', NULL, -7.420369, 110.444942, 4);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Cuntel'),
  0, 'basecamp', 'Basecamp', 1600, 'Dusun Cuntel');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Cuntel'),
  1, 'pos', 'Pos 1 Pereng Putih', 1900, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Cuntel'),
  2, 'pos', 'Pos 3 Kergo Pasar', 2450, 'Camp');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Cuntel'),
  3, 'pos', 'Pos Helipad', 2800, 'Terbuka');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'merbabu') AND name = 'Cuntel'),
  4, 'puncak', 'Puncak Syarif', 3119, 'Puncak');
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('prau', 'Prau', 'Wonosobo · Batang · Kendal', 2565, -7.1912656, 109.9275802, 'Golden sunrise Dieng', 'Pendakian singkat dengan bukit Teletubbies dan deretan gunung Jawa Tengah saat sunrise.', 'Buka', 'Mei – Sep', 'Rp 20.000 – 30.000', 'Rp 150.000', 'Termasuk asuransi, bervariasi per basecamp', '/prau.jpg', '/terrain/prau.json', 1, 1);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Patak Banteng', 'Wonosobo', 'terdaftar', 1, '2–3 jam', 'Sedang', NULL, -7.2095209, 109.9255057, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Patak Banteng'),
  0, 'basecamp', 'Basecamp', 2100, 'Desa Patak Banteng');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Patak Banteng'),
  1, 'pos', 'Pos 1 Sikut Dewo', 2200, 'Tangga batu');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Patak Banteng'),
  2, 'pos', 'Pos 2 Canggal Walangan', 2350, 'Tanjakan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Patak Banteng'),
  3, 'pos', 'Pos 3 Cacingan', 2450, 'Paling curam');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Patak Banteng'),
  4, 'puncak', 'Puncak Prau', 2565, 'Bukit Teletubbies');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Dieng', 'Wonosobo', 'belum', 1, '3–4 jam', 'Mudah', NULL, -7.2016135, 109.9130939, 1);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dieng'),
  0, 'basecamp', 'Basecamp', 2090, 'Dekat Candi Arjuna');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dieng'),
  1, 'pos', 'Pos 1 Gemekan', 2250, 'Ladang kentang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dieng'),
  2, 'pos', 'Pos 2 Semendung', 2400, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dieng'),
  3, 'puncak', 'Puncak Prau', 2565, 'Padang bunga daisy');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Kalilembu', 'Wonosobo', 'belum', 1, '3–4 jam', 'Mudah', NULL, -7.202539, 109.920475, 2);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Kalilembu'),
  0, 'basecamp', 'Basecamp', 2050, 'Desa Kalilembu');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Kalilembu'),
  1, 'pos', 'Pos 1', 2200, 'Ladang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Kalilembu'),
  2, 'pos', 'Pos 2', 2400, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Kalilembu'),
  3, 'puncak', 'Puncak Prau', 2565, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Dwarawati', 'Wonosobo', 'belum', 1, '2–3 jam', 'Sedang', NULL, -7.211941, 109.933024, 3);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dwarawati'),
  0, 'basecamp', 'Basecamp', 2100, 'Dusun Dwarawati');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dwarawati'),
  1, 'pos', 'Pos 1', 2250, 'Ladang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dwarawati'),
  2, 'pos', 'Pos 2', 2400, 'Tanjakan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Dwarawati'),
  3, 'puncak', 'Puncak Prau', 2565, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Wates', 'Temanggung', 'terdaftar', 1, '4–5 jam', 'Sedang', NULL, -7.225283, 109.959676, 4);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Wates'),
  0, 'basecamp', 'Basecamp', 1600, 'Desa Wates');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Wates'),
  1, 'pos', 'Pos 1', 1900, 'Ladang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Wates'),
  2, 'pos', 'Pos 2', 2200, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Wates'),
  3, 'pos', 'Pos 3', 2400, 'Hutan lumut');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Wates'),
  4, 'puncak', 'Puncak Prau', 2565, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Igirmranak', 'Wonosobo', 'belum', 1, '2–3 jam', 'Mudah', NULL, -7.223586, 109.951793, 5);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Igirmranak'),
  0, 'basecamp', 'Basecamp', 2150, 'Dusun Igirmranak');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Igirmranak'),
  1, 'pos', 'Pos 1', 2300, 'Ladang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Igirmranak'),
  2, 'pos', 'Pos 2', 2450, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'prau') AND name = 'Igirmranak'),
  3, 'puncak', 'Puncak Prau', 2565, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'prau'), 'Campurejo', NULL, 'terdaftar', 1, NULL, NULL, NULL, NULL, NULL, 6);
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('sindoro', 'Sindoro', 'Temanggung · Wonosobo', 3153, -7.3016678, 109.9974765, 'Kawah aktif & edelweiss', 'Kerucut sempurna berpasangan dengan Sumbing, puncaknya menyimpan kawah dan hamparan edelweiss.', 'Buka', 'Apr – Okt', 'Rp 25.000', 'Rp 100.000', 'Ojek basecamp–Pos 1 tersedia (berbayar)', '/sindoro.jpg', '/terrain/sindoro.json', 1, 2);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Kledung', 'Temanggung', 'resmi', 1, '6–7 jam', 'Sedang', NULL, -7.3402686, 110.0320924, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  0, 'basecamp', 'Basecamp', 1400, 'Pinggir jalan raya');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  1, 'pos', 'Pos 1', 1800, 'Ladang tembakau');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  2, 'pos', 'Pos 2', 2200, 'Hutan lamtoro');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  3, 'pos', 'Pos 3', 2600, 'Camp utama');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  4, 'pos', 'Batu Tatah', 2900, 'Bebatuan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sindoro') AND name = 'Kledung'),
  5, 'puncak', 'Puncak', 3153, 'Kawah Jalatunda');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Sigedang', NULL, 'resmi', 1, NULL, NULL, NULL, -7.271658, 109.985797, 1);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Alang-Alang Sewu', NULL, 'resmi', 1, NULL, NULL, NULL, -7.327979, 110.013829, 2);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Watu Lunyu', NULL, 'resmi', 1, NULL, NULL, NULL, -7.330731, 110.007664, 3);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Kalitengah', NULL, 'resmi', 1, NULL, NULL, NULL, -7.285043, 109.970566, 4);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Ndoro Arum', NULL, 'resmi', 1, NULL, NULL, NULL, -7.297691, 109.970508, 5);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Giripurno', NULL, 'belum', 1, NULL, NULL, NULL, NULL, NULL, 6);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sindoro'), 'Surodilogo', NULL, 'belum', 1, NULL, NULL, 'Masih berupa rencana pembukaan', NULL, NULL, 7);
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('sumbing', 'Sumbing', 'Magelang · Temanggung · Wonosobo', 3371, -7.3818023, 110.0710164, 'Atap kedua Jawa Tengah', 'Gunung tertinggi kedua di Jawa Tengah dengan tanjakan panjang dan view lautan awan.', 'Buka', 'Apr – Okt', 'Rp 25.000', 'Rp 100.000', 'Tiket per pendakian, bukan per hari', '/sumbing.jpg', '/terrain/sumbing.json', 1, 3);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Garung', 'Wonosobo', 'resmi', 1, '8–9 jam', 'Sulit', NULL, -7.3533057, 110.0315283, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  0, 'basecamp', 'Basecamp', 1550, 'Desa Garung');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  1, 'pos', 'Pos 1 Malim', 1900, 'Ladang');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  2, 'pos', 'Pos 2 Gatakan', 2400, 'Camp');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  3, 'pos', 'Pos 3 Pestan', 2700, 'Pasar Watu');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  4, 'pos', 'Watu Kotak', 3000, 'Shelter batu');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'sumbing') AND name = 'Garung'),
  5, 'puncak', 'Puncak Rajawali', 3371, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Bowongso', NULL, 'resmi', 1, NULL, NULL, NULL, -7.376215, 110.021636, 1);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Batusari', NULL, 'terdaftar', 1, NULL, NULL, NULL, NULL, NULL, 2);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Banaran', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.371129, 110.111436, 3);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Cepit', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.353313, 110.083269, 4);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Dukuh Seman', NULL, 'terdaftar', 1, NULL, NULL, NULL, NULL, NULL, 5);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Butuh', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.416669, 110.076716, 6);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Gajah Mungkur', NULL, 'terdaftar', 1, NULL, NULL, NULL, NULL, NULL, 7);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Mangli', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.411425, 110.101243, 8);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Adipuro', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.42448, 110.087598, 9);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'sumbing'), 'Batursari', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.341545, 110.037896, 10);
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('slamet', 'Slamet', 'Purbalingga · Banyumas · Tegal', 3428, -7.2413889, 109.2144444, 'Tertinggi di Jawa Tengah', 'Atap Jawa Tengah dengan jalur panjang menembus hutan lebat hingga lautan pasir puncak.', 'Tergantung status vulkanik', 'Jun – Sep', 'Rp 25.000 – 35.000', 'Rp 150.000', 'Cek status aktivitas vulkanik PVMBG', '/slamet.jpg', '/terrain/slamet.json', 1, 4);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Bambangan', 'Purbalingga', 'resmi', 1, '9–11 jam', 'Sulit', NULL, -7.2262404, 109.2648777, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  0, 'basecamp', 'Basecamp', 1500, 'Dusun Bambangan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  1, 'pos', 'Pos 1 Pondok Gembirung', 1950, 'Warung');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  2, 'pos', 'Pos 3 Pondok Cemara', 2400, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  3, 'pos', 'Pos 5 Samaranthu', 2850, 'Sumber air');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  4, 'pos', 'Plawangan', 3200, 'Batas vegetasi');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'slamet') AND name = 'Bambangan'),
  5, 'puncak', 'Puncak Surono', 3428, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Guci', NULL, 'resmi', 1, NULL, NULL, NULL, -7.198729, 109.161532, 1);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Baturraden', NULL, 'resmi', 1, NULL, NULL, NULL, -7.29996, 109.229633, 2);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Gunung Malang', NULL, 'resmi', 1, NULL, NULL, NULL, NULL, NULL, 3);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Kaliwadas', NULL, 'resmi', 1, NULL, NULL, NULL, -7.247746, 109.153931, 4);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Dipajaya', NULL, 'resmi', 1, NULL, NULL, NULL, NULL, NULL, 5);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'slamet'), 'Cemara Sakti', NULL, 'resmi', 1, NULL, NULL, NULL, NULL, NULL, 6);
INSERT INTO mountains (slug, name, regency, elevation_mdpl, peak_lat, peak_lng, tagline, description, climb_status, best_season, ticket_domestic, ticket_foreign, ticket_note, photo_url, model_3d_url, is_published, sort_order)
VALUES ('andong', 'Andong', 'Magelang', 1726, -7.388868, 110.3710851, 'Pendakian santai untuk pemula', 'Gunung kecil dengan punggungan cantik, cocok untuk sunrise trip pertama.', 'Buka', 'Sepanjang tahun', 'Rp 15.000', 'Rp 50.000', 'Parkir terpisah', '/andong.jpg', '/terrain/andong.json', 1, 5);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Sawit', 'Magelang', 'terdaftar', 1, '1–1,5 jam', 'Mudah', NULL, -7.3948407, 110.3800792, 0);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Sawit'),
  0, 'basecamp', 'Basecamp', 1300, 'Dusun Sawit');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Sawit'),
  1, 'pos', 'Pos 1', 1450, 'Hutan pinus');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Sawit'),
  2, 'pos', 'Pos 2', 1600, 'Makam Joko Pekik');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Sawit'),
  3, 'puncak', 'Puncak Jiwa', 1726, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Pendem', 'Magelang', 'terdaftar', 1, '1,5 jam', 'Mudah', NULL, -7.391297, 110.381687, 1);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Pendem'),
  0, 'basecamp', 'Basecamp', 1250, 'Dusun Pendem');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Pendem'),
  1, 'pos', 'Pos 1', 1450, 'Hutan');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Pendem'),
  2, 'puncak', 'Puncak Jiwa', 1726, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Gogik', 'Magelang', 'terdaftar', 1, '1,5 jam', 'Mudah', 'Juga ditulis Gugik', -7.387705, 110.382451, 2);
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Gogik'),
  0, 'basecamp', 'Basecamp', 1300, 'Dusun Gogik');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Gogik'),
  1, 'pos', 'Pos 1', 1500, 'Hutan pinus');
INSERT INTO trail_posts (trail_id, seq, kind, name, elevation_mdpl, note) VALUES (
  (SELECT id FROM trails WHERE mountain_id = (SELECT id FROM mountains WHERE slug = 'andong') AND name = 'Gogik'),
  2, 'puncak', 'Puncak Alap-alap', 1700, 'Puncak');
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Temu', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.377448, 110.385958, 3);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Kudus', NULL, 'terdaftar', 1, NULL, NULL, NULL, -7.37908, 110.357848, 4);
INSERT INTO trails (mountain_id, name, regency, verification_status, is_open, estimated_duration, difficulty, notes, basecamp_lat, basecamp_lng, sort_order) VALUES ((SELECT id FROM mountains WHERE slug = 'andong'), 'Sekararum Kembangan', NULL, 'terdaftar', 1, NULL, NULL, NULL, NULL, NULL, 5);
COMMIT;
