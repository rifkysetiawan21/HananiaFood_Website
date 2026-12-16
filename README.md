<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="hanania/img/brand/hanania-logo-terang.png">
  <img src="hanania/img/brand/hanania-logo.png" alt="Logo Hanania Food" width="260">
</picture>

### Pesan katering untuk rapat, arisan, dan hajatan, lalu pantau sampai tiba

[![Buka Website](https://img.shields.io/badge/Buka_Website-486C2F?style=for-the-badge)](https://rifkysetiawan21.github.io/HananiaFood_Website/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white)

</div>

## Daftar isi

- [Tentang proyek](#tentang-proyek)
- [Fitur](#fitur)
- [Alur pesanan](#alur-pesanan)
- [Perancangan OOP](#perancangan-oop)
- [Teknologi](#teknologi)
- [Menjalankan di komputer](#menjalankan-di-komputer)
- [Struktur folder](#struktur-folder)
- [Alur kerja Git](#alur-kerja-git)
- [Status dan keterbatasan](#status-dan-keterbatasan)
- [Tim](#tim)

## Tentang proyek

**Hanania Food** membantu usaha katering mengelola pesanan secara terstruktur, dari katalog menu, keranjang, checkout, pembayaran manual, verifikasi, produksi, dan pengiriman sampai laporan penjualan. Pencatatan yang sebelumnya manual dirancang menjadi objek yang saling berkolaborasi untuk menekan salah catat dan salah komunikasi.

Proyek ini adalah tugas mata kuliah **Pemrograman Berorientasi Objek**, Kelompok 4, Program Studi Teknologi Informasi, Universitas Telkom Surabaya (2026).

| Peran | Tanggung jawab |
|---|---|
| **Pelanggan** | Memesan, membayar, dan memantau pesanan |
| **Admin** | Mengelola akun dan menu, verifikasi pembayaran, produksi, pengiriman, laporan |
| **Kurir** | Mengantar pesanan dan mengunggah bukti pengantaran |

## Fitur

| ID | Fitur | Ringkasan | PIC |
|:---:|---|---|---|
| F-01 | Registrasi dan login | Pendaftaran pelanggan, aktivasi akun oleh admin | Walgi |
| F-02 | Sesi dan lupa kata sandi | Sesi per peran, bantuan reset lewat WhatsApp | Walgi |
| F-03 | Katalog menu dan paket | Harga, deskripsi, pencarian, filter kategori | Ilham |
| F-04 | Keranjang belanja | Tambah, ubah jumlah, hapus, total sementara | Ilham |
| F-05 | Kelola menu | Tambah, ubah, hapus, foto, status ketersediaan | Ilham |
| F-06 | Pemesanan dan checkout | Alamat, metode bayar, nomor invoice | Rifky |
| F-07 | Riwayat dan status | Pantau pesanan, pembayaran, dan pengiriman | Rifky |
| F-08 | Dashboard dan kelola pesanan | Ringkasan penjualan, produk terlaris, daftar pesanan | Rifky |
| F-09 | Pembayaran manual | Transfer bank atau QRIS dengan unggah bukti | Faroq |
| F-10 | Verifikasi pembayaran | Admin menerima atau menolak bukti | Faroq |
| F-11 | Bantuan WhatsApp | Tautan menghubungi admin | Faroq |
| F-12 | Produksi dan pengemasan | Jadwal dan status produksi | Satria |
| F-13 | Pengiriman dan pelacakan | Penugasan kurir, estimasi tiba, bukti antar | Satria |
| F-14 | Laporan penjualan | Filter tanggal, total, cetak | Satria |

## Alur pesanan

```mermaid
flowchart LR
  A[Menunggu Pembayaran] --> B[Menunggu Verifikasi]
  B -->|diterima| C[Diterima]
  B -->|ditolak| A
  C --> D[Diproses]
  D --> E[Siap Dikirim]
  D --> F[Siap Diambil]
  E --> G[Dikirim]
  G --> H[Terkirim]
  H -->|bukti diterima| I[Selesai]
  H -->|bukti ditolak| G
  F -->|sudah diambil| I
```

## Perancangan OOP

Rancangan memakai **23 kelas**. Diagram di bawah menampilkan kelas dan relasi utamanya.

```mermaid
classDiagram
  direction LR
  class Pengguna { <<abstract>> }
  class Menu { <<abstract>> }
  class Pembayaran { <<abstract>> }
  class Notifikasi { <<interface>> }
  Pengguna <|-- Pelanggan
  Pengguna <|-- Admin
  Pengguna <|-- Kurir
  Menu <|-- MenuSatuan
  Menu <|-- PaketCatering
  Menu --> KategoriMenu
  PaketCatering o-- MenuSatuan
  Pelanggan --> Keranjang
  Keranjang *-- DetailKeranjang
  Pelanggan --> Pesanan
  Pesanan *-- DetailPesanan
  Pesanan --> Pembayaran
  Pembayaran <|-- TransferBank
  Pembayaran <|-- QRIS
  Pesanan --> Produksi
  Pesanan --> Pengiriman
  Pengiriman --> Kurir
  LaporanPenjualan o-- Pesanan
  Notifikasi <|.. NotifikasiInApp
  Notifikasi <|.. NotifikasiWhatsApp
  NotifikasiService o-- Notifikasi
  SessionManager --> Pengguna
```

| Konsep | Penerapan dalam rancangan |
|---|---|
| Inheritance | `Pengguna`, `Menu`, dan `Pembayaran` beserta turunannya |
| Abstract class | `Pengguna`, `Menu`, `Pembayaran` |
| Interface | `Notifikasi` |
| Polymorphism | `hitungHarga()`, `getMenuDashboard()`, `kirim()` |
| Encapsulation | Atribut `private` atau `protected` dengan getter dan setter |
| Komposisi dan agregasi | Detail pesanan dan keranjang, isi paket, laporan |
| Singleton dan factory | `SessionManager`, `Pesanan.checkout()`, `Pembayaran.buat()` |

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Struktur dan logika | HTML5, JavaScript tanpa framework |
| Tampilan | Tailwind CSS 3.4 dan CSS |
| Penyimpanan | `localStorage` |
| Hosting | GitHub Pages lewat GitHub Actions |

## Menjalankan di komputer

```bash
git clone https://github.com/rifkysetiawan21/HananiaFood_Website.git
cd HananiaFood_Website/hanania
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

| Akun demo | Kata sandi | Peran |
|---|---|---|
| `admin` | `123` | Admin |
| `budi` | `123` | Pelanggan |
| `kurir` | `123` | Kurir |

### Mengubah tampilan

Sumber Tailwind ada di `src/tailwind.css`. Setelah mengubahnya, bangun ulang (butuh Node.js):

```bash
npm install
npm run css
```

## Struktur folder

```text
.
├── hanania/            # website yang dipublikasikan
│   ├── css/            # gaya (tailwind.css adalah hasil build)
│   ├── js/             # logika tiap halaman, data.js sebagai inti
│   └── img/            # logo dan foto menu
├── src/tailwind.css    # sumber Tailwind
├── tailwind.config.js
└── .github/workflows/  # deploy otomatis ke GitHub Pages
```

## Alur kerja Git

| Branch | Kegunaan |
|---|---|
| `main` | Versi yang dipublikasikan, setiap push memicu deploy |
| `frontend` | Integrasi pekerjaan antarmuka |
| `feat/*`, `fix/*`, `docs/*` | Satu branch untuk satu perubahan |

Setiap perubahan digabung ke `frontend`, lalu diajukan ke `main` lewat pull request. Commit ditulis dalam bahasa Indonesia dengan judul singkat dan deskripsi.

## Status dan keterbatasan

Versi saat ini adalah **prototipe frontend** untuk demo. Class diagram di atas merupakan rancangan, sedangkan kode web belum menerapkannya sebagai kelas.

- Belum ada backend. Data hanya tersimpan di browser masing-masing.
- Kata sandi belum di-hash, jadi jangan memakai data asli.
- Bukti bayar dan bukti antar hanya disimpan sebagai nama berkas.
- Rekening, nomor WhatsApp, alamat, dan jam layanan masih contoh.
- Status `Terkirim` dan jalur `Siap Diambil` sudah ada di web, belum ada di proposal.

## Tim

| Nama | Fitur | Fokus |
|---|---|---|
| Walgi Renden | F-01, F-02 | Akun, autentikasi, sesi |
| Ilham Fadilah | F-03 sampai F-05 | Menu dan keranjang |
| Muhammad Rifky Setiawan | F-06 sampai F-08 | Pesanan dan dashboard |
| Faroq Dzaky | F-09 sampai F-11 | Pembayaran dan notifikasi |
| Satria Ari Permana | F-12 sampai F-14 | Produksi, pengiriman, laporan |

<div align="center">
<sub>Dibuat oleh Kelompok 4 untuk mata kuliah Pemrograman Berorientasi Objek</sub>
</div>
