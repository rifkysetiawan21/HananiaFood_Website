// Penghubung frontend HananiaFood ke Laravel. Muat sesudah data.js dan api.js.
(function () {
  "use strict";

  const pageSource = document.currentScript ? document.currentScript.dataset.page : "";

  function muatScriptHalaman() {
    if (!pageSource || !/^js\/[a-z0-9-]+\.js(?:\?v=[0-9]+)?$/i.test(pageSource)) {
      throw new Error("Script halaman belum dikonfigurasi");
    }
    const script = document.createElement("script");
    script.src = pageSource;
    script.async = false;
    document.body.appendChild(script);
  }

  // Jalankan integrasi Laravel hanya di localhost / 127.0.0.1 (atau jika HANANIA_API_ORIGIN diset).
  // Di domain publik statis (misal *.github.io), biarkan frontend memakai mode demo localStorage tanpa error.
  const hostSekarang = (location.hostname || "").toLowerCase();
  const isLocalHost = hostSekarang === "localhost" || hostSekarang === "127.0.0.1";
  const hasCustomApiOrigin = typeof window.HANANIA_API_ORIGIN === "string" && window.HANANIA_API_ORIGIN.trim() !== "";
  if (!isLocalHost && !hasCustomApiOrigin) {
    muatScriptHalaman();
    return;
  }

  const fotoAwal = fotoMenu;
  const cacheMenu = new Map();
  const CACHE_TTL_MS = 2500;
  const freshAt = {
    menu: 0,
    pesanan: 0,
    keranjang: 0,
    notifikasi: 0,
    pelanggan: 0,
    kurir: 0
  };
  const inFlight = new Map();
  let cacheCart = { items: [], total: 0 };
  let akun = null;
  let csrfPromise = null;

  const isLocalPort8080 = (location.hostname === "localhost" || location.hostname === "127.0.0.1") && location.port === "8080";
  const apiOrigin = typeof window.HANANIA_API_ORIGIN === "string"
    ? window.HANANIA_API_ORIGIN.replace(/\/+$/, "")
    : (isLocalPort8080 ? `${location.protocol}//${location.hostname}:8000` : "");
  const credentialsMode = apiOrigin ? "include" : "same-origin";

  // Jangan gunakan sesi atau data transaksi dari mode demo.
  API_CONFIG.USE_MOCK = false;
  API_CONFIG.API_BASE = apiOrigin + "/api";
  db = {
    sesi: null, users: [], menu: [], keranjang: {}, pesanan: [], notifikasi: [],
    nextPesanan: 1, nextMenu: 1, nextNotifikasi: 1
  };

  // Sesi dan data bisnis berada di server. Cache halaman hanya di memori.
  userAktif = function () { return akun; };
  simpan = function () {
    perbaruiBadge();
    perbaruiAntrean();
    perbaruiBadgeNotif();
  };

  function masihSegar(kunci) {
    return freshAt[kunci] > 0 && (Date.now() - freshAt[kunci]) < CACHE_TTL_MS;
  }

  function invalidasi(...daftarKunci) {
    for (const k of daftarKunci) {
      if (k in freshAt) freshAt[k] = 0;
    }
  }

  function dedupeInFlight(kunci, fn) {
    if (inFlight.has(kunci)) return inFlight.get(kunci);
    const p = Promise.resolve().then(fn).finally(() => {
      if (inFlight.get(kunci) === p) inFlight.delete(kunci);
    });
    inFlight.set(kunci, p);
    return p;
  }

  function cookiesXSRF() {
    const item = document.cookie.split("; ").find(x => x.startsWith("XSRF-TOKEN="));
    if (!item) return "";
    return decodeURIComponent(item.slice("XSRF-TOKEN=".length));
  }

  async function ambilCsrfCookie(paksa = false) {
    const sudahAda = cookiesXSRF();
    if (!paksa && sudahAda) return sudahAda;
    if (!csrfPromise) {
      csrfPromise = fetch(apiOrigin + "/sanctum/csrf-cookie", {
        credentials: credentialsMode,
        headers: { Accept: "application/json" }
      }).then(res => {
        if (!res.ok) return "";
        return cookiesXSRF();
      }).catch(() => "").finally(() => {
        csrfPromise = null;
      });
    }
    return csrfPromise;
  }

  async function kirimHttp(method, path, body = null, opsi = {}) {
    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    const headers = Object.assign({ Accept: "application/json" }, opsi.headers || {});
    if (body && !isForm) headers["Content-Type"] = "application/json";

    const init = {
      method,
      headers,
      credentials: credentialsMode
    };
    if (body && method !== "GET" && method !== "HEAD") {
      init.body = isForm ? body : JSON.stringify(body);
    }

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
  }

  // Sanctum session cookie: ambil CSRF cookie jika belum tersedia, retry sekali saat 419.
  request = async function (method, path, body = null, opsi = {}) {
    try {
      const upper = method.toUpperCase();
      const butuhCsrf = !["GET", "HEAD", "OPTIONS"].includes(upper);
      const headers = Object.assign({}, opsi.headers || {});

      if (butuhCsrf) {
        const token = await ambilCsrfCookie(false);
        if (!token) return errRes("CSRF cookie belum tersedia. Periksa konfigurasi session Laravel.", 419);
        headers["X-XSRF-TOKEN"] = token;
      }

      let res = await kirimHttp(upper, path, body, Object.assign({}, opsi, { headers }));
      if (butuhCsrf && res.status === 419) {
        const tokenBaru = await ambilCsrfCookie(true);
        if (tokenBaru) {
          headers["X-XSRF-TOKEN"] = tokenBaru;
          res = await kirimHttp(upper, path, body, Object.assign({}, opsi, { headers }));
        }
      }

      if (!res.ok && res.errors) {
        const pesan = Object.values(res.errors).flat()[0];
        if (pesan) res.message = String(pesan);
      }
      return res;
    } catch (e) {
      console.error("Hanania API:", e);
      return errRes("Tidak dapat terhubung ke Laravel.", 0);
    }
  };

  API.request = request;

  function sebagaiDaftar(data, kunci) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data[kunci])) return data[kunci];
    return [];
  }

  function gabungPengguna(daftar) {
    const map = new Map(db.users.map(u => [u.username, u]));
    for (const u of daftar) if (u && u.username) map.set(u.username, u);
    if (akun) map.set(akun.username, akun);
    db.users = [...map.values()];
  }

  function aturAkun(user) {
    akun = user && user.username && user.aktif !== false ? user : null;
    db.sesi = akun ? akun.username : null;
    if (akun) gabungPengguna([akun]);
    else {
      db.users = [];
      db.pesanan = [];
      db.keranjang = {};
      db.notifikasi = [];
      cacheCart = { items: [], total: 0 };
      invalidasi("pesanan", "keranjang", "notifikasi", "pelanggan", "kurir");
    }
  }

  const meAwal = API.auth.me.bind(API.auth);
  API.auth.me = async function () {
    return dedupeInFlight("auth:me", async () => {
      const res = await meAwal();
      const user = res.ok && res.data && (res.data.user || res.data);
      if (user && user.username) aturAkun(user);
      else if ([401, 403].includes(res.status)) aturAkun(null);
      return res;
    });
  };

  const loginAwal = API.auth.login.bind(API.auth);
  API.auth.login = async function (payload) {
    const res = await loginAwal(payload);
    if (res.ok) {
      const user = res.data && (res.data.user || res.data);
      if (user && user.username) {
        aturAkun(user);
        res.data = { user };
      } else {
        const me = await API.auth.me();
        if (!me.ok || !akun) return errRes("Login belum menghasilkan sesi pengguna.", me.status);
        res.data = { user: akun };
      }
      invalidasi("pesanan", "keranjang", "notifikasi", "pelanggan", "kurir");
    }
    return res;
  };

  const logoutAwal = API.auth.logout.bind(API.auth);
  API.auth.logout = async function () {
    const res = await logoutAwal();
    if (res.ok || [401, 403].includes(res.status)) aturAkun(null);
    return res;
  };

  keluar = async function () {
    const res = await API.auth.logout();
    if (res.ok || [401, 403].includes(res.status)) {
      location.href = "index.html";
    } else {
      toast(res.message || "Gagal keluar dari akun.", "galat");
    }
  };

  const profilAwal = API.auth.updateProfile.bind(API.auth);
  API.auth.updateProfile = async function (payload) {
    const res = await profilAwal(payload);
    if (res.ok) {
      const user = res.data && (res.data.user || res.data);
      if (user && user.username) aturAkun(user);
      else await API.auth.me();
      if (akun) res.data = { user: akun };
    }
    return res;
  };

  function normalMenu(m) {
    const asli = Array.isArray(m.isi) ? m.isi : [];
    const komponen = asli.map(x => typeof x === "object" && x !== null
      ? { menuId: Number(x.menuId ?? x.id_menu ?? x.id), jumlah: Number(x.jumlah ?? x.jumlah_komponen ?? 1) }
      : { menuId: Number(x), jumlah: 1 })
      .filter(x => Number.isInteger(x.menuId) && x.menuId > 0);

    return {
      ...m,
      id: Number(m.id ?? m.id_menu),
      harga: Number(m.harga || 0),
      hargaTampil: Number(m.hargaTampil ?? m.harga ?? 0),
      tersedia: Boolean(m.tersedia),
      tersediaEfektif: m.tersediaEfektif === undefined ? Boolean(m.tersedia) : Boolean(m.tersediaEfektif),
      stok: m.stok == null ? null : Number(m.stok),
      minimalPorsi: Number(m.minimalPorsi || 1),
      diskon: Number(m.diskon || 0),
      ...(m.kategori === "Paket" ? { isi: komponen.map(x => x.menuId), komponen } : {})
    };
  }

  fotoMenu = function (m) {
    const f = typeof m.foto === "string" ? m.foto : "";
    if (f) {
      try {
        const u = new URL(f.startsWith("menu/") ? "/storage/" + f : f, location.href);
        if (u.pathname.startsWith("/storage/menu/")) {
          return apiOrigin ? (apiOrigin + u.pathname + u.search) : (u.pathname + u.search);
        }
        if (u.origin === location.origin &&
            (u.pathname.startsWith("/img/menu/") || u.pathname.startsWith("/hanania/img/menu/"))) {
          return u.pathname + u.search;
        }
      } catch (_) {}
    }
    // Gunakan nama berkas bawaan dari frontend jika tidak ada foto server.
    return fotoAwal({ ...m, foto: null });
  };

  const hargaAwal = hargaMenu;
  hargaMenu = function (m) {
    return m && Number.isFinite(m.hargaTampil) ? m.hargaTampil : hargaAwal(m);
  };

  const tersediaAwal = menuTersedia;
  menuTersedia = function (m) {
    return m && typeof m.tersediaEfektif === "boolean"
      ? m.tersediaEfektif : tersediaAwal(m);
  };

  const menuAwal = API.menu.list.bind(API.menu);
  API.menu.list = async function (filter = {}) {
    const kata = String(filter.q || "").toLowerCase().trim();
    const kat = filter.kategori || "";
    const hanyaTersedia = filter.tersedia === true || filter.tersedia === "true";

    if (masihSegar("menu") && db.menu.length > 0) {
      const hasil = db.menu.filter(m =>
        (!hanyaTersedia || menuTersedia(m)) &&
        (!kat || m.kategori === kat) &&
        (!kata || m.nama.toLowerCase().includes(kata))
      );
      return okRes(hasil);
    }

    const lengkap = !kata && !kat && !hanyaTersedia;
    const kunciFlight = lengkap ? "menu:all" : "menu:" + JSON.stringify(filter);
    return dedupeInFlight(kunciFlight, async () => {
      const res = await menuAwal(filter);
      if (res.ok) {
        const daftar = sebagaiDaftar(res.data, "menu").map(normalMenu);
        if (lengkap) {
          cacheMenu.clear();
          freshAt.menu = Date.now();
        }
        for (const m of daftar) cacheMenu.set(m.id, m);
        db.menu = [...cacheMenu.values()];
        res.data = daftar;
      }
      return res;
    });
  };

  function ubahMenuPayload(payload, id) {
    const data = { ...payload };
    if (Array.isArray(data.isi)) {
      const lama = cacheMenu.get(Number(id));
      data.isi = data.isi.map(x => {
        const menuId = Number(typeof x === "object" ? x.menuId : x);
        const komponenLama = lama && lama.komponen && lama.komponen.find(k => k.menuId === menuId);
        return { menuId, jumlah: Number((typeof x === "object" && x.jumlah) || (komponenLama && komponenLama.jumlah) || 1) };
      });
    }
    return data;
  }

  async function kirimMenu(method, id, payload) {
    const data = ubahMenuPayload(payload, id);
    const path = method === "POST" ? "/admin/menu" : "/admin/menu/" + id;

    if (typeof data.foto === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(data.foto)) {
      const foto = await (await fetch(data.foto)).blob();
      if (foto.size > 2 * 1024 * 1024) return errRes("Foto menu maksimal 2 MB.", 422);
      const form = new FormData();
      if (method === "PUT") form.append("_method", "PUT");
      for (const [k, v] of Object.entries(data)) {
        if (k === "foto" || v == null) continue;
        if (k === "isi") {
          v.forEach((x, i) => {
            form.append("isi[" + i + "][menuId]", String(x.menuId));
            form.append("isi[" + i + "][jumlah]", String(x.jumlah));
          });
        } else {
          form.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
        }
      }
      const ext = foto.type === "image/png" ? "png" : foto.type === "image/webp" ? "webp" : "jpg";
      form.append("foto", foto, "menu." + ext);
      // PHP menangani upload multipart melalui POST dan method spoofing.
      return request("POST", path, form);
    }

    // Nama/path foto yang telah ada tidak perlu dikirim ulang sebagai file.
    if (typeof data.foto === "string") delete data.foto;
    return request(method, path, data);
  }

  async function simpanMenu(method, id, payload) {
    try {
      const res = await kirimMenu(method, id, payload);
      if (res.ok) {
        if (res.data && res.data.menu) {
          const item = normalMenu(res.data.menu);
          cacheMenu.set(item.id, item);
          db.menu = [...cacheMenu.values()];
          res.data = item;
        }
        invalidasi("menu");
        simpan();
      }
      return res;
    } catch (e) {
      console.error(e);
      return errRes("Gagal memproses foto atau data menu.", 422);
    }
  }

  API.menu.create = payload => simpanMenu("POST", null, payload);
  API.menu.update = (id, payload) => simpanMenu("PUT", id, payload);

  const hapusMenuAwal = API.menu.remove.bind(API.menu);
  API.menu.remove = async function (id) {
    const res = await hapusMenuAwal(id);
    if (res.ok) {
      cacheMenu.delete(Number(id));
      db.menu = [...cacheMenu.values()];
      invalidasi("menu");
      simpan();
    }
    return res;
  };

  function cacheKeranjang(res) {
    if (!res.ok || !akun || akun.role !== "pelanggan") return;
    const data = res.data || {};
    const items = (Array.isArray(data.items) ? data.items : []).map(i => ({
      ...i, menuId: Number(i.menuId ?? i.id_menu), jumlah: Number(i.jumlah),
      harga: Number(i.harga), subtotal: Number(i.subtotal),
      foto: fotoMenu({ ...i, nama: i.nama || "" })
    }));
    const payload = { ...data, items, total: Number(data.total || 0) };
    res.data = payload;
    cacheCart = payload;
    freshAt.keranjang = Date.now();
    db.keranjang[akun.username] = items.map(i => ({ id: i.menuId, jumlah: i.jumlah }));
    simpan();
  }

  const cartAwal = API.keranjang.get.bind(API.keranjang);
  API.keranjang.get = async function () {
    if (masihSegar("keranjang")) return okRes(cacheCart);
    return dedupeInFlight("keranjang:get", async () => {
      const res = await cartAwal();
      cacheKeranjang(res);
      return res;
    });
  };

  const setItemAwal = API.keranjang.setItem.bind(API.keranjang);
  API.keranjang.setItem = async function (id, jumlah) {
    const res = await setItemAwal(id, jumlah);
    if (res.ok) {
      if (res.data && Array.isArray(res.data.items)) cacheKeranjang(res);
      else {
        invalidasi("keranjang");
        await API.keranjang.get();
      }
    }
    return res;
  };

  function normalPesanan(p) {
    const sebelumnya = db.pesanan.find(x => x.id === Number(p.id));
    return {
      ...p, id: Number(p.id),
      total: Number(p.total || 0),
      dilihat: {
        pelanggan: Boolean(p.dilihatPelanggan || (sebelumnya && sebelumnya.dilihat && sebelumnya.dilihat.pelanggan)),
        admin: Boolean(p.dilihatAdmin || (sebelumnya && sebelumnya.dilihat && sebelumnya.dilihat.admin))
      }
    };
  }

  function cachePesanan(daftar, lengkap = false) {
    const map = new Map(lengkap ? [] : db.pesanan.map(p => [p.id, p]));
    const normal = daftar.map(normalPesanan);
    for (const p of normal) map.set(p.id, p);
    db.pesanan = [...map.values()];
    if (lengkap) freshAt.pesanan = Date.now();
    simpan();
    return normal;
  }

  const pesananAwal = API.pesanan.list.bind(API.pesanan);
  API.pesanan.list = async function (filter = {}) {
    const lengkap = !filter.status && !filter.q;
    if (lengkap && masihSegar("pesanan")) return okRes(db.pesanan);

    const kunciFlight = lengkap ? "pesanan:all" : "pesanan:" + JSON.stringify(filter);
    return dedupeInFlight(kunciFlight, async () => {
      const res = await pesananAwal(filter);
      if (res.ok) res.data = cachePesanan(sebagaiDaftar(res.data, "pesanan"), lengkap);
      return res;
    });
  };

  const notifAwal = API.notifikasi.list.bind(API.notifikasi);
  API.notifikasi.list = async function () {
    if (masihSegar("notifikasi")) return okRes(db.notifikasi);
    return dedupeInFlight("notifikasi:list", async () => {
      const res = await notifAwal();
      if (res.ok) {
        res.data = sebagaiDaftar(res.data, "notifikasi");
        db.notifikasi = res.data;
        freshAt.notifikasi = Date.now();
        simpan();
      }
      return res;
    });
  };

  const bacaAwal = API.notifikasi.baca.bind(API.notifikasi);
  API.notifikasi.baca = async function (id) {
    const res = await bacaAwal(id);
    if (res.ok) {
      const item = db.notifikasi.find(x => Number(x.id) === Number(id));
      if (item) item.dibaca = true;
      invalidasi("notifikasi");
      simpan();
    }
    return res;
  };

  const bacaSemuaAwal = API.notifikasi.bacaSemua.bind(API.notifikasi);
  API.notifikasi.bacaSemua = async function () {
    const res = await bacaSemuaAwal();
    if (res.ok) {
      for (const n of db.notifikasi) n.dibaca = true;
      invalidasi("notifikasi");
      simpan();
    }
    return res;
  };

  for (const [obj, nama, kunci, cacheKey] of [
    [API.pelanggan, "list", "pelanggan", "pelanggan"],
    [API.pengiriman, "daftarKurir", "kurir", "kurir"]
  ]) {
    const awal = obj[nama].bind(obj);
    obj[nama] = async function (...args) {
      if (masihSegar(cacheKey)) {
        const peran = cacheKey === "pelanggan" ? "pelanggan" : "kurir";
        return okRes(db.users.filter(u => u.role === peran));
      }
      return dedupeInFlight("users:" + cacheKey, async () => {
        const res = await awal(...args);
        if (res.ok) {
          res.data = sebagaiDaftar(res.data, kunci);
          gabungPengguna(res.data);
          freshAt[cacheKey] = Date.now();
          simpan();
        }
        return res;
      });
    };
  }

  const aktifAwal = API.pelanggan.setAktif.bind(API.pelanggan);
  API.pelanggan.setAktif = async function (...args) {
    const res = await aktifAwal(...args);
    if (res.ok) {
      if (res.data && res.data.username) gabungPengguna([res.data]);
      invalidasi("pelanggan");
      simpan();
    }
    return res;
  };

  // Perbarui cache pesanan setelah mutasi server tanpa refetch serial berlebih.
  function bungkusMutasi(obj, nama, refreshMenu = false) {
    if (typeof obj[nama] !== "function") return;
    const awal = obj[nama].bind(obj);
    obj[nama] = async function (...args) {
      const res = await awal(...args);
      if (res.ok) {
        const p = res.data && (res.data.pesanan || res.data);
        if (p && p.id !== undefined) res.data = cachePesanan([p])[0];
        if (refreshMenu) invalidasi("menu");
        if (nama === "checkout" && akun && akun.role === "pelanggan") {
          cacheCart = { items: [], total: 0 };
          freshAt.keranjang = Date.now();
          db.keranjang[akun.username] = [];
          simpan();
        }
        invalidasi("notifikasi");
        API.notifikasi.list().catch(() => {});
      }
      return res;
    };
  }

  for (const nama of ["checkout", "batal", "selesai"]) bungkusMutasi(API.pesanan, nama, nama !== "selesai");
  for (const nama of ["ubahMetode", "unggahBukti", "verifikasi"]) bungkusMutasi(API.pembayaran, nama);
  for (const nama of ["mulai", "selesaiMasak", "simpanStatus"]) bungkusMutasi(API.produksi, nama);
  for (const nama of ["tetapkanKurir", "ubahEstimasi", "unggahBuktiAntar", "verifikasiAntar"]) bungkusMutasi(API.pengiriman, nama);

  async function muatPesananSatuan(id) {
    const res = await request("GET", "/pesanan/" + id);
    if (res.ok && res.data && res.data.id !== undefined) {
      cachePesanan([res.data]);
    }
    return res;
  }

  async function mulaiHalaman() {
    const halaman = halamanSekarang();

    if (halaman === "login.html" || halaman === "daftar.html") {
      const me = await API.auth.me();
      if (!me.ok && ![401, 403].includes(me.status)) {
        console.error("Gagal membaca sesi:", me);
        alert("Koneksi ke API akun gagal: " + me.message);
        return;
      }
    } else if (halaman === "index.html") {
      const [me, menu] = await Promise.all([API.auth.me(), API.menu.list()]);
      if (!me.ok && ![401, 403].includes(me.status)) {
        console.error("Gagal membaca sesi:", me);
        alert("Koneksi ke API akun gagal: " + me.message);
        return;
      }
      if (!menu.ok) {
        console.error("Gagal membaca menu:", menu);
        alert("Koneksi ke API menu gagal: " + menu.message);
        return;
      }
      if (akun) {
        const jobs = [API.notifikasi.list()];
        if (akun.role === "pelanggan") jobs.push(API.keranjang.get());
        await Promise.all(jobs);
        if (akun.role === "pelanggan") {
          API.pesanan.list().then(r => { if (r && r.ok) tampilPopup(); }).catch(() => {});
        }
      }
    } else {
      const me = await API.auth.me();
      if (!me.ok && ![401, 403].includes(me.status)) {
        console.error("Gagal membaca sesi:", me);
        alert("Koneksi ke API akun gagal: " + me.message);
        return;
      }
      if (akun) {
        const jobs = [API.notifikasi.list()];
        let muatPesananBg = false;

        if (akun.role === "pelanggan") {
          jobs.push(API.menu.list(), API.keranjang.get());
          if (halaman === "bayar.html") {
            const idBayar = Number(new URLSearchParams(location.search).get("id"));
            if (idBayar > 0) jobs.push(muatPesananSatuan(idBayar));
            else jobs.push(API.pesanan.list());
          } else if (halaman === "pesanan.html") {
            jobs.push(API.pesanan.list());
          } else {
            muatPesananBg = true;
          }
        } else if (akun.role === "kurir") {
          jobs.push(API.menu.list(), API.pesanan.list());
        } else if (akun.role === "admin") {
          jobs.push(API.pesanan.list(), API.pelanggan.list());
          if (halaman !== "admin-pelanggan.html") jobs.push(API.menu.list());
          if (halaman === "admin-kirim.html") jobs.push(API.pengiriman.daftarKurir());
        }

        await Promise.all(jobs);
        if (muatPesananBg) {
          API.pesanan.list().then(r => { if (r && r.ok) tampilPopup(); }).catch(() => {});
        }
      }
    }

    // Muat script lama sebagai classic script setelah cache siap.
    muatScriptHalaman();
  }

  mulaiHalaman().catch(e => {
    console.error("Integrasi Hanania Laravel:", e);
    alert("Frontend belum dapat dimuat. Periksa pesan kesalahan browser.");
  });
})();
