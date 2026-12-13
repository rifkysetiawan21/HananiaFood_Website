tampilNavbar();
wajibLogin("admin");
pasangIkon();

const KATEGORI = ["Nasi Box", "Snack", "Minuman", "Paket"];
const dipilih = new Set();           // id menu yang dicentang untuk dihapus
let filterKat = "", kataCari = "";
let idEdit = null, fotoBaru = null;  // menu yang sedang diubah, foto hasil unggahan

const el = id => document.getElementById(id);
const kelasKat = k => "kat kat-" + k.replace(/\s+/g, "");

function statistik() {
  const ada = db.menu.filter(menuTersedia).length;
  el("stat").innerHTML =
    kpi("menu", "Total menu", db.menu.length, "kuning") +
    kpi("selesai", "Tersedia", ada, "hijau") +
    kpi("waktu", "Kosong", db.menu.length - ada, "merah");
}

function tampilChip() {
  el("chip").innerHTML = ["", ...KATEGORI].map(k => {
    const n = db.menu.filter(m => !k || m.kategori === k).length;
    return `<button type="button" class="chip" data-kat="${k}" aria-pressed="${k === filterKat}">${k || "Semua"} <span>${n}</span></button>`;
  }).join("");
}

function daftarTampil() {
  return db.menu.filter(m => (!filterKat || m.kategori === filterKat) && m.nama.toLowerCase().includes(kataCari));
}

function tampil() {
  // buang pilihan untuk menu yang sudah tidak ada
  [...dipilih].forEach(id => { if (!cariMenu(id)) dipilih.delete(id); });
  const daftar = daftarTampil();
  el("isi").innerHTML = daftar.length === 0
    ? `<tr><td colspan="5">${db.menu.length === 0 ? "Belum ada menu. Tekan Tambah menu untuk mulai." : "Tidak ada menu yang cocok."}</td></tr>`
    : daftar.map(m => {
      const ada = menuTersedia(m);
      const peringatan = m.tersedia && !ada ? `<span class="lencana r">Isi paket ada yang kosong</span>` : "";
      return `<tr class="${dipilih.has(m.id) ? "terpilih" : ""}">
        <td class="kol-cek"><input type="checkbox" class="pilih" data-id="${m.id}" ${dipilih.has(m.id) ? "checked" : ""} aria-label="Pilih ${m.nama}"></td>
        <td><div class="menu-sel">
          <span class="thumb"><img src="${fotoMenu(m)}" alt="" width="56" height="42" loading="lazy" data-kat="${m.kategori}"></span>
          <div><b>${m.nama}</b><div class="menu-meta"><span class="${kelasKat(m.kategori)}">${m.kategori}</span><span class="harga-mobile">${rp(hargaMenu(m))}</span>${peringatan}</div></div>
        </div></td>
        <td class="kol-harga">${rp(hargaMenu(m))}</td>
        <td><label class="saklar"><input type="checkbox" class="status" role="switch" data-id="${m.id}" ${m.tersedia ? "checked" : ""} aria-label="${m.nama} tersedia">
          <span class="trek" aria-hidden="true"></span><span class="st-teks ${m.tersedia ? "" : "mati"}">${m.tersedia ? "Tersedia" : "Kosong"}</span></label></td>
        <td class="kol-aksi"><button type="button" class="kecil out ubah" data-id="${m.id}" aria-label="Ubah ${m.nama}"><span data-ikon="pensil"></span><span class="ubah-teks">Ubah</span></button></td></tr>`;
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
el("isi").addEventListener("change", e => {
  const id = Number(e.target.dataset.id);
  if (e.target.matches(".pilih")) {
    e.target.checked ? dipilih.add(id) : dipilih.delete(id);
    tampil();
  } else if (e.target.matches(".status")) {
    const m = cariMenu(id);
    m.tersedia = e.target.checked;
    simpan(); toast(m.nama + (m.tersedia ? " ditandai tersedia" : " ditandai kosong")); tampil();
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
  const pilihan = db.menu.filter(m => dipilih.has(m.id));
  // Menu yang masih jadi isi paket (yang tidak ikut dihapus) tidak boleh dihapus.
  const terkunci = pilihan.filter(m => db.menu.some(x => x.isi && x.isi.includes(m.id) && !dipilih.has(x.id)));
  const boleh = pilihan.filter(m => !terkunci.includes(m));
  if (boleh.length === 0) {
    toast("Tidak bisa dihapus: dipakai di paket. Tandai Kosong saja.");
    return;
  }
  const daftarNama = boleh.map(m => m.nama).join(", ");
  const catatan = terkunci.length ? ` ${terkunci.map(m => m.nama).join(", ")} tidak ikut dihapus karena dipakai di paket.` : "";
  const ya = await konfirmasi(`Hapus ${boleh.length} menu?`, `${daftarNama} akan dihapus dari katalog dan keranjang pelanggan.${catatan}`, "Hapus");
  if (!ya) return;
  const hapusId = new Set(boleh.map(m => m.id));
  db.menu = db.menu.filter(m => !hapusId.has(m.id));
  for (const u in db.keranjang) db.keranjang[u] = db.keranjang[u].filter(i => !hapusId.has(i.id));
  dipilih.clear();
  simpan(); toast(boleh.length + " menu dihapus"); tampil();
});

// ---------- Form tambah / ubah ----------
const dlg = el("dlg");

function pratinjau(src, kat) {
  el("pratinjau").innerHTML = src
    ? `<img src="${src}" alt="Pratinjau foto menu" data-kat="${kat || "Foto"}">`
    : `<div class="foto-kosong">${ikon("foto", 32)}<span>Belum ada foto</span></div>`;
  pasangFotoCadangan(el("pratinjau"));
}

function bukaForm(id) {
  idEdit = id || null; fotoBaru = null;
  const m = idEdit ? cariMenu(idEdit) : null, paket = !!m && m.kategori === "Paket";
  el("dlg-judul").textContent = m ? "Ubah menu" : "Tambah menu";
  el("dlg-simpan").textContent = m ? "Simpan perubahan" : "Simpan menu";
  el("form-menu").reset();
  el("n").value = m ? m.nama : "";
  el("d").value = m ? m.deskripsi : "";
  el("k").innerHTML = (paket ? ["Paket"] : ["Nasi Box", "Snack", "Minuman"]).map(k => `<option>${k}</option>`).join("");
  el("k").value = m ? m.kategori : "Nasi Box"; el("k").disabled = paket;
  el("h").value = m ? (paket ? Math.round(hargaMenu(m)) : m.harga) : ""; el("h").disabled = paket; el("h").required = !paket;
  el("petunjuk-paket").hidden = !paket;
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
  if (!f.type.startsWith("image/")) { toast("File harus berupa gambar"); e.target.value = ""; return; }
  try { fotoBaru = await olahFoto(f); pratinjau(fotoBaru); }
  catch (err) { toast("Foto tidak bisa dibaca, coba file lain"); }
  e.target.value = "";
});

el("form-menu").addEventListener("submit", e => {
  e.preventDefault();
  const nama = bersihkan(el("n").value);
  if (!nama) { toast("Nama menu belum diisi"); return; }
  if (db.menu.some(m => m.id !== idEdit && m.nama.toLowerCase() === nama.toLowerCase())) { toast("Nama menu sudah dipakai"); return; }
  const deskripsi = bersihkan(el("d").value);
  let cadangan = null;
  try {
    if (idEdit) {
      const m = cariMenu(idEdit);
      cadangan = Object.assign({}, m);
      // Supaya foto bawaan tidak hilang kalau nama diganti, simpan nama file lamanya.
      if (!m.foto && nama !== m.nama) m.foto = fotoMenu(m).replace("img/menu/", "");
      m.nama = nama; m.deskripsi = deskripsi;
      if (m.kategori !== "Paket") { m.kategori = el("k").value; m.harga = Number(el("h").value); }
      if (fotoBaru) m.foto = fotoBaru;
      simpan(); toast("Perubahan disimpan");
    } else {
      const baru = { id: db.nextMenu++, nama: nama, kategori: el("k").value, harga: Number(el("h").value), deskripsi: deskripsi, tersedia: true };
      if (fotoBaru) baru.foto = fotoBaru;
      db.menu.push(baru);
      cadangan = { baru: baru };
      simpan(); toast(nama + " ditambahkan");
    }
    dlg.close(); tampil();
  } catch (err) {
    // penyimpanan browser penuh: kembalikan data seperti semula
    if (cadangan && cadangan.baru) { db.menu.pop(); db.nextMenu--; }
    else if (cadangan) { const m = cariMenu(idEdit); Object.keys(m).forEach(k => delete m[k]); Object.assign(m, cadangan); }
    toast("Penyimpanan penuh. Pakai foto yang lebih kecil.");
  }
});

el("buka-tambah").addEventListener("click", () => bukaForm());
el("dlg-batal").addEventListener("click", () => dlg.close());
el("dlg-x").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

tampil();
