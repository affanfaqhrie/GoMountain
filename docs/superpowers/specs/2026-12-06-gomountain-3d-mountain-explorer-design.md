# GoMountain — 3D Mountain Explorer (Dokumen Desain)

- **Tanggal:** 2026-12-06
- **Status:** draf, menunggu persetujuan
- **Lingkup:** fitur "Gunung 3D" pada halaman detail GoMountain (`/gunung/:slug`)
- **Builder check:** dilakukan 2026-12-06. Subagent reviewer tidak dapat dijalankan (kuota paket habis), sehingga pemeriksaan dilakukan sendiri oleh perancang dengan peran pembangun, sesuai fallback yang disediakan proses. Hasil: tidak ada pertanyaan penting yang tersisa selain persetujuan `git init`, yang sudah ditandai sebagai keputusan pengguna pada bagian 14 tahap 1 dan bagian 12.

## 1. Maksud

Pengunjung GoMountain saat ini melihat peta 2D dan grafik ketinggian yang disusun menurut urutan pos. Keduanya tidak memperlihatkan bentuk gunung yang sebenarnya. Fitur ini menambahkan mode **Gunung 3D** di slot peta yang sudah ada pada halaman detail, sehingga pengunjung dapat:

- melihat bentuk medan yang nyata, memutarnya, dan mendekatinya;
- melihat jalur pendakian menempel di lereng;
- mengeklik marker pos dan membaca ketinggiannya;
- menghubungkan apa yang dilihat di gunung dengan grafik profil ketinggian.

Keberhasilan menurut spesifikasi: hasilnya terlihat seperti produk eksplorasi gunung profesional (bukan demo Three.js), seluruh data geografis dapat diverifikasi, dan dashboard yang ada tetap berfungsi.

## 2. Sasaran, non-sasaran, anti-sasaran

### Sasaran

- Tab `[ Peta 2D ] [ Gunung 3D ]` di dalam area visualisasi yang sudah ada, memakai kontainer dan kartu yang sama.
- Terrain yang bentuknya berasal dari Digital Elevation Model (DEM) nyata: punggungan, lembah, kawah, dan bentuk asimetris yang sesungguhnya.
- Enam gunung, masing-masing dengan terrain sendiri, dimuat sesuai permintaan (lazy).
- Rotasi 360°, zoom, tampilan atas, tampilan depan, reset, putar otomatis, layar penuh.
- Jalur aktif tergambar di permukaan; jalur lain di gunung yang sama tampil samar sebagai konteks.
- Marker basecamp, pos, dan puncak yang bisa diklik, dengan panel informasi.
- Profil ketinggian terhubung dua arah dengan tampilan 3D.
- Pemilihan gunung dan jalur memakai UI yang sudah ada dan memperbarui seluruh informasi.
- Dua bahasa (ID/EN), aksesibilitas, dan fallback bila WebGL tidak tersedia.

### Non-sasaran

- Tidak mengubah struktur dashboard, urutan seksi, atau desain keseluruhan.
- Tidak membuat seksi 3D baru di bagian atas dashboard.
- Tidak membuat pemilih gunung atau pemilih jalur baru di halaman detail (lihat 5.7).
- Tidak membuat model 3D, tekstur, atau fotogrametri buatan tangan.
- Tidak menempelkan citra satelit pada terrain (lihat 4.4).
- Tidak mengubah nilai apa pun di `src/data/data.json`.
- Tidak mengonversi file JavaScript yang sudah ada menjadi TypeScript.
- Tidak ada navigasi GPS, mode luring, atau simulasi waktu/cuaca.

### Anti-sasaran (gagal meskipun secara teknis berjalan)

- Data geografis palsu: bentuk gunung karangan, koordinat pos karangan, kerucut dekoratif.
- Tab Peta 2D atau alur halaman yang sudah ada rusak.
- Beranda atau mode Peta 2D menjadi lambat karena memuat pustaka 3D.
- Tampilan 3D menguras baterai saat tidak digunakan (render loop terus-menerus).
- Klaim "realistis" padahal yang tampil hanya geometri pengganti.
- Gulir horizontal di ponsel atau kanvas 3D yang terlalu kecil untuk dipakai.

## 3. Batasan (dari audit repository)

| Aspek | Kondisi sekarang | Akibatnya bagi desain |
|---|---|---|
| Framework | Vite 6.4, React 18.3, react-router 6 dengan `HashRouter` | Pustaka 3D harus cocok dengan React 18 |
| Bahasa | 100% JavaScript (`.jsx`/`.js`), tidak ada `tsconfig`, tidak ada pengujian | TypeScript hanya untuk kode baru; pengujian dibangun dari nol |
| Styling | Satu file `src/index.css`, CSS vanilla dengan token, mobile-first | Kelas baru mengikuti token dan gaya yang ada |
| i18n | `useI18n().t(key, params)`; `src/i18n/id.js` sumber kebenaran, `en.js` cermin | Semua teks baru ditulis di dua kamus |
| Data | `data.json`: 6 gunung, 44 jalur, `trails["slug:jalur"] = [[lat, lng], …]` | Data ini tetap menjadi satu-sumber kebenaran |
| Data pos | `pos[]` hanya punya `nama`, `mdpl`, `ket` — tanpa koordinat | Posisi marker harus diturunkan (lihat 6.4) |
| Cakupan garis jalur | 34 jalur bergaris (17 dengan pos, 17 tanpa pos), 10 jalur tanpa garis | Jalur tanpa garis tetap memakai panel kosong yang ada |
| Layout detail | `.jalur-layout`: `jalur-card` (peta) + `jalur-side` (profil elevasi, timeline pos); dua kolom mulai 360 px | Lihat 5.2 dan 5.3 |
| Ukuran slot | Ponsel 375 px: peta ±165 px lebar. Desktop (≥768 px): 373 × 320 px | Desktop 3D memakai slot yang diperbesar (460 px); ponsel tetap di slot yang ada (lihat 4.6) |
| Routing | `HashRouter`; aset memakai path absolut (`/merbabu.jpg`) | Aset terrain memakai konvensi yang sama (`/terrain/...`) |
| Aset 3D | Tidak ada; `three`, R3F, drei belum terpasang | Ditambahkan sebagai dependensi baru |
| Version control | Folder bukan repositori git | Tidak ada rollback otomatis (lihat 12) |

## 4. Pendekatan yang dipertimbangkan

### 4.1 Sumber terrain

| | A. DEM → heightmap, mesh dibuat saat runtime | B. DEM → file GLB per gunung | C. Prosedural (noise) |
|---|---|---|---|
| Data geografis | nyata | nyata | karangan |
| Ukuran per gunung (perkiraan) | ±150–400 KB | ±1–5 MB | 0 KB |
| Jalur → permukaan | proyeksi pasti dari lat/lng | masih butuh heightmap atau raycast | tidak bermakna |
| Sesuai spesifikasi | Three.js + R3F + drei + DEM | GLB | ditolak |

**Keputusan (rancangan):** A. Data yang dipakai sama dengan B, tetapi jauh lebih ringan dan koordinat GPS bisa diproyeksikan secara pasti ke permukaan. C ditolak karena spesifikasi melarang data geografis palsu. Dua alternatif lain tidak dipakai: CesiumJS dan MapLibre 3D — keduanya mengganti alur tampilan alih-alih menyatu dengan dashboard, dan bukan tumpukan pustaka yang diminta spesifikasi.

Batas komponen `MountainModel` tetap disiapkan sebagai titik ganti aset: bila kelak ada model GLB yang lebih detail, ia dapat dipasang per gunung lewat deskriptor aset tanpa menyentuh komponen lain.

### 4.2 Bingkai visual — keputusan pengguna

Terdapat dua pilihan: "Pemandangan alam" (terrain menerus ke kejauhan dengan kabut dan langit, gunung tetangga terlihat) dan "Diorama relief" (balok terrain terpahat di atas latar polos). **Pengguna memilih "Pemandangan alam".**

### 4.3 Kapan data jalur dihitung — keputusan rancangan

Posisi marker dan kurva profil ketinggian membutuhkan elevasi DEM.

- **Dihitung di skrip bake (dipilih):** skrip menghasilkan data turunan per gunung (jarak sepanjang jalur, profil ketinggian ter-sampel, posisi marker). Grafik memakai data ini di kedua mode, sehingga bentuknya konsisten; runtime hanya perlu DEM untuk mesh dan penempatan di permukaan.
- **Dihitung saat runtime setelah terrain termuat:** lebih sedikit berkas, tetapi grafik berubah bentuk saat berpindah tab dan alurnya lebih rumit.

### 4.4 Material permukaan — keputusan rancangan

Material dibedakan menurut ketinggian dan kemiringan (hutan, rumput/sabana, tanah, batuan, area puncak) dengan ambang per gunung. Ini mengikuti spesifikasi (bagian 4B) dan bebas lisensi.

Citra satelit yang ditempelkan ke terrain **tidak dipakai**. Satu-satunya sumber citra yang sudah ada di proyek (Esri World Imagery) berlisensi untuk ditampilkan sebagai tile langsung dengan atribusi, bukan untuk dijahit dan disimpan sebagai aset. Sumber terbuka lain (Sentinel-2) membutuhkan pengolahan citra di luar lingkup ini.

Konsekuensi yang harus disadari: sebaran hutan/sabana adalah **stilasi** dari ketinggian dan kemiringan, bukan data tutupan lahan sungguhan. Peningkatan yang mungkin dilakukan kemudian tercatat di bagian 17.

### 4.5 Cakupan TypeScript — keputusan rancangan

Kode baru ditulis `.ts`/`.tsx` dengan `tsconfig.json` baru dan skrip `npm run typecheck`. File lama tetap `.jsx`. Yang disentuh hanya `Detail.jsx`, `Elevation.jsx`, `src/index.css`, `src/i18n/id.js`, `src/i18n/en.js`, `package.json`, dan `README.md`.

### 4.6 Layout ponsel pada mode 3D — keputusan pengguna (revisi 2026-12-06)

Semula rancangan menata ulang ponsel menjadi satu kolom untuk mode 3D. **Pengguna memutuskan lain:** layout ponsel yang sekarang (dua kolom sejak 360 px) **dipertahankan apa adanya di kedua mode**. Yang ditambahkan hanya kontrol tab `[ Peta 2D ] [ Gunung 3D ]` di `jalur-card`, dan saat tab 3D aktif scene terrain menggantikan slot peta dengan tinggi yang sama (±230 px). Konsekuensi yang menyertainya: kanvas 3D di ponsel kecil (±165–230 px lebar), sehingga label otomatis dikurangi, kontrol memakai ikon ringkas, dan tingkat kualitas rendah diterapkan lebih agresif (lihat 5.3, 5.4, 12).

## 5. Pengalaman pemakaian

### 5.1 Tab visualisasi

- Lokasi: di dalam `jalur-card`, tepat di bawah chip (lokasi, durasi, tingkat) dan tepat di atas area peta.
- Bentuk: kontrol tersegmentasi dua segmen sama lebar, bergaya seperti `.pill` yang ada: `[ Peta 2D ] [ ▲ Gunung 3D ]`.
- Bawaan: **Peta 2D**, supaya pengalaman yang sekarang tidak berubah dan pustaka 3D hanya dimuat bila diminta.
- Aksesibilitas: pola tabs WAI-ARIA, sama seperti tab jalur yang ada (panah kiri/kanan, `aria-selected`, `aria-controls`).
- Transisi: cross-fade 180 ms; instan bila `prefers-reduced-motion`.
- `TrailMap` tetap terpasang tetapi disembunyikan saat mode 3D, sehingga posisi zoom dan geser peta tidak hilang.
- Pustaka 3D dimuat saat tab pertama kali diaktifkan (chunk terpisah lewat `import()`), dengan indikator pemuatan.

### 5.2 Desktop dan tablet (≥768 px) — mode 3D

Kolom dan kartu sama dengan peta 2D. Hanya tinggi area visualisasi yang bertambah (460 px, dari 320 px) agar cakrawala dan langit muat. Ada tombol layar penuh untuk tampilan imersif.

```
┌ jalur-card ──────────────────────────────────────┐  ┌ jalur-side ─────────────┐
│ ● Jalur resmi terverifikasi                      │  │ Profil ketinggian       │
│   Ada bukti dari pengelola atau dokumen…         │  │ 3142       ●             │
│ [📍 Boyolali] [🕐 7–8 jam] [⛰ Sedang]           │  │    ●╱   ╲╱╲●            │
│ ┌───────────────┬─────────────────┐              │  │ 1800●               ●   │
│ │    Peta 2D    │  ▲ Gunung 3D    │  ← baru      │  │ 0 km             5,2 km │
│ └───────────────┴─────────────────┘              │  │                         │
│ ┌──────────────────────────────────────────────┐ │  │ Pos pendakian           │
│ │ ┌──────────────┐                     [⛶]    │ │  │ ● Basecamp · 1800 mdpl  │
│ │ │ Via Selo     │                     [＋]    │ │  │   1800 mdpl · 0,0 km    │
│ │ │ 5,2 km       │                     [－]    │ │  │ ● Pos 1 Dok Malang      │
│ │ │ 1800 → 3142  │                            │ │  │ ● Pos 2 Pandean         │
│ │ └──────────────┘       ▲ MERBABU             │ │  │ …                       │
│ │                   ▲▲▲▲▲▲▲▲▲▲▲▲▲              │ │  └─────────────────────────┘
│ │        ▲● Sabana 2                          │ │
│ │   ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲                 │ │
│ │  ● Pos 1 ╱▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔╲ ● Pos 1          │ │
│ │  ● Basecamp                  ● Basecamp      │ │
│ │ Elevasi © SRTM · Jalur © OSM [Depan][Atas][⟳][⌂]│
│ └──────────────────────────────────────────────┘ │
│ ● Basecamp  ● Pos  ● Puncak                      │
│ Catatan tentang sumber data…                     │
└──────────────────────────────────────────────────┘
```

### 5.3 Ponsel (<768 px) — mode 3D (revisi 2026-12-06)

- Layout dua kolom yang ada **tidak diubah** pada kedua mode; urutan seksi dan tab jalur (wrap) tetap.
- Tab `[ Peta 2D ] [ Gunung 3D ]` ditambahkan di `jalur-card`, tepat di atas slot visualisasi.
- Scene 3D menggantikan slot peta dengan tinggi yang sama (±230 px) dan selebar kolom kiri (±165–230 px menurut lebar layar).
- Kontrol ringkas: zoom + layar penuh tetap di dalam scene di kanan atas (44 px pada layar sentuh, mengikuti perilaku `.map-zoom` yang ada); Depan / Atas / putar otomatis / reset menjadi baris ikon ringkas tepat di bawah scene dengan `aria-label` — kanvas yang sempit tidak ditutupi tombol.
- Label marker otomatis dikurangi: hanya basecamp, puncak, dan marker terpilih; label lain disembunyikan bila masih bertumpuk.
- Rincian marker: kartu ringkas menempel di dasar scene (bukan bottom sheet yang mengubah layout halaman): nama, mdpl, jarak dari pos sebelumnya, `ket`, keterangan perkiraan, tombol tutup, Escape menutup.
- Profil elevasi dan timeline di kolom kanan tetap, dengan penyelarasan yang sama seperti desktop (tooltip, titik terpilih, sinkronisasi dua arah).

### 5.4 Kontrol 3D

| Kontrol | Perilaku |
|---|---|
| Seret (mouse/sentuh) | Memutar gunung 360°. Satu jari di ponsel. |
| Scroll / cubit (pinch) | Zoom, dengan batas jarak minimum dan maksimum. |
| Tombol `＋` / `－` | Zoom masuk / keluar. |
| Dua jari (ponsel), seret kanan (mouse) | Menggeser pandangan; sasaran dibatasi agar gunung tidak hilang dari layar. |
| `⛶` Layar penuh | Memperluas visualisasi ke seluruh layar (Fullscreen API). Disembunyikan bila tidak didukung. |
| `Depan` | Tampilan dari arah basecamp jalur aktif, sudut rendah (±18° di atas cakrawala). |
| `Atas` | Tampilan tegak lurus dari atas, utara di atas. |
| `⌂` Reset | Kembali ke tampilan awal dengan transisi halus. |
| `⟳` Putar otomatis | Popover empat pilihan: Nonaktif, Lambat, Sedang, Cepat. Berhenti saat pengguna berinteraksi, lanjut 3 detik setelahnya. |
| Papan ketik | Kanvas dapat difokuskan: panah memutar, `+`/`-` zoom, `Home` reset. |

- Tampilan awal: sudut ±28° di atas cakrawala, menghadapkan sisi basecamp jalur aktif ke kamera; jarak menyesuaikan ukuran terrain.
- Ganti jalur → kamera bergerak halus ke tampilan awal jalur yang baru.
- Kamera tidak menembus terrain: jarak minimum menjaga kamera ±120 m di atas permukaan.
- Posisi tombol mengikuti kebiasaan peta 2D: zoom dan layar penuh di tepi kanan atas, tombol tampilan di tepi kanan bawah. Tombol ikon 36 px (44 px pada layar sentuh), masing-masing dengan `aria-label`.

### 5.5 Marker dan panel informasi

Jenis marker dibedakan dengan warna, bentuk, dan label — bukan warna saja.

| Jenis | Warna | Bentuk | Label |
|---|---|---|---|
| Basecamp | hijau (`--primary`) | pin bulat | "Basecamp" |
| Pos | biru (token baru `--pos`) | pin silinder | nomor pos |
| Puncak | oranye (`--accent`) | segitiga | nama puncak |

- Marker berdiri tepat di garis jalur, pada ketinggian permukaan terrain.
- Label selalu menghadap kamera. Label yang bertumpuk disembunyikan otomatis; di ponsel hanya label basecamp, puncak, dan yang terpilih.
- Klik atau ketuk marker → marker terpilih (membesar, cincin sorot), panel informasi terbuka, titik pos di grafik dan item di timeline ikut tersorot.
- Area camping: data tidak punya penanda terstruktur (hanya tersirat pada `ket`), sehingga v1 tidak menampilkan jenis marker tersendiri.

Panel informasi:

- **Desktop:** kartu melayang di sudut kiri atas kanvas dengan tiga keadaan: (1) ringkasan jalur aktif — nama jalur, jarak total, durasi, ketinggian awal → puncak; (2) rincian marker terpilih; (3) pembacaan cepat saat kursor menyentuh terrain ("2.410 mdpl") atau garis jalur ("3,2 km · 2.410 mdpl").
- **Ponsel:** rincian marker sebagai kartu ringkas menempel di dasar scene; saat tidak ada marker terpilih, kartu yang sama menampilkan ringkasan jalur aktif (nama jalur, jarak, durasi, ketinggian awal → puncak).

Isi rincian marker: nama pos, jenis, ketinggian (`mdpl` dari data), jarak dari pos sebelumnya (dihitung sepanjang garis jalur; "—" untuk basecamp), deskripsi (`ket`), lokasi (`lokasi` jalur), dan keterangan bahwa posisi pos merupakan perkiraan dari ketinggian di sepanjang jalur.

### 5.6 Profil ketinggian dan timeline pos

Grafik yang ada dipertahankan (SVG, garis putus-putus hijau, titik, label) dan ditingkatkan:

- Sumbu mendatar = jarak sepanjang garis jalur (0 → total km), bukan urutan pos, bila data turunan tersedia. Tanpa data turunan, grafik memakai kode yang sekarang tanpa perubahan.
- Kurva = elevasi DEM sepanjang jalur. Titik pos = `mdpl` resmi dari data.
- Tooltip: di titik pos → nama, mdpl, jarak dari pos sebelumnya; di kurva → jarak dan ketinggian (model elevasi).
- Titik pos terpilih diberi cincin sorot.
- Sinkronisasi dua arah dengan mode 3D: kursor di grafik → penanda kecil menyala di titik yang sama pada jalur 3D; kursor pada jalur 3D → garis penunjuk di grafik.
- Animasi pergantian data: memudar singkat 150 ms (instan dengan reduced motion).
- Label sumbu "0 km" dan total jarak di ujung.
- Catatan di bawah grafik diperbarui: jarak diukur sepanjang garis jalur OpenStreetMap; ketinggian titik pos dari data jalur; kurva dari model elevasi digital.
- Jalur bergaris tanpa data pos: kurva digambar dari DEM tanpa titik pos, berlabel "Basecamp" dan "Ujung jalur" (istilah yang sudah dipakai peta 2D).

Timeline pos: setiap item menjadi tombol. Klik → menyeleksi pos yang sama (menyoroti grafik; di mode 3D juga marker). Kamera tidak bergerak.

### 5.7 Pemilihan gunung dan jalur

- **Gunung:** kartu daftar di Beranda adalah pemilih gunung; tidak ada pemilih baru di halaman detail. Membuka gunung lain memuat halaman detail untuk slug baru (`key={slug}` sudah ada), mode kembali ke Peta 2D, dan terrain baru dimuat sesuai permintaan.
- **Jalur:** tab jalur yang ada. Ganti jalur → garis jalur, marker, ringkasan, profil elevasi, dan timeline diperbarui; pilihan pos dan pembacaan kursor dihapus; kamera bergerak ke tampilan awal jalur baru.
- Jalur lain di gunung yang sama digambar samar (garis tipis 1,5 px, opasitas 30%) tanpa marker, sebagai konteks.

### 5.8 Keadaan khusus

| Keadaan | Tampilan |
|---|---|
| Memuat pustaka atau terrain | Rangka kanvas + spinner + "Memuat Gunung {nama}…" (`role="status"`), persentase bila ukuran diketahui |
| Terrain gagal dimuat | Pesan jelas + [Coba lagi] + [Buka Peta 2D] (`role="alert"`) |
| WebGL tidak tersedia atau konteksnya hilang | Pesan jelas + [Buka Peta 2D] |
| Jalur tanpa garis | Panel "Detail jalur ini belum tersedia" yang sekarang, tanpa tab visualisasi |
| Jalur bergaris tanpa pos | Terrain + garis jalur + marker basecamp dan puncak; profil dari DEM |

## 6. Aset terrain dan skrip bake

### 6.1 Sumber data

- DEM: AWS Open Data "Terrain Tiles" format Terrarium (`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`), publik, CORS `*`. Untuk Jawa sumbernya SRTM 1 detik busur (±30 m). Tingkat z13 (±19 m/piksel) untuk ubin inti dan z11 (±77 m/piksel) untuk ubin sekitar.
- Pengodean: `elevasi (m) = (R × 256 + G + B/256) − 32768`.
- Jalur: `data.json` (OpenStreetMap).
- Hasil pemeriksaan awal: titik tertinggi DEM terbaca 6–44 m di bawah angka resmi (Prau +26 m). Elevasi awal jalur umumnya dekat dengan `mdpl` basecamp di data; dua pencilan perlu dicek ke sumber resmi: Cuntel (data 1600, DEM 1791) dan Igirmranak (data 2150, DEM 1750).

### 6.2 Skrip `scripts/build-terrain.mjs`

- Dijalankan manual: `npm run terrain:build` (semua gunung) atau `npm run terrain:build merbabu`.
- Membutuhkan Node ≥ 22.18 karena memakai modul `.ts` bersama lewat penghapusan tipe bawaan. Skrip hanya dijalankan pengembang; hasilnya disimpan di repo.
- Masukan: `data.json` dan `src/data/terrain3d.json` (konfigurasi per gunung: luas ubin inti dan sekitar, ukuran kisi, zona vegetasi, arah matahari).
- Langkah: unduh tile (cache di `node_modules/.cache/`, dengan percobaan ulang) → gabungkan → konversi ke meter → koreksi seragam agar titik tertinggi ubin inti sama dengan `tinggi` resmi → resample ke kisi persegi equirectangular (baris 0 = utara) → tulis berkas → hitung data turunan jalur → validasi → cetak laporan.
- Dependensi dev baru: `pngjs` (dekoder PNG).

### 6.3 Keluaran per gunung

- `public/terrain/{slug}.bin` — ubin inti, Int16 little-endian, satuan meter.
- `public/terrain/{slug}-wide.bin` — ubin sekitar.
- `public/terrain/{slug}.json` — metadata (lihat `TerrainMeta` di bagian 8).
- `src/data/derived/routes3d/{slug}.json` — data turunan jalur (lihat `DerivedRoutes`), dimuat per gunung lewat `import()` dinamis saat halaman detail dibuka.

Perkiraan ukuran: ubin inti 257² = 132 KB atau 385² = 296 KB; ubin sekitar 193² = 74 KB; data turunan 3–6 KB per gunung. Total ±1,2–2,3 MB untuk enam gunung; hanya satu gunung yang dimuat pada satu waktu.

### 6.4 Aturan penempatan marker (fungsi murni, diuji unit)

- Basecamp = titik pertama jalur (sama dengan pin pada peta 2D).
- Puncak = titik jalur terdekat ke `g.puncak`; bila jaraknya > 500 m, titik tertinggi pada 40% akhir jalur.
- Pos antara = titik pertama setelah penanda sebelumnya yang ketinggiannya (DEM) ≥ `mdpl` pos; bila tidak pernah tercapai, titik tertinggi di antara penanda sebelumnya dan puncak.
- Posisi pos adalah perkiraan dan ditandai demikian di UI. Koordinat resmi dapat dimasukkan kelak lewat `lat`/`lng` opsional pada `pos`; dukungan tipenya disiapkan, tidak ada nilai yang ditambahkan sekarang.
- Hasil uji aturan ini pada Merbabu (Via Selo): 0 → 26 → 51 → 68 → 90 → 99% dari panjang jalur.

### 6.5 Validasi skrip

- Puncak setelah koreksi sama dengan `tinggi` resmi.
- Setiap jalur terurai; setiap pos memperoleh indeks titik.
- Data turunan menyimpan hash koordinat jalur. Bila `data.json` berubah tanpa bake ulang, aplikasi memberi peringatan di konsol pada mode pengembangan.

## 7. Scene 3D

### 7.1 Mesh dua tingkat ("Pemandangan alam")

- Ubin inti: kisi N×N (257 atau 385; ditentukan pada prototipe) dari heightmap inti, menutupi massif (mulai dari 12 km; Slamet lebih luas). Asal koordinat lokal = pusat ubin; x = timur, y = atas, z = selatan; 1 unit = 1 meter; skala vertikal 1× (nyata).
- Ubin sekitar: kisi 193×193 dengan resolusi lebih rendah (mulai dari 4× luas inti), berlubang di area ubin inti, dengan skirt (segitiga vertikal) di sepanjang tepi untuk menutup celah antartingkat.
- Proyeksi: `x = (lng − lng₀) × K_lng` dan `z = (lat₀ − lat) × K_lat`, dengan K diturunkan dari jari-jari bumi dan `cos(lat₀)`. Konstanta yang sama dipakai skrip bake dan runtime (modul `lib/geo.ts`).
- Ketinggian suatu titik: interpolasi bilinear pada heightmap.

### 7.2 Material

- `MeshStandardMaterial` dengan injeksi shader (`onBeforeCompile`): warna dasar dihitung per fragmen dari ketinggian, kemiringan (`normal.y`), dan derau berlapis (triplanar agar tidak melar di lereng curam).
- Zona per gunung dari `terrain3d.json` (misalnya Merbabu: hutan < 2.300 m → rumput/sabana → batuan > 2.950 m; lereng > 38° selalu batuan). Nilai awal diturunkan dari deskripsi gunung di `data.json` dan bersifat stilasi.
- Palet selaras dengan token GoMountain (hijau tua, hijau zamrud, kuning rumput, cokelat tanah, abu batuan).
- Ambient occlusion murah: faktor oklusi langit dihitung dari heightmap (di-bake resolusi rendah atau dihitung saat memuat) dan disimpan sebagai atribut vertex.

### 7.3 Cahaya dan langit

- `hemisphereLight` (langit/tanah) dan `directionalLight` sebagai matahari (arah dari konfigurasi; mulai dari tenggara, ±48°), dengan bayangan lembut (PCFSoft) yang menutupi ubin inti.
- Langit: kubah gradien (zenith biru lembut → cakrawala berwarna kabut). Kabut `THREE.Fog` berwarna sama dengan cakrawala, sehingga tepi ubin sekitar melebur ke langit.
- Tone mapping ACES; ruang warna sRGB.

### 7.4 Kamera dan kontrol

Perilaku ada di 5.4. Implementasi memakai `OrbitControls` dari drei dengan damping; preset dan transisi kamera pada `CameraRig`.

### 7.5 Jalur di permukaan

- Titik jalur diproyeksikan ke koordinat lokal, ketinggian diambil dari heightmap, lalu digeser +8…+15 m agar tidak tenggelam.
- Garis berbasis `Line2` (lebar piksel tetap): casing putih 6 px opasitas 0,55 dan garis merah `#d0452f` 3 px (4 px pada layar sentuh) — bahasa visual yang sama dengan peta 2D.
- Animasi: garis "menggambar dirinya" dari basecamp ke puncak (±2 detik), diikuti marker yang muncul berurutan. Setelah selesai tidak ada animasi berkelanjutan. Tanpa animasi bila reduced motion.

### 7.6 Performa

- `frameloop="demand"`: hanya merender saat ada perubahan; animasi awal dan putar otomatis memakai render berkelanjutan hanya selama aktif.
- DPR dibatasi (maksimum 2 di desktop, 1,5 di ponsel). Tingkat kualitas ditentukan dari heuristik perangkat (`deviceMemory`, `hardwareConcurrency`, layar sentuh); tingkat rendah memakai peta bayangan 1024 dan DPR ≤ 1,25.
- Jumlah segitiga: ubin inti 131k–295k, ubin sekitar ±70k.
- Garis jalur: titik dijarangkan sampai ±20 m (Cuntel: 1.003 titik → ±475).
- Label: elemen DOM (`Html` dari drei), maksimal ±12 per tampilan.
- Pustaka 3D berada di chunk terpisah; beranda dan mode Peta 2D tidak memuatnya.
- Cache terrain di memori: maksimal 2 gunung (LRU). Resource GPU dibebaskan saat komponen dilepas.

## 8. Arsitektur data (TypeScript)

`data.json` tidak diubah. Jenis-jenis berada di `src/components/mountain-3d/types.ts`:

```ts
export type MarkerKind = 'basecamp' | 'pos' | 'puncak';

/** Konfigurasi 3D per gunung — src/data/terrain3d.json */
export interface Mountain3dConfig {
  slug: string;
  coreHalfKm: number; // setengah lebar ubin inti
  wideHalfKm: number; // setengah lebar ubin sekitar
  coreGrid: 257 | 385;
  sun: { azimuthDeg: number; elevationDeg: number };
  zones: { untilM: number | null; kind: 'farmland' | 'forest' | 'grass' | 'rock' | 'sand' }[];
}

/** Metadata hasil bake — public/terrain/{slug}.json */
export interface TerrainMeta {
  version: 1;
  slug: string;
  source: string;
  center: { lat: number; lng: number };
  core: { file: string; cols: number; rows: number; halfSizeM: number };
  wide: { file: string; cols: number; rows: number; halfSizeM: number };
  verticalOffsetM: number;
  officialPeakM: number;
  trailHash: string;
  generatedAt: string;
}

/** Data turunan jalur — src/data/derived/routes3d/{slug}.json */
export interface DerivedRoute {
  trailHash: string;
  totalM: number;
  cumulativeM: number[]; // per titik jalur
  profile: { distM: number; elevM: number }[]; // maksimal 96 titik
  markers: { vertexIndex: number; distM: number; surfaceElevM: number; kind: MarkerKind }[];
}
export type DerivedRoutes = Record<string /* nama jalur */, DerivedRoute>;
```

- `pos` boleh punya `lat`/`lng` opsional yang menggantikan perkiraan; belum ada nilai yang diisi.
- Semua komponen 3D menerima data lewat prop bertipe di atas. Mengubah data tidak perlu mengubah komponen.

## 9. Arsitektur komponen

```
src/components/mountain-3d/
  MountainExplorer.tsx   pintu masuk (lazy): cek WebGL, keadaan muat/galat, memuat terrain, state terpilih
  MountainCanvas.tsx     <Canvas>: dpr, kamera, frameloop, bayangan, tingkat kualitas
  MountainScene.tsx      lampu, langit, kabut, terrain, jalur, marker, kamera
  MountainModel.tsx      batas pemuat aset: heightmap sekarang, GLB kelak
  MountainTerrain.tsx    geometri ubin inti + sekitar, material
  terrainMaterial.ts     injeksi shader zona dan palet
  CameraRig.tsx          OrbitControls, preset, transisi, putar otomatis
  MountainControls.tsx   bilah kontrol DOM, pintasan papan ketik, layar penuh
  HikingRoute.tsx        garis jalur aktif + garis samar jalur lain + animasi
  HikingMarkers.tsx      mesh marker, label, klik
  MarkerInfo.tsx         kartu info (desktop) / kartu ringkas dalam scene (ponsel)
  TerrainLegend.tsx      legenda marker, kredit sumber, catatan
  hooks/useTerrain.ts    ambil + decode + cache
  hooks/useWebGL.ts      deteksi dukungan WebGL
  lib/geo.ts             proyeksi lat/lng → meter lokal, jarak, jarak kumulatif
  lib/heightfield.ts     heightmap Int16, sampling bilinear
  lib/markers.ts         penempatan marker (dipakai skrip bake dan pengujian)
  lib/profile.ts         profil, pencarian titik menurut jarak
  lib/quality.ts         tingkat kualitas perangkat
  types.ts
src/data/terrain3d.json
src/data/derived/routes3d/{slug}.json   (hasil bake)
public/terrain/{slug}.bin, {slug}-wide.bin, {slug}.json
scripts/build-terrain.mjs
```

- Tidak dibuat: `MountainSelector.tsx` (kartu Beranda sudah menjadi pemilih), `RouteSelector.tsx` (tab jalur sudah ada), `ElevationProfile.tsx` (`Elevation.jsx` ditingkatkan di tempat dan memanggil `lib/profile.ts`).
- Berkas lama yang diubah: `Detail.jsx` (tab visualisasi, state mode/pos terpilih/kursor, kelas layout ponsel, timeline jadi tombol, impor lazy), `Elevation.jsx` (prop baru: `derived`, `selected`, `probe`, `onProbe`, `onSelect`), `index.css` (hanya kelas baru), `id.js`/`en.js`, `package.json`, `README.md`.
- Dependensi baru: `three`, `@react-three/fiber` (v8), `@react-three/drei` (v9), `@types/three`; dev: `pngjs`, `vitest`. `three` dikunci ke versi yang diuji oleh drei 9.122.

## 10. i18n

Kunci baru di `id.js` dan `en.js`:

- `view.*` — label tab dan teks bantuan kanvas.
- `scene3d.*` — kontrol, kecepatan putar, keadaan muat/galat/fallback, ringkasan jalur, rincian marker, legenda, kredit, catatan sumber.
- `elevation.*` — tooltip, sumbu, dan catatan baru.

Angka jarak memakai `Intl.NumberFormat` sesuai bahasa aktif.

## 11. Aksesibilitas

- Tab visualisasi memakai pola tabs WAI-ARIA.
- Semua kontrol adalah `<button>` dengan `aria-label`; target sentuh ≥ 44 px.
- Kanvas dapat difokuskan (`role="application"`, `aria-label`, teks bantuan); panah, `+`/`-`, `Home`.
- Marker tidak hanya dibedakan dengan warna (bentuk + label); timeline pos adalah daftar tombol yang dapat dipakai tanpa kanvas.
- Perubahan pilihan diumumkan lewat wilayah `aria-live="polite"`.
- Kartu rincian marker dapat ditutup dengan Escape atau tombol tutup; fokus kembali ke marker.
- Pemuatan memakai `role="status"`; galat memakai `role="alert"`.
- Reduced motion: tanpa animasi garis, tanpa putar otomatis bawaan, transisi instan.
- Tanpa gulir horizontal; satu-satunya gulir mendatar adalah baris chip jalur.

## 12. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| DEM lebih rendah dari angka resmi (6–44 m di puncak) | Angka di grafik berbeda dari data pos | Koreksi seragam per gunung; titik pos memakai `mdpl` resmi; catatan sumber di UI |
| Posisi pos hanya perkiraan | Marker bisa meleset dari pos asli | Ditandai "perkiraan"; `lat`/`lng` opsional siap diisi data resmi |
| Garis OSM melampaui puncak atau menyimpang (mis. Prau, Slamet) | Marker puncak tidak di ujung garis | Aturan puncak memakai `g.puncak`; garis ditampilkan apa adanya (data yang sama dengan peta 2D) |
| Performa GPU ponsel rendah | Patah-patah, baterai boros | Render sesuai permintaan, batas DPR, tingkat kualitas; uji di perangkat nyata bila ada |
| Ukuran bundle bertambah | Beranda melambat | Chunk 3D terpisah; bandingkan ukuran chunk beranda sebelum dan sesudah |
| Versi pustaka (R3F v8, drei v9) | Konflik saat pembaruan | Kunci versi; catat di README bahwa React 19 memerlukan R3F v9 |
| Celah antartingkat terrain | Garis retak terlihat | Skirt; periksa visual dari sudut rendah |
| Label bertumpuk di kanvas kecil | Tidak terbaca | Penyembunyian otomatis; lebih sedikit label di ponsel |
| Kanvas 3D ponsel kecil (±165–230 px lebar) | Scene terasa sempit, detail sulit terlihat | Kontrol ikon ringkas, label otomatis dikurangi, tingkat kualitas rendah, preset kamera yang menyesuaikan; diuji pada 375 px dan 413 px |
| Material stilasi terlihat kurang nyata | Prototipe tidak memenuhi harapan | Evaluasi pada prototipe Merbabu; palet dan zona dapat diatur tanpa kode; opsi tutupan lahan nyata tercatat di bagian 17 |
| Bukan repositori git | Tidak bisa mundur | `git init` sebelum implementasi; langkah kecil dengan build di setiap tahap |
| Campuran JS dan TS | Galat tipe tak terdeteksi di JS | `tsconfig` hanya memeriksa berkas TS; batas JS↔TS dilewati lewat prop bertipe |
| `HashRouter` + path absolut | Aset tidak ditemukan bila diterbitkan di sub-path | Sama dengan foto yang sudah ada (batasan yang sudah ada); dicatat di README |

## 13. Pengujian dan verifikasi

### Unit (Vitest, lingkungan node)

Modul murni `geo.ts`, `heightfield.ts`, `markers.ts`, `profile.ts`, `quality.ts` diuji sebelum diimplementasikan (TDD).

### Build dan tipe

- `npm run typecheck` → nol galat pada berkas TS.
- `npm run build` berhasil; ukuran chunk beranda tidak bertambah; chunk 3D terpisah.

### Verifikasi peramban (server dev + otomasi peramban)

1. Tab Peta 2D: tile termuat, seret, zoom, pin awal/ujung; kembali dari mode 3D, posisi peta tetap.
2. Tab Gunung 3D: terrain tampil, puncak pada ketinggian resmi, seret memutar ke segala arah, scroll/cubit zoom dengan batas, tombol Depan/Atas/Reset/Layar penuh, putar otomatis berhenti saat interaksi.
3. Setiap jalur bergaris di 6 gunung: garis di permukaan, marker dapat diklik, panel atau bottom sheet, ringkasan jalur.
4. Grafik: tooltip, titik pos, kursor grafik ↔ penanda 3D, klik timeline.
5. Ganti gunung dari Beranda: seluruh informasi berganti; ganti bahasa ID ↔ EN tanpa teks yang tertinggal.
6. Ponsel 375 px dan 413 px: layout dua kolom tetap seperti sekarang di kedua mode, scene 3D terbaca, kontrol ringkas dapat dioperasikan, tanpa gulir horizontal.
7. WebGL dimatikan → pesan fallback; terrain gagal dimuat → pesan + coba lagi.
8. Jalur tanpa garis → panel kosong yang lama.
9. Reduced motion → tanpa animasi.
10. Saat menganggur tidak ada frame yang terus dirender (periksa dengan profiler).

### Pemetaan kriteria penerimaan (bagian 18 spesifikasi)

| Kriteria | Dipenuhi lewat | Diverifikasi dengan |
|---|---|---|
| Dashboard lama tetap berfungsi | Perubahan berkas lama minimal; bawaan tetap Peta 2D | Langkah 1, 5; build |
| Tab Peta 2D tetap berfungsi | `TrailMap` tetap terpasang | Langkah 1 |
| Tab Gunung 3D berfungsi | 5.1, bagian 7 | Langkah 2 |
| Tepat enam gunung | Enam slug di `terrain3d.json` | Uji unit jumlah; laporan bake |
| Tiap gunung punya terrain sendiri | 6.2–6.3 | Laporan bake; langkah 3 |
| Dapat diputar 360° | 5.4 | Langkah 2 |
| Dapat di-zoom | 5.4 | Langkah 2 |
| Kontrol ponsel berfungsi | 5.3–5.4 | Langkah 6 |
| Jalur di permukaan terrain | 7.5 | Langkah 3 |
| Marker dapat diklik | 5.5 | Langkah 3 |
| Profil elevasi terhubung jalur | 5.6 | Uji unit; langkah 4 |
| Pemilihan gunung memperbarui seluruh informasi | 5.7 | Langkah 5 |
| Tidak ada data geografis palsu | 4.1, 6.4 | Laporan bake; label "perkiraan" |
| Tidak ada galat TypeScript | 4.5 | `npm run typecheck` |
| Build produksi berhasil | — | `npm run build` |

## 14. Tahapan

1. **Fondasi** — `git init` (bila disetujui), dependensi, `tsconfig`, Vitest, modul murni beserta uji.
2. **Skrip bake + Merbabu** — heightmap, data turunan, laporan validasi.
3. **Prototipe Merbabu** — tab visualisasi, kanvas, terrain, material, cahaya, langit. **Gerbang: prototipe disetujui pengguna.**
4. **Interaksi** — kamera, kontrol, layar penuh, putar otomatis.
5. **Jalur dan marker.**
6. **Profil elevasi dan timeline.**
7. **Enam gunung** — bake lima gunung lain, konfigurasi zona per gunung.
8. **Responsif ponsel.**
9. **Pengujian menyeluruh**, typecheck, build.
10. **Review kode** (`cavecrew-review` atau review yang tersedia).

## 15. Keputusan yang diambil perancang (untuk diperiksa)

1. Terrain dari DEM nyata (SRTM 30 m), bukan GLB (4.1).
2. Data jalur dihitung di skrip bake, bukan saat runtime (4.3).
3. Material berdasarkan ketinggian/kemiringan; tanpa citra satelit (4.4).
4. TypeScript hanya untuk kode baru (4.5).
5. Ponsel: layout dua kolom yang ada dipertahankan di kedua mode; scene 3D menggantikan slot peta dengan tinggi yang sama (keputusan pengguna 2026-12-06, 4.6).
6. Bawaan tab: Peta 2D; pustaka 3D dimuat saat tab diaktifkan (5.1).
7. Di desktop, tinggi visualisasi mode 3D 460 px (5.2).
8. Tab jalur di ponsel tidak diubah (tetap wrap seperti sekarang) (5.3).
9. Tidak ada pemilih gunung baru; kartu Beranda menjadi pemilih (5.7).
10. Jalur lain di gunung yang sama tampil samar (5.7).
11. Animasi garis hanya saat muncul ("menggambar dirinya"), bukan terus-menerus (7.5).
12. Posisi pos diturunkan dari ketinggian dan ditandai "perkiraan" (6.4).
13. Koreksi seragam agar puncak terrain sama dengan `tinggi` resmi (6.2).
14. Skala vertikal 1× (7.1).
15. Vitest untuk unit test; `pngjs` untuk skrip bake; Node ≥ 22.18 untuk skrip bake (6.2, 13).

## 16. Diserahkan kepada pembangun

- Ukuran kisi pasti (257 atau 385) dan luas ubin per gunung.
- Ambang zona, palet, arah matahari, jarak kabut — disetel pada prototipe Merbabu.
- Nilai batas kamera (jarak minimum/maksimum, sudut), durasi transisi, kecepatan putar.
- Algoritme penyembunyian label yang bertumpuk.
- Resolusi oklusi langit (di-bake atau dihitung saat memuat).
- Versi pasti `three` yang cocok dengan drei 9.122, dan versi Vitest yang mendukung Vite 6.4.
- Redaksi teks i18n (ID sebagai sumber, EN sebagai cermin).
- Letak berkas uji dan rincian penerapan kelas CSS.
- Skala vertikal: bila prototipe terbaca terlalu datar, boleh dinaikkan sampai 1,3× dengan keterangan di UI.

## 17. Kebutuhan aset untuk peningkatan lanjutan

Dokumentasikan di `docs/terrain-assets.md` saat tahap 2:

- **DEM lebih detail:** DEMNAS (±8 m, Badan Informasi Geospasial) atau Copernicus GLO-30. Format: GeoTIFF atau tile Terrarium, sistem koordinat WGS84, tinggi dalam meter, cakupan minimal sama dengan ubin sekitar.
- **Model GLB:** WGS84 sebagai acuan, titik puncak dan pusat ubin terdokumentasi, skala 1 unit = 1 meter, sumbu y ke atas, tekstur ≤ 2048², terkompresi (Draco atau meshopt).
- **Tutupan lahan nyata** (opsional, untuk menggantikan stilasi zona): ESA WorldCover (CC BY 4.0) — diperlukan pembaca window dari GeoTIFF teroptimasi cloud pada skrip bake.
