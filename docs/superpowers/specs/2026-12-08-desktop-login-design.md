# Desain: tampilan desktop halaman login

- **Tujuan:** Membuat halaman login desktop lebih menyerupai referensi: cerita gunung di panel kiri, latar krem di kanan, dan kartu login di tengah panel kanan.
- **Cakupan:** Hanya tampilan desktop halaman login. Login tetap menggunakan email dan kata sandi serta mempertahankan validasi, opsi ingat saya, tautan lupa kata sandi, pemilih bahasa, dan perilaku autentikasi yang ada. Tampilan mobile serta halaman daftar dan reset kata sandi tidak berubah.
- **Pendekatan:** Mengubah `AuthLayout` bersama akan lebih sederhana, tetapi mengubah semua halaman auth. Dipilih varian layout khusus login agar perubahan tetap sempit dan tidak memengaruhi halaman lain.
- **Implementasi:** Tambahkan modifier khusus login pada layout dan aturan CSS desktop mulai lebar 768px agar komposisi sesuai pada lebar referensi 886px. Atur proporsi panel, warna, posisi cerita, serta kartu; pertahankan komponen dan kontrol yang sudah ada dan jangan meniru garis panduan biru pada screenshot.
- **Di luar cakupan:** Mengganti identitas login menjadi username/admin, mengubah alur autentikasi, atau merombak halaman auth lain.
- **Verifikasi:** Jalankan test auth yang relevan dan build proyek; periksa juga tampilan desktop dan memastikan layout mobile tetap memakai perilaku sekarang.
