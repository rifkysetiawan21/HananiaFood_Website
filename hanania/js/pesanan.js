(function () {
  tampilNavbar();
  const user = wajibLogin("pelanggan");
  if (!user) return;

  const chipEl = document.getElementById("chip-pesanan");
  const daftarEl = document.getElementById("daftar");

  let semuaPesanan = [];
  let filterAktif = "semua";

  function kelompokStatus(p) {
    if (p.status === "Selesai") return "selesai";
    if (p.status === "Dibatalkan") return "batal";
    return "aktif";
  }

  function instruksiBayar(p) {
    if (p.metode === "QRIS") {
      return `Pindai QRIS merchant Hanania Food sebesar <b>${rp(p.total)}</b> lalu unggah bukti bayar.`;
    }
    return `Transfer <b>${rp(p.total)}</b> ke rekening BCA <b>1234567890</b> a.n. Hanania Food lalu unggah bukti transfer.`;
  }

  function renderChip() {
    const jmlAktif = semuaPesanan.filter(p => kelompokStatus(p) === "aktif").length;
    const jmlSelesai = semuaPesanan.filter(p => kelompokStatus(p) === "selesai").length;
    const jmlBatal = semuaPesanan.filter(p => kelompokStatus(p) === "batal").length;
    const opsi = [
      ["semua", "Semua", semuaPesanan.length],
      ["aktif", "Aktif", jmlAktif],
      ["selesai", "Selesai", jmlSelesai],
      ["batal", "Dibatalkan", jmlBatal]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-filter="${kode}" aria-pressed="${filterAktif === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function htmlKosong() {
    const belumPernah = semuaPesanan.length === 0;
    const stiker = belumPernah ? "img/brand/stiker-nasi-box.png" : "img/brand/stiker-alat-makan.png";
    const judul = belumPernah ? "Belum ada pesanan" : "Tidak ada pesanan di kategori ini";
    const teks = belumPernah
      ? "Yuk pilih nasi box, snack, atau paket catering favorit untuk acaramu."
      : "Coba pilih filter status lain atau buat pesanan baru di katalog menu.";
    return `<div class="kosong kosong-pesanan" data-reveal>
      <img src="${stiker}" alt="Ilustrasi pesanan Hanania Food" width="120" height="120">
      <h2>${judul}</h2>
      <p>${teks}</p>
      <a class="btn" href="index.html">Lihat katalog menu</a>
    </div>`;
  }

  function isiKartu(p) {
    const bagian = [];

    if (p.status === "Menunggu Pembayaran") {
      bagian.push(`<div class="kp-info-bayar">${instruksiBayar(p)}</div>`);
      if (p.catatan) {
        bagian.push(`<div class="kp-info-tolak"><b>Bukti sebelumnya ditolak:</b> <span>${escHtml(p.catatan)}. Silakan unggah ulang bukti yang jelas.</span></div>`);
      }
    }

    if (p.status === "Terkirim") {
      bagian.push(`<div class="kp-info-konfirmasi">Pesanan sudah sampai di lokasi? Tekan konfirmasi jika hidangan sudah diterima dengan baik.</div>`);
    }

    const tombol = [];
    if (p.status === "Menunggu Pembayaran") {
      tombol.push(`<a class="btn btn-kecil" href="bayar.html?id=${p.id}">Lanjut Bayar</a>`);
    }
    if (p.status === "Terkirim") {
      tombol.push(`<button type="button" class="btn-kecil" data-terima="${p.id}">${ikon("selesai", 16)}<span>Konfirmasi Pesanan Diterima</span></button>`);
    }
    if (p.status !== "Dibatalkan") {
      tombol.push(`<button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 16)}<span>Lihat / Cetak Invoice</span></button>`);
    }
    if (["Menunggu Pembayaran", "Menunggu Verifikasi"].includes(p.status)) {
      tombol.push(`<button type="button" class="bahaya btn-kecil" data-batal="${p.id}">${ikon("batal", 16)}<span>Batalkan Pesanan</span></button>`);
    }

    const pesanWa = `Halo admin Hanania Food, saya ${user.nama} ingin menanyakan pesanan ${p.noInvoice} (status: ${p.status}).`;
    tombol.push(`<a class="btn out btn-kecil" href="${escHtml(linkWhatsApp(pesanWa))}" target="_blank" rel="noopener">${ikon("pesan", 16)}<span>Hubungi Admin</span></a>`);

    bagian.push(`<div class="row">${tombol.join("")}</div>`);
    return bagian.join("");
  }

  function renderDaftar() {
    renderChip();
    const tersaring = filterAktif === "semua"
      ? semuaPesanan
      : semuaPesanan.filter(p => kelompokStatus(p) === filterAktif);

    if (tersaring.length === 0) {
      daftarEl.innerHTML = htmlKosong();
      pasangReveal(daftarEl);
      return;
    }

    daftarEl.innerHTML = tersaring.map(p => kartuPesanan(p, isiKartu(p))).join("");
    daftarEl.querySelectorAll(".box.pesanan").forEach((el, idx) => {
      el.setAttribute("data-reveal", "");
      el.dataset.delay = String(Math.min(idx * 45, 220));
    });
    pasangReveal(daftarEl);
  }

  async function muatPesanan() {
    const res = await API.pesanan.list();
    if (!res.ok) {
      toast(res.message || "Gagal memuat daftar pesanan.", "galat");
      return;
    }
    semuaPesanan = Array.isArray(res.data) ? res.data : [];
    renderDaftar();
  }

  chipEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filterAktif = btn.dataset.filter;
    renderDaftar();
  });

  daftarEl.addEventListener("click", async e => {
    const btnInv = e.target.closest("[data-invoice]");
    if (btnInv) {
      const p = semuaPesanan.find(x => x.id === Number(btnInv.dataset.invoice));
      if (p) bukaModalInvoice(p);
      return;
    }

    const btnBatal = e.target.closest("[data-batal]");
    if (btnBatal) {
      const p = semuaPesanan.find(x => x.id === Number(btnBatal.dataset.batal));
      if (!p) return;
      const alasan = await mintaBatalPesanan(p, "pelanggan");
      if (!alasan) return;
      const res = await API.pesanan.batal(p.id, alasan);
      if (!res.ok) {
        toast(res.message || "Gagal membatalkan pesanan.", "galat");
        return;
      }
      toast(`Pesanan ${p.noInvoice} dibatalkan dan stok dikembalikan.`, "info");
      await muatPesanan();
      return;
    }

    const btnTerima = e.target.closest("[data-terima]");
    if (btnTerima) {
      const p = semuaPesanan.find(x => x.id === Number(btnTerima.dataset.terima));
      if (!p) return;
      const ok = await konfirmasi(
        "Konfirmasi pesanan diterima?",
        `Pastikan seluruh hidangan pesanan ${p.noInvoice} sudah diterima sesuai pesanan.`,
        "Ya, sudah diterima"
      );
      if (!ok) return;
      const res = await API.pesanan.selesai(p.id);
      if (!res.ok) {
        toast(res.message || "Gagal menyelesaikan pesanan.", "galat");
        return;
      }
      toast(`Terima kasih! Pesanan ${p.noInvoice} dinyatakan selesai.`, "sukses");
      await muatPesanan();
    }
  });

  muatPesanan();
})();
