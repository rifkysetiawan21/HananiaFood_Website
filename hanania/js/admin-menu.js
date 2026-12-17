tampilNavbar();
const admin = wajibLogin("admin");
pasangIkon();

const KATEGORI = ["Nasi Box", "Snack", "Minuman", "Paket"];
const dipilih = new Set();
let filterKat = "", kataCari = "";
let idEdit = null, fotoBaru = null;
let semuaMenu = [];

const el = id => document.getElementById(id);
const kelasKat = k => "kat kat-" + String(k || "").replace(/\s+/g, "");

function statistik() {
  const total = semuaMenu.length;
  const ada = semuaMenu.filter(menuTersedia).length;
  const kosong = total - ada;
  const statEl = el("stat");
  if (!statEl.querySelector(".kpi")) {
    statEl.innerHTML =
      kpi("menu", "Total menu", '<span id="kpi-total">0</span>', "kuning") +
      kpi("selesai", "Tersedia", '<span id="kpi-ada">0</span>', "hijau") +
      kpi("waktu", "Kosong", '<span id="kpi-kosong">0</span>', "merah");
  }
  animasiAngka(el("kpi-total"), total, { format: n => String(Math.round(n)), durasi: 240 });
  animasiAngka(el("kpi-ada"), ada, { format: n => String(Math.round(n)), durasi: 240 });
  animasiAngka(el("kpi-kosong"), kosong, { format: n => String(Math.round(n)), durasi: 240 });
}

function tampilChip() {
  el("chip").innerHTML = ["", ...KATEGORI].map(k => {
    const n = semuaMenu.filter(m => !k || m.kategori === k).length;
    return `<button type="button" class="chip" data-kat="${escHtml(k)}" aria-pressed="${k === filterKat}">${escHtml(k || "Semua")} <span>${n}</span></button>`;
  }).join("");
}

function daftarTampil() {
  return semuaMenu.filter(m => (!filterKat || m.kategori === filterKat) && m.nama.toLowerCase().includes(kataCari));
}

function infoDetailBaris(m) {
  if (m.kategori === "Paket") {
    const jml = Array.isArray(m.isi) ? m.isi.length : 0;
    return `<span class="meta-pil">${jml} menu</span><span class="meta-pil">Diskon ${m.diskon || 0}%</span><span class="meta-pil">Min. ${m.minimalPorsi || 1} porsi</span>`;
  }
  return `<span class="meta-pil">Stok ${m.stok ?? 0} ${escHtml(m.satuan || "porsi")}</span>`;
}

async function muatDanTampil() {
  if (!admin) return;
  const res = await API.menu.list();
  semuaMenu = res.ok && Array.isArray(res.data) ? res.data : [];
  tampil();
}

function tampil() {
  [...dipilih].forEach(id => { if (!semuaMenu.some(m => m.id === id)) dipilih.delete(id); });
  const daftar = daftarTampil();
  el("isi").innerHTML = daftar.length === 0
    ? `<tr><td colspan="5">${semuaMenu.length === 0 ? "Belum ada menu. Tekan Tambah menu untuk mulai." : "Tidak ada menu yang cocok."}</td></tr>`
    : daftar.map(m => {
      const ada = menuTersedia(m);
      const hrg = m.hargaTampil !== undefined ? m.hargaTampil : hargaMenu(m);
      const peringatan = m.tersedia && !ada ? `<span class="lencana r">Isi paket kosong</span>` : "";
      return `<tr class="${dipilih.has(m.id) ? "terpilih" : ""}">
        <td class="kol-cek"><input type="checkbox" class="pilih" data-id="${m.id}" ${dipilih.has(m.id) ? "checked" : ""} aria-label="Pilih ${escHtml(m.nama)}"></td>
        <td><div class="menu-sel">
          <span class="thumb"><img src="${fotoMenu(m)}" alt="" width="56" height="42" loading="lazy" data-kat="${escHtml(m.kategori)}"></span>
          <div><b>${escHtml(m.nama)}</b><div class="menu-meta"><span class="${kelasKat(m.kategori)}">${escHtml(m.kategori)}</span><span class="harga-mobile">${rp(hrg)}</span>${infoDetailBaris(m)}${peringatan}</div></div>
        </div></td>
        <td class="kol-harga">${rp(hrg)}</td>
        <td><label class="saklar"><input type="checkbox" class="status" role="switch" data-id="${m.id}" ${m.tersedia ? "checked" : ""} aria-label="${escHtml(m.nama)} tersedia">
          <span class="trek" aria-hidden="true"></span><span class="st-teks ${m.tersedia ? "" : "mati"}">${m.tersedia ? "Tersedia" : "Kosong"}</span></label></td>
        <td class="kol-aksi"><button type="button" class="kecil out ubah" data-id="${m.id}" aria-label="Ubah ${escHtml(m.nama)}"><span data-ikon="pensil"></span><span class="ubah-teks">Ubah</span></button></td></tr>`;
    }).join("");
  pasangIkon(el("isi"));
  pasangFotoCadangan(el("isi"));
  perbaruiPilihan(daftar);
  tampilChip();
  statistik();
}

function perbaruiPilihan(daftar) {
  const n = dipilih.size, semua = el("pilih-semua");
  el("pilih-bar").hidden = n === 0;
  el("pilih-teks").textContent = n + " menu dipilih";
  const idTampil = daftar.map(m => m.id), jumlah = idTampil.filter(id => dipilih.has(id)).length;
  semua.checked = idTampil.length > 0 && jumlah === idTampil.length;
  semua.indeterminate = jumlah > 0 && jumlah < idTampil.length;
  semua.disabled = idTampil.length === 0;
}

// ---------- Status, pilih, ubah ----------
el("isi").addEventListener("change", async e => {
  const id = Number(e.target.dataset.id);
  if (e.target.matches(".pilih")) {
    e.target.checked ? dipilih.add(id) : dipilih.delete(id);
    tampil();
  } else if (e.target.matches(".status")) {
    const m = semuaMenu.find(x => x.id === id);
    const statusBaru = e.target.checked;
    const res = await API.menu.update(id, { tersedia: statusBaru });
    if (!res.ok) { toast(res.message || "Gagal memperbarui status", "galat"); muatDanTampil(); return; }
    toast((m ? m.nama : "Menu") + (statusBaru ? " ditandai tersedia" : " ditandai kosong"), statusBaru ? "sukses" : "info");
    muatDanTampil();
  }
});

el("isi").addEventListener("click", e => {
  const b = e.target.closest(".ubah");
  if (b) bukaForm(Number(b.dataset.id));
});

el("pilih-semua").addEventListener("change", e => {
  daftarTampil().forEach(m => e.target.checked ? dipilih.add(m.id) : dipilih.delete(m.id));
  tampil();
});

el("chip").addEventListener("click", e => {
  const b = e.target.closest(".chip");
  if (b) { filterKat = b.dataset.kat; tampil(); }
});

el("cari").addEventListener("input", e => { kataCari = e.target.value.toLowerCase().trim(); tampil(); });

// ---------- Hapus beberapa menu ----------
el("batal-pilih").addEventListener("click", () => { dipilih.clear(); tampil(); });
el("hapus-pilih").addEventListener("click", async () => {
  const pilihan = semuaMenu.filter(m => dipilih.has(m.id));
  const terkunci = pilihan.filter(m => semuaMenu.some(x => Array.isArray(x.isi) && x.isi.includes(m.id) && !dipilih.has(x.id)));
  const boleh = pilihan.filter(m => !terkunci.includes(m));
  if (boleh.length === 0) {
    toast("Tidak bisa dihapus: dipakai di dalam paket. Tandai Kosong saja.", "peringatan");
    return;
  }
  const daftarNama = boleh.map(m => m.nama).join(", ");
  const catatan = terkunci.length ? ` ${terkunci.map(m => m.nama).join(", ")} tidak ikut dihapus karena dipakai di paket.` : "";
  const ya = await konfirmasi(`Hapus ${boleh.length} menu?`, `${daftarNama} akan dihapus dari katalog dan keranjang pelanggan.${catatan}`, "Hapus");
  if (!ya) return;

  // Hapus paket dulu baru satuan agar referensi paket tidak memblokir penghapusan bersama
  const urut = boleh.slice().sort((a, b) => (a.kategori === "Paket" ? -1 : 1) - (b.kategori === "Paket" ? -1 : 1));
  let terhapus = 0;
  for (const m of urut) {
    const r = await API.menu.remove(m.id);
    if (r.ok) terhapus++;
  }
  dipilih.clear();
  toast(terhapus + " menu dihapus.", "sukses");
  muatDanTampil();
});

// ---------- Form tambah / ubah (Satuan & Paket) ----------
const dlg = el("dlg");

function pratinjau(src, kat) {
  el("pratinjau").innerHTML = src
    ? `<img src="${src}" alt="Pratinjau foto menu" data-kat="${escHtml(kat || "Foto")}">`
    : `<div class="foto-kosong">${ikon("foto", 32)}<span>Belum ada foto</span></div>`;
  pasangFotoCadangan(el("pratinjau"));
}

function isiPilihanPaket(terpilih = []) {
  const satuan = semuaMenu.filter(m => m.kategori !== "Paket");
  const setPilih = new Set(terpilih.map(Number));
  if (satuan.length === 0) {
    el("isi-paket").innerHTML = `<p class="petunjuk">Belum ada menu satuan untuk dimasukkan ke paket.</p>`;
    return;
  }
  el("isi-paket").innerHTML = satuan.map(m => `
    <label class="paket-cek-item">
      <input type="checkbox" class="cek-isi-paket" value="${m.id}" data-harga="${m.harga}" ${setPilih.has(m.id) ? "checked" : ""}>
      <span class="paket-cek-teks">
        <b>${escHtml(m.nama)}</b>
        <span class="paket-cek-kanan">
          <span class="paket-item-kat">${escHtml(m.kategori)}</span>
          <b class="paket-item-hrg">${rp(m.harga)}</b>
        </span>
      </span>
    </label>`).join("");
}

function hitungPratinjauPaket() {
  const cek = [...document.querySelectorAll(".cek-isi-paket:checked")];
  const totalKomponen = cek.reduce((t, c) => t + (Number(c.dataset.harga) || 0), 0);
  const diskon = Math.min(80, Math.max(0, Number(el("diskon").value) || 0));
  const potongan = totalKomponen * (diskon / 100);
  const hargaAkhir = totalKomponen - potongan;
  el("pak-label-isi").textContent = `Total isi (${cek.length} menu)`;
  el("pak-label-diskon").textContent = `Potongan ${diskon}%`;
  animasiAngka(el("pak-normal"), totalKomponen, { durasi: 240 });
  animasiAngka(el("pak-potongan"), potongan, { durasi: 240 });
  animasiAngka(el("pak-akhir"), hargaAkhir, { durasi: 260 });
}

function aturModeKategori() {
  const paket = el("k").value === "Paket";
  el("blok-satuan").hidden = paket;
  el("blok-paket").hidden = !paket;
  el("h").required = !paket;
  el("satuan").required = !paket;
  el("stok").required = !paket;
  el("diskon").required = paket;
  el("min-porsi").required = paket;
  if (paket) hitungPratinjauPaket();
}

function bukaForm(id) {
  idEdit = id || null; fotoBaru = null;
  const m = idEdit ? semuaMenu.find(x => x.id === idEdit) : null;
  const paket = !!m && m.kategori === "Paket";
  el("dlg-judul").textContent = m ? "Ubah menu" : "Tambah menu";
  el("dlg-simpan").textContent = m ? "Simpan perubahan" : "Simpan menu";
  el("form-menu").reset();
  el("n").value = m ? m.nama : "";
  el("d").value = m ? m.deskripsi : "";
  el("k").value = m ? m.kategori : "Nasi Box";
  el("h").value = m && !paket ? m.harga : "";
  el("satuan").value = m && !paket ? (m.satuan || satuanBawaan(m.kategori)) : "box";
  el("stok").value = m && !paket ? (m.stok ?? 100) : "100";
  el("diskon").value = paket ? (m.diskon ?? 10) : "10";
  el("min-porsi").value = paket ? (m.minimalPorsi ?? 10) : "10";
  isiPilihanPaket(paket && Array.isArray(m.isi) ? m.isi : []);
  aturModeKategori();
  pratinjau(m ? fotoMenu(m) : "", m ? m.kategori : "");
  dlg.showModal();
  el("n").focus();
}

// Foto dipotong ke rasio 4:3 dan dikecilkan supaya muat di penyimpanan browser.
function olahFoto(file) {
  return new Promise((selesai, gagal) => {
    const baca = new FileReader();
    baca.onerror = () => gagal(new Error("baca"));
    baca.onload = () => {
      const img = new Image();
      img.onerror = () => gagal(new Error("gambar"));
      img.onload = () => {
        const L = 800, T = 600, c = document.createElement("canvas");
        c.width = L; c.height = T;
        const skala = Math.max(L / img.width, T / img.height), w = img.width * skala, h = img.height * skala;
        c.getContext("2d").drawImage(img, (L - w) / 2, (T - h) / 2, w, h);
        selesai(c.toDataURL("image/jpeg", 0.78));
      };
      img.src = baca.result;
    };
    baca.readAsDataURL(file);
  });
}

el("foto").addEventListener("change", async e => {
  const f = e.target.files[0];
  if (!f) return;
  if (!f.type.startsWith("image/")) { toast("File harus berupa gambar.", "peringatan"); e.target.value = ""; return; }
  try { fotoBaru = await olahFoto(f); pratinjau(fotoBaru); }
  catch (err) { toast("Foto tidak bisa dibaca, coba file lain.", "galat"); }
  e.target.value = "";
});

el("k").addEventListener("change", () => {
  const kat = el("k").value;
  if (kat !== "Paket" && !idEdit) el("satuan").value = satuanBawaan(kat);
  aturModeKategori();
});
el("isi-paket").addEventListener("change", hitungPratinjauPaket);
el("diskon").addEventListener("input", hitungPratinjauPaket);

el("form-menu").addEventListener("submit", async e => {
  e.preventDefault();
  const nama = bersihkan(el("n").value);
  if (!nama) { toast("Nama menu belum diisi.", "peringatan"); return; }
  if (semuaMenu.some(m => m.id !== idEdit && m.nama.toLowerCase() === nama.toLowerCase())) {
    toast("Nama menu sudah dipakai.", "peringatan"); return;
  }

  const kat = el("k").value;
  const deskripsi = bersihkan(el("d").value);
  const payload = { nama, kategori: kat, deskripsi };

  if (kat === "Paket") {
    const isi = [...document.querySelectorAll(".cek-isi-paket:checked")].map(c => Number(c.value));
    if (isi.length === 0) { toast("Pilih minimal 1 menu satuan untuk isi paket.", "peringatan"); return; }
    payload.isi = isi;
    payload.diskon = Math.min(80, Math.max(0, Number(el("diskon").value) || 0));
    payload.minimalPorsi = Math.max(1, Math.round(Number(el("min-porsi").value) || 1));
    payload.harga = 0;
  } else {
    const harga = Number(el("h").value);
    const satuan = bersihkan(el("satuan").value) || satuanBawaan(kat);
    const stok = Math.max(0, Math.round(Number(el("stok").value) || 0));
    if (!Number.isFinite(harga) || harga < 500) { toast("Harga minimal Rp500.", "peringatan"); return; }
    payload.harga = harga;
    payload.satuan = satuan;
    payload.stok = stok;
  }

  if (fotoBaru) {
    payload.foto = fotoBaru;
  } else if (idEdit) {
    const lama = semuaMenu.find(x => x.id === idEdit);
    if (lama && !lama.foto && nama !== lama.nama) {
      payload.foto = fotoMenu(lama).replace("img/menu/", "");
    }
  }

  try {
    const res = idEdit ? await API.menu.update(idEdit, payload) : await API.menu.create(payload);
    if (!res.ok) { toast(res.message || "Gagal menyimpan menu.", "galat"); return; }
    toast(idEdit ? "Perubahan menu disimpan." : `${nama} ditambahkan.`, "sukses");
    dlg.close();
    muatDanTampil();
  } catch (err) {
    toast("Penyimpanan browser penuh. Gunakan foto yang lebih kecil.", "galat");
  }
});

el("buka-tambah").addEventListener("click", () => bukaForm());
el("dlg-batal").addEventListener("click", () => dlg.close());
el("dlg-x").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

muatDanTampil();
