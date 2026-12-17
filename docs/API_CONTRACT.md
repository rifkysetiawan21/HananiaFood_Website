# Kontrak REST API Hanania Food

Dokumen ini menjadi acuan bersama antara **Frontend** (`hanania/js/api.js`), **Backend Laravel** (Pemweb), dan **Backend Java/Spring Boot** (PBO). Kedua backend wajib mengembalikan struktur URL, payload, dan status HTTP yang identik.

## 1. Konvensi Umum

- **Base URL**: `/api` (same-origin agar tidak kena masalah CORS).
- **Autentikasi**: Session cookie (`HttpOnly`, `SameSite=Lax`). Semua endpoint selain `/auth/login`, `/auth/register`, dan `GET /menu` wajib mengecek sesi dan role.
- **Format Body**: `application/json`, kecuali unggah bukti bayar, bukti antar, dan foto menu yang memakai `multipart/form-data`.
- **Format Respons Sukses**:
  ```json
  { "ok": true, "message": "Berhasil", "data": {} }
  ```
- **Format Respons Gagal**:
  ```json
  { "ok": false, "message": "Ringkasan error", "errors": { "field": ["Pesan detail"] } }
  ```
- **Kode Status HTTP**: `200` OK, `201` Created, `400` Bad Request, `401` Belum Login, `403` Role Tidak Diizinkan / Akun Nonaktif, `404` Tidak Ditemukan, `409` Konflik Data / Status, `422` Validasi Gagal.

## 2. Aturan Bisnis Inti (Wajib Divalidasi di Backend)

1. **Akun**: Kata sandi wajib di-hash (BCrypt). Pelanggan baru hasil `/auth/register` dibuat dengan `aktif = false` dan belum bisa login sebelum diaktifkan admin.
2. **Jadwal Acara**: `tglButuh` minimal **H-1** dari tanggal server dan tidak boleh jatuh pada hari Minggu (`day = 0`). `jamButuh` wajib di antara `08:00` sampai `17:00`.
3. **Paket & Stok**: Menu kategori `Paket` menghitung harga dari total komponen dikurangi diskon, dan wajib memenuhi `minimalPorsi` saat checkout. Menu satuan wajib memiliki `stok` cukup.
4. **Unggah Berkas**: Hanya menerima `.jpg`, `.jpeg`, `.png`, atau `.pdf` (khusus foto menu hanya gambar), ukuran maksimal 2 MB.
5. **Alur Status Pesanan**:
   - `Menunggu Pembayaran` → `Menunggu Verifikasi` (unggah bukti)
   - `Menunggu Verifikasi` → `Diterima` atau kembali ke `Menunggu Pembayaran` (ditolak dengan catatan)
   - `Diterima` → `Diproses` → `Siap Dikirim` (Antar) / `Siap Diambil` (Ambil)
   - `Siap Dikirim` → `Dikirim` → `Terkirim` → `Selesai`
   - `Siap Diambil` → `Selesai`
   - Pembatalan (`Dibatalkan`): pelanggan hanya boleh membatalkan saat status `Menunggu Pembayaran` atau `Menunggu Verifikasi`; admin boleh membatalkan sebelum `Selesai`.

---

## 3. Daftar Endpoint

### A. Autentikasi & Akun (`/api/auth`)

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/login` | Publik | Login dengan `{ username, password }` |
| `POST` | `/api/auth/register` | Publik | Daftar pelanggan `{ nama, username, password, noTelp, alamat, setujuDataPribadi }` |
| `POST` | `/api/auth/logout` | Semua | Hapus sesi aktif |
| `GET` | `/api/auth/me` | Semua | Ambil profil user yang sedang login |
| `PUT` | `/api/auth/profile` | Semua | Perbarui profil akun `{ nama, noTelp, alamat? }` (`alamat` khusus pelanggan) |
| `PUT` | `/api/auth/password` | Semua | Ubah kata sandi `{ passwordLama, passwordBaru }` |

Contoh response `GET /api/auth/me`:
```json
{
  "ok": true,
  "message": "OK",
  "data": {
    "user": {
      "username": "budi",
      "nama": "Budi Santoso",
      "role": "pelanggan",
      "noTelp": "081298765432",
      "alamat": "Jl. Ahmad Yani 10, Surabaya",
      "aktif": true
    }
  }
}
```

Contoh request & response `PUT /api/auth/profile`:
```json
// Request (alamat wajib untuk role pelanggan, diabaikan untuk admin/kurir)
{
  "nama": "Budi Santoso",
  "noTelp": "081298765432",
  "alamat": "Jl. Ahmad Yani 10, Surabaya"
}

// Response 200 OK
{
  "ok": true,
  "message": "Profil diperbarui",
  "data": {
    "user": {
      "username": "budi",
      "nama": "Budi Santoso",
      "role": "pelanggan",
      "noTelp": "081298765432",
      "alamat": "Jl. Ahmad Yani 10, Surabaya",
      "aktif": true
    }
  }
}
```

### B. Katalog & Kelola Menu (`/api/menu` & `/api/admin/menu`)

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `GET` | `/api/menu` | Publik | List menu. Query opsional: `?q=...&kategori=...&tersedia=true` |
| `GET` | `/api/kategori` | Publik | Daftar kategori menu |
| `POST` | `/api/admin/menu` | Admin | Tambah menu satuan/paket (JSON atau `multipart/form-data` dengan field `foto`) |
| `PUT` | `/api/admin/menu/{id}` | Admin | Ubah data menu, harga, stok, atau status `tersedia` |
| `DELETE` | `/api/admin/menu/{id}` | Admin | Hapus menu (tolak `409` jika masih dipakai di paket aktif) |

### C. Keranjang (`/api/keranjang`)

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `GET` | `/api/keranjang` | Pelanggan | Ambil isi keranjang + total sementara |
| `PUT` | `/api/keranjang/items` | Pelanggan | Set jumlah item `{ menuId, jumlah }` (`jumlah <= 0` berarti hapus) |

Contoh response `GET /api/keranjang`:
```json
{
  "ok": true,
  "message": "OK",
  "data": {
    "items": [
      { "menuId": 1, "nama": "Nasi Box Ayam Bakar", "jumlah": 10, "harga": 25000, "subtotal": 250000, "tersedia": true }
    ],
    "total": 250000
  }
}
```

### D. Pesanan & Pembayaran (`/api/pesanan`)

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `GET` | `/api/pesanan` | Semua | List pesanan sesuai role (query `?status=...&q=...`) |
| `GET` | `/api/pesanan/{id}` | Pelanggan/Admin/Kurir | Detail satu pesanan beserta histori pembayaran, produksi, pengiriman |
| `POST` | `/api/pesanan/checkout` | Pelanggan | Buat pesanan `{ serah, tglButuh, jamButuh, noTelp, alamat, metode, catatanPesanan }` dan kurangi stok menu satuan |
| `POST` | `/api/pesanan/{id}/batal` | Pelanggan/Admin | Batalkan pesanan `{ alasan }` dan kembalikan stok menu satuan |
| `POST` | `/api/pesanan/{id}/selesai` | Pelanggan/Admin | Konfirmasi pesanan selesai (pelanggan saat `Terkirim`, admin saat `Terkirim` / `Siap Diambil`) |
| `POST` | `/api/pesanan/{id}/pembayaran/bukti` | Pelanggan | Unggah bukti bayar (`multipart/form-data`, field `bukti`, `namaPengirim?`, `catatanPengirim?`, `metode?`) → memicu notifikasi ke admin |
| `PATCH` | `/api/pesanan/{id}/pembayaran/metode` | Pelanggan | Ubah metode pembayaran `{ metode }` (`Transfer BCA` / `QRIS`) saat status `Menunggu Pembayaran` |
| `POST` | `/api/admin/pesanan/{id}/pembayaran/verifikasi` | Admin | Verifikasi `{ diterima: boolean, catatan: string }` (jika ditolak menyimpan `alasanTolakBayar`, memicu notifikasi ke pelanggan) |

### E. Produksi, Pengiriman, & Kurir

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `POST` | `/api/admin/pesanan/{id}/produksi/mulai` | Admin | Mulai produksi `{ jadwal, jamMulai?, estimasiSelesai?, catatan? }` → status `Diproses` + notifikasi pelanggan |
| `POST` | `/api/admin/pesanan/{id}/produksi/selesai` | Admin | Selesai masak `{ catatan? }` → status `Siap Dikirim` (`Antar`) atau `Siap Diambil` (`Ambil`) + notifikasi pelanggan |
| `PUT` | `/api/admin/pesanan/{id}/produksi` | Admin | Simpan `{ jadwal, status, catatan }` (`Belum dijadwalkan`..`Selesai dikemas`) |
| `GET` | `/api/admin/kurir` | Admin | Daftar kurir aktif |
| `PUT` | `/api/admin/pesanan/{id}/pengiriman` | Admin | Tetapkan kurir `{ kurirUsername, jadwal, estimasiTiba, catatanKirim? }` → status `Dikirim` + notifikasi kurir & pelanggan |
| `POST` | `/api/admin/pesanan/{id}/pengiriman/selesai-ambil` | Admin | Tandai pesanan `Siap Diambil` menjadi `Selesai` |
| `POST` | `/api/admin/pesanan/{id}/pengiriman/verifikasi` | Admin | Verifikasi bukti antar `{ diterima: boolean, catatan: string }` (`Terkirim` bila diterima; hapus bukti + `alasanTolakBuktiKirim` bila ditolak) |
| `PATCH` | `/api/kurir/pesanan/{id}/mulai` | Kurir | Ubah `Siap Dikirim` → `Dikirim` `{ estimasiTiba }` |
| `PATCH` | `/api/kurir/pesanan/{id}/estimasi` | Kurir/Admin | Perbarui `estimasiTiba` + notifikasi pelanggan |
| `POST` | `/api/kurir/pesanan/{id}/bukti-antar` | Kurir | Unggah bukti serah terima (`multipart/form-data`, field `buktiAntar`, `catatanSerahTerima?`) → notifikasi admin untuk verifikasi |
| `PATCH` | `/api/kurir/ketersediaan` | Kurir | Ubah status ketersediaan kurir `{ tersedia: boolean }` |

### F. Pelanggan, Dashboard, Laporan, & Notifikasi

| Method | Endpoint | Role | Deskripsi |
|---|---|---|---|
| `GET` | `/api/admin/pelanggan` | Admin | Daftar semua pelanggan |
| `PATCH` | `/api/admin/pelanggan/{username}/status` | Admin | Aktifkan/nonaktifkan `{ aktif: boolean }` |
| `POST` | `/api/admin/pelanggan/{username}/reset-password` | Admin | Reset kata sandi `{ passwordBaru }` |
| `GET` | `/api/admin/dashboard` | Admin | Ringkasan KPI, antrean prioritas, tren pendapatan (`?hari=7\|14\|30`), menu terlaris, proporsi status, dan pesanan terbaru |
| `GET` | `/api/admin/laporan/penjualan` | Admin | Rekap pesanan `Selesai` (`?dari=YYYY-MM-DD&sampai=YYYY-MM-DD`) |
| `GET` | `/api/admin/laporan/ringkasan` | Admin | Ringkasan KPI, rekap per metode, rekap per menu, & rincian transaksi (`?dari=...&sampai=...&status=terverifikasi\|selesai\|semua&metode=...`) |
| `GET` | `/api/notifikasi` | Semua | Daftar notifikasi in-app untuk pengguna aktif (termasuk `role:<peran>`) |
| `PATCH` | `/api/notifikasi/{id}/baca` | Semua | Tandai satu notifikasi sudah dibaca |
| `PATCH` | `/api/notifikasi/baca-semua` | Semua | Tandai seluruh notifikasi pengguna aktif sudah dibaca |

Contoh response `GET /api/notifikasi`:
```json
{
  "ok": true,
  "message": "OK",
  "data": [
    {
      "id": 1,
      "tujuan": "budi",
      "judul": "Pembayaran diverifikasi",
      "pesan": "Pembayaran INV-0001 sebesar Rp250.000 diterima dan segera diproses dapur.",
      "tautan": "pesanan.html",
      "kategori": "sukses",
      "dibaca": false,
      "tanggal": "2026-12-16T13:10:00.000Z"
    }
  ]
}
```

Contoh response `GET /api/admin/dashboard?hari=7`:
```json
{
  "ok": true,
  "message": "OK",
  "data": {
    "kpi": {
      "totalPesanan": 12,
      "menungguTindakan": 4,
      "pendapatanTerverifikasi": 2450000,
      "pendapatanSelesai": 1800000,
      "pelangganAktif": 8,
      "pelangganMenunggu": 1
    },
    "antrean": { "verifikasiBayar": 1, "produksi": 2, "pengiriman": 1, "aktivasiPelanggan": 1 },
    "trenPendapatan": [{ "tanggal": "2026-12-16", "label": "16 Des", "total": 625000, "jumlahPesanan": 2 }],
    "menuTerlaris": [{ "nama": "Nasi Box Ayam Bakar", "satuan": "box", "terjual": 60, "pendapatan": 1500000, "persen": 48 }],
    "distribusiStatus": [{ "kunci": "selesai", "label": "Selesai", "warna": "#486C2F", "jumlah": 6, "persen": 50 }],
    "pesananTerbaru": []
  }
}
```

Contoh response `GET /api/admin/laporan/ringkasan`:
```json
{
  "ok": true,
  "message": "OK",
  "data": {
    "kpi": { "totalPendapatan": 1250000, "jumlahPesanan": 5, "totalPorsi": 52, "rataRata": 250000 },
    "rekapMetode": [
      { "metode": "Transfer BCA", "jumlahTransaksi": 3, "total": 850000, "persen": 68 },
      { "metode": "QRIS", "jumlahTransaksi": 2, "total": 400000, "persen": 32 }
    ],
    "rekapMenu": [
      { "nama": "Nasi Box Ayam Bakar", "satuan": "box", "terjual": 30, "pendapatan": 750000, "persen": 60 }
    ],
    "transaksi": []
  }
}
```
