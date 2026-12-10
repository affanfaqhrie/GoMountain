# Flowchart Sistem GoMountain

Dokumen ini menjelaskan alur kerja sistem GoMountain dalam diagram Mermaid:
alur pendaki (publik), alur login admin, dan alur proses CRUD dashboard.

## 1. Alur Pendaki (halaman publik)

Pendaki membuka situs, melihat daftar gunung Jawa Tengah, lalu menelusuri
detail jalur hingga pos pendakian. Semua data bersumber dari tabel
`mountains`, `trails`, dan `trail_posts` (via `/api/gunung` atau
fallback `data.json`).

```mermaid
flowchart TD
    A[Pendaki membuka beranda] --> B{Mode data?}
    B -- API --> C[GET /api/gunung dari SQLite]
    B -- Statis --> D[Muat data.json]
    C --> E[Render daftar gunung]
    D --> E
    E --> F{Filter tingkat kesulitan?}
    F -- pilih filter --> G[Saring gunung per jalur]
    G --> H[Klik kartu gunung]
    F -- semua --> H
    H --> I[Halaman detail /gunung/:slug]
    I --> J[Pilih tab jalur]
    J --> K{Jalur buka atau tutup?}
    K -- Tutup --> L[Tampilkan badge Jalur tutup + catatan]
    K -- Buka --> M[Lihat profil ketinggian, tabel pos, peta 2D, gunung 3D]
    L --> M
    M --> N[Pendaki siap mendaki]
```

Langkah-langkah:

1. Buka beranda — sistem memuat data gunung (API SQLite bila tersedia, atau `data.json`).
2. Filter gunung menurut tingkat kesulitan jalur (Mudah/Sedang/Sulit) lewat URL `?tingkat=`.
3. Buka detail gunung, pilih jalur, lihat status buka/tutup, estimasi waktu, dan urutan pos (mdpl, jarak km).

## 2. Alur Login Admin

Login hanya untuk pengelola — tidak ada registrasi publik. Sesi disimpan
sebagai token acak dalam cookie `HttpOnly`, hash sha256-nya di tabel
`admin_sessions`.

```mermaid
flowchart TD
    U[Pengguna membuka /masuk] --> U1[Isi email + kata sandi]
    U1 --> U2{Email Gmail?}
    U2 -- ya --> U3[POST /api/admin/login]
    U2 -- bukan --> U5[Login akun pengguna di browser]
    U3 --> U4{Login admin berhasil?}
    U4 -- ya --> Z[Dashboard admin]
    U4 -- tidak atau API gagal --> U5
    U5 --> U6{Akun pengguna valid?}
    U6 -- ya --> U7[Redirect ke halaman tujuan]
    U6 -- tidak --> U8[Tampilkan pesan login gagal]

    A[Admin membuka /admin] --> B{Punya cookie sesi valid?}
    B -- ya --> Z
    B -- tidak --> C[Halaman /admin/masuk]
    C --> D[Isi username + kata sandi]
    D --> E[POST /api/admin/login]
    E --> F{Username ada & aktif?}
    F -- tidak --> G[Error invalid_credentials]
    G --> D
    F -- ya --> H{Verifikasi scrypt cocok?}
    H -- tidak --> G
    H -- ya --> I[Buat sesi: token acak + hash di admin_sessions]
    I --> J[Set cookie HttpOnly]
    J --> Z
    Z --> K[Aksi CRUD /api/admin/*]
    K --> L{Middleware requireAdmin}
    L -- cookie invalid/kedaluwarsa --> M[401 unauthorized - login ulang]
    L -- valid --> N[Proses diteruskan]
    Z --> O[Klik Keluar]
    O --> P[POST /api/admin/logout - hapus sesi & cookie]
    P --> C
```

Langkah-langkah:

1. Dari `/masuk`, email Gmail dicoba ke `/api/admin/login`; jika berhasil, admin langsung masuk ke dashboard.
2. Jika percobaan admin gagal/API tidak tersedia, login akun pengguna biasa tetap dicoba.
3. Admin yang membuka `/admin` tanpa sesi valid diarahkan ke `/admin/masuk`; server memverifikasi sandi dengan scrypt.
4. Saat login admin sukses, server membuat token sesi (TTL default 8 jam) dan menaruhnya di cookie HttpOnly.
5. Setiap permintaan `/api/admin/*` melewati middleware `requireAdmin`; tanpa sesi valid dikembalikan 401.
6. Logout menghapus baris sesi di database dan menghapus cookie.

## 3. Alur Proses CRUD (dashboard admin)

Tiga entitas bertingkat dengan relasi: `mountains` 1—N `trails` 1—N `trail_posts`.
Setiap perubahan langsung tersimpan di SQLite dan tampil di halaman publik
karena halaman depan membaca sumber data yang sama.

```mermaid
flowchart TD
    S[Admin masuk dashboard] --> T{Pilih entitas}
    T --> U[Gunung - MountainsPanel]
    T --> V[Jalur - TrailsPanel]
    T --> W[Pos - PostsPanel]

    U --> U1{Aksi}
    U1 -- Create --> U2[Isi modal: slug, nama, mdpl, koordinat, HTM, status tampil]
    U1 -- Update --> U3[Edit modal data gunung]
    U1 -- Delete --> U4[Konfirmasi hapus - ON DELETE CASCADE jalur & pos]
    U1 -- Read --> U5[Tabel daftar gunung + jumlah jalur]
    U2 --> X[Validasi server routes-admin.mjs]
    U3 --> X
    U4 --> X
    X --> Y{Valid?}
    Y -- tidak --> Z1[400 validation - pesan per field]
    Z1 --> U2
    Y -- ya --> Z2[Tulis SQLite - COMMIT]
    Z2 --> Z3[Reload daftar]

    V --> V1[Pilih gunung]
    V1 --> V2{Aksi CRUD jalur}
    V2 --> X
    W --> W1[Pilih jalur]
    W1 --> W2{Aksi CRUD pos: seq, nama, mdpl, jarak km, jenis}
    W2 --> X
    Z3 --> Q[Perubahan tersimpan]
    Q --> R[Pendaki membuka halaman publik]
    R --> S2[GET /api/gunung membaca data terbaru]
    S2 --> S3[Perubahan langsung tampil di beranda & detail]
```

Langkah-langkah:

1. **Read** — panel menampilkan tabel data dari endpoint `GET /api/admin/...` (backend SQLite).
2. **Create** — tombol "Tambah" membuka modal; payload divalidasi server (slug, angka mdpl, enum) lalu `INSERT`.
3. **Update** — tombol edit mengisi modal dengan data baris; server menjalankan `UPDATE` + `updated_at`.
4. **Delete** — konfirmasi dulu; penghapusan gunung/jalur ikut menghapus anak-anaknya karena `ON DELETE CASCADE`.
5. Data yang sudah tersimpan otomatis muncul di halaman pendaki karena keduanya membaca tabel yang sama.

## 4. Alur Navigasi Dashboard Admin (Ringkasan, Data Gunung, Jalur Pendakian)

Diagram berikut menggambarkan alur navigasi dan interaksi pada tampilan baru
dashboard admin (`src/admin/AdminApp.jsx`) baik di desktop (sidebar kiri)
maupun mobile (header atas + bottom navigation).

```mermaid
flowchart TD
    A["Admin terautentikasi (/admin)"] --> B{"Ukuran layar?"}
    B -- "Desktop >= 768px" --> C["Sidebar kiri (Ringkasan, Data Gunung, Jalur Pendakian, Keluar)"]
    B -- "Mobile < 768px" --> D["Header atas + Bottom Nav (Ringkasan, Gunung, Jalur, Keluar)"]

    C --> E["Menu Ringkasan (/admin)"]
    D --> E
    E --> E1["useAdminOverview: muat gunung + semua jalur"]
    E1 --> E2["Tampil banner perhatian, 4 kartu statistik, pratinjau Data gunung"]
    E2 -- "Klik Tinjau jalur" --> G["Jalur Pendakian (/admin/jalur)"]
    E2 -- "Klik Lihat semua" --> F["Data Gunung (/admin/gunung)"]
    E2 -- "Klik baris gunung" --> G1["Jalur gunung terpilih (/admin/gunung/:mountainId)"]

    C --> F
    D --> F
    F --> F1["4 kartu statistik + daftar lengkap gunung"]
    F1 -- "Tambah / Edit / Hapus" --> FM["EntityModal -> adminApi.mountains -> reload"]
    F1 -- "Klik baris / Kelola jalur" --> G1

    C --> G
    D --> G
    G --> G1
    G1 --> G2["Pilih gunung, legenda status, tab jalur (Via ...)"]
    G2 --> G3["Lihat Peta 2D / Gunung 3D, Profil ketinggian, Timeline pos"]
    G3 -- "Tambah / Edit / Hapus jalur" --> GM["EntityModal -> adminApi.trails -> reload"]
    G3 -- "Tambah / Edit / Hapus pos" --> PM["EntityModal -> adminApi.posts -> reload"]
    G3 -- "Klik Kelola pos" --> P["PostsPanel (/admin/gunung/:mountainId/jalur/:trailId)"]

    C -- "Klik Keluar" --> L["adminAuth.logout -> /admin/masuk"]
    D -- "Klik Keluar" --> L
    E --> AV["Avatar admin -> Lihat situs publik (/)"]
```

Langkah-langkah:

1. Setelah lolos guard sesi (`AdminContext`), admin masuk ke **Ringkasan** (`/admin`) yang menghitung total gunung, total jalur, jalur terverifikasi (`resmi`), dan jalur yang belum dikonfirmasi secara langsung dari `adminApi`.
2. Tombol **Tinjau jalur** mengarahkan admin ke **Jalur Pendakian** dengan fokus ke gunung yang masih memiliki jalur belum terkonfirmasi; tautan **Lihat semua** membuka **Data Gunung**.
3. Di **Data Gunung** (`/admin/gunung`), admin dapat menambah, mengubah, dan menghapus gunung lewat `EntityModal` atau masuk ke daftar jalur masing-masing gunung.
4. Di **Jalur Pendakian** (`/admin/jalur` atau `/admin/gunung/:mountainId`), admin dapat berpindah gunung dan tab jalur, melihat pratinjau peta 2D/3D serta profil ketinggian, sekaligus melakukan CRUD jalur dan titik pos langsung (atau membuka tabel lengkap di `PostsPanel`).

## 5. Alur Visualisasi Peta 2D, Gunung 3D, dan Profil Ketinggian

Digunakan pada halaman detail gunung (`Detail.jsx`) dan panel jalur admin
(`TrailsPanel.jsx`) untuk menampilkan rute pendakian serta sinkronisasi
elevasi.

```mermaid
flowchart TD
    A["Jalur dipilih + koordinat tersedia"] --> B{"Terrain 3D tersedia? (hasTerrain3d)"}
    B -- Tidak --> C["Tampilkan Peta 2D (TrailMap)"]
    B -- Ya --> D["Tampilkan tab Peta 2D & Gunung 3D"]

    D -- "Tab Peta 2D" --> C
    C --> C1["Proyeksi Web Mercator + tile Esri World Imagery"]
    C1 --> C2["Interaksi: drag pan, tombol +/- zoom, panah keyboard"]

    D -- "Tab Gunung 3D" --> E["Lazy load MountainExplorer"]
    E --> F{"Cek dukungan WebGL (useWebGL)"}
    F -- Tidak didukung --> C
    F -- Didukung --> G["Muat /terrain/slug.bin & .json (useTerrain)"]
    G --> H["Muat derivedRoutes atau hitung profil runtime"]
    H --> I["Render Three.js (MountainCanvas + MountainScene + MountainControls)"]

    C --> J["Grafik Profil Ketinggian (Elevation) + Daftar Pos"]
    I --> J
    J -- "Klik titik / geser probe" --> K["Sinkron selMarker, selPos, dan probe 3D <-> Grafik"]
```

Langkah-langkah:

1. Sistem memeriksa apakah gunung memiliki aset terrain 3D (`hasTerrain3d`) dan koordinat rute.
2. Pada mode **Peta 2D**, `TrailMap` memproyeksikan titik OpenStreetMap ke citra satelit Esri (dengan latar kontur SVG cadangan jika tile gagal dimuat).
3. Pada mode **Gunung 3D**, `MountainExplorer` dimuat secara lazy, memeriksa WebGL (`useWebGL`), lalu mengunduh heightmap `.bin`/`.json` dan data rute turunan untuk dirender dengan Three.js.
4. Interaksi klik atau probe pada grafik `Elevation`, daftar pos, dan marker 3D saling tersinkronisasi dua arah.

## 6. Alur Akun Pengguna Publik (Daftar, Masuk, Reset Kata Sandi)

Alur autentikasi akun pendaki di sisi peramban (`AuthContext.jsx` &
`services/auth.js`), termasuk rute `/daftar`, `/masuk`, dan `/lupa-kata-sandi`.

```mermaid
flowchart TD
    A["Pengguna membuka menu akun"] --> B{"Pilih halaman auth"}

    B -- "/daftar" --> R1["Register.jsx: isi nama, email, kata sandi"]
    R1 --> R2{"Validasi form (useForm)"}
    R2 -- Tidak valid --> R3["Tampilkan error per field"]
    R3 --> R1
    R2 -- Valid --> R4["auth.register -> simpan sesi AuthContext"]
    R4 -- Berhasil --> H["Redirect ke Beranda (/)"]
    R4 -- Gagal --> R5["Tampilkan FormAlert"]

    B -- "/lupa-kata-sandi" --> P1["ResetPassword.jsx: isi email + kata sandi baru"]
    P1 --> P2{"Validasi email & sandi"}
    P2 -- Tidak valid --> P3["Tampilkan error per field"]
    P3 --> P1
    P2 -- Valid --> P4["auth.resetPassword"]
    P4 -- Berhasil --> H
    P4 -- Gagal --> P5["Tampilkan FormAlert"]

    B -- "/masuk" --> L1["Login.jsx: isi email + kata sandi"]
    L1 --> L2["loginWithFallback -> cek admin jika Gmail, lalu auth.login"]
    L2 -- "Admin valid" --> AD["Redirect ke /admin"]
    L2 -- "User valid" --> H
    L2 -- Gagal --> L3["Tampilkan FormAlert"]
```

Langkah-langkah:

1. Semua formulir publik menggunakan `useForm` dengan validasi per-field (`nameError`, `emailError`, `passwordError`) dan pesan kesalahan terlokalisasi (`id` / `en`).
2. Pendaftaran (`/daftar`) dan pembaruan kata sandi (`/lupa-kata-sandi`) diteruskan ke `auth.register` dan `auth.resetPassword`, lalu mengarahkan pengguna kembali ke beranda (`/`).
3. Halaman `/masuk` mencoba autentikasi admin terlebih dahulu jika alamat memakai domain `@gmail.com`, dan otomatis fallback ke akun pengguna biasa bila bukan admin.

