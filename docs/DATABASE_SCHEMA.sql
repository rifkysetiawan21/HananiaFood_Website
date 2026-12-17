-- Skema Database MySQL untuk Hanania Food (dipakai bersama oleh backend Laravel & Java PBO)
-- Menampung seluruh 23 kelas di Proposal & Class Diagram sekaligus fitur operasional di frontend.

CREATE DATABASE IF NOT EXISTS hanania_food
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hanania_food;

-- 1. PENGGUNA & ROLE (Pengguna, Pelanggan, Admin, Kurir)
-- Catatan OOP: SessionManager dikelola via sesi server/cookie HTTP; Notifikasi (interface) &
-- NotifikasiWhatsApp / NotifikasiService adalah service layer aplikasi.

CREATE TABLE pengguna (
  id_pengguna INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  no_telp VARCHAR(20) NOT NULL DEFAULT '',
  role ENUM('admin', 'pelanggan', 'kurir') NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diubah_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pengguna_username (username),
  KEY idx_pengguna_role_aktif (role, aktif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pelanggan (
  id_pengguna INT UNSIGNED PRIMARY KEY,
  alamat TEXT NULL,
  setuju_data_pribadi TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_pelanggan_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin (
  id_pengguna INT UNSIGNED PRIMARY KEY,
  kode_admin VARCHAR(30) NOT NULL,
  UNIQUE KEY uq_admin_kode (kode_admin),
  CONSTRAINT fk_admin_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE kurir (
  id_pengguna INT UNSIGNED PRIMARY KEY,
  kendaraan VARCHAR(60) NOT NULL DEFAULT 'Motor',
  tersedia TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_kurir_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. KATALOG MENU (KategoriMenu, Menu, MenuSatuan, PaketCatering)

CREATE TABLE kategori_menu (
  id_kategori INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama_kategori VARCHAR(50) NOT NULL,
  UNIQUE KEY uq_kategori_nama (nama_kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE menu (
  id_menu INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_kategori INT UNSIGNED NOT NULL,
  jenis_menu ENUM('satuan', 'paket') NOT NULL DEFAULT 'satuan',
  nama VARCHAR(100) NOT NULL,
  deskripsi VARCHAR(255) NOT NULL DEFAULT '',
  harga_dasar DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  foto_path VARCHAR(255) NULL,
  tersedia TINYINT(1) NOT NULL DEFAULT 1,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diubah_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_menu_nama (nama),
  KEY idx_menu_kategori_tersedia (id_kategori, tersedia),
  CONSTRAINT fk_menu_kategori FOREIGN KEY (id_kategori) REFERENCES kategori_menu(id_kategori) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE menu_satuan (
  id_menu INT UNSIGNED PRIMARY KEY,
  satuan VARCHAR(30) NOT NULL DEFAULT 'box',
  stok INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_menu_satuan_menu FOREIGN KEY (id_menu) REFERENCES menu(id_menu) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE paket_catering (
  id_menu INT UNSIGNED PRIMARY KEY,
  diskon_persen DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  minimal_porsi INT NOT NULL DEFAULT 1,
  CONSTRAINT fk_paket_menu FOREIGN KEY (id_menu) REFERENCES menu(id_menu) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE paket_catering_item (
  id_paket INT UNSIGNED NOT NULL,
  id_menu_satuan INT UNSIGNED NOT NULL,
  jumlah_komponen INT NOT NULL DEFAULT 1,
  PRIMARY KEY (id_paket, id_menu_satuan),
  CONSTRAINT fk_pci_paket FOREIGN KEY (id_paket) REFERENCES paket_catering(id_menu) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pci_satuan FOREIGN KEY (id_menu_satuan) REFERENCES menu_satuan(id_menu) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. KERANJANG BELANJA (Keranjang, DetailKeranjang)

CREATE TABLE keranjang (
  id_keranjang INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pelanggan INT UNSIGNED NOT NULL,
  diubah_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_keranjang_pelanggan (id_pelanggan),
  CONSTRAINT fk_keranjang_pelanggan FOREIGN KEY (id_pelanggan) REFERENCES pelanggan(id_pengguna) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE detail_keranjang (
  id_detail_keranjang INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_keranjang INT UNSIGNED NOT NULL,
  id_menu INT UNSIGNED NOT NULL,
  jumlah INT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_keranjang_menu (id_keranjang, id_menu),
  CONSTRAINT fk_dk_keranjang FOREIGN KEY (id_keranjang) REFERENCES keranjang(id_keranjang) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_dk_menu FOREIGN KEY (id_menu) REFERENCES menu(id_menu) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. PESANAN & CHECKOUT (Pesanan, DetailPesanan)

CREATE TABLE pesanan (
  id_pesanan INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  no_invoice VARCHAR(30) NOT NULL,
  id_pelanggan INT UNSIGNED NOT NULL,
  cara_serah ENUM('Antar', 'Ambil') NOT NULL DEFAULT 'Antar',
  no_telp_penerima VARCHAR(20) NOT NULL DEFAULT '',
  alamat_kirim TEXT NULL,
  tgl_butuh DATE NOT NULL,
  jam_butuh TIME NOT NULL,
  catatan_pesanan VARCHAR(255) NULL,
  tanggal_pesan DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_harga DECIMAL(14, 2) NOT NULL,
  stok_dikurangi TINYINT(1) NOT NULL DEFAULT 1,
  stok_dikembalikan TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM(
    'Menunggu Pembayaran',
    'Menunggu Verifikasi',
    'Diterima',
    'Diproses',
    'Siap Dikirim',
    'Siap Diambil',
    'Dikirim',
    'Terkirim',
    'Selesai',
    'Dibatalkan'
  ) NOT NULL DEFAULT 'Menunggu Pembayaran',
  catatan_batal VARCHAR(255) NULL,
  tgl_batal DATETIME NULL,
  dibatalkan_oleh ENUM('pelanggan', 'admin') NULL,
  tgl_selesai DATETIME NULL,
  dikonfirmasi_oleh ENUM('pelanggan', 'admin') NULL,
  dilihat_pelanggan TINYINT(1) NOT NULL DEFAULT 0,
  dilihat_admin TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_pesanan_invoice (no_invoice),
  KEY idx_pesanan_pelanggan_tgl (id_pelanggan, tanggal_pesan),
  KEY idx_pesanan_status_tgl (status, tgl_selesai),
  CONSTRAINT fk_pesanan_pelanggan FOREIGN KEY (id_pelanggan) REFERENCES pelanggan(id_pengguna) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE detail_pesanan (
  id_detail_pesanan INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT UNSIGNED NOT NULL,
  id_menu INT UNSIGNED NULL,
  nama_menu_snapshot VARCHAR(100) NOT NULL,
  kategori_snapshot VARCHAR(50) NULL,
  satuan_snapshot VARCHAR(30) NOT NULL DEFAULT 'porsi',
  jumlah INT NOT NULL,
  harga_satuan DECIMAL(12, 2) NOT NULL,
  KEY idx_dp_pesanan (id_pesanan),
  CONSTRAINT fk_dp_pesanan FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_dp_menu FOREIGN KEY (id_menu) REFERENCES menu(id_menu) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. PEMBAYARAN MANUAL (Pembayaran, TransferBank, QRIS)

CREATE TABLE pembayaran (
  id_pembayaran INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT UNSIGNED NOT NULL,
  metode ENUM('Transfer BCA', 'Transfer Bank', 'QRIS') NOT NULL DEFAULT 'Transfer BCA',
  nominal DECIMAL(14, 2) NOT NULL,
  bukti_path VARCHAR(255) NULL,
  nama_pengirim VARCHAR(100) NULL,
  catatan_pengirim VARCHAR(255) NULL,
  tgl_unggah_bukti DATETIME NULL,
  tanggal_bayar DATETIME NULL,
  status ENUM('Menunggu Pembayaran', 'Menunggu Verifikasi', 'Diterima', 'Ditolak') NOT NULL DEFAULT 'Menunggu Pembayaran',
  catatan_admin VARCHAR(255) NULL COMMENT 'Menyimpan alasanTolakBayar saat pembayaran ditolak',
  tgl_verifikasi DATETIME NULL,
  tgl_tolak DATETIME NULL,
  nama_bank VARCHAR(60) NULL,
  no_rekening VARCHAR(50) NULL,
  atas_nama VARCHAR(100) NULL,
  kode_qr VARCHAR(255) NULL,
  nama_merchant VARCHAR(100) NULL,
  id_admin_verifikator INT UNSIGNED NULL,
  KEY idx_pembayaran_pesanan (id_pesanan),
  KEY idx_pembayaran_status (status),
  CONSTRAINT fk_pembayaran_pesanan FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pembayaran_admin FOREIGN KEY (id_admin_verifikator) REFERENCES admin(id_pengguna) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. PRODUKSI & PENGIRIMAN (Produksi, Pengiriman)

CREATE TABLE produksi (
  id_produksi INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT UNSIGNED NOT NULL,
  jadwal_produksi DATE NULL,
  jam_mulai TIME NULL,
  estimasi_selesai TIME NULL,
  status_produksi ENUM('Belum dijadwalkan', 'Dijadwalkan', 'Sedang diproses', 'Selesai dikemas') NOT NULL DEFAULT 'Belum dijadwalkan',
  catatan_hasil VARCHAR(255) NULL,
  tgl_mulai DATETIME NULL,
  tgl_selesai DATETIME NULL,
  id_admin INT UNSIGNED NULL,
  UNIQUE KEY uq_produksi_pesanan (id_pesanan),
  CONSTRAINT fk_produksi_pesanan FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_produksi_admin FOREIGN KEY (id_admin) REFERENCES admin(id_pengguna) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pengiriman (
  id_pengiriman INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pesanan INT UNSIGNED NOT NULL,
  id_kurir INT UNSIGNED NULL,
  jadwal_kirim DATE NULL,
  estimasi_tiba TIME NULL,
  catatan_kirim VARCHAR(255) NULL,
  tanggal_terima DATETIME NULL,
  bukti_antar_path VARCHAR(255) NULL,
  catatan_serah_terima VARCHAR(255) NULL,
  tgl_unggah_bukti DATETIME NULL,
  tgl_verifikasi_antar DATETIME NULL,
  status_bukti_antar ENUM('', 'menunggu', 'terverifikasi', 'ditolak') NOT NULL DEFAULT '',
  alasan_tolak_bukti VARCHAR(255) NULL,
  catatan_antar VARCHAR(255) NULL,
  status_kirim ENUM('Menunggu Penugasan', 'Siap Dikirim', 'Dikirim', 'Terkirim', 'Selesai') NOT NULL DEFAULT 'Menunggu Penugasan',
  UNIQUE KEY uq_pengiriman_pesanan (id_pesanan),
  KEY idx_pengiriman_kurir_status (id_kurir, status_kirim),
  CONSTRAINT fk_pengiriman_pesanan FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pengiriman_kurir FOREIGN KEY (id_kurir) REFERENCES kurir(id_pengguna) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. NOTIFIKASI IN-APP & LOG LAPORAN (NotifikasiInApp, LaporanPenjualan)
-- Catatan: target role:admin pada mode mock di-fan-out per id_pengguna admin di backend.

CREATE TABLE notifikasi_in_app (
  id_notifikasi INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pengguna INT UNSIGNED NOT NULL,
  judul VARCHAR(120) NOT NULL DEFAULT 'Pembaruan',
  pesan VARCHAR(255) NOT NULL,
  tautan VARCHAR(120) NULL,
  kategori ENUM('info', 'pesanan', 'bayar', 'sukses', 'peringatan') NOT NULL DEFAULT 'info',
  dibaca TINYINT(1) NOT NULL DEFAULT 0,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notif_pengguna_dibaca (id_pengguna, dibaca),
  CONSTRAINT fk_notif_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE laporan_penjualan (
  id_laporan INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_admin INT UNSIGNED NOT NULL,
  periode ENUM('harian', 'mingguan', 'bulanan', 'kustom') NOT NULL,
  periode_mulai DATE NOT NULL,
  periode_selesai DATE NOT NULL,
  jumlah_pesanan INT NOT NULL DEFAULT 0,
  total_penjualan DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_laporan_admin FOREIGN KEY (id_admin) REFERENCES admin(id_pengguna) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- DATA AWAL DEMO (ganti password_hash dengan hash BCrypt asli saat migrasi backend)

INSERT INTO pengguna (id_pengguna, nama, username, password_hash, no_telp, role, aktif) VALUES
  (1, 'Admin Hanania', 'admin', '$2y$10$demo_ganti_dengan_bcrypt_hash', '081234567890', 'admin', 1),
  (2, 'Budi Santoso', 'budi', '$2y$10$demo_ganti_dengan_bcrypt_hash', '081298765432', 'pelanggan', 1),
  (3, 'Rudi Kurir', 'kurir', '$2y$10$demo_ganti_dengan_bcrypt_hash', '081345678901', 'kurir', 1);

INSERT INTO admin (id_pengguna, kode_admin) VALUES (1, 'ADM-001');
INSERT INTO pelanggan (id_pengguna, alamat, setuju_data_pribadi) VALUES (2, 'Jl. Ahmad Yani 10, Surabaya', 1);
INSERT INTO kurir (id_pengguna, kendaraan, tersedia) VALUES (3, 'Motor', 1);
INSERT INTO keranjang (id_keranjang, id_pelanggan) VALUES (1, 2);

INSERT INTO kategori_menu (id_kategori, nama_kategori) VALUES
  (1, 'Nasi Box'),
  (2, 'Snack'),
  (3, 'Minuman'),
  (4, 'Paket');

INSERT INTO menu (id_menu, id_kategori, jenis_menu, nama, deskripsi, harga_dasar, foto_path, tersedia) VALUES
  (1, 1, 'satuan', 'Nasi Box Ayam Bakar', 'Nasi, ayam bakar, lalapan, sambal.', 25000.00, 'nasi-box-ayam-bakar.jpg', 1),
  (2, 1, 'satuan', 'Nasi Kuning Komplit', 'Nasi kuning, telur, serundeng, perkedel.', 22000.00, 'nasi-kuning-komplit.jpg', 1),
  (3, 2, 'satuan', 'Risoles Ragout', 'Isi ragout ayam dan sayur.', 5000.00, 'risoles-ragout.jpg', 1),
  (4, 3, 'satuan', 'Es Teh Manis', 'Teh seduh dingin.', 4000.00, 'es-teh-manis.jpg', 1),
  (5, 4, 'paket', 'Paket Rapat', 'Satu nasi box, satu snack, satu minuman.', 0.00, 'paket-rapat.jpg', 1),
  (6, 1, 'satuan', 'Nasi Box Rendang Daging', 'Nasi putih, rendang daging sapi empuk, daun singkong rebus, telur balado, sambal ijo.', 32000.00, 'nasi-box-rendang-daging.jpg', 1),
  (7, 1, 'satuan', 'Nasi Box Ayam Kremes', 'Nasi hangat, ayam goreng kremes renyah, tahu tempe bacem, lalapan segar, sambal terasi.', 26000.00, 'nasi-box-ayam-kremes.jpg', 1),
  (8, 2, 'satuan', 'Snack Box 3 Isian', 'Lemper ayam bakar, kue sus vla vanila, dan kroket kentang isi daging.', 14000.00, 'snack-box-3-isian.jpg', 1),
  (9, 2, 'satuan', 'Pastel Ayam Telur', 'Kulit renyah berisi suwiran ayam gurih, wortel, kentang, dan potongan telur rebus.', 6000.00, 'pastel-ayam-telur.jpg', 1),
  (10, 2, 'satuan', 'Brownies Kukus Potong', 'Brownies cokelat kukus lembut dengan taburan keju parut dan irisan almon.', 7000.00, 'brownies-kukus-potong.jpg', 1),
  (11, 3, 'satuan', 'Es Jeruk Peras Murni', 'Perasan jeruk manis segar dengan es batu dan sedikit gula cair alami.', 8000.00, 'es-jeruk-peras-murni.jpg', 1),
  (12, 3, 'satuan', 'Wedang Jahe Rempah', 'Seduhan jahe merah bakar, serai, kayu manis, dan gula aren dalam botol 250 ml.', 10000.00, 'wedang-jahe-rempah.jpg', 1),
  (13, 3, 'satuan', 'Infused Water Lemon Mint', 'Air mineral dingin dengan irisan lemon segar, timun, dan daun mint dalam botol 330 ml.', 9000.00, 'infused-water-lemon-mint.jpg', 1),
  (14, 4, 'paket', 'Paket Arisan Keluarga', 'Nasi box rendang daging, pastel ayam telur, dan es jeruk peras murni untuk acara keluarga.', 0.00, 'paket-arisan-keluarga.jpg', 1),
  (15, 4, 'paket', 'Paket Syukuran Tumpeng Mini', 'Nasi kuning komplit gaya tumpeng mini, brownies kukus potong, dan wedang jahe rempah.', 0.00, 'paket-syukuran-tumpeng-mini.jpg', 1),
  (16, 4, 'paket', 'Paket Coffee Break Kantor', 'Snack box 3 isian, brownies kukus potong, dan infused water lemon mint untuk jeda rapat.', 0.00, 'paket-coffee-break-kantor.jpg', 1);

INSERT INTO menu_satuan (id_menu, satuan, stok) VALUES
  (1, 'box', 100),
  (2, 'box', 100),
  (3, 'pcs', 200),
  (4, 'cup', 200),
  (6, 'box', 60),
  (7, 'box', 8),
  (8, 'box', 120),
  (9, 'pcs', 150),
  (10, 'pcs', 140),
  (11, 'cup', 150),
  (12, 'botol', 80),
  (13, 'botol', 90);

INSERT INTO paket_catering (id_menu, diskon_persen, minimal_porsi) VALUES
  (5, 10.00, 10),
  (14, 15.00, 25),
  (15, 12.00, 15),
  (16, 10.00, 20);

INSERT INTO paket_catering_item (id_paket, id_menu_satuan, jumlah_komponen) VALUES
  (5, 1, 1),
  (5, 3, 1),
  (5, 4, 1),
  (14, 6, 1),
  (14, 9, 1),
  (14, 11, 1),
  (15, 2, 1),
  (15, 10, 1),
  (15, 12, 1),
  (16, 8, 1),
  (16, 10, 1),
  (16, 13, 1);
