const STATUS = [
  "Menunggu Pembayaran",
  "Menunggu Verifikasi",
  "Diterima",
  "Diproses",
  "Siap Dikirim",
  "Siap Diambil",
  "Dikirim",
  "Terkirim",
  "Selesai",
  "Dibatalkan"
];

// Aturan layanan (jam layanan masih asumsi, sama dengan teks di footer beranda)
const LAYANAN = { jamBuka: "08:00", jamTutup: "17:00", hariLibur: [0], hariMinimal: 1 }; // 0 = Minggu, H-1 = 1 hari

const DATA_AWAL = {
  sesi: null,
  nextPesanan: 1,
  nextMenu: 17,
  nextNotifikasi: 1,
  users: [
    { username: "admin", nama: "Admin Hanania", password: "123", role: "admin", noTelp: "081234567890", kodeAdmin: "ADM-001", aktif: true },
    { username: "budi", nama: "Budi Santoso", password: "123", role: "pelanggan", noTelp: "081298765432", alamat: "Jl. Ahmad Yani 10, Surabaya", setujuDataPribadi: true, aktif: true },
    { username: "kurir", nama: "Rudi Kurir", password: "123", role: "kurir", noTelp: "081345678901", kendaraan: "Motor", tersedia: true, aktif: true }
  ],
  menu: [
    { id: 1, nama: "Nasi Box Ayam Bakar", kategori: "Nasi Box", harga: 25000, deskripsi: "Nasi, ayam bakar, lalapan, sambal.", tersedia: true, satuan: "box", stok: 100 },
    { id: 2, nama: "Nasi Kuning Komplit", kategori: "Nasi Box", harga: 22000, deskripsi: "Nasi kuning, telur, serundeng, perkedel.", tersedia: true, satuan: "box", stok: 100 },
    { id: 3, nama: "Risoles Ragout", kategori: "Snack", harga: 5000, deskripsi: "Isi ragout ayam dan sayur.", tersedia: true, satuan: "pcs", stok: 200 },
    { id: 4, nama: "Es Teh Manis", kategori: "Minuman", harga: 4000, deskripsi: "Teh seduh dingin.", tersedia: true, satuan: "cup", stok: 200 },
    { id: 5, nama: "Paket Rapat", kategori: "Paket", harga: 0, deskripsi: "Satu nasi box, satu snack, satu minuman.", tersedia: true, isi: [1, 3, 4], diskon: 10, minimalPorsi: 10 },
    { id: 6, nama: "Nasi Box Rendang Daging", kategori: "Nasi Box", harga: 32000, deskripsi: "Nasi putih, rendang daging sapi empuk, daun singkong rebus, telur balado, sambal ijo.", tersedia: true, satuan: "box", stok: 60 },
    { id: 7, nama: "Nasi Box Ayam Kremes", kategori: "Nasi Box", harga: 26000, deskripsi: "Nasi hangat, ayam goreng kremes renyah, tahu tempe bacem, lalapan segar, sambal terasi.", tersedia: true, satuan: "box", stok: 8 },
    { id: 8, nama: "Snack Box 3 Isian", kategori: "Snack", harga: 14000, deskripsi: "Lemper ayam bakar, kue sus vla vanila, dan kroket kentang isi daging.", tersedia: true, satuan: "box", stok: 120 },
    { id: 9, nama: "Pastel Ayam Telur", kategori: "Snack", harga: 6000, deskripsi: "Kulit renyah berisi suwiran ayam gurih, wortel, kentang, dan potongan telur rebus.", tersedia: true, satuan: "pcs", stok: 150 },
    { id: 10, nama: "Brownies Kukus Potong", kategori: "Snack", harga: 7000, deskripsi: "Brownies cokelat kukus lembut dengan taburan keju parut dan irisan almon.", tersedia: true, satuan: "pcs", stok: 140 },
    { id: 11, nama: "Es Jeruk Peras Murni", kategori: "Minuman", harga: 8000, deskripsi: "Perasan jeruk manis segar dengan es batu dan sedikit gula cair alami.", tersedia: true, satuan: "cup", stok: 150 },
    { id: 12, nama: "Wedang Jahe Rempah", kategori: "Minuman", harga: 10000, deskripsi: "Seduhan jahe merah bakar, serai, kayu manis, dan gula aren dalam botol 250 ml.", tersedia: true, satuan: "botol", stok: 80 },
    { id: 13, nama: "Infused Water Lemon Mint", kategori: "Minuman", harga: 9000, deskripsi: "Air mineral dingin dengan irisan lemon segar, timun, dan daun mint dalam botol 330 ml.", tersedia: true, satuan: "botol", stok: 90 },
    { id: 14, nama: "Paket Arisan Keluarga", kategori: "Paket", harga: 0, deskripsi: "Nasi box rendang daging, pastel ayam telur, dan es jeruk peras murni untuk acara keluarga.", tersedia: true, isi: [6, 9, 11], diskon: 15, minimalPorsi: 25 },
    { id: 15, nama: "Paket Syukuran Tumpeng Mini", kategori: "Paket", harga: 0, deskripsi: "Nasi kuning komplit gaya tumpeng mini, brownies kukus potong, dan wedang jahe rempah.", tersedia: true, isi: [2, 10, 12], diskon: 12, minimalPorsi: 15 },
    { id: 16, nama: "Paket Coffee Break Kantor", kategori: "Paket", harga: 0, deskripsi: "Snack box 3 isian, brownies kukus potong, dan infused water lemon mint untuk jeda rapat.", tersedia: true, isi: [8, 10, 13], diskon: 10, minimalPorsi: 20 }
  ],
  keranjang: {},
  pesanan: [],
  notifikasi: []
};

const KONTAK = {
  email: "halo@hanania-food.id",
  alamat: "Jl. Gubeng Kertajaya VII No. 24, Kertajaya, Kec. Gubeng, Surabaya, Jawa Timur 60282",
  whatsappAdmin: "6281234567890",
  telepon: "0812-3456-7890"
};
function kirimEmail(subjek) { location.href = "mailto:" + KONTAK.email + "?subject=" + encodeURIComponent(subjek); }
function linkWhatsApp(pesan) { return "https://wa.me/" + KONTAK.whatsappAdmin + "?text=" + encodeURIComponent(pesan); }

function salinData(obj) { return JSON.parse(JSON.stringify(obj)); }

function satuanBawaan(kategori) {
  if (kategori === "Snack") return "pcs";
  if (kategori === "Minuman") return "cup";
  return "box";
}

// Migrasi aman agar data localStorage lama tetap jalan dengan field baru.
function migrasiDb(raw) {
  const base = salinData(DATA_AWAL);
  if (!raw || typeof raw !== "object") return base;

  const hasil = {
    sesi: typeof raw.sesi === "string" ? raw.sesi : null,
    nextPesanan: Number(raw.nextPesanan) > 0 ? Number(raw.nextPesanan) : 1,
    nextMenu: Number(raw.nextMenu) > 0 ? Number(raw.nextMenu) : base.nextMenu,
    nextNotifikasi: Number(raw.nextNotifikasi) > 0 ? Number(raw.nextNotifikasi) : 1,
    users: Array.isArray(raw.users) ? raw.users : base.users,
    menu: Array.isArray(raw.menu) ? raw.menu : base.menu,
    keranjang: raw.keranjang && typeof raw.keranjang === "object" && !Array.isArray(raw.keranjang) ? raw.keranjang : {},
    pesanan: Array.isArray(raw.pesanan) ? raw.pesanan : [],
    notifikasi: Array.isArray(raw.notifikasi) ? raw.notifikasi : []
  };

  hasil.users.forEach(u => {
    if (typeof u.noTelp !== "string") u.noTelp = "";
    if (typeof u.aktif !== "boolean") u.aktif = true;
    if (u.role === "admin" && !u.kodeAdmin) u.kodeAdmin = "ADM-001";
    if (u.role === "pelanggan" && typeof u.setujuDataPribadi !== "boolean") u.setujuDataPribadi = true;
    if (u.role === "kurir" && typeof u.tersedia !== "boolean") u.tersedia = true;
  });

  const idMenuAda = new Set(hasil.menu.map(m => Number(m.id)));
  base.menu.forEach(m => {
    if (!idMenuAda.has(Number(m.id))) {
      hasil.menu.push(salinData(m));
      idMenuAda.add(Number(m.id));
    }
  });

  let maxMenuId = 0;
  hasil.menu.forEach(m => {
    if (Number(m.id) > maxMenuId) maxMenuId = Number(m.id);
    if (m.kategori === "Paket") {
      if (!Array.isArray(m.isi)) m.isi = [];
      if (typeof m.diskon !== "number") m.diskon = 0;
      if (typeof m.minimalPorsi !== "number") m.minimalPorsi = 10;
    } else {
      if (!m.satuan) m.satuan = satuanBawaan(m.kategori);
      if (typeof m.stok !== "number") m.stok = 100;
    }
  });
  if (hasil.nextMenu <= maxMenuId) hasil.nextMenu = maxMenuId + 1;

  let maxPesananId = 0;
  hasil.pesanan.forEach(p => { if (Number(p.id) > maxPesananId) maxPesananId = Number(p.id); });
  if (hasil.nextPesanan <= maxPesananId) hasil.nextPesanan = maxPesananId + 1;

  let maxNotifId = 0;
  hasil.notifikasi.forEach(n => { if (Number(n.id) > maxNotifId) maxNotifId = Number(n.id); });
  if (hasil.nextNotifikasi <= maxNotifId) hasil.nextNotifikasi = maxNotifId + 1;

  return hasil;
}

function muatDb() {
  try {
    const teks = localStorage.getItem("hanania");
    return migrasiDb(teks ? JSON.parse(teks) : null);
  } catch (err) {
    return salinData(DATA_AWAL);
  }
}

let db = muatDb();
function simpan() {
  localStorage.setItem("hanania", JSON.stringify(db));
  perbaruiBadge();
  perbaruiAntrean();
  if (typeof perbaruiBadgeNotif === "function") perbaruiBadgeNotif(true);
}

// Ikon garis (gaya lucide) untuk sidebar admin dan kartu ringkasan.
const IKON = {
  dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  laporan: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  pesanan: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  bayar: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  produksi: '<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/>',
  kirim: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  menu: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  pelanggan: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  situs: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  waktu: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  uang: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  piala: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  pensil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
  sampah: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  cari: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  foto: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  tutup: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  hamburger: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
  selesai: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  kalender: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
  lokasi: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  cek: '<polyline points="20 6 9 17 4 12"/>',
  toko: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>',
  batal: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  mata: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  mataTutup: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  kunci: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  pengguna: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  telepon: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  panahBawah: '<path d="m6 9 6 6 6-6"/>',
  cetak: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
  dokumen: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
  pesan: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  catatan: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  paket: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  lonceng: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  salin: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  unggah: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  zoom: '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
  qris: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  cekSemua: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
  peta: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>',
  unduh: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  cekUlang: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'
};
function ikon(nama, ukuran) {
  const u = ukuran || 20;
  return `<svg viewBox="0 0 24 24" width="${u}" height="${u}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[nama]}</svg>`;
}
// Isi elemen <span data-ikon="nama"> dengan ikon SVG-nya.
function pasangIkon(akar) {
  (akar || document).querySelectorAll("[data-ikon]").forEach(e => { e.innerHTML = ikon(e.dataset.ikon, 18); e.removeAttribute("data-ikon"); e.classList.add("ik"); });
}
// Kartu ringkasan angka di halaman admin. warna: hijau, jingga, merah, kuning.
function kpi(nama, label, nilai, warna) {
  return `<div class="kpi k-${warna}"><span class="kpi-ikon">${ikon(nama, 24)}</span><div><small>${label}</small><b>${nilai}</b></div></div>`;
}

const IKON_KERANJANG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>';
function perbaruiBadge() {
  const b = document.getElementById("badge-keranjang");
  if (!b) return;
  const u = userAktif();
  const n = u ? (db.keranjang[u.username] || []).filter(i => cariMenu(i.id)).reduce((t, i) => t + i.jumlah, 0) : 0;
  b.textContent = n > 99 ? "99+" : n;
  b.hidden = n === 0;
  const lbl = b.parentElement.parentElement.querySelector(".sr");
  if (lbl) lbl.textContent = n ? ", " + n + " item" : "";
}

function tglLokal(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function tglMinimal() {
  const d = new Date();
  d.setDate(d.getDate() + LAYANAN.hariMinimal);
  while (LAYANAN.hariLibur.includes(d.getDay())) d.setDate(d.getDate() + 1);
  return tglLokal(d);
}
function fmtTanggal(str) {
  return new Date(str + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function rp(angka) { return "Rp" + Math.round(angka).toLocaleString("id-ID"); }
function cariMenu(id) { return db.menu.find(m => m.id === id); }
function cariPesanan(id) { return db.pesanan.find(p => p.id === id); }

function escHtml(teks) {
  return String(teks ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function bersihkan(teks) {
  return String(teks ?? "").replace(/[\u0000-\u001F\u007F<>]/g, "").trim();
}
function teksValid(teks, minPanjang = 1) {
  return bersihkan(teks).length >= minPanjang;
}

function fotoMenu(m) {
  if (m.foto && m.foto.startsWith("data:image/")) return m.foto; // foto yang diunggah admin
  const nama = m.foto || m.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".jpg";
  return "img/menu/" + nama;
}

function pasangFotoCadangan(akar) {
  akar.querySelectorAll("img[data-kat]").forEach(img => {
    const ganti = () => {
      const t = document.createElement("span");
      t.className = "stand"; t.textContent = img.dataset.kat;
      img.replaceWith(t);
    };
    if (img.complete && img.naturalWidth === 0) ganti(); else img.addEventListener("error", ganti, { once: true });
  });
}

function hargaMenu(m) {
  if (!m) return 0;
  if (m.kategori !== "Paket") return Number(m.harga) || 0;
  const isi = Array.isArray(m.isi) ? m.isi : [];
  let total = 0;
  isi.forEach(id => {
    const item = cariMenu(id);
    if (item) total += Number(item.harga) || 0;
  });
  return total * (1 - (Number(m.diskon) || 0) / 100);
}

// Menu dianggap tersedia kalau statusnya tersedia dan (untuk paket) semua isinya masih ada & tersedia.
function menuTersedia(m) {
  if (!m || !m.tersedia) return false;
  if (m.kategori === "Paket") {
    return Array.isArray(m.isi) && m.isi.length > 0 && m.isi.every(id => {
      const x = cariMenu(id);
      return x && x.tersedia;
    });
  }
  return true;
}
function lencanaStok(m) {
  return menuTersedia(m) ? `<span class="lencana">Tersedia</span>` : `<span class="lencana r">Tidak tersedia</span>`;
}
// Ringkasan ketersediaan untuk daftar item {id, jumlah}: dipakai di keranjang dan checkout.
function ringkasStok(items) {
  const habis = items.filter(i => !menuTersedia(cariMenu(i.id)));
  return habis.length === 0
    ? `<span class="lencana">Semua item tersedia</span>`
    : `<span class="lencana r">${habis.length} item tidak tersedia</span> Hapus item tersebut dari keranjang untuk melanjutkan.`;
}

function halamanSekarang() {
  return location.pathname.split("/").pop() || "index.html";
}

function userAktif() {
  if (!db.sesi) return null;
  const u = db.users.find(x => x.username === db.sesi) || null;
  if (!u) {
    db.sesi = null;
    localStorage.setItem("hanania", JSON.stringify(db));
    return null;
  }
  if (u.aktif === false) {
    db.sesi = null;
    localStorage.setItem("hanania", JSON.stringify(db));
    const h = halamanSekarang();
    if (h !== "login.html" && h !== "daftar.html") {
      document.querySelectorAll("main, .sisi").forEach(el => { el.hidden = true; });
      location.replace("login.html?nonaktif=1");
    }
    return null;
  }
  return u;
}

function wajibLogin(role) {
  const u = userAktif();
  if (!u || (role && u.role !== role)) {
    document.querySelectorAll("main, .sisi").forEach(el => { el.hidden = true; });
    location.replace("login.html");
    return null;
  }
  return u;
}

function jalankanJikaLogin(role, fn) {
  const u = wajibLogin(role);
  if (u && typeof fn === "function") fn(u);
  return u;
}

function siapkanCarouselAuth() {
  const panel = document.querySelector(".auth-side");
  if (!panel) return;
  const slideEls = [...panel.querySelectorAll(".auth-slide")];
  if (slideEls.length === 0) {
    const foto = panel.querySelector("img");
    if (!foto) return;
    const tanpaFoto = () => panel.classList.add("tanpa-foto");
    if (foto.complete && foto.naturalWidth === 0) tanpaFoto(); else foto.addEventListener("error", tanpaFoto, { once: true });
    return;
  }

  let aktif = 0;
  let gagal = 0;
  const dots = [...panel.querySelectorAll(".auth-dot")];
  const caption = panel.querySelector("#auth-caption");
  const atur = idx => {
    aktif = (idx + slideEls.length) % slideEls.length;
    slideEls.forEach((s, i) => s.classList.toggle("on", i === aktif));
    dots.forEach((d, i) => {
      d.classList.toggle("on", i === aktif);
      d.setAttribute("aria-pressed", String(i === aktif));
    });
    if (caption) caption.textContent = slideEls[aktif].dataset.caption || "";
  };

  slideEls.forEach(s => {
    const img = s.querySelector("img");
    if (!img) return;
    const tandaiGagal = () => {
      gagal++;
      if (gagal >= slideEls.length) panel.classList.add("tanpa-foto");
    };
    if (img.complete && img.naturalWidth === 0) tandaiGagal();
    else img.addEventListener("error", tandaiGagal, { once: true });
  });

  dots.forEach((d, i) => d.addEventListener("click", () => { atur(i); resetTimer(); }));

  let timer = null;
  function mulaiTimer() {
    if (gerakDikurangi() || slideEls.length < 2) return;
    clearInterval(timer);
    timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      atur(aktif + 1);
    }, 4800);
  }
  function resetTimer() {
    clearInterval(timer);
    mulaiTimer();
  }
  panel.addEventListener("mouseenter", () => clearInterval(timer));
  panel.addEventListener("mouseleave", mulaiTimer);
  atur(0);
  mulaiTimer();
}

function siapkanFotoAuth() {
  siapkanCarouselAuth();
}

function pasangToggleSandi(akar) {
  (akar || document).querySelectorAll("[data-toggle-sandi]").forEach(btn => {
    if (btn.dataset.siap) return;
    btn.dataset.siap = "1";
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.toggleSandi;
      const input = document.getElementById(targetId);
      if (!input) return;
      const buka = input.type === "password";
      input.type = buka ? "text" : "password";
      btn.setAttribute("aria-pressed", String(buka));
      btn.setAttribute("aria-label", buka ? "Sembunyikan kata sandi" : "Lihat kata sandi");
      btn.innerHTML = ikon(buka ? "mataTutup" : "mata", 18);
    });
  });
}
function keluar() { db.sesi = null; simpan(); location.href = "index.html"; }

// Dialog konfirmasi (pengganti confirm bawaan browser). Hasilnya true kalau pengguna menekan tombol utama.
function konfirmasi(judul, teks, label) {
  return new Promise(selesai => {
    const latar = document.createElement("div");
    latar.className = "popup-latar";
    latar.innerHTML = `<div class="popup" role="alertdialog" aria-modal="true" aria-labelledby="kf-judul" aria-describedby="kf-teks">
      <h2 id="kf-judul">${escHtml(judul)}</h2><p id="kf-teks">${escHtml(teks)}</p>
      <div class="row"><button type="button" id="kf-ya">${escHtml(label)}</button><button type="button" class="out" id="kf-tidak">Batal</button></div></div>`;
    document.body.appendChild(latar);
    const tutup = hasil => { document.removeEventListener("keydown", esc); latar.remove(); selesai(hasil); };
    const esc = e => { if (e.key === "Escape") tutup(false); };
    document.addEventListener("keydown", esc);
    latar.querySelector("#kf-ya").addEventListener("click", () => tutup(true));
    latar.querySelector("#kf-tidak").addEventListener("click", () => tutup(false));
    latar.querySelector("#kf-tidak").focus();
  });
}

// Dialog input teks (pengganti prompt bawaan browser). Mengembalikan teks atau null jika dibatalkan.
function mintaAlasan(judul, teks, opsi = {}) {
  const labelKirim = opsi.labelKirim || "Kirim";
  const placeholder = opsi.placeholder || "Tulis alasan di sini...";
  const wajib = opsi.wajib !== false;
  const max = Number(opsi.maxlength) || 180;
  return new Promise(selesai => {
    const latar = document.createElement("div");
    latar.className = "popup-latar";
    latar.innerHTML = `<div class="popup" role="dialog" aria-modal="true" aria-labelledby="ma-judul" aria-describedby="ma-teks">
      <h2 id="ma-judul">${escHtml(judul)}</h2>
      <p id="ma-teks">${escHtml(teks)}</p>
      <textarea id="ma-isi" rows="3" maxlength="${max}" placeholder="${escHtml(placeholder)}"></textarea>
      <p class="galat" id="ma-galat" hidden></p>
      <div class="row">
        <button type="button" id="ma-kirim">${escHtml(labelKirim)}</button>
        <button type="button" class="out" id="ma-batal">Batal</button>
      </div></div>`;
    document.body.appendChild(latar);
    const input = latar.querySelector("#ma-isi");
    const galat = latar.querySelector("#ma-galat");
    const tutup = hasil => { document.removeEventListener("keydown", esc); latar.remove(); selesai(hasil); };
    const esc = e => { if (e.key === "Escape") tutup(null); };
    document.addEventListener("keydown", esc);
    latar.querySelector("#ma-kirim").addEventListener("click", () => {
      const nilai = bersihkan(input.value);
      if (wajib && !nilai) {
        galat.textContent = "Alasan belum diisi.";
        galat.hidden = false;
        input.focus();
        return;
      }
      tutup(nilai);
    });
    latar.querySelector("#ma-batal").addEventListener("click", () => tutup(null));
    input.focus();
  });
}

const TOAST_IKON = {
  sukses: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  peringatan: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  galat: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'
};
function tebakJenisToast(teks) {
  const s = String(teks || "").toLowerCase();
  if (/salah|gagal|tidak bisa|penuh|sudah dipakai|ditolak|dinonaktifkan|melewati/.test(s)) return "galat";
  if (/dulu|belum|habis|kosong|minimal|maksimal|harus|peringatan|kurang/.test(s)) return "peringatan";
  if (/menunggu|diperbarui|dikirim ke/.test(s)) return "info";
  return "sukses";
}
let timerToast = null;
function toast(teks, jenis) {
  const t = document.getElementById("toast");
  if (!t) return;
  const tipe = ["sukses", "peringatan", "info", "galat"].includes(jenis) ? jenis : tebakJenisToast(teks);
  t.className = "toast-" + tipe;
  t.innerHTML = `<svg class="toast-ik" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOAST_IKON[tipe]}</svg><span>${escHtml(teks)}</span>`;
  void t.offsetWidth;
  t.classList.add("on");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove("on"), 3000);
}

function gerakDikurangi() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Scroll-reveal lintas halaman via IntersectionObserver untuk elemen [data-reveal].
function pasangReveal(akar) {
  const daftar = [...(akar || document).querySelectorAll("[data-reveal]")];
  if (daftar.length === 0) return;
  if (gerakDikurangi() || typeof IntersectionObserver === "undefined") {
    daftar.forEach(el => el.classList.add("terlihat"));
    return;
  }
  const obs = new IntersectionObserver((entri) => {
    entri.forEach(item => {
      if (!item.isIntersecting) return;
      const delay = Number(item.target.dataset.delay) || 0;
      if (delay > 0) item.target.style.transitionDelay = delay + "ms";
      item.target.classList.add("terlihat");
      obs.unobserve(item.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });
  daftar.forEach(el => obs.observe(el));
}

// Rolling/counting angka halus untuk total harga, subtotal, dan KPI.
function animasiAngka(el, target, opsi = {}) {
  if (!el) return;
  const format = opsi.format || rp;
  const durasi = Number(opsi.durasi) || 320;
  const tujuan = Number(target) || 0;
  const awal = el.dataset.nilai !== undefined ? Number(el.dataset.nilai) : tujuan;
  if (el._rafAngka) cancelAnimationFrame(el._rafAngka);
  el.dataset.nilai = String(tujuan);
  if (gerakDikurangi() || awal === tujuan || typeof requestAnimationFrame === "undefined") {
    el.textContent = format(tujuan);
    return;
  }
  const mulai = performance.now();
  el.classList.add("angka-ubah");
  function langkah(waktu) {
    const t = Math.min(1, (waktu - mulai) / durasi);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = format(awal + (tujuan - awal) * eased);
    if (t < 1) {
      el._rafAngka = requestAnimationFrame(langkah);
    } else {
      el.textContent = format(tujuan);
      el._rafAngka = null;
      setTimeout(() => el.classList.remove("angka-ubah"), 140);
    }
  }
  el._rafAngka = requestAnimationFrame(langkah);
}

// Pantul ringan pada badge keranjang atau elemen badge target lain (misal lonceng notifikasi).
function pantulBadge(targetEl) {
  const b = document.getElementById("badge-keranjang");
  const target = targetEl || ((b && b.closest(".ikon")) || b || document.querySelector(".menu-btn"));
  if (!target || gerakDikurangi()) return;
  target.classList.remove("pantul");
  void target.offsetWidth;
  target.classList.add("pantul");
}

// Animasi thumbnail menu melayang melengkung ke ikon keranjang di navbar.
function terbangKeKeranjang(sumberEl, onTiba) {
  const ikonKeranjang = document.querySelector("header nav .ikon");
  const tombolMenu = document.querySelector("header .menu-btn");
  const tujuanEl = (ikonKeranjang && ikonKeranjang.offsetParent !== null) ? ikonKeranjang : tombolMenu;
  if (!sumberEl || !tujuanEl || gerakDikurangi() || typeof requestAnimationFrame === "undefined") {
    if (typeof onTiba === "function") onTiba();
    return;
  }
  const r1 = sumberEl.getBoundingClientRect();
  const r2 = tujuanEl.getBoundingClientRect();
  if (!r1.width || !r2.width) {
    if (typeof onTiba === "function") onTiba();
    return;
  }
  const klon = document.createElement("div");
  klon.className = "terbang-item";
  const imgSrc = sumberEl.tagName === "IMG" ? sumberEl.currentSrc || sumberEl.src : "";
  if (imgSrc) {
    const img = document.createElement("img");
    img.src = imgSrc;
    img.alt = "";
    klon.appendChild(img);
  }
  const w0 = Math.min(84, r1.width);
  const h0 = Math.min(84, r1.height);
  const x0 = r1.left + (r1.width - w0) / 2;
  const y0 = r1.top + (r1.height - h0) / 2;
  const x1 = r2.left + r2.width / 2 - 14;
  const y1 = r2.top + r2.height / 2 - 14;
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - 70;
  klon.style.width = w0 + "px";
  klon.style.height = h0 + "px";
  klon.style.left = "0px";
  klon.style.top = "0px";
  document.body.appendChild(klon);

  const durasi = 500;
  const mulai = performance.now();
  function gerak(now) {
    const t = Math.min(1, (now - mulai) / durasi);
    const e = 1 - Math.pow(1 - t, 2.4);
    const inv = 1 - e;
    const x = inv * inv * x0 + 2 * inv * e * cx + e * e * x1;
    const y = inv * inv * y0 + 2 * inv * e * cy + e * e * y1;
    const skala = 1 - 0.72 * e;
    klon.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${skala})`;
    klon.style.opacity = t > 0.75 ? String(Math.max(0, 1 - (t - 0.75) / 0.25)) : "0.95";
    if (t < 1) requestAnimationFrame(gerak);
    else {
      klon.remove();
      if (typeof onTiba === "function") onTiba();
    }
  }
  requestAnimationFrame(gerak);
}

// Salin teks ke clipboard dengan fallback untuk browser non-HTTPS/lama.
async function salinTeks(teks, label = "Teks") {
  const nilai = String(teks ?? "");
  if (!nilai) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(nilai);
    } else if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = nilai;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(label + " disalin.", "sukses");
    return true;
  } catch (err) {
    toast("Gagal menyalin " + label.toLowerCase() + ".", "galat");
    return false;
  }
}

function waktuRelatif(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const selisihDetik = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (selisihDetik < 60) return "Baru saja";
  const menit = Math.floor(selisihDetik / 60);
  if (menit < 60) return menit + " menit lalu";
  const jam = Math.floor(menit / 60);
  if (jam < 24) return jam + " jam lalu";
  const hari = Math.floor(jam / 24);
  if (hari === 1) return "Kemarin";
  if (hari < 7) return hari + " hari lalu";
  return fmtTanggalSingkat(iso);
}

// Notifikasi in-app (disimpan di db.notifikasi)
function cocokTujuanNotif(n, u) {
  if (!n || !u) return false;
  if (typeof u === "string") {
    return n.tujuan === u || n.tujuan === "semua";
  }
  if (n.tujuan === u.username || n.tujuan === "semua") return true;
  if (n.tujuan === "role:" + u.role) return true;
  if (u.role === "admin" && n.tujuan === "admin") return true;
  return false;
}

function tambahNotifikasi(arg1, pesan, tautan = "") {
  const obj = arg1 && typeof arg1 === "object"
    ? arg1
    : { tujuan: arg1, judul: "Pembaruan pesanan", pesan, tautan, kategori: "info" };
  const tujuan = bersihkan(obj.tujuan || "semua");
  const judul = bersihkan(obj.judul || "Pembaruan");
  const isiPesan = bersihkan(obj.pesan || "");
  if (!isiPesan) return null;
  const item = {
    id: db.nextNotifikasi++,
    tujuan,
    judul,
    pesan: isiPesan,
    tautan: String(obj.tautan || ""),
    kategori: bersihkan(obj.kategori || "info") || "info",
    dibaca: false,
    tanggal: new Date().toISOString()
  };
  db.notifikasi.push(item);
  simpan();
  return item;
}

function daftarNotifikasiUser(u) {
  if (!u) return [];
  return db.notifikasi.filter(n => cocokTujuanNotif(n, u)).slice().reverse();
}

function notifikasiBelumDibaca(userAtauUsername) {
  const u = typeof userAtauUsername === "string"
    ? (db.users.find(x => x.username === userAtauUsername) || userAtauUsername)
    : userAtauUsername;
  if (!u) return [];
  return db.notifikasi.filter(n => !n.dibaca && cocokTujuanNotif(n, u));
}

function tandaiNotifikasiDibaca(id) {
  const n = db.notifikasi.find(x => x.id === Number(id));
  if (n && !n.dibaca) { n.dibaca = true; simpan(); }
}

function tandaiSemuaNotifikasiDibaca(u) {
  const target = u || userAktif();
  if (!target) return 0;
  let ubah = 0;
  db.notifikasi.forEach(n => {
    if (!n.dibaca && cocokTujuanNotif(n, target)) {
      n.dibaca = true;
      ubah++;
    }
  });
  if (ubah > 0) simpan();
  return ubah;
}

async function ambilNotifikasiAktif() {
  if (typeof window !== "undefined" && window.API && window.API.notifikasi && typeof window.API.notifikasi.list === "function") {
    return window.API.notifikasi.list();
  }
  const u = userAktif();
  if (!u) return { ok: false, message: "Belum masuk.", data: [] };
  return { ok: true, data: daftarNotifikasiUser(u) };
}

async function bacaNotifikasiAktif(id) {
  if (typeof window !== "undefined" && window.API && window.API.notifikasi && typeof window.API.notifikasi.baca === "function") {
    return window.API.notifikasi.baca(id);
  }
  tandaiNotifikasiDibaca(id);
  return { ok: true, message: "Ditandai dibaca" };
}

async function bacaSemuaNotifikasiAktif() {
  if (typeof window !== "undefined" && window.API && window.API.notifikasi && typeof window.API.notifikasi.bacaSemua === "function") {
    return window.API.notifikasi.bacaSemua();
  }
  const u = userAktif();
  if (!u) return { ok: false, message: "Belum masuk." };
  tandaiSemuaNotifikasiDibaca(u);
  return { ok: true, message: "Semua notifikasi ditandai dibaca" };
}

let jumlahNotifTerakhir = null;
function perbaruiBadgeNotif(bolehPantul = false) {
  if (typeof document === "undefined") return;
  const badge = document.getElementById("badge-notif");
  if (!badge) return;
  const u = userAktif();
  const n = u ? notifikasiBelumDibaca(u).length : 0;
  badge.textContent = n > 99 ? "99+" : String(n);
  badge.hidden = n === 0;
  if (bolehPantul && jumlahNotifTerakhir !== null && n > jumlahNotifTerakhir) {
    pantulBadge(document.getElementById("btn-notif"));
  }
  jumlahNotifTerakhir = n;
}

// Halaman utama tiap peran: logo di header mengarah ke sini.
const BERANDA_ROLE = { admin: "admin-dashboard.html", kurir: "kurir.html", pelanggan: "index.html" };

const MENU_ADMIN = [
  { judul: "Ringkasan", isi: [["admin-dashboard.html", "Dashboard", "dashboard"], ["admin-laporan.html", "Laporan", "laporan"]] },
  { judul: "Alur pesanan", isi: [["admin-pesanan.html", "Semua pesanan", "pesanan"], ["admin-bayar.html", "Verifikasi bayar", "bayar"], ["admin-produksi.html", "Produksi", "produksi"], ["admin-kirim.html", "Pengiriman", "kirim"]] },
  { judul: "Data", isi: [["admin-menu.html", "Kelola menu", "menu"], ["admin-pelanggan.html", "Pelanggan", "pelanggan"]] }
];

// Jumlah pekerjaan yang menunggu admin, ditampilkan sebagai angka kecil di sidebar.
// Aturannya sama dengan antrean di tiap halaman admin.
function hitungAntrean() {
  const ada = (...s) => db.pesanan.filter(p => s.includes(p.status));
  return {
    "admin-bayar.html": ada("Menunggu Verifikasi").length,
    "admin-produksi.html": ada("Diterima", "Diproses", "Siap Dikirim", "Siap Diambil").filter(p => !p.kurir).length,
    "admin-kirim.html": ada("Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim").length,
    "admin-pelanggan.html": db.users.filter(u => u.role === "pelanggan" && u.aktif === false).length
  };
}
function perbaruiAntrean() {
  const el = document.querySelectorAll(".sisi [data-antre]");
  if (el.length === 0) return;
  const n = hitungAntrean();
  el.forEach(e => { const j = n[e.dataset.antre] || 0; e.textContent = j > 99 ? "99+" : j; e.hidden = j === 0; });
}

function inisial(nama) { return String(nama || "").split(/\s+/).filter(Boolean).slice(0, 2).map(k => k[0]).join("").toUpperCase(); }
function warnaAvatar(teks) {
  const s = String(teks || "user");
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) % 997;
  return "av-" + (hash % 5);
}
function htmlAkun(u) {
  const peran = { admin: "Admin", pelanggan: "Pelanggan", kurir: "Kurir" }[u.role] || "";
  return `<button type="button" class="akun akun-btn" aria-label="Buka pengaturan akun saya" title="Pengaturan akun">
    <span class="avatar ${warnaAvatar(u.username)}" aria-hidden="true">${escHtml(inisial(u.nama))}</span>
    <span class="akun-teks"><b>${escHtml(u.nama)}</b><small>${escHtml(peran)}</small></span>
    <span class="akun-edit" aria-hidden="true">${ikon("panahBawah", 14)}</span>
  </button>
  <button type="button" class="nav-keluar">${ikon("keluar", 18)}<span>Keluar</span></button>`;
}

function pasangSidebar(halaman, u) {
  const grup = MENU_ADMIN.map(g => `<div class="grup"><p class="grup-judul">${g.judul}</p>` + g.isi.map(([url, nama, ic]) =>
    `<a href="${url}"${url === halaman ? ' class="on" aria-current="page"' : ""}>${ikon(ic, 20)}<span>${nama}</span><span class="antre" data-antre="${url}" hidden></span></a>`).join("") + `</div>`).join("");
  const akunMobile = u
    ? `<button type="button" class="sisi-akun akun-btn" aria-label="Buka pengaturan akun saya">
        <span class="avatar ${warnaAvatar(u.username)}" aria-hidden="true">${escHtml(inisial(u.nama))}</span>
        <span class="akun-teks"><b>${escHtml(u.nama)}</b><small>Admin · Akun saya</small></span>
      </button>`
    : "";
  const sisi = document.createElement("aside");
  sisi.className = "sisi"; sisi.id = "sisi"; sisi.setAttribute("aria-label", "Menu admin");
  sisi.innerHTML = `${akunMobile}<div class="sisi-isi">${grup}</div>
    <div class="sisi-bawah"><a class="lihat-situs" href="index.html">${ikon("situs", 18)}<span>Lihat situs pelanggan</span></a>
    <button type="button" class="nav-keluar">${ikon("keluar", 18)}<span>Keluar</span></button></div>`;
  const latar = document.createElement("div");
  latar.className = "sisi-latar";
  latar.setAttribute("aria-hidden", "true");
  const header = document.querySelector("header");
  header.after(sisi);
  sisi.after(latar);
  return { sisi, latar };
}

function perbaruiTampilanAkun(u) {
  if (!u || typeof document === "undefined") return;
  const huruf = inisial(u.nama);
  document.querySelectorAll(".akun-btn").forEach(btn => {
    const av = btn.querySelector(".avatar");
    const namaEl = btn.querySelector(".akun-teks b");
    if (av) av.textContent = huruf;
    if (namaEl) namaEl.textContent = u.nama;
    btn.classList.remove("akun-ubah");
    void btn.offsetWidth;
    btn.classList.add("akun-ubah");
  });
}

async function simpanProfilAkun(payload) {
  if (typeof window !== "undefined" && window.API && window.API.auth && typeof window.API.auth.updateProfile === "function") {
    return window.API.auth.updateProfile(payload);
  }
  const u = userAktif();
  if (!u) return { ok: false, message: "Belum masuk." };
  const nama = bersihkan(payload && payload.nama);
  const noTelp = bersihkan(payload && payload.noTelp);
  if (!teksValid(nama, 2)) return { ok: false, message: "Nama lengkap minimal 2 karakter." };
  if (noTelp && !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) return { ok: false, message: "Nomor telepon tidak valid." };
  if (u.role === "pelanggan") {
    const alamat = bersihkan(payload && payload.alamat);
    if (!teksValid(alamat, 5)) return { ok: false, message: "Alamat pengiriman minimal 5 karakter." };
    u.alamat = alamat;
  }
  u.nama = nama;
  u.noTelp = noTelp;
  simpan();
  return { ok: true, message: "Profil diperbarui.", data: { user: u } };
}

async function ubahSandiAkun(payload) {
  if (typeof window !== "undefined" && window.API && window.API.auth && typeof window.API.auth.ubahPassword === "function") {
    return window.API.auth.ubahPassword(payload);
  }
  const u = userAktif();
  if (!u) return { ok: false, message: "Belum masuk." };
  const lama = String((payload && payload.passwordLama) || "");
  const baru = String((payload && payload.passwordBaru) || "");
  if (u.password !== lama) return { ok: false, message: "Kata sandi lama salah." };
  if (baru.length < 3) return { ok: false, message: "Kata sandi baru minimal 3 karakter." };
  u.password = baru;
  simpan();
  return { ok: true, message: "Kata sandi diperbarui." };
}

function bukaModalAkun() {
  const u = userAktif();
  if (!u) return;
  const lama = document.getElementById("modal-akun-latar");
  if (lama) lama.remove();

  const labelPeran = { admin: "Admin", pelanggan: "Pelanggan", kurir: "Kurir" }[u.role] || u.role;
  const adalahPelanggan = u.role === "pelanggan";
  const latar = document.createElement("div");
  latar.className = "popup-latar";
  latar.id = "modal-akun-latar";
  latar.innerHTML = `<div class="popup popup-akun" role="dialog" aria-modal="true" aria-labelledby="ak-judul">
    <div class="ak-header">
      <div class="ak-identitas">
        <span class="avatar avatar-lg ${warnaAvatar(u.username)}" id="ak-avatar" aria-hidden="true">${escHtml(inisial(u.nama))}</span>
        <div class="ak-meta">
          <h2 id="ak-judul">Akun Saya</h2>
          <p class="ak-sub" id="ak-nama-ringkas">${escHtml(u.nama)} <span class="pelanggan-user">@${escHtml(u.username)}</span></p>
          <span class="lencana st-siap">${escHtml(labelPeran)}</span>
        </div>
      </div>
      <button type="button" class="out ikon-saja popup-tutup" id="ak-tutup" aria-label="Tutup modal">${ikon("tutup", 18)}</button>
    </div>
    <div class="tab-bar" role="tablist" aria-label="Pengaturan akun">
      <button type="button" class="tab-btn" role="tab" id="tab-ak-profil" data-tab="profil" aria-selected="true" aria-controls="panel-ak-profil">${ikon("pengguna", 16)}<span>Profil</span></button>
      <button type="button" class="tab-btn" role="tab" id="tab-ak-sandi" data-tab="sandi" aria-selected="false" aria-controls="panel-ak-sandi">${ikon("kunci", 16)}<span>Ubah Password</span></button>
    </div>
    <form class="f tab-panel" id="panel-ak-profil" role="tabpanel" aria-labelledby="tab-ak-profil">
      <label>Nama lengkap
        <input id="ak-nama" value="${escHtml(u.nama)}" autocomplete="name" required minlength="2">
      </label>
      <label>Nomor WhatsApp / Telepon
        <input id="ak-telp" type="tel" value="${escHtml(u.noTelp || "")}" placeholder="081234567890" autocomplete="tel"${adalahPelanggan ? " required" : ""}>
      </label>
      ${adalahPelanggan ? `<label>Alamat pengiriman default
        <textarea id="ak-alamat" rows="2" placeholder="Nama jalan, nomor rumah, kecamatan, kota" required>${escHtml(u.alamat || "")}</textarea>
        <small class="ak-catatan">Otomatis dipakai sebagai alamat bawaan saat checkout.</small>
      </label>` : ""}
      <div class="row">
        <button type="submit" id="ak-simpan-profil">Simpan profil</button>
        <button type="button" class="out" id="ak-batal-profil">Tutup</button>
      </div>
    </form>
    <form class="f tab-panel" id="panel-ak-sandi" role="tabpanel" aria-labelledby="tab-ak-sandi" hidden>
      <label>Kata sandi lama
        <span class="sandi-wrap">
          <input id="ak-sandi-lama" type="password" autocomplete="current-password" required>
          <button type="button" class="mata-btn" data-toggle-sandi="ak-sandi-lama" aria-label="Lihat kata sandi" aria-pressed="false">${ikon("mata", 18)}</button>
        </span>
      </label>
      <label>Kata sandi baru
        <span class="sandi-wrap">
          <input id="ak-sandi-baru" type="password" autocomplete="new-password" minlength="3" placeholder="Minimal 3 karakter" required>
          <button type="button" class="mata-btn" data-toggle-sandi="ak-sandi-baru" aria-label="Lihat kata sandi" aria-pressed="false">${ikon("mata", 18)}</button>
        </span>
      </label>
      <label>Ulangi kata sandi baru
        <span class="sandi-wrap">
          <input id="ak-sandi-ulang" type="password" autocomplete="new-password" minlength="3" required>
          <button type="button" class="mata-btn" data-toggle-sandi="ak-sandi-ulang" aria-label="Lihat kata sandi" aria-pressed="false">${ikon("mata", 18)}</button>
        </span>
      </label>
      <div class="row">
        <button type="submit" id="ak-simpan-sandi">Simpan kata sandi</button>
        <button type="button" class="out" id="ak-batal-sandi">Tutup</button>
      </div>
    </form>
  </div>`;
  document.body.appendChild(latar);
  pasangToggleSandi(latar);

  const tutup = () => {
    document.removeEventListener("keydown", onEsc);
    if (gerakDikurangi()) { latar.remove(); return; }
    latar.classList.add("tutup");
    setTimeout(() => latar.remove(), 180);
  };
  const onEsc = e => { if (e.key === "Escape") tutup(); };
  document.addEventListener("keydown", onEsc);
  latar.addEventListener("click", e => { if (e.target === latar) tutup(); });
  latar.querySelector("#ak-tutup").addEventListener("click", tutup);
  latar.querySelector("#ak-batal-profil").addEventListener("click", tutup);
  latar.querySelector("#ak-batal-sandi").addEventListener("click", tutup);

  const tabs = [...latar.querySelectorAll(".tab-btn")];
  const panels = {
    profil: latar.querySelector("#panel-ak-profil"),
    sandi: latar.querySelector("#panel-ak-sandi")
  };
  tabs.forEach(tb => tb.addEventListener("click", () => {
    const target = tb.dataset.tab;
    tabs.forEach(x => x.setAttribute("aria-selected", String(x === tb)));
    Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== target; });
    const pertama = panels[target].querySelector("input, textarea");
    if (pertama) pertama.focus();
  }));

  panels.profil.addEventListener("submit", async e => {
    e.preventDefault();
    const nama = latar.querySelector("#ak-nama").value;
    const noTelp = latar.querySelector("#ak-telp").value;
    const alamatEl = latar.querySelector("#ak-alamat");
    const alamat = alamatEl ? alamatEl.value : undefined;
    const res = await simpanProfilAkun({ nama, noTelp, alamat });
    if (!res.ok) { toast(res.message, "peringatan"); return; }
    const terbaru = userAktif() || (res.data && res.data.user);
    if (terbaru) {
      perbaruiTampilanAkun(terbaru);
      latar.querySelector("#ak-avatar").textContent = inisial(terbaru.nama);
      latar.querySelector("#ak-nama-ringkas").innerHTML = `${escHtml(terbaru.nama)} <span class="pelanggan-user">@${escHtml(terbaru.username)}</span>`;
      const checkoutAlamat = document.getElementById("ca") || document.getElementById("alamat");
      if (checkoutAlamat && adalahPelanggan && !checkoutAlamat.value.trim()) checkoutAlamat.value = terbaru.alamat || "";
      const checkoutTelp = document.getElementById("no-telp");
      if (checkoutTelp && !checkoutTelp.value.trim()) checkoutTelp.value = terbaru.noTelp || "";
    }
    toast("Profil akun berhasil diperbarui.", "sukses");
  });

  panels.sandi.addEventListener("submit", async e => {
    e.preventDefault();
    const lamaVal = latar.querySelector("#ak-sandi-lama").value;
    const baruVal = latar.querySelector("#ak-sandi-baru").value;
    const ulangVal = latar.querySelector("#ak-sandi-ulang").value;
    if (baruVal.length < 3) { toast("Kata sandi baru minimal 3 karakter.", "peringatan"); return; }
    if (baruVal !== ulangVal) { toast("Ulangi kata sandi baru harus sama.", "peringatan"); return; }
    const res = await ubahSandiAkun({ passwordLama: lamaVal, passwordBaru: baruVal });
    if (!res.ok) { toast(res.message, res.status === 400 ? "galat" : "peringatan"); return; }
    panels.sandi.reset();
    toast("Kata sandi berhasil diperbarui.", "sukses");
  });

  latar.querySelector("#ak-nama").focus();
}

function aturNavMobile(buka) {
  const aktif = Boolean(buka);
  document.body.classList.toggle("menu-buka", aktif);
  document.body.classList.toggle("nav-buka", aktif);
  const tombol = document.querySelector(".menu-btn");
  if (tombol) {
    tombol.setAttribute("aria-expanded", String(aktif));
    tombol.setAttribute("aria-label", aktif ? "Tutup navigasi" : "Buka navigasi");
    tombol.innerHTML = ikon(aktif ? "tutup" : "hamburger", 20);
  }
  if (aktif) tutupPanelNotif();
}

function tampilNavbar() {
  const u = userAktif();
  const halaman = halamanSekarang();
  const modeAdmin = !!u && u.role === "admin" && halaman.startsWith("admin-");
  const logo = document.querySelector("header .logo");
  if (logo) logo.href = u ? BERANDA_ROLE[u.role] : "index.html";
  if (logo && u && u.role !== "pelanggan") logo.setAttribute("aria-label", "Hanania Food - " + (u.role === "admin" ? "dashboard admin" : "tugas antar"));

  let menu = [];
  if (!u) {
    if (halaman === "index.html") {
      menu.push(["#menu", "Menu"], ["#cara", "Cara pesan"], ["#alasan", "Keunggulan"]);
    }
    menu.push(["login.html", "Masuk"], ["daftar.html", "Daftar"]);
  }
  if (u && u.role === "pelanggan") menu.push(["index.html", "Katalog"], ["keranjang.html", "Keranjang"], ["pesanan.html", "Pesanan saya"]);
  if (u && u.role === "kurir") menu = [["kurir.html", "Tugas antar"]];
  if (u && u.role === "admin") menu = [["admin-dashboard.html", "Kembali ke dashboard"]];
  let html = menu.map(([url, nama]) => {
    const isi = url === "keranjang.html"
      ? `<span class="ikon">${IKON_KERANJANG}<span class="badge" id="badge-keranjang" hidden>0</span></span>Keranjang<span class="sr"></span>`
      : nama;
    const seksi = url.startsWith("#");
    const kelas = [
      !seksi && url === halaman ? "on" : "",
      seksi ? "nav-seksi" : "",
      url === "daftar.html" ? "daftar" : "",
      url === "login.html" ? "masuk" : ""
    ].filter(Boolean).join(" ");
    return `<a href="${url}"${kelas ? ` class="${kelas}"` : ""}${!seksi && url === halaman ? ' aria-current="page"' : ""}>${isi}</a>`;
  }).join("");
  const nav = document.getElementById("nav");
  document.body.classList.toggle("nav-ringkas", !u);
  let panel = nav;
  let latarSidebar = null;
  const headerWrap = document.querySelector("header .wrap");
  if (headerWrap) {
    headerWrap.querySelectorAll(".notif-wrap, .akun-bar").forEach(el => el.remove());
  }
  if (modeAdmin) {
    // Admin memakai sidebar. Lonceng notifikasi, nama akun, dan tombol Keluar di kanan header (desktop) & dalam laci (HP).
    document.body.classList.add("admin");
    nav.hidden = true;
    if (u && headerWrap) headerWrap.appendChild(buatWidgetNotif());
    const bar = document.createElement("div");
    bar.className = "akun-bar"; bar.innerHTML = htmlAkun(u);
    if (headerWrap) headerWrap.appendChild(bar);
    const res = pasangSidebar(halaman, u);
    panel = res.sisi;
    latarSidebar = res.latar;
    const tombol = document.querySelector(".menu-btn");
    if (tombol) tombol.setAttribute("aria-controls", "sisi");
  } else {
    if (u) html += `<div class="nav-akun-mobile">${htmlAkun(u)}</div>`;
    nav.innerHTML = html;
    if (u && headerWrap) {
      headerWrap.appendChild(buatWidgetNotif());
      const bar = document.createElement("div");
      bar.className = "akun-bar";
      bar.innerHTML = htmlAkun(u);
      headerWrap.appendChild(bar);
    }
  }
  document.querySelectorAll(".nav-keluar").forEach(b => b.addEventListener("click", keluar));
  perbaruiBadge();
  perbaruiAntrean();
  perbaruiBadgeNotif(false);
  pasangInteraksiNotif();
  tampilPopup();

  const tombol = document.querySelector(".menu-btn");
  aturNavMobile(false);
  document.querySelectorAll(".akun-btn").forEach(btn => btn.addEventListener("click", () => {
    if (document.body.classList.contains("menu-buka") || document.body.classList.contains("nav-buka")) aturNavMobile(false);
    tutupPanelNotif();
    bukaModalAkun();
  }));
  if (!tombol) return;
  tombol.addEventListener("click", () => aturNavMobile(tombol.getAttribute("aria-expanded") !== "true"));
  panel.addEventListener("click", e => { if (e.target.closest("a")) aturNavMobile(false); });
  if (latarSidebar) latarSidebar.addEventListener("click", () => aturNavMobile(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape") aturNavMobile(false); });
  window.matchMedia("(min-width: 961px)").addEventListener("change", e => { if (e.matches) aturNavMobile(false); });
}

function buatWidgetNotif() {
  const wrap = document.createElement("div");
  wrap.className = "notif-wrap";
  wrap.id = "notif-wrap";
  wrap.innerHTML = `<button type="button" class="notif-btn" id="btn-notif" aria-expanded="false" aria-controls="panel-notif" aria-label="Notifikasi" title="Notifikasi">
      ${ikon("lonceng", 20)}
      <span class="badge notif-badge" id="badge-notif" hidden>0</span>
    </button>
    <div class="notif-panel" id="panel-notif" role="region" aria-label="Daftar notifikasi" hidden></div>`;
  return wrap;
}

function tutupPanelNotif() {
  if (typeof document === "undefined") return;
  const panel = document.getElementById("panel-notif");
  const btn = document.getElementById("btn-notif");
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function ikonKategoriNotif(kat) {
  if (kat === "bayar") return ikon("bayar", 16);
  if (kat === "sukses") return ikon("selesai", 16);
  if (kat === "peringatan") return ikon("batal", 16);
  if (kat === "pesanan") return ikon("paket", 16);
  return ikon("info", 16);
}

async function renderPanelNotif() {
  const panel = document.getElementById("panel-notif");
  if (!panel) return;
  const res = await ambilNotifikasiAktif();
  const daftar = (res && res.ok && Array.isArray(res.data)) ? res.data : [];
  const belum = daftar.filter(n => !n.dibaca).length;

  const isiHtml = daftar.length === 0
    ? `<div class="notif-kosong">
        <span class="notif-kosong-ik">${ikon("lonceng", 24)}</span>
        <b>Belum ada notifikasi</b>
        <small>Pembaruan pembayaran, pesanan, dan konfirmasi akan muncul di sini.</small>
      </div>`
    : `<div class="notif-daftar">${daftar.slice(0, 15).map(n => {
      const kat = escHtml(n.kategori || "info");
      return `<button type="button" class="notif-item${n.dibaca ? "" : " belum"}" data-notif-id="${n.id}" data-notif-url="${escHtml(n.tautan || "")}">
        <span class="notif-ik kat-${kat}" aria-hidden="true">${ikonKategoriNotif(n.kategori)}</span>
        <span class="notif-isi">
          <b>${escHtml(n.judul || "Pembaruan")}</b>
          <span>${escHtml(n.pesan)}</span>
          <small>${escHtml(waktuRelatif(n.tanggal))}</small>
        </span>
        ${n.dibaca ? "" : '<span class="notif-titik" aria-label="Belum dibaca"></span>'}
      </button>`;
    }).join("")}</div>`;

  panel.innerHTML = `<div class="notif-kepala">
      <div><b>Notifikasi</b><small>${belum > 0 ? belum + " belum dibaca" : "Semua sudah dibaca"}</small></div>
      ${belum > 0 ? `<button type="button" class="notif-baca-semua" id="notif-baca-semua">${ikon("cekSemua", 15)}<span>Tandai semua dibaca</span></button>` : ""}
    </div>
    ${isiHtml}`;
}

function pasangInteraksiNotif() {
  const wrap = document.getElementById("notif-wrap");
  const btn = document.getElementById("btn-notif");
  const panel = document.getElementById("panel-notif");
  if (!wrap || !btn || !panel) return;

  btn.addEventListener("click", async e => {
    e.stopPropagation();
    const akanBuka = panel.hidden;
    if (document.body.classList.contains("menu-buka") || document.body.classList.contains("nav-buka")) {
      aturNavMobile(false);
    }
    if (akanBuka) {
      await renderPanelNotif();
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    } else {
      tutupPanelNotif();
    }
  });

  panel.addEventListener("click", async e => {
    const btnSemua = e.target.closest("#notif-baca-semua");
    if (btnSemua) {
      await bacaSemuaNotifikasiAktif();
      perbaruiBadgeNotif(false);
      await renderPanelNotif();
      toast("Semua notifikasi ditandai sudah dibaca.", "info");
      return;
    }

    const item = e.target.closest("[data-notif-id]");
    if (item) {
      const id = Number(item.dataset.notifId);
      const url = item.dataset.notifUrl;
      await bacaNotifikasiAktif(id);
      perbaruiBadgeNotif(false);
      tutupPanelNotif();
      if (url) location.href = url;
      else await renderPanelNotif();
    }
  });

  document.addEventListener("click", e => {
    if (!panel.hidden && !wrap.contains(e.target)) tutupPanelNotif();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") tutupPanelNotif();
  });
}

// Posisi kurir belum bisa dilacak, jadi yang ditampilkan estimasi jam tiba. Dipakai di halaman pelanggan, admin, dan kurir.
// Pesanan baru dianggap selesai setelah admin memverifikasi (bukti antar untuk pesanan diantar, serah terima untuk ambil sendiri).
function tglSelesaiPesanan(p) { return new Date(p.tglSelesai || p.tanggal); }
function tandaiSelesai(p) { p.status = "Selesai"; p.tglSelesai = new Date().toISOString(); }

function infoEstimasi(p) {
  if (p.serah === "Ambil" || !p.estimasiTiba || !["Siap Dikirim", "Dikirim"].includes(p.status)) return "";
  const tgl = p.jadwal || p.tglButuh;
  return `<div class="kp-meta-blok"><span class="kp-meta-ik">${ikon("waktu", 16)}</span><div><small>Estimasi tiba</small><b>${tgl ? escHtml(fmtTanggal(tgl)) : "Jadwal aktif"}</b><span class="kp-meta-sub">Pukul ${escHtml(p.estimasiTiba)} WIB (posisi langsung belum tersedia)</span></div></div>`;
}

// Popup pemberitahuan, tampil sekali per pesanan: pelanggan tahu pesanannya sudah tiba,
// admin tahu ada bukti antar baru yang perlu diverifikasi.
function popupTertunda(u) {
  if (u.role === "pelanggan") {
    return db.pesanan.filter(p => p.pelanggan === u.username && p.status === "Terkirim" && !(p.dilihat && p.dilihat.pelanggan)).map(p => ({
      p: p, kunci: "pelanggan", judul: "Pesanan sudah tiba",
      teks: `Pesanan ${p.noInvoice} sudah tiba dan diverifikasi. Silakan konfirmasi pesanan diterima di halaman Pesanan Saya.`,
      tautan: "pesanan.html", label: "Konfirmasi di Pesanan"
    }));
  }
  if (u.role === "admin") {
    return db.pesanan.filter(p => p.status === "Dikirim" && Boolean(p.buktiAntar) && !(p.dilihat && p.dilihat.admin)).map(p => ({
      p: p, kunci: "admin", judul: "Bukti antar menunggu verifikasi",
      teks: `Kurir ${p.kurir || ""} mengunggah bukti antar untuk ${p.noInvoice} (${p.namaPelanggan}). Mohon diverifikasi.`,
      tautan: "admin-kirim.html", label: "Verifikasi sekarang"
    }));
  }
  return [];
}
function tampilPopup() {
  const u = userAktif();
  if (!u || document.querySelector(".popup-latar")) return;
  const antre = popupTertunda(u);
  if (antre.length === 0) return;
  const n = antre[0], latar = document.createElement("div");
  latar.className = "popup-latar";
  latar.innerHTML = `<div class="popup" role="dialog" aria-modal="true" aria-labelledby="popup-judul">
    <h2 id="popup-judul">${escHtml(n.judul)}</h2><p>${escHtml(n.teks)}</p>
    <div class="row"><a class="btn" href="${n.tautan}">${escHtml(n.label)}</a><button type="button" class="out" id="popup-tutup">Tutup</button></div></div>`;
  document.body.appendChild(latar);
  const tutup = () => {
    n.p.dilihat = n.p.dilihat || {}; n.p.dilihat[n.kunci] = true; simpan();
    latar.remove(); document.removeEventListener("keydown", esc); tampilPopup();
  };
  const esc = e => { if (e.key === "Escape") tutup(); };
  document.addEventListener("keydown", esc);
  latar.querySelector("#popup-tutup").addEventListener("click", tutup);
  latar.querySelector("a.btn").addEventListener("click", () => { n.p.dilihat = n.p.dilihat || {}; n.p.dilihat[n.kunci] = true; simpan(); });
  latar.querySelector("#popup-tutup").focus();
}

// Pengelompokan status untuk pewarnaan kartu pesanan.
const TAHAP_WARNA = {
  "Menunggu Pembayaran": "tunggu",
  "Menunggu Verifikasi": "tunggu",
  "Diterima": "olah",
  "Diproses": "olah",
  "Siap Dikirim": "siap",
  "Siap Diambil": "siap",
  "Dikirim": "jalan",
  "Terkirim": "jalan",
  "Selesai": "selesai",
  "Dibatalkan": "batal"
};

function cariMenuItemPesanan(d) {
  if (!d) return null;
  if (d.menuId) {
    const m = cariMenu(Number(d.menuId));
    if (m) return m;
  }
  const nama = String(d.nama || "").toLowerCase();
  return db.menu.find(m => m.nama.toLowerCase() === nama) || null;
}

function fmtTanggalSingkat(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function kartuPesanan(p, isiTambahan) {
  const ambil = p.serah === "Ambil";
  const batal = p.status === "Dibatalkan";
  const tahap = TAHAP_WARNA[p.status] || "tunggu";
  const tglBuat = fmtTanggalSingkat(p.tanggal);

  // 1. Progres stepper terhubung (desktop) & progres ringkas (HP)
  let blokProgres = "";
  if (batal) {
    blokProgres = `<div class="kp-batal-banner">
      ${ikon("batal", 18)}
      <div><b>Pesanan dibatalkan</b>${p.catatanBatal ? `<span>Alasan: ${escHtml(p.catatanBatal)}</span>` : ""}</div>
    </div>`;
  } else {
    const langkah = STATUS.filter(s => s !== "Dibatalkan" && (ambil ? !["Siap Dikirim", "Dikirim", "Terkirim"].includes(s) : s !== "Siap Diambil"));
    const posisi = Math.max(0, langkah.indexOf(p.status));
    const persen = langkah.length > 1 ? Math.round((posisi / (langkah.length - 1)) * 100) : 100;
    const berikutnya = posisi < langkah.length - 1 ? langkah[posisi + 1] : "";
    const langkahHtml = langkah.map((s, i) => {
      const cls = s === p.status ? "on" : i < posisi ? "lalu" : "nanti";
      const isiTitik = i < posisi ? ikon("cek", 12) : `<span>${i + 1}</span>`;
      return `<li class="${cls}"><span class="kp-titik">${isiTitik}</span><span class="kp-label">${escHtml(s)}</span></li>`;
    }).join("");
    blokProgres = `<div class="kp-progres">
      <div class="kp-progres-hp">
        <div class="kp-hp-atas"><span class="kp-hp-tahap">Tahap ${posisi + 1} dari ${langkah.length}</span><b>${escHtml(p.status)}</b></div>
        <div class="kp-bar"><span class="kp-bar-isi" style="width:${persen}%"></span></div>
        ${berikutnya ? `<small class="kp-hp-lanjut">Berikutnya: ${escHtml(berikutnya)}</small>` : `<small class="kp-hp-lanjut">Semua tahap selesai</small>`}
      </div>
      <ol class="kp-stepper" aria-label="Progres pesanan">${langkahHtml}</ol>
    </div>`;
  }

  // 2. Daftar item terstruktur (tanpa format x6)
  const detail = Array.isArray(p.detail) ? p.detail : [];
  let totalPorsi = 0;
  const itemHtml = detail.map(d => {
    const qty = Number(d.jumlah) || 0;
    totalPorsi += qty;
    const m = cariMenuItemPesanan(d);
    const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
    const adaHarga = typeof d.harga === "number" && Number.isFinite(d.harga);
    const sub = adaHarga ? d.harga * qty : null;
    const inisialItem = escHtml(String(d.nama || "?").trim().charAt(0).toUpperCase());
    const thumbHtml = m
      ? `<span class="kp-thumb"><span>${inisialItem}</span><img src="${fotoMenu(m)}" alt="" width="44" height="44" loading="lazy" onerror="this.remove()"></span>`
      : `<span class="kp-thumb"><span>${inisialItem}</span></span>`;
    return `<div class="kp-item">
      ${thumbHtml}
      <div class="kp-item-info">
        <b>${escHtml(d.nama)}</b>
        <div class="kp-item-meta">
          <span class="kp-qty-pil">${qty} ${escHtml(satuan)}</span>
          ${adaHarga ? `<span class="kp-harga-satuan">${rp(d.harga)} / ${escHtml(satuan)}</span>` : ""}
        </div>
      </div>
      ${sub !== null ? `<div class="kp-item-sub"><small>Subtotal</small><b>${rp(sub)}</b></div>` : ""}
    </div>`;
  }).join("");

  const totalStrip = `<div class="kp-total-strip">
    <div class="kp-total-meta">
      <small>Total pesanan</small>
      <div class="kp-total-pil">
        <span>${detail.length} menu</span>
        <span>${totalPorsi} porsi</span>
        ${p.metode ? `<span>${escHtml(p.metode)}</span>` : ""}
      </div>
    </div>
    <b class="kp-total-nilai">${rp(p.total)}</b>
  </div>`;

  // 3. Blok meta terstruktur (Jadwal, Metode Serah & Lokasi, Catatan, Produksi, Kurir/Estimasi)
  const metaBlok = [];
  if (p.tglButuh) {
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("kalender", 16)}</span>
      <div><small>Jadwal dibutuhkan</small><b>${escHtml(fmtTanggal(p.tglButuh))}</b>${p.jamButuh ? `<span class="kp-meta-sub">Pukul ${escHtml(p.jamButuh)} WIB</span>` : ""}</div>
    </div>`);
  }
  if (ambil) {
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("toko", 16)}</span>
      <div><small>Pengambilan</small><b>Ambil sendiri di dapur</b><span class="kp-meta-sub">${escHtml(KONTAK.alamat)}</span>${p.noTelp ? `<span class="kp-meta-sub">Kontak penerima: ${escHtml(p.noTelp)}</span>` : ""}</div>
    </div>`);
  } else if (p.alamat || p.serah) {
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("lokasi", 16)}</span>
      <div><small>Diantar kurir ke</small><b>${escHtml(p.alamat || "-")}</b>${p.noTelp ? `<span class="kp-meta-sub">Telp: ${escHtml(p.noTelp)}</span>` : ""}</div>
    </div>`);
  }
  if (p.catatanPesanan) {
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("catatan", 16)}</span>
      <div><small>Catatan pesanan</small><b>${escHtml(p.catatanPesanan)}</b></div>
    </div>`);
  }
  if (p.produksi && p.produksi.status && p.produksi.status !== "Belum dijadwalkan") {
    const jamProd = [p.produksi.jamMulai ? `Mulai ${p.produksi.jamMulai} WIB` : "", p.produksi.estimasiSelesai ? `Selesai ${p.produksi.estimasiSelesai} WIB` : ""].filter(Boolean).join(" · ");
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("produksi", 16)}</span>
      <div><small>Produksi</small><b>${escHtml(p.produksi.status)}</b>${p.produksi.jadwal ? `<span class="kp-meta-sub">Jadwal ${escHtml(fmtTanggal(p.produksi.jadwal))}${jamProd ? " · " + escHtml(jamProd) : ""}</span>` : (jamProd ? `<span class="kp-meta-sub">${escHtml(jamProd)}</span>` : "")}${p.produksi.catatan ? `<span class="kp-meta-sub">Catatan: ${escHtml(p.produksi.catatan)}</span>` : ""}</div>
    </div>`);
  }
  if (p.status === "Terkirim") {
    metaBlok.push(`<div class="kp-meta-blok kp-meta-info">
      <span class="kp-meta-ik">${ikon("kirim", 16)}</span>
      <div><small>Pengantaran</small><b>Sudah diantar${p.kurir ? " oleh " + escHtml(p.kurir) : ""}</b><span class="kp-meta-sub">Bukti antar terverifikasi — menunggu konfirmasi diterima</span></div>
    </div>`);
  } else if (p.kurir || (p.estimasiTiba && ["Siap Dikirim", "Dikirim"].includes(p.status))) {
    const tglEst = p.jadwal || p.tglButuh;
    const barisKurir = p.kurir ? `Kurir ${escHtml(p.kurir)}` : "Kurir ditugaskan";
    const subEst = p.status === "Dikirim" && p.buktiAntar
      ? "Bukti antar diunggah — menunggu verifikasi admin"
      : (p.estimasiTiba && ["Siap Dikirim", "Dikirim"].includes(p.status)
        ? `Estimasi tiba ${tglEst ? escHtml(fmtTanggal(tglEst)) + ", " : ""}pukul ${escHtml(p.estimasiTiba)} WIB`
        : (p.jadwal ? `Jadwal antar ${escHtml(fmtTanggal(p.jadwal))}` : ""));
    metaBlok.push(`<div class="kp-meta-blok">
      <span class="kp-meta-ik">${ikon("kirim", 16)}</span>
      <div><small>Pengiriman</small><b>${barisKurir}</b>${subEst ? `<span class="kp-meta-sub">${subEst}</span>` : ""}${p.catatanKirim ? `<span class="kp-meta-sub">Catatan kirim: ${escHtml(p.catatanKirim)}</span>` : ""}</div>
    </div>`);
  }

  const slotAksi = isiTambahan && String(isiTambahan).trim()
    ? `<div class="kp-aksi">${isiTambahan}</div>`
    : "";

  return `<article class="box pesanan" data-tahap="${tahap}">
    <header class="kp-kepala">
      <div class="kp-identitas">
        <div class="kp-invoice-baris">
          <span class="kp-invoice">${escHtml(p.noInvoice)}</span>
          ${tglBuat ? `<span class="kp-tanggal-pesan">${escHtml(tglBuat)}</span>` : ""}
        </div>
        <strong class="kp-pelanggan">${escHtml(p.namaPelanggan)}</strong>
      </div>
      <span class="lencana st-${tahap}">${escHtml(p.status)}</span>
    </header>
    ${blokProgres}
    <div class="kp-daftar-item">${itemHtml}</div>
    ${totalStrip}
    ${metaBlok.length ? `<div class="kp-meta-grid">${metaBlok.join("")}</div>` : ""}
    ${slotAksi}
  </article>`;
}
function daftarPesanan(daftar, fungsiIsi, pesanKosong) {
  if (daftar.length === 0) return `<div class="kosong">${pesanKosong}</div>`;
  return daftar.map(p => kartuPesanan(p, fungsiIsi(p))).join("");
}

// Modal pratinjau & cetak invoice pesanan (dipakai pelanggan di Pesanan Saya dan admin di Semua Pesanan).
function bukaModalInvoice(p) {
  if (!p || typeof document === "undefined") return;
  const lama = document.getElementById("modal-invoice-latar");
  if (lama) lama.remove();

  const ambil = p.serah === "Ambil";
  const tglPesan = fmtTanggalSingkat(p.tanggal) || "-";
  const tglAcara = p.tglButuh ? `${fmtTanggal(p.tglButuh)}${p.jamButuh ? `, pukul ${p.jamButuh} WIB` : ""}` : "-";
  const detail = Array.isArray(p.detail) ? p.detail : [];
  let totalPorsi = 0;

  const barisHtml = detail.map((d, idx) => {
    const qty = Number(d.jumlah) || 0;
    totalPorsi += qty;
    const m = cariMenuItemPesanan(d);
    const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
    const harga = Number(d.harga) || 0;
    return `<tr>
      <td>${idx + 1}</td>
      <td><b>${escHtml(d.nama)}</b></td>
      <td>${qty} ${escHtml(satuan)}</td>
      <td class="rata-kanan">${rp(harga)}</td>
      <td class="rata-kanan"><b>${rp(harga * qty)}</b></td>
    </tr>`;
  }).join("");

  const pelangganUser = db.users.find(x => x.username === p.pelanggan);
  const telp = p.noTelp || (pelangganUser && pelangganUser.noTelp) || "-";
  const lunas = !["Menunggu Pembayaran", "Menunggu Verifikasi", "Dibatalkan"].includes(p.status);
  const tahap = TAHAP_WARNA[p.status] || "tunggu";

  const latar = document.createElement("div");
  latar.className = "popup-latar popup-invoice-latar";
  latar.id = "modal-invoice-latar";
  latar.innerHTML = `<div class="popup popup-invoice" role="dialog" aria-modal="true" aria-labelledby="inv-judul">
    <div class="inv-toolbar no-print">
      <span class="lencana st-${tahap}">${escHtml(p.status)}</span>
      <div class="inv-toolbar-aksi">
        <button type="button" class="btn-kecil" id="inv-cetak">${ikon("cetak", 16)}<span>Cetak Invoice</span></button>
        <button type="button" class="out ikon-saja popup-tutup" id="inv-tutup" aria-label="Tutup invoice">${ikon("tutup", 18)}</button>
      </div>
    </div>

    <article class="invoice-lembar" id="lembar-invoice">
      <header class="inv-kop">
        <div class="inv-brand">
          <img class="inv-logo" src="img/brand/hanania-logo.png" alt="Hanania Food" width="900" height="315">
          <p class="inv-kontak">${escHtml(KONTAK.alamat)}<br>WhatsApp ${escHtml(KONTAK.telepon)} · ${escHtml(KONTAK.email)}</p>
        </div>
        <div class="inv-kode-blok">
          <small>INVOICE PESANAN</small>
          <h2 id="inv-judul">${escHtml(p.noInvoice)}</h2>
          <span>Tanggal pesan: ${escHtml(tglPesan)}</span>
          <span class="inv-stempel ${lunas ? "lunas" : (p.status === "Dibatalkan" ? "batal" : "")}">${escHtml(lunas ? "PEMBAYARAN TERVERIFIKASI" : p.status.toUpperCase())}</span>
        </div>
      </header>

      <div class="inv-meta-grid">
        <div class="inv-meta-kotak">
          <small>Ditagihkan kepada</small>
          <b>${escHtml(p.namaPelanggan)}</b>
          <span>Username: @${escHtml(p.pelanggan || "-")}</span>
          <span>WhatsApp / Telp: ${escHtml(telp)}</span>
        </div>
        <div class="inv-meta-kotak">
          <small>Jadwal &amp; penerimaan</small>
          <b>${escHtml(ambil ? "Ambil sendiri di dapur" : "Diantar kurir Hanania")}</b>
          <span>${escHtml(tglAcara)}</span>
          <span>${escHtml(ambil ? KONTAK.alamat : (p.alamat || "-"))}</span>
        </div>
      </div>

      ${p.catatanPesanan ? `<p class="inv-catatan"><strong>Catatan pesanan:</strong> ${escHtml(p.catatanPesanan)}</p>` : ""}

      <div class="inv-tabel-wrap">
        <table class="inv-tabel">
          <thead>
            <tr>
              <th>No</th>
              <th>Hidangan</th>
              <th>Jumlah</th>
              <th class="rata-kanan">Harga Satuan</th>
              <th class="rata-kanan">Subtotal</th>
            </tr>
          </thead>
          <tbody>${barisHtml}</tbody>
        </table>
      </div>

      <footer class="inv-bawah">
        <div class="inv-bayar-info">
          <small>Metode pembayaran</small>
          <b>${escHtml(p.metode || "Transfer BCA")}</b>
          <span>${p.metode === "QRIS" ? "QRIS Merchant Hanania Food" : "BCA 1234567890 a.n. Hanania Food"}</span>
          <span>Ringkasan: ${detail.length} menu, ${totalPorsi} porsi</span>
        </div>
        <div class="inv-total-box">
          <small>Total tagihan</small>
          <b>${rp(p.total)}</b>
        </div>
      </footer>
    </article>
  </div>`;

  document.body.appendChild(latar);
  const tutup = () => {
    document.removeEventListener("keydown", onEsc);
    if (gerakDikurangi()) { latar.remove(); return; }
    latar.classList.add("tutup");
    setTimeout(() => latar.remove(), 180);
  };
  const onEsc = e => { if (e.key === "Escape") tutup(); };
  document.addEventListener("keydown", onEsc);
  latar.addEventListener("click", e => { if (e.target === latar) tutup(); });
  latar.querySelector("#inv-tutup").addEventListener("click", tutup);
  latar.querySelector("#inv-cetak").addEventListener("click", () => window.print());
  latar.querySelector("#inv-cetak").focus();
}

// Modal alasan pembatalan pesanan custom dengan pilihan chip cepat + input teks.
function mintaBatalPesanan(p, role = "pelanggan") {
  const opsiAlasan = role === "admin"
    ? ["Stok bahan tidak mencukupi", "Jadwal produksi penuh", "Permintaan konfirmasi pelanggan", "Bukti pembayaran tidak valid"]
    : ["Jadwal acara berubah", "Ingin ubah jumlah atau menu", "Salah pilih metode pembayaran", "Acara dibatalkan"];

  return new Promise(selesai => {
    const latar = document.createElement("div");
    latar.className = "popup-latar";
    latar.innerHTML = `<div class="popup popup-batal" role="dialog" aria-modal="true" aria-labelledby="bt-judul">
      <div class="ak-header">
        <div>
          <h2 id="bt-judul">Batalkan pesanan ${escHtml((p && p.noInvoice) || "")}</h2>
          <p class="sub">Pilih alasan cepat atau tulis alasan pembatalan di bawah ini.</p>
        </div>
        <button type="button" class="out ikon-saja popup-tutup" id="bt-silang" aria-label="Tutup dialog">${ikon("tutup", 18)}</button>
      </div>
      <div class="batal-chips" role="group" aria-label="Pilihan alasan cepat">
        ${opsiAlasan.map(a => `<button type="button" class="batal-chip" data-alasan="${escHtml(a)}">${escHtml(a)}</button>`).join("")}
      </div>
      <label class="bt-label">Alasan pembatalan
        <textarea id="bt-isi" rows="3" maxlength="180" placeholder="Tulis alasan pembatalan minimal 3 karakter..."></textarea>
      </label>
      <p class="galat" id="bt-galat" hidden></p>
      <div class="row">
        <button type="button" class="bahaya" id="bt-ya">Ya, batalkan pesanan</button>
        <button type="button" class="out" id="bt-tidak">Kembali</button>
      </div>
    </div>`;

    document.body.appendChild(latar);
    const input = latar.querySelector("#bt-isi");
    const galat = latar.querySelector("#bt-galat");
    const tutup = hasil => {
      document.removeEventListener("keydown", onEsc);
      if (gerakDikurangi()) { latar.remove(); selesai(hasil); return; }
      latar.classList.add("tutup");
      setTimeout(() => { latar.remove(); selesai(hasil); }, 180);
    };
    const onEsc = e => { if (e.key === "Escape") tutup(null); };
    document.addEventListener("keydown", onEsc);
    latar.addEventListener("click", e => { if (e.target === latar) tutup(null); });
    latar.querySelector("#bt-silang").addEventListener("click", () => tutup(null));
    latar.querySelector("#bt-tidak").addEventListener("click", () => tutup(null));

    latar.querySelectorAll(".batal-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        latar.querySelectorAll(".batal-chip").forEach(x => x.classList.remove("on"));
        chip.classList.add("on");
        input.value = chip.dataset.alasan;
        galat.hidden = true;
      });
    });

    latar.querySelector("#bt-ya").addEventListener("click", () => {
      const nilai = bersihkan(input.value);
      if (!teksValid(nilai, 3)) {
        galat.textContent = "Alasan pembatalan minimal 3 karakter.";
        galat.hidden = false;
        input.focus();
        return;
      }
      tutup(nilai);
    });
    input.focus();
  });
}

function tampilStatistik() {
  const selesai = db.pesanan.filter(p => p.status === "Selesai");
  const total = selesai.reduce((t, p) => t + p.total, 0);
  document.getElementById("stat").innerHTML =
    kpi("pesanan", "Total pesanan", db.pesanan.length, "hijau") +
    kpi("waktu", "Menunggu verifikasi", db.pesanan.filter(p => p.status === "Menunggu Verifikasi").length, "jingga") +
    kpi("uang", "Penjualan selesai", rp(total), "merah");
}

// Kompres foto ke DataURL JPEG ringan via canvas agar aman tersimpan di localStorage mode mock.
function kompresFotoKeDataUrl(file, maxSisi = 1080, kualitas = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Berkas bukan gambar yang valid."));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxSisi || h > maxSisi) {
          const skala = Math.min(maxSisi / w, maxSisi / h);
          w = Math.round(w * skala);
          h = Math.round(h * skala);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", kualitas));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Menghasilkan CSV UTF-8 dengan BOM untuk ekspor laporan penjualan yang rapi dibuka di Excel.
function buatCsvLaporan(daftar) {
  const escCsv = v => {
    const teks = String(v ?? "").replace(/\r?\n/g, " ");
    return /[",;]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks;
  };
  const header = ["No Invoice", "Tanggal", "Pelanggan", "Jumlah Menu", "Total Porsi", "Metode Pembayaran", "Status", "Total (Rp)"];
  const baris = (Array.isArray(daftar) ? daftar : []).map(p => {
    const detail = Array.isArray(p.detail) ? p.detail : [];
    const totalPorsi = detail.reduce((t, d) => t + (Number(d.jumlah) || 0), 0);
    const tglStr = tglLokal(tglSelesaiPesanan(p));
    return [
      p.noInvoice,
      tglStr,
      p.namaPelanggan,
      detail.length,
      totalPorsi,
      p.metode || "Transfer BCA",
      p.status,
      Math.round(Number(p.total) || 0)
    ].map(escCsv).join(",");
  });
  return "\uFEFF" + [header.map(escCsv).join(","), ...baris].join("\r\n");
}

// Modal lightbox zoom untuk memeriksa foto bukti pembayaran atau bukti pengiriman secara penuh.
function bukaLightboxBukti(p, opsi = {}) {
  if (!p || typeof document === "undefined") return;
  const lama = document.getElementById("modal-lightbox-latar");
  if (lama) lama.remove();

  const adalahAntar = opsi.jenis === "antar";
  const src = adalahAntar ? (p.buktiAntarData || "") : (p.buktiData || "");
  const namaBerkas = adalahAntar ? (p.buktiAntar || "") : (p.bukti || "");
  const catatanFoto = adalahAntar ? (p.catatanSerahTerima || "") : (p.catatanBayar || "");
  const judul = adalahAntar
    ? `Bukti pengiriman ${p.noInvoice}`
    : `Bukti pembayaran ${p.noInvoice}`;
  const sub = adalahAntar
    ? `Kurir: ${p.kurir || "-"} · ${p.tglAntar ? (waktuRelatif(p.tglAntar) || fmtTanggalSingkat(p.tglAntar)) : "-"}`
    : `${p.metode || "Transfer BCA"} · ${rp(p.total)} · ${p.namaPengirim ? "Pengirim: " + p.namaPengirim : "Pelanggan: " + p.namaPelanggan}`;

  const latar = document.createElement("div");
  latar.className = "popup-latar";
  latar.id = "modal-lightbox-latar";
  latar.innerHTML = `<div class="popup popup-lightbox" role="dialog" aria-modal="true" aria-labelledby="lb-judul">
    <div class="lightbox-bar">
      <div>
        <h2 id="lb-judul">${escHtml(judul)}</h2>
        <p class="sub">${escHtml(sub)}</p>
      </div>
      <div class="lightbox-aksi">
        ${src ? `<button type="button" class="out btn-kecil" id="lb-zoom">${ikon("zoom", 16)}<span>Perbesar</span></button>` : ""}
        <button type="button" class="out ikon-saja popup-tutup" id="lb-tutup" aria-label="Tutup pratinjau">${ikon("tutup", 18)}</button>
      </div>
    </div>
    <div class="lightbox-img-wrap" id="lb-wrap">
      ${src
        ? `<img src="${src}" alt="${escHtml(judul)}" id="lb-img">`
        : `<div class="lightbox-kosong"><b>${escHtml(namaBerkas || "Berkas bukti tidak memiliki pratinjau gambar")}</b><small>Pratinjau gambar langsung tersedia untuk unggahan foto bukti.</small></div>`}
    </div>
    ${namaBerkas || catatanFoto ? `<p class="lightbox-file">${namaBerkas ? `Nama berkas: <b>${escHtml(namaBerkas)}</b>` : ""}${catatanFoto ? `${namaBerkas ? " · " : ""}Catatan: ${escHtml(catatanFoto)}` : ""}</p>` : ""}
  </div>`;

  document.body.appendChild(latar);
  const tutup = () => {
    document.removeEventListener("keydown", onEsc);
    if (gerakDikurangi()) { latar.remove(); return; }
    latar.classList.add("tutup");
    setTimeout(() => latar.remove(), 180);
  };
  const onEsc = e => { if (e.key === "Escape") tutup(); };
  document.addEventListener("keydown", onEsc);
  latar.addEventListener("click", e => { if (e.target === latar) tutup(); });
  latar.querySelector("#lb-tutup").addEventListener("click", tutup);

  const btnZoom = latar.querySelector("#lb-zoom");
  const img = latar.querySelector("#lb-img");
  if (btnZoom && img) {
    btnZoom.addEventListener("click", () => {
      const diperbesar = img.classList.toggle("zoom");
      btnZoom.querySelector("span").textContent = diperbesar ? "Ukuran normal" : "Perbesar";
    });
  }
  latar.querySelector("#lb-tutup").focus();
}
