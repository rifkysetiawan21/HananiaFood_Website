<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="hanania/img/brand/hanania-logo-terang.png">
  <img src="hanania/img/brand/hanania-logo.png" alt="Logo Hanania Food" width="240">
</picture>

# Hanania Food

Sistem pemesanan dan manajemen operasional katering berbasis web — mulai dari katalog menu, keranjang, checkout, pembayaran manual, verifikasi admin, produksi dapur, pengiriman kurir, hingga laporan penjualan.

[![Demo GitHub Pages](https://img.shields.io/badge/Demo-GitHub_Pages-486C2F?style=for-the-badge)](https://rifkysetiawan21.github.io/HananiaFood_Website/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.17-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

</div>

Proyek ini dikembangkan oleh Kelompok 4 Program Studi Teknologi Informasi, Universitas Telkom Surabaya (2026) untuk mata kuliah Pemrograman Berorientasi Objek.

## Arsitektur Decoupled Frontend

Antarmuka (`hanania/*.html` dan skrip per halaman di `hanania/js/`) dipisahkan dari sumber data melalui satu adapter terpusat di [`hanania/js/api.js`](hanania/js/api.js):

- **Mode Mock Mandiri (`API_CONFIG.USE_MOCK = true`)**: Seluruh operasi CRUD, transaksi, dan notifikasi berjalan langsung di browser menggunakan `localStorage` melalui [`hanania/js/data.js`](hanania/js/data.js) (lengkap dengan migrasi skema aman `migrasiDb`).
- **Siap Backend (`API_CONFIG.USE_MOCK = false`)**: Mengarahkan panggilan ke REST API same-origin (`API_CONFIG.API_BASE = "/api"`) dengan payload seragam, sehingga dapat disambungkan ke backend Laravel maupun Java (Spring Boot) tanpa merombak antarmuka.

```mermaid
flowchart LR
  A[Menunggu Pembayaran] -->|unggah bukti| B[Menunggu Verifikasi]
  B -->|diterima| C[Diterima]
  B -->|ditolak + alasan| A
  C -->|mulai produksi| D[Diproses]
  D -->|Antar| E[Siap Dikirim]
  D -->|Ambil sendiri| F[Siap Diambil]
  E -->|tugaskan kurir| G[Dikirim]
  G -->|bukti diverifikasi| H[Terkirim]
  G -->|unggah ulang| G
  H -->|konfirmasi| I[Selesai]
  F -->|diambil| I
  A -.->|batal| X[Dibatalkan]
  B -.->|batal| X
```

## Fitur Utama per Role

| Role | Fitur yang Tersedia |
|---|---|
| **Pelanggan** | **Beranda & Katalog:** hero carousel dengan efek parallax, pencarian menu, filter kategori, info stok/minimal porsi, serta animasi terbang ke keranjang.<br>**Keranjang & Checkout:** stepper jumlah tanpa kedip gambar, validasi stok dan `minimalPorsi`, auto-fill alamat/telepon profil, pilihan serah `Antar`/`Ambil`, tanggal minimal H-1 (melewati hari Minggu), jam `08:00–17:00 WIB`, serta metode `Transfer BCA`/`QRIS`.<br>**Pembayaran & Pesanan:** salin nominal/rekening, kartu QRIS SVG lokal, unggah foto bukti dengan pratinjau dan kompresi `<canvas>`, banner alasan penolakan, progress stepper pesanan, filter status, batal pesanan (stok otomatis kembali), konfirmasi diterima, modal cetak invoice (`@media print`), tautan WhatsApp admin, modal **Akun Saya** (edit profil & ubah kata sandi), dan lonceng notifikasi in-app. |
| **Admin** | **Dashboard & Semua Pesanan:** KPI angka bergulir, antrean prioritas, grafik tren pendapatan SVG lokal (`7`/`14`/`30` hari), grafik batang menu terlaris, diagram proporsi status, pencarian & filter status, pembatalan, dan cetak invoice.<br>**Verifikasi, Produksi, & Pengiriman:** lightbox pratinjau bukti bayar, terima/tolak pembayaran dengan chip alasan cepat, rekap otomatis kebutuhan masak dapur bersatuan alami, jadwal produksi, penugasan kurir beserta estimasi jam tiba, dan verifikasi foto bukti antar kurir.<br>**Menu, Pelanggan, & Laporan:** CRUD menu satuan (satuan & stok) dan paket katering (komponen isi, diskon, `minimalPorsi`), daftar pelanggan dengan monogram avatar, aktivasi akun, reset kata sandi via modal, laporan penjualan dengan filter periode/metode, ekspor CSV (UTF-8 BOM), cetak laporan, modal **Akun Saya**, dan notifikasi in-app. |
| **Kurir** | **Tugas Lapangan Mobile-First:** KPI tugas aktif/menunggu cek/riwayat, kartu tugas dengan pintasan WhatsApp pelanggan dan Google Maps, pembaruan estimasi jam tiba, unggah foto bukti serah terima (kompresi `<canvas>` + catatan penerima + banner minta ulang jika ditolak admin), lightbox pratinjau, modal **Akun Saya**, dan notifikasi in-app. |

## Peta 16 Halaman & Struktur Folder

Seluruh antarmuka terdiri atas tepat 16 berkas HTML di dalam `hanania/`:

| Kelompok | Halaman |
|---|---|
| **Publik & Autentikasi (3)** | `index.html`, `login.html`, `daftar.html` |
| **Pelanggan (4)** | `keranjang.html`, `checkout.html`, `bayar.html`, `pesanan.html` |
| **Kurir (1)** | `kurir.html` |
| **Admin (8)** | `admin-dashboard.html`, `admin-pesanan.html`, `admin-bayar.html`, `admin-produksi.html`, `admin-kirim.html`, `admin-menu.html`, `admin-pelanggan.html`, `admin-laporan.html` |

```text
HananiaFood_Website/
├── docs/
│   ├── API_CONTRACT.md         # Kontrak REST API frontend ↔ backend (Laravel & Java)
│   └── DATABASE_SCHEMA.sql     # Skema database MySQL dan data awal demo
├── hanania/
│   ├── *.html                  # 16 halaman antarmuka (akar publikasi GitHub Pages)
│   ├── css/                    # 7 berkas CSS modular + tailwind.css hasil build
│   ├── img/
│   │   ├── brand/              # Logo, favicon, maskot, ikon fitur, dan stiker empty state
│   │   └── menu/               # Foto menu katering yang sudah dioptimasi
│   └── js/                     # data.js (inti & komponen), api.js (adapter), + 16 skrip halaman
├── src/
│   └── tailwind.css            # Sumber konfigurasi utilitas & komponen Tailwind
├── .github/workflows/
│   └── deploy.yml              # Deploy otomatis folder hanania/ ke GitHub Pages
├── package.json                # Script build CSS Tailwind v3.4.17
├── tailwind.config.js          # Konfigurasi tema warna & konten Tailwind
└── README.md
```

## Tech Stack & Standar Teknis

- **Markup & Styling:** HTML5 semantik, CSS modular (7 berkas: `base.css`, `layout.css`, `beranda.css`, `auth.css`, `keranjang.css`, `admin.css`, `responsive.css`), serta **Tailwind CSS 3.4.17** yang di-build secara lokal ke `hanania/css/tailwind.css`.
- **Logika & Visualisasi Lokal:** Vanilla JavaScript modular (18 berkas) tanpa ketergantungan CDN eksternal non-font. Grafik dashboard, kode QRIS, ikon antarmuka, ekspor CSV, dan cetak nota/laporan semuanya dibuat secara lokal sehingga aman dijalankan offline.
- **Responsivitas & Aksesibilitas:** Mendukung tampilan Desktop (`1280px+`) hingga Mobile (`360px–430px`) termasuk penanganan drawer/sticky header di Safari iOS, dukungan `prefers-reduced-motion`, dan seluruh konfirmasi maupun input alasan memakai modal kustom (tanpa `alert()`, `confirm()`, atau `prompt()` bawaan browser).

## Cara Menjalankan Lokal & Preview HP

Pastikan Node.js dan Python 3 sudah terpasang untuk build CSS dan menjalankan server statis lokal.

1. **Pasang dependensi & bangun ulang CSS Tailwind** (di root `HananiaFood_Website/`):
   ```bash
   npm install
   npm run css
   ```
   *(Gunakan `npm run css:pantau` bila sedang mengedit `src/tailwind.css` secara aktif.)*

2. **Jalankan server lokal** dari folder `hanania/`:
   ```bash
   cd hanania
   python3 -m http.server 8000
   ```
   Buka `http://localhost:8000` di browser.

3. **Preview dari HP di Wi-Fi yang sama:**
   ```bash
   cd hanania
   python3 -m http.server 8000 --bind 0.0.0.0
   ```
   Lalu buka `http://<IP-lokal-komputer>:8000` (misal `http://192.168.1.37:8000`) dari browser HP.

## Akun Demo Siap Uji

Halaman `login.html` memakai **username** dan kata sandi sesuai data seed di [`hanania/js/data.js`](hanania/js/data.js) (tersedia juga tombol isi cepat di form login):

| Username | Kata Sandi | Peran | Nama Akun |
|---|---|---|---|
| `admin` | `123` | Admin | Admin Hanania (`ADM-001`) |
| `budi` | `123` | Pelanggan | Budi Santoso |
| `kurir` | `123` | Kurir | Rudi Kurir (Motor) |

> Pelanggan baru yang mendaftar lewat `daftar.html` otomatis berstatus nonaktif (`aktif: false`) dan perlu diaktifkan lebih dulu melalui akun `admin` di halaman Kelola Pelanggan (`admin-pelanggan.html`).

## Dokumentasi Teknis Backend

- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — Spesifikasi endpoint REST API `/api/...`, peran yang diizinkan, format request/response JSON, aturan validasi bisnis, dan kode error HTTP.
- [`docs/DATABASE_SCHEMA.sql`](docs/DATABASE_SCHEMA.sql) — Skema MySQL lengkap (relasi, foreign key, enum status, indeks, dan data awal demo) yang diselaraskan untuk implementasi backend Laravel dan Java.

## Pembagian Tim & Kontribusi

| Nama Anggota | Tanggung Jawab Modul |
|---|---|
| **Ilham Fadilah** | Frontend Lead, Arsitektur UI/UX, Integrasi Lintas Halaman, & Dokumentasi (serta modul Beranda/Katalog, Keranjang, & Kelola Menu) |
| **Walgi Renden** | Autentikasi, Registrasi, Profil Akun, & Kelola Pelanggan |
| **Muhammad Rifky Setiawan** | Checkout, Pesanan Saya, Dashboard Admin, & Kelola Semua Pesanan |
| **Faroq Dzaky** | Pembayaran Pelanggan, Verifikasi Pembayaran Admin, & Sistem Notifikasi |
| **Satria Ari Permana** | Admin Produksi, Admin Pengiriman, Halaman Kurir Mobile-First, & Admin Laporan |
