(function () {
  tampilNavbar();
  const user = wajibLogin("pelanggan");
  if (!user) return;

  const form = document.getElementById("form-checkout");
  const elTelp = document.getElementById("no-telp");
  const elAlamat = document.getElementById("alamat");
  const wrapAlamat = document.getElementById("wrap-alamat");
  const infoAmbil = document.getElementById("info-ambil");
  const elTgl = document.getElementById("tgl");
  const elJam = document.getElementById("jam");
  const infoWaktu = document.getElementById("info-waktu");
  const elCatatan = document.getElementById("catatan-pesanan");
  const ringkasanEl = document.getElementById("ringkasan");
  const validasiEl = document.getElementById("info-validasi");
  const totalMetaEl = document.getElementById("total-meta");
  const totalEl = document.getElementById("total");
  const btnBuat = document.getElementById("btn-buat-pesanan");

  // Auto-fill profil pelanggan, tetap bisa diedit khusus untuk pesanan ini.
  elTelp.value = user.noTelp || "";
  elAlamat.value = user.alamat || "";

  const minimalTgl = tglMinimal();
  elTgl.min = minimalTgl;
  elTgl.value = minimalTgl;
  elJam.min = LAYANAN.jamBuka;
  elJam.max = LAYANAN.jamTutup;
  elJam.value = "09:00";
  infoWaktu.textContent =
    `Pesanan minimal H-${LAYANAN.hariMinimal} (${fmtTanggal(minimalTgl)}). Jam layanan ${LAYANAN.jamBuka} - ${LAYANAN.jamTutup} WIB, Senin - Sabtu.`;

  infoAmbil.innerHTML = `<strong>Alamat dapur Hanania Food:</strong><span>${escHtml(KONTAK.alamat)}</span><small>Pengambilan dilakukan setelah status pesanan menjadi Siap Diambil.</small>`;

  function serahDipilih() {
    const radio = form.querySelector('input[name="serah"]:checked');
    return radio ? radio.value : "Antar";
  }

  function metodeDipilih() {
    const radio = form.querySelector('input[name="metode"]:checked');
    return radio ? radio.value : "Transfer BCA";
  }

  function aturSerah() {
    const ambil = serahDipilih() === "Ambil";
    wrapAlamat.hidden = ambil;
    elAlamat.required = !ambil;
    infoAmbil.hidden = !ambil;
  }

  form.querySelectorAll('input[name="serah"]').forEach(r => r.addEventListener("change", aturSerah));
  aturSerah();

  let keranjangItems = [];

  function cekMasalahItem(item) {
    if (!item.tersedia) return "Menu sedang tidak tersedia";
    if (item.kategori === "Paket" && item.jumlah < (Number(item.minimalPorsi) || 1)) {
      return `Minimal pemesanan ${item.minimalPorsi} porsi`;
    }
    if (item.kategori !== "Paket" && typeof item.stok === "number" && item.jumlah > item.stok) {
      return `Stok tersisa ${item.stok} ${item.satuan}`;
    }
    return "";
  }

  function renderRingkasan(items, total) {
    if (!items.length) {
      location.replace("keranjang.html");
      return;
    }

    let totalPorsi = 0;
    const bermasalah = [];

    ringkasanEl.innerHTML = items.map(item => {
      totalPorsi += item.jumlah;
      const masalah = cekMasalahItem(item);
      if (masalah) bermasalah.push(`${item.nama} (${masalah})`);
      const katKelas = escHtml(item.kategori);
      const inisialKat = escHtml(item.kategori.charAt(0).toUpperCase());

      return `<div class="co-item${masalah ? " galat" : ""}">
        <div class="co-thumb ${katKelas}">
          <img src="${escHtml(item.foto)}" alt="" width="56" height="56" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'stand',textContent:'${inisialKat}'}))">
        </div>
        <div class="co-info">
          <b>${escHtml(item.nama)}</b>
          <div class="co-item-meta">
            <span class="aturan-pil">${item.jumlah} ${escHtml(item.satuan)}</span>
            <span class="co-harga-unit">${rp(item.harga)} / ${escHtml(item.satuan)}</span>
          </div>
          ${masalah ? `<small class="co-galat-teks">${escHtml(masalah)}</small>` : ""}
        </div>
        <div class="co-sub">
          <small>Subtotal</small>
          <b>${item.tersedia ? rp(item.subtotal) : "-"}</b>
        </div>
      </div>`;
    }).join("");

    totalMetaEl.textContent = `${items.length} menu, ${totalPorsi} porsi`;
    animasiAngka(totalEl, total, { durasi: 280 });

    if (bermasalah.length > 0) {
      validasiEl.innerHTML = `<div class="validasi-kotak bahaya"><b>Periksa keranjang dulu</b><span>${escHtml(bermasalah.join("; "))}. Ubah jumlah atau hapus item di keranjang.</span></div>`;
      btnBuat.disabled = true;
    } else {
      validasiEl.innerHTML = `<div class="validasi-kotak ok"><b>Siap dibuat</b><span>Stok dan minimal porsi seluruh menu sudah terpenuhi.</span></div>`;
      btnBuat.disabled = false;
    }
  }

  async function muatCheckout() {
    const res = await API.keranjang.get();
    if (!res.ok) {
      toast(res.message || "Gagal memuat ringkasan keranjang.", "galat");
      return;
    }
    keranjangItems = (res.data && res.data.items) || [];
    const total = (res.data && res.data.total) || 0;
    renderRingkasan(keranjangItems, total);
    pasangReveal(document);
  }

  async function submitPesanan(e) {
    e.preventDefault();
    if (!keranjangItems.length) {
      location.href = "keranjang.html";
      return;
    }
    if (keranjangItems.some(i => cekMasalahItem(i))) {
      toast("Masih ada item yang belum memenuhi stok atau minimal porsi.", "peringatan");
      return;
    }

    const serah = serahDipilih();
    const tglButuh = elTgl.value;
    const jamButuh = elJam.value;
    const noTelp = bersihkan(elTelp.value);
    const alamat = serah === "Antar" ? bersihkan(elAlamat.value) : "";
    const metode = metodeDipilih();
    const catatanPesanan = bersihkan(elCatatan.value);

    if (!teksValid(noTelp, 8) || !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) {
      toast("Masukkan nomor WhatsApp/telepon penerima yang valid.", "peringatan");
      elTelp.focus();
      return;
    }
    if (serah === "Antar" && !teksValid(alamat, 5)) {
      toast("Alamat pengiriman minimal 5 karakter.", "peringatan");
      elAlamat.focus();
      return;
    }
    if (!tglButuh || tglButuh < tglMinimal()) {
      toast("Tanggal minimal H-" + LAYANAN.hariMinimal + " (" + fmtTanggal(tglMinimal()) + ").", "peringatan");
      elTgl.focus();
      return;
    }
    if (LAYANAN.hariLibur.includes(new Date(tglButuh + "T00:00").getDay())) {
      toast("Hari Minggu kami libur. Pilih tanggal Senin sampai Sabtu.", "peringatan");
      elTgl.focus();
      return;
    }
    if (!jamButuh || jamButuh < LAYANAN.jamBuka || jamButuh > LAYANAN.jamTutup) {
      toast("Jam dibutuhkan harus antara " + LAYANAN.jamBuka + " dan " + LAYANAN.jamTutup + " WIB.", "peringatan");
      elJam.focus();
      return;
    }

    btnBuat.disabled = true;
    const res = await API.pesanan.checkout({
      serah,
      tglButuh,
      jamButuh,
      noTelp,
      alamat,
      metode,
      catatanPesanan
    });

    if (!res.ok) {
      btnBuat.disabled = false;
      toast(res.message || "Gagal membuat pesanan.", "peringatan");
      await muatCheckout();
      return;
    }

    toast("Pesanan " + res.data.noInvoice + " dibuat. Lanjutkan pembayaran.", "sukses");
    location.href = "bayar.html?id=" + res.data.id;
  }

  form.addEventListener("submit", submitPesanan);
  muatCheckout();
})();
