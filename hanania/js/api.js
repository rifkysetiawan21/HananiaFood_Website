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
        hasil = hasil.filter(p =>
          p.noInvoice.toLowerCase().includes(kata) ||
          p.namaPelanggan.toLowerCase().includes(kata) ||
          (Array.isArray(p.detail) && p.detail.some(d => String(d.nama || "").toLowerCase().includes(kata)))
        );
      }
      return okRes(hasil.reverse());
    },

    async checkout(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/pesanan/checkout", payload);
      const u = userAktif();
      if (!u || u.role !== "pelanggan") return errRes("Hanya pelanggan yang dapat checkout", 403);
      const items = (db.keranjang[u.username] || []).filter(i => cariMenu(i.id));
      if (!items.length) return errRes("Keranjang kosong", 422);

      for (const i of items) {
        const m = cariMenu(i.id);
        if (!menuTersedia(m)) return errRes(`${m.nama} sedang tidak tersedia`, 422);
        if (m.kategori === "Paket") {
          const minPorsi = Number(m.minimalPorsi) || 1;
          if (i.jumlah < minPorsi) {
            return errRes(`${m.nama} minimal pemesanan ${minPorsi} porsi`, 422);
          }
        } else if (typeof m.stok === "number" && i.jumlah > m.stok) {
          return errRes(`Stok ${m.nama} tersisa ${m.stok} ${m.satuan || satuanBawaan(m.kategori)}`, 422);
        }
      }

      const serah = payload && payload.serah === "Ambil" ? "Ambil" : "Antar";
      const tglButuh = bersihkan(payload && payload.tglButuh);
      const jamButuh = bersihkan(payload && payload.jamButuh);
      const noTelp = bersihkan(payload && payload.noTelp);
      const alamat = serah === "Antar" ? bersihkan(payload && payload.alamat) : "";
      const catatanPesanan = bersihkan(payload && payload.catatanPesanan);
      const metode = bersihkan((payload && payload.metode) || "Transfer BCA");

      if (!tglButuh || tglButuh < tglMinimal()) {
        return errRes("Tanggal minimal H-" + LAYANAN.hariMinimal + " (" + fmtTanggal(tglMinimal()) + ")", 422);
      }
      if (LAYANAN.hariLibur.includes(new Date(tglButuh + "T00:00").getDay())) {
        return errRes("Hari Minggu libur. Pilih tanggal Senin sampai Sabtu.", 422);
      }
      if (!jamButuh || jamButuh < LAYANAN.jamBuka || jamButuh > LAYANAN.jamTutup) {
        return errRes("Jam dibutuhkan harus antara " + LAYANAN.jamBuka + " dan " + LAYANAN.jamTutup + " WIB", 422);
      }
      if (!teksValid(noTelp, 8) || !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) {
        return errRes("Nomor WhatsApp/telepon penerima tidak valid", 422);
      }
      if (serah === "Antar" && !teksValid(alamat, 5)) {
        return errRes("Alamat pengiriman minimal 5 karakter", 422);
      }

      // Hanya isi profil jika sebelumnya kosong; pengeditan khusus pesanan tidak menimpa profil tersimpan.
      if (!u.noTelp) u.noTelp = noTelp;
      if (serah === "Antar" && !u.alamat) u.alamat = alamat;

      const detail = items.map(i => {
        const m = cariMenu(i.id);
        const satuan = m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori));
        if (m.kategori !== "Paket" && typeof m.stok === "number") {
          m.stok = Math.max(0, m.stok - i.jumlah);
        }
        return {
          menuId: m.id,
          nama: m.nama,
          kategori: m.kategori,
          satuan,
          jumlah: i.jumlah,
          harga: hargaMenu(m)
        };
      });
      const total = detail.reduce((t, d) => t + d.harga * d.jumlah, 0);
      const id = db.nextPesanan++;
      const baru = {
        id,
        noInvoice: "INV-" + String(id).padStart(4, "0"),
        pelanggan: u.username,
        namaPelanggan: u.nama,
        noTelp,
        detail,
        alamat,
        serah,
        tglButuh,
        jamButuh,
        tanggal: new Date().toISOString(),
        total,
        metode,
        catatanPesanan,
        stokDikurangi: true,
        stokDikembalikan: false,
        status: "Menunggu Pembayaran",
        bukti: "",
        catatan: "",
        kurir: "",
        jadwal: ""
      };
      db.pesanan.push(baru);
      db.keranjang[u.username] = [];
      tambahNotifikasi({
        tujuan: "role:admin",
        judul: "Pesanan baru masuk",
        pesan: `${baru.noInvoice} dari ${u.nama} senilai ${rp(total)}.`,
        tautan: "admin-pesanan.html",
        kategori: "pesanan"
      });
      simpan();
      return okRes(baru, "Pesanan dibuat", 201);
    },

    async batal(id, alasan) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/pesanan/${id}/batal`, { alasan });
      const u = userAktif();
      const p = cariPesanan(Number(id));
      if (!u || !p) return errRes("Pesanan tidak ditemukan", 404);
      if (u.role === "pelanggan" && p.pelanggan !== u.username) return errRes("Akses ditolak", 403);
      if (p.status === "Dibatalkan" || p.status === "Selesai") {
        return errRes("Pesanan sudah berstatus " + p.status, 409);
      }
      if (u.role === "pelanggan" && !["Menunggu Pembayaran", "Menunggu Verifikasi"].includes(p.status)) {
        return errRes("Pesanan yang sudah diproses tidak bisa dibatalkan pelanggan", 409);
      }
      if (u.role !== "admin" && u.role !== "pelanggan") return errRes("Akses ditolak", 403);

      const alasanBersih = bersihkan(alasan);
      if (!teksValid(alasanBersih, 3)) return errRes("Alasan pembatalan minimal 3 karakter", 422);

      if (p.stokDikurangi !== false && !p.stokDikembalikan && Array.isArray(p.detail)) {
        p.detail.forEach(d => {
          const m = d.menuId ? cariMenu(Number(d.menuId)) : db.menu.find(x => x.nama === d.nama);
          if (m && m.kategori !== "Paket" && typeof m.stok === "number") {
            m.stok += Number(d.jumlah) || 0;
          }
        });
        p.stokDikembalikan = true;
      }

      p.status = "Dibatalkan";
      p.catatanBatal = alasanBersih;
      p.tglBatal = new Date().toISOString();
      p.dibatalkanOleh = u.role;
      if (u.role === "pelanggan") {
        tambahNotifikasi({
          tujuan: "role:admin",
          judul: "Pesanan dibatalkan pelanggan",
          pesan: `${p.noInvoice} dibatalkan oleh ${p.namaPelanggan}: ${alasanBersih}.`,
          tautan: "admin-pesanan.html",
          kategori: "peringatan"
        });
      } else {
        tambahNotifikasi({
          tujuan: p.pelanggan,
          judul: "Pesanan dibatalkan admin",
          pesan: `${p.noInvoice} dibatalkan. Alasan: ${alasanBersih}.`,
          tautan: "pesanan.html",
          kategori: "peringatan"
        });
      }
      simpan();
      return okRes(p, "Pesanan dibatalkan");
    },

    async batalkan(id, alasan) {
      return API.pesanan.batal(id, alasan);
    },

    async selesai(id) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/pesanan/${id}/selesai`);
      const u = userAktif();
      const p = cariPesanan(Number(id));
      if (!u || !p) return errRes("Pesanan tidak ditemukan", 404);
      if (u.role === "pelanggan") {
        if (p.pelanggan !== u.username) return errRes("Akses ditolak", 403);
        if (p.status !== "Terkirim") return errRes("Pesanan hanya bisa dikonfirmasi saat sudah berstatus Terkirim", 409);
      } else if (u.role === "admin") {
        if (!["Terkirim", "Siap Diambil"].includes(p.status)) {
          return errRes("Pesanan hanya bisa diselesaikan dari status Terkirim atau Siap Diambil", 409);
        }
      } else {
        return errRes("Akses ditolak", 403);
      }
      tandaiSelesai(p);
      p.dikonfirmasiOleh = u.role;
      if (u.role === "pelanggan") {
        tambahNotifikasi({
          tujuan: "role:admin",
          judul: "Pesanan dikonfirmasi diterima",
          pesan: `${p.noInvoice} sudah dikonfirmasi diterima oleh ${p.namaPelanggan}.`,
          tautan: "admin-pesanan.html",
          kategori: "sukses"
        });
      } else {
        tambahNotifikasi({
          tujuan: p.pelanggan,
          judul: "Pesanan selesai",
          pesan: `${p.noInvoice} telah ditandai selesai. Terima kasih sudah memesan di Hanania Food.`,
          tautan: "pesanan.html",
          kategori: "sukses"
        });
      }
      simpan();
      return okRes(p, "Pesanan selesai");
    }
  },

  pembayaran: {
    async ubahMetode(pesananId, metode) {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", `/pesanan/${pesananId}/pembayaran/metode`, { metode });
      const u = userAktif();
      const p = cariPesanan(Number(pesananId));
      if (!u || !p) return errRes("Pesanan tidak ditemukan", 404);
      if (u.role === "pelanggan" && p.pelanggan !== u.username) return errRes("Akses ditolak", 403);
      if (p.status !== "Menunggu Pembayaran") return errRes("Metode pembayaran hanya dapat diubah sebelum verifikasi", 409);
      const metodeBersih = bersihkan(metode);
      if (!["Transfer BCA", "Transfer Bank", "QRIS"].includes(metodeBersih)) {
        return errRes("Metode pembayaran tidak dikenali", 422);
      }
      p.metode = metodeBersih;
      simpan();
      return okRes(p, "Metode pembayaran diperbarui");
    },

    async unggahBukti(pesananId, payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/pesanan/${pesananId}/pembayaran/bukti`, payload);
      const u = userAktif();
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (u && u.role === "pelanggan" && p.pelanggan !== u.username) return errRes("Akses ditolak", 403);
      if (p.status !== "Menunggu Pembayaran") {
        return errRes("Unggah bukti hanya tersedia untuk pesanan berstatus Menunggu Pembayaran", 409);
      }
      const isForm = typeof FormData !== "undefined" && payload instanceof FormData;
      const fileObj = isForm ? payload.get("bukti") : null;
      const namaFile = bersihkan(isForm ? ((fileObj && fileObj.name) || payload.get("namaFile")) : (payload && payload.namaFile));
      const dataUrlRaw = String(isForm ? (payload.get("dataUrl") || "") : ((payload && payload.dataUrl) || ""));
      const namaPengirim = bersihkan(isForm ? (payload.get("namaPengirim") || "") : ((payload && payload.namaPengirim) || ""));
      const catatanBayar = bersihkan(isForm ? (payload.get("catatanPengirim") || "") : ((payload && payload.catatanPengirim) || ""));
      const metodeBaru = bersihkan(isForm ? (payload.get("metode") || "") : ((payload && payload.metode) || ""));

      if (!namaFile) return errRes("File bukti wajib diunggah", 422);
      if (metodeBaru && ["Transfer BCA", "Transfer Bank", "QRIS"].includes(metodeBaru)) p.metode = metodeBaru;
      p.bukti = namaFile;
      if (dataUrlRaw && dataUrlRaw.startsWith("data:image/")) p.buktiData = dataUrlRaw;
      p.namaPengirim = namaPengirim;
      p.catatanBayar = catatanBayar;
      p.tglUnggahBukti = new Date().toISOString();
      p.catatan = "";
      p.alasanTolakBayar = "";
      p.status = "Menunggu Verifikasi";

      tambahNotifikasi({
        tujuan: "role:admin",
        judul: "Bukti pembayaran masuk",
        pesan: `${p.noInvoice} (${p.namaPelanggan}) mengunggah bukti ${p.metode || "pembayaran"} sebesar ${rp(p.total)}.`,
        tautan: "admin-bayar.html",
        kategori: "bayar"
      });
      simpan();
      return okRes(p, "Bukti pembayaran dikirim");
    },

    async verifikasi(pesananId, diterima, catatan = "") {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/pembayaran/verifikasi`, { diterima, catatan });
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang bisa memverifikasi pembayaran", 403);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (p.status !== "Menunggu Verifikasi") {
        return errRes("Pesanan tidak dalam status Menunggu Verifikasi", 409);
      }

      if (diterima) {
        p.status = "Diterima";
        p.catatan = "";
        p.alasanTolakBayar = "";
        p.tglVerifikasiBayar = new Date().toISOString();
        tambahNotifikasi({
          tujuan: p.pelanggan,
          judul: "Pembayaran diverifikasi",
          pesan: `Pembayaran ${p.noInvoice} sebesar ${rp(p.total)} diterima dan segera diproses dapur.`,
          tautan: "pesanan.html",
          kategori: "sukses"
        });
      } else {
        const alasan = bersihkan(catatan);
        if (!teksValid(alasan, 3)) return errRes("Alasan penolakan minimal 3 karakter", 422);
        p.status = "Menunggu Pembayaran";
        p.catatan = alasan;
        p.alasanTolakBayar = alasan;
        p.tglTolakBayar = new Date().toISOString();
        p.riwayatTolakBayar = Array.isArray(p.riwayatTolakBayar) ? p.riwayatTolakBayar : [];
        p.riwayatTolakBayar.push({ alasan, tanggal: p.tglTolakBayar });
        tambahNotifikasi({
          tujuan: p.pelanggan,
          judul: "Pembayaran perlu diperbaiki",
          pesan: `Bukti ${p.noInvoice} ditolak: ${alasan}. Silakan unggah ulang bukti yang sesuai.`,
          tautan: "bayar.html?id=" + p.id,
          kategori: "peringatan"
        });
      }
      simpan();
      return okRes(p, diterima ? "Pembayaran diterima" : "Pembayaran ditolak");
    }
  },

  produksi: {
    async mulai(pesananId, payload = {}) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/produksi/mulai`, payload);
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang bisa mengatur produksi", 403);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (p.status !== "Diterima") return errRes("Produksi hanya dapat dimulai dari status Diterima", 409);

      const jadwal = bersihkan(payload.jadwal) || p.tglButuh || tglLokal(new Date());
      if (jadwal && p.tglButuh && jadwal > p.tglButuh) {
        return errRes("Jadwal produksi melewati tanggal pesanan dibutuhkan", 422);
      }
      const jamMulai = bersihkan(payload.jamMulai);
      const estimasiSelesai = bersihkan(payload.estimasiSelesai);
      const catatan = bersihkan(payload.catatan);

      p.produksi = {
        jadwal,
        jamMulai,
        estimasiSelesai,
        status: "Sedang diproses",
        catatan,
        tglMulai: new Date().toISOString()
      };
      p.status = "Diproses";
      tambahNotifikasi({
        tujuan: p.pelanggan,
        judul: "Pesanan mulai diproses",
        pesan: `Dapur mulai menyiapkan ${p.noInvoice}${jadwal ? " (jadwal " + fmtTanggalSingkat(jadwal + "T00:00") + ")" : ""}.`,
        tautan: "pesanan.html",
        kategori: "pesanan"
      });
      simpan();
      return okRes(p, "Produksi dimulai");
    },

    async selesaiMasak(pesananId, payload = {}) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/produksi/selesai`, payload);
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang bisa menyelesaikan produksi", 403);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (p.status !== "Diproses") return errRes("Pesanan harus berstatus Diproses terlebih dulu", 409);

      const catatan = bersihkan(payload.catatan);
      p.produksi = Object.assign({}, p.produksi || {}, {
        jadwal: (p.produksi && p.produksi.jadwal) || p.tglButuh || tglLokal(new Date()),
        status: "Selesai dikemas",
        tglSelesai: new Date().toISOString()
      });
      if (catatan) p.produksi.catatan = catatan;

      const ambil = p.serah === "Ambil";
      p.status = ambil ? "Siap Diambil" : "Siap Dikirim";
      tambahNotifikasi({
        tujuan: p.pelanggan,
        judul: ambil ? "Pesanan siap diambil" : "Pesanan siap dikirim",
        pesan: ambil
          ? `${p.noInvoice} sudah selesai dikemas dan siap diambil di dapur Hanania Food.`
          : `${p.noInvoice} sudah selesai dikemas dan menunggu penugasan kurir.`,
        tautan: "pesanan.html",
        kategori: "sukses"
      });
      simpan();
      return okRes(p, ambil ? "Pesanan siap diambil" : "Pesanan siap dikirim");
    },

    async simpanStatus(pesananId, payload) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", `/admin/pesanan/${pesananId}/produksi`, payload);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      p.produksi = {
        jadwal: payload.jadwal || "",
        jamMulai: bersihkan(payload.jamMulai),
        estimasiSelesai: bersihkan(payload.estimasiSelesai),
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
    async daftarKurir() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/admin/kurir");
      return okRes(db.users.filter(u => u.role === "kurir" && u.aktif !== false).map(formatUserPublic));
    },

    async tetapkanKurir(pesananId, payload = {}) {
      if (!API_CONFIG.USE_MOCK) return request("PUT", `/admin/pesanan/${pesananId}/pengiriman`, payload);
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang bisa menugaskan kurir", 403);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (p.serah === "Ambil") return errRes("Pesanan ambil sendiri tidak membutuhkan kurir", 422);
      if (!["Siap Dikirim", "Dikirim"].includes(p.status)) {
        return errRes("Kurir hanya dapat ditugaskan saat pesanan Siap Dikirim", 409);
      }
      const kurirObj = db.users.find(x =>
        x.role === "kurir" &&
        ((payload.kurirUsername && x.username === payload.kurirUsername) || (payload.kurir && x.nama === payload.kurir))
      );
      if (!kurirObj) return errRes("Kurir tidak ditemukan", 422);
      const estimasiTiba = bersihkan(payload.estimasiTiba);
      if (!estimasiTiba) return errRes("Isi estimasi jam tiba terlebih dulu", 422);

      p.kurir = kurirObj.nama;
      p.kurirUsername = kurirObj.username;
      p.kurirTelp = kurirObj.noTelp || "";
      p.jadwal = bersihkan(payload.jadwal) || p.tglButuh || tglLokal(new Date());
      p.estimasiTiba = estimasiTiba;
      p.catatanKirim = bersihkan(payload.catatanKirim);
      p.status = "Dikirim";
      p.alasanTolakBuktiKirim = "";
      p.statusBuktiAntar = "";

      tambahNotifikasi({
        tujuan: kurirObj.username,
        judul: "Tugas antar baru",
        pesan: `${p.noInvoice} untuk ${p.namaPelanggan} (estimasi tiba ${estimasiTiba} WIB).`,
        tautan: "kurir.html",
        kategori: "pesanan"
      });
      tambahNotifikasi({
        tujuan: p.pelanggan,
        judul: "Pesanan sedang dikirim",
        pesan: `${p.noInvoice} dikirim oleh kurir ${kurirObj.nama}, estimasi tiba pukul ${estimasiTiba} WIB.`,
        tautan: "pesanan.html",
        kategori: "pesanan"
      });
      simpan();
      return okRes(p, "Kurir ditugaskan dan pengantaran dimulai");
    },

    async ubahEstimasi(pesananId, estimasiTiba) {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", `/kurir/pesanan/${pesananId}/estimasi`, { estimasiTiba });
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      const jam = bersihkan(estimasiTiba);
      if (!jam) return errRes("Estimasi jam tiba wajib diisi", 422);
      p.estimasiTiba = jam;
      tambahNotifikasi({
        tujuan: p.pelanggan,
        judul: "Estimasi tiba diperbarui",
        pesan: `Estimasi tiba ${p.noInvoice} diperbarui menjadi pukul ${jam} WIB.`,
        tautan: "pesanan.html",
        kategori: "info"
      });
      simpan();
      return okRes(p, "Estimasi tiba diperbarui");
    },

    async unggahBuktiAntar(pesananId, payload = {}) {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/kurir/pesanan/${pesananId}/bukti-antar`, payload);
      const u = userAktif();
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (u && u.role === "kurir" && p.kurir !== u.nama && p.kurirUsername !== u.username) {
        return errRes("Tugas antar ini bukan milik akun kurir aktif", 403);
      }
      if (p.status !== "Dikirim") return errRes("Bukti antar hanya dapat diunggah saat status Dikirim", 409);

      const isForm = typeof FormData !== "undefined" && payload instanceof FormData;
      const fileObj = isForm ? payload.get("buktiAntar") : null;
      const namaFile = bersihkan(isForm ? ((fileObj && fileObj.name) || payload.get("namaFile")) : (payload && payload.namaFile));
      const dataUrl = String(isForm ? (payload.get("dataUrl") || "") : ((payload && payload.dataUrl) || ""));
      const catatanSerahTerima = bersihkan(isForm ? (payload.get("catatanSerahTerima") || "") : ((payload && payload.catatanSerahTerima) || ""));

      if (!namaFile) return errRes("Foto bukti pengiriman wajib dipilih", 422);
      p.buktiAntar = namaFile;
      if (dataUrl && dataUrl.startsWith("data:image/")) p.buktiAntarData = dataUrl;
      p.catatanSerahTerima = catatanSerahTerima;
      p.tglAntar = new Date().toISOString();
      p.statusBuktiAntar = "menunggu";
      p.alasanTolakBuktiKirim = "";
      p.catatanAntar = "";
      p.dilihat = {};

      tambahNotifikasi({
        tujuan: "role:admin",
        judul: "Bukti pengiriman masuk",
        pesan: `Kurir ${p.kurir || (u && u.nama) || ""} mengunggah bukti antar untuk ${p.noInvoice}.`,
        tautan: "admin-kirim.html",
        kategori: "pesanan"
      });
      simpan();
      return okRes(p, "Bukti pengiriman dikirim untuk verifikasi admin");
    },

    async verifikasiAntar(pesananId, diterima, catatan = "") {
      if (!API_CONFIG.USE_MOCK) return request("POST", `/admin/pesanan/${pesananId}/pengiriman/verifikasi`, { diterima, catatan });
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang dapat memverifikasi bukti antar", 403);
      const p = cariPesanan(Number(pesananId));
      if (!p) return errRes("Pesanan tidak ditemukan", 404);
      if (p.status !== "Dikirim" || !p.buktiAntar) {
        return errRes("Bukti pengiriman belum tersedia untuk diverifikasi", 409);
      }

      if (diterima) {
        p.status = "Terkirim";
        p.statusBuktiAntar = "terverifikasi";
        p.tglVerifikasiAntar = new Date().toISOString();
        p.alasanTolakBuktiKirim = "";
        p.catatanAntar = "";
        p.dilihat = {};
        tambahNotifikasi({
          tujuan: p.pelanggan,
          judul: "Pesanan telah tiba",
          pesan: `${p.noInvoice} sudah diverifikasi tiba oleh kurir. Silakan konfirmasi pesanan diterima.`,
          tautan: "pesanan.html",
          kategori: "sukses"
        });
        if (p.kurirUsername) {
          tambahNotifikasi({
            tujuan: p.kurirUsername,
            judul: "Bukti antar diverifikasi",
            pesan: `Bukti pengiriman ${p.noInvoice} sudah diverifikasi admin.`,
            tautan: "kurir.html",
            kategori: "sukses"
          });
        }
      } else {
        const alasan = bersihkan(catatan);
        if (!teksValid(alasan, 3)) return errRes("Alasan permintaan unggah ulang minimal 3 karakter", 422);
        p.status = "Dikirim";
        p.buktiAntar = "";
        p.buktiAntarData = "";
        p.statusBuktiAntar = "ditolak";
        p.alasanTolakBuktiKirim = alasan;
        p.catatanAntar = alasan;
        if (p.kurirUsername) {
          tambahNotifikasi({
            tujuan: p.kurirUsername,
            judul: "Bukti pengiriman perlu diulang",
            pesan: `${p.noInvoice}: ${alasan}. Mohon unggah ulang foto bukti serah terima.`,
            tautan: "kurir.html",
            kategori: "peringatan"
          });
        }
      }
      simpan();
      return okRes(p, diterima ? "Bukti pengiriman terverifikasi" : "Kurir diminta mengunggah ulang bukti");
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

  dashboard: {
    async ringkasan(opsi = {}) {
      const hari = [7, 14, 30].includes(Number(opsi.hari)) ? Number(opsi.hari) : 7;
      if (!API_CONFIG.USE_MOCK) return request("GET", "/admin/dashboard" + qs({ hari }));
      const u = userAktif();
      if (!u || u.role !== "admin") return errRes("Hanya admin yang bisa mengakses ringkasan", 403);

      const statusTerverifikasi = ["Diterima", "Diproses", "Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim", "Selesai"];
      const statusTindakan = ["Menunggu Verifikasi", "Diterima", "Diproses", "Siap Dikirim", "Siap Diambil", "Terkirim"];
      const pesananTerverifikasi = db.pesanan.filter(p => statusTerverifikasi.includes(p.status));
      const pesananSelesai = db.pesanan.filter(p => p.status === "Selesai");
      const semuaPelanggan = db.users.filter(x => x.role === "pelanggan");
      const pelangganAktif = semuaPelanggan.filter(x => x.aktif !== false).length;
      const antreanMap = hitungAntrean();

      // Tren pendapatan harian selama rentang hari terakhir (dari pesanan yang sudah terverifikasi bayar).
      const petaTanggal = {};
      const daftarHari = [];
      const sekarang = new Date();
      for (let i = hari - 1; i >= 0; i--) {
        const d = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() - i);
        const key = tglLokal(d);
        const item = {
          tanggal: key,
          label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
          total: 0,
          jumlahPesanan: 0
        };
        petaTanggal[key] = item;
        daftarHari.push(item);
      }
      pesananTerverifikasi.forEach(p => {
        const sumberTgl = p.tglSelesai || p.tanggal;
        const d = sumberTgl ? new Date(sumberTgl) : null;
        if (!d || Number.isNaN(d.getTime())) return;
        const key = tglLokal(d);
        if (petaTanggal[key]) {
          petaTanggal[key].total += Number(p.total) || 0;
          petaTanggal[key].jumlahPesanan += 1;
        }
      });

      // Menu terlaris dari pesanan terverifikasi.
      const hitungMenu = {};
      let totalPorsiTerjual = 0;
      pesananTerverifikasi.forEach(p => {
        (Array.isArray(p.detail) ? p.detail : []).forEach(d => {
          const qty = Number(d.jumlah) || 0;
          const m = d.menuId ? cariMenu(Number(d.menuId)) : db.menu.find(x => x.nama === d.nama);
          const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
          hitungMenu[d.nama] = hitungMenu[d.nama] || { nama: d.nama, satuan, terjual: 0, pendapatan: 0 };
          hitungMenu[d.nama].terjual += qty;
          hitungMenu[d.nama].pendapatan += qty * (Number(d.harga) || 0);
          totalPorsiTerjual += qty;
        });
      });
      const menuTerlaris = Object.values(hitungMenu)
        .sort((a, b) => b.terjual - a.terjual || b.pendapatan - a.pendapatan)
        .slice(0, 6)
        .map(x => Object.assign({}, x, {
          persen: totalPorsiTerjual ? Math.round((x.terjual / totalPorsiTerjual) * 100) : 0
        }));

      // Proporsi status seluruh pesanan dalam 5 kelompok utama.
      const totalSemua = db.pesanan.length;
      const grupStatus = [
        { kunci: "tunggu", label: "Menunggu Bayar / Verifikasi", warna: "#e0b72e", daftar: ["Menunggu Pembayaran", "Menunggu Verifikasi"] },
        { kunci: "olah", label: "Diproses Dapur", warna: "#e07a1f", daftar: ["Diterima", "Diproses"] },
        { kunci: "jalan", label: "Siap & Pengiriman", warna: "#3f7fa6", daftar: ["Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim"] },
        { kunci: "selesai", label: "Selesai", warna: "#486C2F", daftar: ["Selesai"] },
        { kunci: "batal", label: "Dibatalkan", warna: "#b42318", daftar: ["Dibatalkan"] }
      ];
      const distribusiStatus = grupStatus.map(g => {
        const jumlah = db.pesanan.filter(p => g.daftar.includes(p.status)).length;
        return {
          kunci: g.kunci,
          label: g.label,
          warna: g.warna,
          jumlah,
          persen: totalSemua ? Math.round((jumlah / totalSemua) * 100) : 0
        };
      });

      return okRes({
        kpi: {
          totalPesanan: totalSemua,
          menungguTindakan: db.pesanan.filter(p => statusTindakan.includes(p.status)).length,
          pendapatanTerverifikasi: pesananTerverifikasi.reduce((t, p) => t + (Number(p.total) || 0), 0),
          pendapatanSelesai: pesananSelesai.reduce((t, p) => t + (Number(p.total) || 0), 0),
          pelangganAktif,
          pelangganMenunggu: semuaPelanggan.length - pelangganAktif
        },
        antrean: {
          verifikasiBayar: antreanMap["admin-bayar.html"] || 0,
          produksi: antreanMap["admin-produksi.html"] || 0,
          pengiriman: antreanMap["admin-kirim.html"] || 0,
          aktivasiPelanggan: antreanMap["admin-pelanggan.html"] || 0
        },
        trenPendapatan: daftarHari,
        menuTerlaris,
        distribusiStatus,
        pesananTerbaru: db.pesanan.slice().reverse().slice(0, 6)
      });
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
    },

    async ringkasan(filter = {}) {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/admin/laporan/ringkasan" + qs(filter));
      const u = userAktif();
      if (u && u.role !== "admin") return errRes("Hanya admin yang bisa mengakses laporan", 403);

      const statusTerverifikasi = ["Diterima", "Diproses", "Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim", "Selesai"];
      const modeStatus = filter.status || "terverifikasi";
      const metodeFilter = filter.metode || "";

      const transaksi = db.pesanan.filter(p => {
        if (modeStatus === "selesai" && p.status !== "Selesai") return false;
        if (modeStatus === "terverifikasi" && !statusTerverifikasi.includes(p.status)) return false;

        const mNormal = p.metode === "QRIS" ? "QRIS" : "Transfer BCA";
        if (metodeFilter && mNormal !== metodeFilter) return false;

        const tgl = tglLokal(tglSelesaiPesanan(p));
        if (filter.dari && tgl < filter.dari) return false;
        if (filter.sampai && tgl > filter.sampai) return false;
        return true;
      }).sort((a, b) => tglSelesaiPesanan(b) - tglSelesaiPesanan(a));

      let totalPendapatan = 0;
      let totalPorsi = 0;
      const metodeMap = {
        "Transfer BCA": { metode: "Transfer BCA", jumlahTransaksi: 0, total: 0 },
        "QRIS": { metode: "QRIS", jumlahTransaksi: 0, total: 0 }
      };
      const menuMap = {};

      transaksi.forEach(p => {
        const nom = Number(p.total) || 0;
        totalPendapatan += nom;
        const mKey = p.metode === "QRIS" ? "QRIS" : "Transfer BCA";
        metodeMap[mKey].jumlahTransaksi += 1;
        metodeMap[mKey].total += nom;

        (Array.isArray(p.detail) ? p.detail : []).forEach(d => {
          const qty = Number(d.jumlah) || 0;
          const m = d.menuId ? cariMenu(Number(d.menuId)) : db.menu.find(x => x.nama === d.nama);
          const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
          totalPorsi += qty;
          menuMap[d.nama] = menuMap[d.nama] || { nama: d.nama, satuan, terjual: 0, pendapatan: 0 };
          menuMap[d.nama].terjual += qty;
          menuMap[d.nama].pendapatan += qty * (Number(d.harga) || 0);
        });
      });

      const jumlahPesanan = transaksi.length;
      const rataRata = jumlahPesanan ? Math.round(totalPendapatan / jumlahPesanan) : 0;
      const rekapMetode = Object.values(metodeMap).map(x => Object.assign({}, x, {
        persen: totalPendapatan ? Math.round((x.total / totalPendapatan) * 100) : 0
      }));
      const rekapMenu = Object.values(menuMap)
        .sort((a, b) => b.pendapatan - a.pendapatan || b.terjual - a.terjual)
        .map(x => Object.assign({}, x, {
          persen: totalPendapatan ? Math.round((x.pendapatan / totalPendapatan) * 100) : 0
        }));

      return okRes({
        kpi: { totalPendapatan, jumlahPesanan, totalPorsi, rataRata },
        rekapMetode,
        rekapMenu,
        transaksi
      });
    }
  },

  notifikasi: {
    async list() {
      if (!API_CONFIG.USE_MOCK) return request("GET", "/notifikasi");
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      return okRes(daftarNotifikasiUser(u));
    },

    async tambah(payload) {
      if (!API_CONFIG.USE_MOCK) return request("POST", "/notifikasi", payload);
      const item = tambahNotifikasi(payload || {});
      if (!item) return errRes("Pesan notifikasi wajib diisi", 422);
      return okRes(item, "Notifikasi ditambahkan", 201);
    },

    async baca(id) {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", `/notifikasi/${id}/baca`);
      tandaiNotifikasiDibaca(Number(id));
      return okRes(null, "Ditandai dibaca");
    },

    async bacaSemua() {
      if (!API_CONFIG.USE_MOCK) return request("PATCH", "/notifikasi/baca-semua");
      const u = userAktif();
      if (!u) return errRes("Belum masuk", 401);
      tandaiSemuaNotifikasiDibaca(u);
      return okRes(null, "Semua notifikasi ditandai dibaca");
    },

    async tandaiDibaca(id) {
      return API.notifikasi.baca(id);
    }
  }
};

if (typeof window !== "undefined") window.API = API;
if (typeof module !== "undefined" && module.exports) module.exports = { API_CONFIG, API };
