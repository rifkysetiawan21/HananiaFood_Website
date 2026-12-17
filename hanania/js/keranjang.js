tampilNavbar();

const user = wajibLogin("pelanggan");
let daftarSaatIni = [];

function ambilItemDom(id) {
  return document.querySelector(`#isi .item[data-id="${id}"]`);
}

function pesanValidasiItem(item) {
  if (!item.tersedia) return "Menu sedang kosong. Hapus dari keranjang untuk lanjut.";
  if (item.kategori === "Paket" && item.jumlah < item.minimalPorsi) {
    return `Minimal ${item.minimalPorsi} porsi untuk paket ini.`;
  }
  if (item.kategori !== "Paket" && typeof item.stok === "number" && item.jumlah > item.stok) {
    return `Melebihi stok tersedia (${item.stok} ${item.satuan}).`;
  }
  return "";
}

function htmlKosong() {
  return `<div class="kosong kosong-keranjang">
    <img src="img/brand/maskot-hanania.png" alt="Maskot Hanania Food" width="140" height="196">
    <h2>Keranjang masih kosong</h2>
    <p>Pilih nasi box, snack, minuman, atau paket catering favoritmu dulu.</p>
    <a class="btn" href="index.html#menu">Lihat katalog menu</a>
  </div>`;
}

function buatKartuItem(item) {
  const katKelas = escHtml((item.kategori || "").split(" ").pop());
  const aturan = item.kategori === "Paket"
    ? `<span class="aturan-pil">Minimal ${item.minimalPorsi} porsi</span>${item.diskon ? `<span class="aturan-pil hemat">Hemat ${item.diskon}%</span>` : ""}`
    : `<span class="aturan-pil">Stok ${item.stok} ${escHtml(item.satuan)}</span>`;
  const galat = pesanValidasiItem(item);
  const tombolMinPorsi = item.kategori === "Paket" && item.jumlah < item.minimalPorsi
    ? `<button type="button" class="btn-sesuai" data-aksi="min-porsi" data-id="${item.menuId}">Sesuaikan ke ${item.minimalPorsi} porsi</button>`
    : "";
  const atLimitStok = item.kategori !== "Paket" && typeof item.stok === "number" && item.jumlah >= item.stok;

  return `<article class="item${galat ? " galat" : ""}" data-id="${item.menuId}">
    <div class="k ${katKelas}">
      <img src="${item.foto}" alt="${escHtml(item.nama)}" width="78" height="78" loading="lazy" data-kat="${escHtml(item.nama.charAt(0))}">
    </div>
    <div class="item-info">
      <div class="item-judul">
        <h3>${escHtml(item.nama)}</h3>
        <span class="lencana ${item.tersedia ? "" : "r"}">${item.tersedia ? escHtml(item.kategori) : "Tidak tersedia"}</span>
      </div>
      <p class="item-satuan"><span class="harga-unit">${rp(item.harga)}</span> <span class="satuan-unit">per ${escHtml(item.satuan)}</span></p>
      <div class="item-aturan">${aturan}</div>
      <p class="item-peringatan" ${galat ? "" : "hidden"}>
        <span class="teks-galat">${escHtml(galat)}</span>${tombolMinPorsi}
      </p>
    </div>
    <div class="item-stepper">
      <div class="stepper-pil" role="group" aria-label="Jumlah ${escHtml(item.nama)}">
        <button type="button" class="btn-kurang" data-aksi="ubah" data-selisih="-1" data-id="${item.menuId}" aria-label="Kurangi jumlah ${escHtml(item.nama)}">−</button>
        <b class="qty-nilai">${item.jumlah}</b>
        <button type="button" class="btn-tambah" data-aksi="ubah" data-selisih="1" data-id="${item.menuId}" aria-label="Tambah jumlah ${escHtml(item.nama)}"${atLimitStok || !item.tersedia ? " disabled" : ""}>+</button>
      </div>
      <button type="button" class="btn-hapus" data-aksi="hapus" data-id="${item.menuId}">Hapus</button>
    </div>
    <div class="item-subtotal">
      <small>Subtotal</small>
      <span class="subtotal-angka" data-nilai="${item.subtotal}">${item.tersedia ? rp(item.subtotal) : "-"}</span>
    </div>
  </article>`;
}

function perbaruiRingkasan(items, total) {
  const elCheckout = document.getElementById("checkout");
  const adaIsi = items.length > 0;
  elCheckout.style.display = adaIsi ? "block" : "none";
  if (!adaIsi) return;

  const totalPorsi = items.reduce((t, i) => t + i.jumlah, 0);
  animasiAngka(document.getElementById("ringkas-item"), items.length, { format: n => String(Math.round(n)) + " menu", durasi: 220 });
  animasiAngka(document.getElementById("ringkas-porsi"), totalPorsi, { format: n => String(Math.round(n)) + " porsi", durasi: 240 });
  animasiAngka(document.getElementById("total"), total, { durasi: 320 });

  const masalah = items.filter(i => pesanValidasiItem(i) !== "");
  const elInfo = document.getElementById("info-stok");
  if (masalah.length === 0) {
    elInfo.innerHTML = `<div class="validasi-kotak ok"><b>Siap dipesan</b><span>Semua item tersedia dan memenuhi batas porsi.</span></div>`;
  } else {
    elInfo.innerHTML = `<div class="validasi-kotak bahaya"><b>${masalah.length} item perlu disesuaikan</b><span>Periksa catatan di kartu item sebelum lanjut checkout.</span></div>`;
  }

  const lanjut = document.getElementById("lanjut");
  const blok = masalah.length > 0;
  lanjut.setAttribute("aria-disabled", String(blok));
  lanjut.tabIndex = blok ? -1 : 0;
}

function renderAwal(items, total) {
  const wadah = document.getElementById("isi");
  if (items.length === 0) {
    wadah.innerHTML = htmlKosong();
    perbaruiRingkasan(items, total);
    return;
  }
  wadah.innerHTML = items.map(buatKartuItem).join("");
  pasangFotoCadangan(wadah);
  perbaruiRingkasan(items, total);
}

// Pembaruan terarah per baris: TIDAK menyentuh <img> agar tidak berkedip saat +/- ditekan.
function perbaruiBaris(item, items, total) {
  const row = ambilItemDom(item.menuId);
  if (!row) {
    renderAwal(items, total);
    return;
  }
  const galat = pesanValidasiItem(item);
  row.classList.toggle("galat", Boolean(galat));
  row.querySelector(".qty-nilai").textContent = String(item.jumlah);

  const elPeringatan = row.querySelector(".item-peringatan");
  if (galat) {
    const tombolMinPorsi = item.kategori === "Paket" && item.jumlah < item.minimalPorsi
      ? `<button type="button" class="btn-sesuai" data-aksi="min-porsi" data-id="${item.menuId}">Sesuaikan ke ${item.minimalPorsi} porsi</button>`
      : "";
    elPeringatan.innerHTML = `<span class="teks-galat">${escHtml(galat)}</span>${tombolMinPorsi}`;
    elPeringatan.hidden = false;
  } else {
    elPeringatan.hidden = true;
    elPeringatan.innerHTML = "";
  }

  const btnTambah = row.querySelector(".btn-tambah");
  const atLimitStok = item.kategori !== "Paket" && typeof item.stok === "number" && item.jumlah >= item.stok;
  btnTambah.disabled = atLimitStok || !item.tersedia;

  const elSubtotal = row.querySelector(".subtotal-angka");
  if (item.tersedia) {
    animasiAngka(elSubtotal, item.subtotal, { durasi: 280 });
  } else {
    elSubtotal.textContent = "-";
  }
  perbaruiRingkasan(items, total);
}

async function muatKeranjang() {
  if (!user) return;
  const res = await API.keranjang.get();
  if (!res.ok) {
    toast(res.message || "Gagal memuat keranjang.", "galat");
    return;
  }
  daftarSaatIni = res.data.items || [];
  renderAwal(daftarSaatIni, res.data.total || 0);
}

async function aturJumlah(id, qtyBaru) {
  const itemLama = daftarSaatIni.find(x => x.menuId === id);
  if (!itemLama) return;

  if (qtyBaru > 0) {
    if (itemLama.kategori !== "Paket" && typeof itemLama.stok === "number" && qtyBaru > itemLama.stok) {
      toast(`Stok ${itemLama.nama} tersisa ${itemLama.stok} ${itemLama.satuan}.`, "peringatan");
      return;
    }
    if (itemLama.kategori === "Paket" && qtyBaru < itemLama.minimalPorsi && qtyBaru < itemLama.jumlah) {
      toast(`Minimal ${itemLama.minimalPorsi} porsi untuk ${itemLama.nama}. Tekan Hapus untuk membatalkan.`, "peringatan");
      return;
    }
  }

  const res = await API.keranjang.setItem(id, qtyBaru);
  if (!res.ok) {
    toast(res.message || "Gagal memperbarui jumlah.", "peringatan");
    return;
  }

  daftarSaatIni = res.data.items || [];
  const total = res.data.total || 0;
  const itemBaru = daftarSaatIni.find(x => x.menuId === id);

  if (!itemBaru) {
    const row = ambilItemDom(id);
    if (row && !gerakDikurangi()) {
      row.classList.add("keluar");
      setTimeout(() => {
        row.remove();
        if (daftarSaatIni.length === 0) renderAwal([], 0);
        else perbaruiRingkasan(daftarSaatIni, total);
      }, 220);
    } else {
      renderAwal(daftarSaatIni, total);
    }
    toast(`${itemLama.nama} dihapus dari keranjang.`, "info");
    return;
  }

  perbaruiBaris(itemBaru, daftarSaatIni, total);
}

document.getElementById("isi").addEventListener("click", e => {
  const btn = e.target.closest("button[data-aksi]");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const item = daftarSaatIni.find(x => x.menuId === id);
  if (!item) return;

  if (btn.dataset.aksi === "ubah") {
    aturJumlah(id, item.jumlah + Number(btn.dataset.selisih));
  } else if (btn.dataset.aksi === "min-porsi") {
    aturJumlah(id, item.minimalPorsi);
    toast(`Jumlah ${item.nama} disesuaikan ke ${item.minimalPorsi} porsi.`, "sukses");
  } else if (btn.dataset.aksi === "hapus") {
    aturJumlah(id, 0);
  }
});

document.getElementById("lanjut").addEventListener("click", e => {
  if (e.currentTarget.getAttribute("aria-disabled") === "true") {
    e.preventDefault();
    toast("Sesuaikan jumlah atau hapus item yang bermasalah sebelum checkout.", "peringatan");
  }
});

muatKeranjang();
