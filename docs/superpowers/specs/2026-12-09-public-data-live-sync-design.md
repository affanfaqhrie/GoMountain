# Sinkronisasi langsung data publik

## Intent

Perubahan gunung, jalur, dan pos yang berhasil disimpan admin harus segera tercermin pada halaman publik yang sedang dibuka, tanpa reload manual dan tanpa mengubah tampilan yang ada.

## Approaches

- **Polling berkala:** sederhana, tetapi memperbarui dengan jeda dan membuat request berulang.
- **SSE (dipilih):** server mengirim notifikasi saat mutasi admin berhasil; klien publik memuat ulang payload publik hanya saat ada perubahan. Ini memberi sinkronisasi cepat dengan beban request lebih rendah.

## Design

- Sediakan endpoint SSE untuk notifikasi perubahan data.
- Setelah operasi create, update, atau delete gunung/jalur/pos berhasil, server mengirim invalidasi ke klien yang terhubung.
- Aplikasi publik memuat data awal dari API dalam mode produksi dan berlangganan notifikasi; saat menerima notifikasi, aplikasi mengambil ulang payload `/api/gunung` dan mengganti state yang dipakai halaman.
- Pertahankan format data publik, layout, dan fallback data statis untuk deployment tanpa API. Gunung yang tidak dipublikasikan tetap tidak muncul.
- Bersihkan koneksi SSE saat aplikasi dilepas dan tangani koneksi ulang tanpa menggandakan listener.

## Non-goals

- Tidak mengubah desain atau isi kartu publik.
- Tidak mengubah aturan validasi maupun publikasi gunung.
- Tidak menyinkronkan perubahan yang gagal atau masih berupa draft.

## Verification

Tes akan membuktikan bahwa mutasi admin menghasilkan notifikasi, dan klien publik memuat ulang data setelah notifikasi; tes regresi memastikan data awal dan bentuk respons tetap kompatibel.
