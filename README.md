<div align="center">

<img src="hanania/img/brand/hanania-logo.png" alt="Logo Hanania Food" width="260">

### Pesan katering untuk rapat, arisan, dan hajatan, lalu pantau sampai tiba

[![Buka Website](https://img.shields.io/badge/Buka_Website-486C2F?style=for-the-badge)](https://rifkysetiawan21.github.io/HananiaFood_Website/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat-square&logo=github&logoColor=white)

<img src="docs/beranda.jpg" alt="Halaman beranda Hanania Food" width="100%">

</div>

## Tentang proyek

**Hanania Food** adalah website pemesanan katering yang dibuat untuk tugas mata kuliah **Pemrograman Berorientasi Objek (Kelompok 4)**. Pelanggan dapat memesan secara online, sementara admin dan kurir mengelola pesanan dari pembayaran sampai pengantaran.

## Fitur

| Peran | Yang bisa dilakukan |
|---|---|
| **Pelanggan** | Daftar dan masuk, pilih menu atau paket, keranjang, checkout, unggah bukti bayar, pantau status pesanan |
| **Admin** | Dashboard, verifikasi pembayaran, atur produksi dan pengiriman, kelola menu dan pelanggan, laporan penjualan |
| **Kurir** | Lihat tugas antar dan unggah bukti pengantaran |

## Tampilan

| Dashboard admin | Kelola menu |
|:---:|:---:|
| <img src="docs/dashboard.jpg" alt="Dashboard admin"> | <img src="docs/kelola-menu.jpg" alt="Kelola menu"> |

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

## Catatan

Versi ini masih berupa **frontend**: data disimpan di `localStorage` browser dan belum ada backend, sehingga hanya ditujukan untuk demo. Jangan memakai data atau kata sandi asli. Website diperbarui otomatis setiap ada perubahan di branch `main`.

## Tim Kelompok 4

| Nama | Penanggung jawab fitur |
|---|---|
| Walgi Renden | F-01 sampai F-02 |
| Ilham Fadilah | F-03 sampai F-05 |
| Muhammad Rifky Setiawan | F-06 sampai F-08 |
| Faroq Dzaky | F-09 sampai F-11 |
| Satria Ari Permana | F-12 sampai F-14 |
