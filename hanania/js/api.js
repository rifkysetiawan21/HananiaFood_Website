// Layer komunikasi API terpusat untuk frontend Hanania Food.
// Ubah USE_MOCK menjadi false saat menyambungkan ke backend Laravel atau Java (Spring Boot).
const API_CONFIG = {
  USE_MOCK: true,
  API_BASE: "/api"
};

function okRes(data, message = "OK", status = 200) {
  return Promise.resolve({ ok: true, status, message, data, errors: null });
}

function errRes(message, status = 400, errors = null) {
  return Promise.resolve({ ok: false, status, message, data: null, errors });
}

async function request(method, path, body = null, opsi = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = Object.assign({ Accept: "application/json" }, opsi.headers || {});
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const init = {
    method,
    headers,
    credentials: "same-origin"
  };
  if (body && method !== "GET" && method !== "HEAD") {
    init.body = isForm ? body : JSON.stringify(body);
  }

  try {
    const res = await fetch(API_CONFIG.API_BASE + path, init);
    let json = null;
    try { json = await res.json(); } catch (_) { json = null; }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message: (json && json.message) || "Permintaan gagal diproses.",
        data: null,
        errors: (json && json.errors) || null
      };
    }
    return {
      ok: true,
      status: res.status,
      message: (json && json.message) || "OK",
      data: json && "data" in json ? json.data : json,
      errors: null
    };
  } catch (err) {
    return { ok: false, status: 0, message: "Tidak dapat terhubung ke server.", data: null, errors: null };
  }
}

function qs(obj) {
  const p = new URLSearchParams();
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  });
  const s = p.toString();
  return s ? "?" + s : "";
}

function formatUserPublic(u) {
  if (!u) return null;
  return {
    username: u.username,
    nama: u.nama,
    role: u.role,
    noTelp: u.noTelp || "",
    alamat: u.alamat || "",
    kendaraan: u.kendaraan || "",
    tersedia: u.role === "kurir" ? u.tersedia !== false : undefined,
    aktif: u.aktif !== false
  };
}

const API = {
  config: API_CONFIG,
  request,

  auth: {
    async login(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/auth/login", payload);
      const username = bersihkan(payload && payload.username);
      const password = String((payload && payload.password) || "");
      const u = db.users.find(x => x.username === username);
      if (!u || u.password !== password) return errRes("Username atau kata sandi salah", 401);
      if (u.aktif === false) return errRes("Akun belum diaktifkan admin", 403);
      db.sesi = u.username;
      simpan();
      return okRes({ user: formatUserPublic(u) }, "Berhasil masuk");
    },

    async register(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/auth/register", payload);
      const nama = bersihkan(payload && payload.nama);
      const username = bersihkan(payload && payload.username);
      const password = String((payload && payload.password) || "");
      const noTelp = bersihkan(payload && payload.noTelp);
      const alamat = bersihkan(payload && payload.alamat);
      const setuju = !!(payload && payload.setujuDataPribadi);
      if (!teksValid(nama, 2)) return errRes("Nama lengkap minimal 2 karakter", 422);
      if (!teksValid(username, 3) || /\s/.test(username)) return errRes("Username minimal 3 karakter tanpa spasi", 422);
      if (password.length < 3) return errRes("Kata sandi minimal 3 karakter", 422);
      if (!teksValid(noTelp, 8) || !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) return errRes("Nomor telepon tidak valid", 422);
      if (!teksValid(alamat, 5)) return errRes("Alamat lengkap minimal 5 karakter", 422);
      if (!setuju) return errRes("Persetujuan data pribadi wajib dicentang", 422);
      if (db.users.some(x => x.username.toLowerCase() === username.toLowerCase())) return errRes("Username sudah dipakai", 409);
      const baru = { username, nama, password, role: "pelanggan", noTelp, alamat, setujuDataPribadi: true, aktif: false };
      db.users.push(baru);
      simpan();
      return okRes({ user: formatUserPublic(baru) }, "Pendaftaran berhasil, menunggu aktivasi admin", 201);
    },

    async logout() {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/auth/logout");
      db.sesi = null;
      simpan();
      return okRes(null, "Berhasil keluar");
    },

    async me() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/auth/me");
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      return okRes({ user: formatUserPublic(u) });
    },

    async updateProfile(payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", "/auth/profile", payload);
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      const nama = bersihkan(payload && payload.nama);
      const noTelp = bersihkan(payload && payload.noTelp);
      if (!teksValid(nama, 2)) return errRes("Nama lengkap minimal 2 karakter", 422);
      if (noTelp && !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) return errRes("Nomor telepon tidak valid", 422);
      if (u.role === "pelanggan") {
        const alamat = bersihkan(payload && payload.alamat);
        if (!teksValid(alamat, 5)) return errRes("Alamat pengiriman minimal 5 karakter", 422);
        u.alamat = alamat;
      }
      u.nama = nama;
      u.noTelp = noTelp;
      simpan();
      return okRes({ user: formatUserPublic(u) }, "Profil diperbarui");
    },

    async ubahPassword(payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", "/auth/password", payload);
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      if (!payload || u.password !== payload.passwordLama) return errRes("Kata sandi lama salah", 400);
      if (!payload.passwordBaru || payload.passwordBaru.length < 3) return errRes("Kata sandi baru minimal 3 karakter", 422);
      u.password = payload.passwordBaru;
      simpan();
      return okRes(null, "Kata sandi diperbarui");
    }
  },

  menu: {
    async list(filter = {}) {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/menu" + qs(filter));
      const kata = String(filter.q || "").toLowerCase().trim();
      const kat = filter.kategori || "";
      const hanyaTersedia = filter.tersedia === true || filter.tersedia === "true";
      const list = db.menu.filter(m =>
        (!hanyaTersedia || menuTersedia(m)) &&
        (!kat || m.kategori === kat) &&
        (!kata || m.nama.toLowerCase().includes(kata))
      ).map(m => Object.assign({}, m, { hargaTampil: hargaMenu(m), tersediaEfektif: menuTersedia(m) }));
      return okRes(list);
    },

    async create(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/admin/menu", payload);
      const nama = bersihkan(payload && payload.nama);
      if (!nama) return errRes("Nama menu wajib diisi", 422);
      if (db.menu.some(m => m.nama.toLowerCase() === nama.toLowerCase())) return errRes("Nama menu sudah dipakai", 409);
      const baru = {
        id: db.nextMenu++,
        nama,
        kategori: payload.kategori || "Nasi Box",
        harga: Number(payload.harga) || 0,
        deskripsi: bersihkan(payload.deskripsi),
        tersedia: payload.tersedia !== false
      };
      if (baru.kategori === "Paket") {
        baru.isi = Array.isArray(payload.isi) ? payload.isi.map(Number).filter(Boolean) : [];
        if (baru.isi.length === 0) return errRes("Pilih minimal satu menu isi paket", 422);
        baru.diskon = Math.min(90, Math.max(0, Number(payload.diskon) || 0));
        baru.minimalPorsi = Math.max(1, Number(payload.minimalPorsi) || 10);
        baru.harga = 0;
      } else {
        baru.satuan = bersihkan(payload.satuan) || satuanBawaan(baru.kategori);
        baru.stok = Math.max(0, typeof payload.stok === "number" ? payload.stok : (Number(payload.stok) || 0));
      }
      if (payload.foto) baru.foto = payload.foto;
      db.menu.push(baru);
      simpan();
      return okRes(baru, "Menu ditambahkan", 201);
    },

    async update(id, payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", `/admin/menu/${id}`, payload);
      const m = cariMenu(Number(id));
      if (!m) return errRes("Menu tidak ditemukan", 404);
      if (payload.nama !== undefined) m.nama = bersihkan(payload.nama);
      if (payload.deskripsi !== undefined) m.deskripsi = bersihkan(payload.deskripsi);
      if (payload.tersedia !== undefined) m.tersedia = !!payload.tersedia;
      if (payload.kategori !== undefined) m.kategori = payload.kategori;
      if (m.kategori !== "Paket") {
        if (payload.harga !== undefined) m.harga = Number(payload.harga) || 0;
        if (payload.satuan !== undefined) m.satuan = bersihkan(payload.satuan) || satuanBawaan(m.kategori);
        if (payload.stok !== undefined) m.stok = Math.max(0, Number(payload.stok) || 0);
        delete m.isi; delete m.diskon; delete m.minimalPorsi;
      } else {
        if (Array.isArray(payload.isi)) {
          const isi = payload.isi.map(Number).filter(Boolean);
          if (isi.length === 0) return errRes("Pilih minimal satu menu isi paket", 422);
          m.isi = isi;
        }
        if (payload.diskon !== undefined) m.diskon = Math.min(90, Math.max(0, Number(payload.diskon) || 0));
        if (payload.minimalPorsi !== undefined) m.minimalPorsi = Math.max(1, Number(payload.minimalPorsi) || 1);
        m.harga = 0;
      }
      if (payload.foto) m.foto = payload.foto;
      simpan();
      return okRes(m, "Menu diperbarui");
    },

    async remove(id) {
      if (!API_CONFIG.USE_MOCK) return request("DELETE", `/admin/menu/${id}`);
      const numId = Number(id);
      if (!cariMenu(numId)) return errRes("Menu tidak ditemukan", 404);
      if (db.menu.some(x => Array.isArray(x.isi) && x.isi.includes(numId))) {
        return errRes("Menu masih dipakai di dalam paket catering", 409);
      }
      db.menu = db.menu.filter(m => m.id !== numId);
      for (const u in db.keranjang) db.keranjang[u] = db.keranjang[u].filter(i => i.id !== numId);
      simpan();
      return okRes(null, "Menu dihapus");
    }
  },

  keranjang: {
    async get() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/keranjang");
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      const items = (db.keranjang[u.username] || []).filter(i => cariMenu(i.id)).map(i => {
        const m = cariMenu(i.id);
        const harga = hargaMenu(m);
        return {
          menuId: m.id,
          nama: m.nama,
          kategori: m.kategori,
          satuan: m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori)),
          stok: m.kategori === "Paket" ? null : (Number(m.stok) || 0),
          minimalPorsi: m.kategori === "Paket" ? (Number(m.minimalPorsi) || 1) : 1,
          diskon: m.kategori === "Paket" ? (Number(m.diskon) || 0) : 0,
          foto: fotoMenu(m),
          jumlah: i.jumlah,
          harga,
          subtotal: harga * i.jumlah,
          tersedia: menuTersedia(m)
        };
      });
      const total = items.filter(i => i.tersedia).reduce((t, i) => t + i.subtotal, 0);
      return okRes({ items, total });
    },

    async setItem(menuId, jumlah) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", "/keranjang/items", { menuId, jumlah });
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      const m = cariMenu(Number(menuId));
      if (!m) return errRes("Menu tidak ditemukan", 404);
      db.keranjang[u.username] = db.keranjang[u.username] || [];
      const list = db.keranjang[u.username];
      const idx = list.findIndex(x => x.id === m.id);
      const qty = Math.round(Number(jumlah));
      if (qty <= 0) {
        if (idx >= 0) list.splice(idx, 1);
      } else {
        if (!menuTersedia(m)) return errRes("Menu sedang kosong", 422);
        if (m.kategori !== "Paket" && typeof m.stok === "number" && qty > m.stok) {
          return errRes(`Stok ${m.nama} tersisa ${m.stok} ${m.satuan || "porsi"}`, 422);
        }
        if (idx >= 0) list[idx].jumlah = qty;
        else list.push({ id: m.id, jumlah: qty });
      }
      simpan();
      return API.keranjang.get();
    }
  },

  pesanan: {
    async list(filter = {}) {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/pesanan" + qs(filter));
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      let hasil = db.pesanan.slice();
      if (u.role === "pelanggan") hasil = hasil.filter(p => p.pelanggan === u.username);
      if (u.role === "kurir") hasil = hasil.filter(p => p.kurir === u.nama || p.kurirUsername === u.username);
      if (filter.status) hasil = hasil.filter(p => p.status === filter.status);
      if (filter.q) {
        const kata = String(filter.q).toLowerCase().trim();
        hasil = hasil.filter(p => p.noInvoice.toLowerCase().includes(kata) || p.namaPelanggan.toLowerCase().includes(kata));
      }
      return okRes(hasil.reverse());
    },

    async checkout(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/pesanan/checkout", payload);
      const u = userAktif();
      if (!u || u.role !== "pelanggan") return errRes("Hanya pelanggan yang dapat checkout", 403);
      const items = (db.keranjang[u.username] || []).filter(i => cariMenu(i.id));
      if (!items.length) return errRes("Keranjang kosong", 422);
      if (items.some(i => !menuTersedia(cariMenu(i.id)))) return errRes("Ada menu yang tidak tersedia", 422);
      const detail = items.map(i => ({ menuId: i.id, nama: cariMenu(i.id).nama, jumlah: i.jumlah, harga: hargaMenu(cariMenu(i.id)) }));
      const total = detail.reduce((t, d) => t + d.harga * d.jumlah, 0);
      const id = db.nextPesanan++;
      const baru = {
        id,
        noInvoice: "INV-" + String(id).padStart(4, "0"),
        pelanggan: u.username,
        namaPelanggan: u.nama,
        detail,
        alamat: payload.serah === "Antar" ? bersihkan(payload.alamat) : "",
        serah: payload.serah || "Antar",
        tglButuh: payload.tglButuh,
        jamButuh: payload.jamButuh,
        tanggal: new Date().toISOString(),
        total,
        metode: payload.metode || "Transfer Bank",
        status: "Menunggu Pembayaran",
        bukti: "",
        catatan: "",
        kurir: "",
        jadwal: ""
      };
      db.pesanan.push(baru);
      db.keranjang[u.username] = [];
      simpan();
      return okRes(baru, "Pesanan dibuat", 201);
    },

    async batalkan(id, alasan) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/pesanan/${id}/batal`, { alasan });
      const u = userAktif();
      const p = cariPesanan(Number(id));
      if (!u || !p) return errRes("Pesanan tidak ditemukan", 404);
      if (u.role === "pelanggan" && p.pelanggan !== u.username) return errRes("Akses ditolak", 403);
      if (!["Menunggu Pembayaran", "Menunggu Verifikasi"].includes(p.status) && u.role !== "admin") {
        return errRes("Pesanan yang sudah diproses tidak bisa dibatalkan pelanggan", 409);
      }
      p.status = "Dibatalkan";
      p.catatanBatal = bersihkan(alasan) || "Dibatalkan";
      simpan();
      return okRes(p, "Pesanan dibatalkan");
    }
  },

  pembayaran: {
    async unggahBukti(pesananId, formData) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/pesanan/${pesananId}/pembayaran/bukti`, formData);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      const namaFile = formData && formData.get ? (formData.get("bukti")?.name || formData.get("namaFile")) : formData.namaFile;
      if (!namaFile) return errRes("File bukti wajib diunggah", 422);
      p.bukti = String(namaFile);
      p.catatan = "";
      p.status = "Menunggu Verifikasi";
      simpan();
      return okRes(p, "Bukti pembayaran dikirim");
    },

    async verifikasi(pesananId, diterima, catatan = "") {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/pembayaran/verifikasi`, { diterima, catatan });
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (diterima) {
        p.status = "Diterima";
        p.catatan = "";
      } else {
        p.status = "Menunggu Pembayaran";
        p.catatan = bersihkan(catatan) || "tidak sesuai";
      }
      simpan();
      return okRes(p, diterima ? "Pembayaran diterima" : "Pembayaran ditolak");
    }
  },

  produksi: {
    async simpanStatus(pesananId, payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", `/admin/pesanan/${pesananId}/produksi`, payload);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      p.produksi = {
        jadwal: payload.jadwal || "",
        status: payload.status || "Belum dijadwalkan",
        catatan: bersihkan(payload.catatan)
      };
      if (p.produksi.status === "Selesai dikemas") p.status = p.serah === "Ambil" ? "Siap Diambil" : "Siap Dikirim";
      else if (p.produksi.status === "Sedang diproses") p.status = "Diproses";
      else p.status = "Diterima";
      simpan();
      return okRes(p, "Status produksi disimpan");
    }
  },

  pengiriman: {
    async tetapkanKurir(pesananId, payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", `/admin/pesanan/${pesananId}/pengiriman`, payload);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      p.kurir = payload.kurir;
      p.jadwal = payload.jadwal || p.tglButuh || tglLokal(new Date());
      p.estimasiTiba = payload.estimasiTiba;
      simpan();
      return okRes(p, "Kurir ditetapkan");
    },

    async verifikasiAntar(pesananId, diterima, catatan = "") {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/pengiriman/verifikasi`, { diterima, catatan });
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (diterima) {
        tandaiSelesai(p);
      } else {
        p.status = "Dikirim";
        p.catatanAntar = bersihkan(catatan) || "bukti kurang jelas";
      }
      simpan();
      return okRes(p, diterima ? "Pesanan selesai" : "Bukti antar ditolak");
    }
  },

  pelanggan: {
    async list() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/admin/pelanggan");
      return okRes(db.users.filter(u => u.role === "pelanggan").map(formatUserPublic));
    },

    async setAktif(username, aktif) {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", `/admin/pelanggan/${encodeURIComponent(username)}/status`, { aktif });
      const u = db.users.find(x => x.username === username && x.role === "pelanggan");
      if (!u) return errRes("Pelanggan tidak ditemukan", 404);
      u.aktif = !!aktif;
      simpan();
      return okRes(formatUserPublic(u), u.aktif ? "Akun diaktifkan" : "Akun dinonaktifkan");
    },

    async resetPassword(username, passwordBaru) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pelanggan/${encodeURIComponent(username)}/reset-password`, { passwordBaru });
      const u = db.users.find(x => x.username === username && x.role === "pelanggan");
      if (!u) return errRes("Pelanggan tidak ditemukan", 404);
      if (!passwordBaru || passwordBaru.length < 3) return errRes("Kata sandi minimal 3 karakter", 422);
      u.password = passwordBaru;
      simpan();
      return okRes(null, "Kata sandi pelanggan direset");
    }
  },

  laporan: {
    async penjualan(filter = {}) {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/admin/laporan/penjualan" + qs(filter));
      const data = db.pesanan.filter(p => {
        if (p.status !== "Selesai") return false;
        const tgl = tglLokal(tglSelesaiPesanan(p));
        if (filter.dari && tgl < filter.dari) return false;
        if (filter.sampai && tgl > filter.sampai) return false;
        return true;
      });
      const totalPenjualan = data.reduce((t, p) => t + p.total, 0);
      return okRes({ daftarPesanan: data, jumlahPesanan: data.length, totalPenjualan });
    }
  },

  notifikasi: {
    async list() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/notifikasi");
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      return okRes(db.notifikasi.filter(n => n.tujuan === u.username || n.tujuan === "semua").slice().reverse());
    },

    async tandaiDibaca(id) {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", `/notifikasi/${id}/baca`);
      tandaiNotifikasiDibaca(Number(id));
      return okRes(null, "Ditandai dibaca");
    }
  }
};

if (typeof window !== "undefined") window.API = API;
if (typeof module !== "undefined" && module.exports) module.exports = { API_CONFIG, API };
