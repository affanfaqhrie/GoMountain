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
