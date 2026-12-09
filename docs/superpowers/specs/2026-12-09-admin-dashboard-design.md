# Desain: Penyegaran dashboard admin

## Tujuan
Menyesuaikan tampilan dashboard admin GoMountain dengan screenshot referensi: nuansa krem/hijau, navigasi bergambar pegunungan, Ringkasan untuk desktop dan ponsel, Data Gunung, serta detail Jalur Pendakian. Login dan fungsi CRUD yang ada harus tetap bekerja.

## Cakupan
- Ganti topbar tunggal dengan sidebar desktop dan area konten responsif; di ponsel gunakan header ringkas dan navigasi bawah.
- Tambahkan halaman Ringkasan dengan hitungan dari API admin yang ada, hero gunung, dan daftar ringkas gunung.
- Pindahkan daftar gunung CRUD ke menu Data Gunung.
- Menu Jalur Pendakian membuka pemilih gunung lalu tampilan detail seperti referensi: tab jalur, status, peta, profil elevasi, dan pos. Gunakan kembali komponen detail publik yang sudah ada.
- Pertahankan CRUD jalur dan pos melalui tautan pengelolaan dari tampilan detail; jangan mengubah operasi CRUD atau API/server.
- Gunakan aset gunung lokal dan hindari dependensi baru.
- Halaman login dan situs publik tidak ikut diubah.

## Pendekatan
1. Hanya mengganti shell saat ini: paling kecil, tetapi tidak menghasilkan halaman Ringkasan dan struktur navigasi seperti referensi.
2. Mengubah shell dan halaman admin: sidebar/navigasi bawah, Ringkasan, data gunung, serta detail jalur dengan akses ke panel CRUD yang ada. **Dipilih**, karena mengikuti semua referensi tanpa mengganti kontrak data maupun operasi CRUD.

## Batasan dan keputusan
- Ringkasan menjadi halaman awal; rute CRUD admin yang sudah ada tetap dapat digunakan.
- Tidak ada perubahan pada perilaku login, endpoint, penyimpanan, atau tindakan CRUD.
- Statistik dihitung dari data yang dibaca melalui API admin yang ada; nilai agregat mengikuti status verifikasi jalur yang sudah tersedia.
- Untuk ringkasan, hanya status `resmi` yang dihitung terverifikasi; `terdaftar` dan `belum` dihitung belum dikonfirmasi.
- Tampilan detail admin memakai data gunung/jalur yang sudah tersedia untuk komponen detail publik; halaman publik harus tetap berperilaku sama.
- Detail visual responsif dan pemetaan navigasi diselesaikan mengikuti pola komponen dan gaya proyek.
