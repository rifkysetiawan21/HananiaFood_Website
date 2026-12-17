(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const cariEl = document.getElementById("cari");
  const chipEl = document.getElementById("chip-status");
  const daftarEl = document.getElementById("daftar");

  const TAHAP_HALAMAN = {
    "Menunggu Verifikasi": ["admin-bayar.html", "Verifikasi bayar"],
    "Diterima": ["admin-produksi.html", "Atur produksi"],
    "Diproses": ["admin-produksi.html", "Atur produksi"],
    "Siap Dikirim": ["admin-kirim.html", "Atur pengiriman"],
    "Siap Diambil": ["admin-kirim.html", "Atur pengambilan"],
    "Dikirim": ["admin-kirim.html", "Pantau pengiriman"],
    "Terkirim": ["admin-kirim.html", "Verifikasi bukti antar"]
  };

  let semuaPesanan = [];
  let kataKunci = "";
  let filterStatus = "";

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function renderStat() {
    const menungguVerif = semuaPesanan.filter(p => p.status === "Menunggu Verifikasi").length;
    const berjalan = semuaPesanan.filter(p => !["Selesai", "Dibatalkan", "Menunggu Pembayaran"].includes(p.status)).length;
    const selesai = semuaPesanan.filter(p => p.status === "Selesai");
    const totalSelesai = selesai.reduce((t, p) => t + (Number(p.total) || 0), 0);

    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        kpi("pesanan", "Total pesanan", '<span id="ap-total">0</span>', "hijau"),
        kpi("waktu", "Menunggu verifikasi", '<span id="ap-verif">0</span>', "jingga"),
        kpi("kirim", "Sedang berjalan", '<span id="ap-jalan">0</span>', "kuning"),
        kpi("uang", "Penjualan selesai", '<span id="ap-uang">Rp0</span>', "merah")
      ].join("");
    }
    animasiAngka(document.getElementById("ap-total"), semuaPesanan.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ap-verif"), menungguVerif, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ap-jalan"), berjalan, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ap-uang"), totalSelesai, { format: rp, durasi: 340 });
  }

  function renderChip() {
    const hitung = {};
    STATUS.forEach(s => { hitung[s] = 0; });
    semuaPesanan.forEach(p => { hitung[p.status] = (hitung[p.status] || 0) + 1; });

    const opsi = [["", "Semua", semuaPesanan.length]].concat(
      STATUS.map(s => [s, s, hitung[s] || 0])
    );

    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-status="${escHtml(kode)}" aria-pressed="${filterStatus === kode}">${escHtml(label)} <span>(${jml})</span></button>`
    ).join("");
  }

  function isiKartu(p) {
    const tombol = [];
    const t = TAHAP_HALAMAN[p.status];
    if (t) {
      tombol.push(`<a class="btn btn-kecil out" href="${t[0]}">${escHtml(t[1])}</a>`);
    }
    if (p.status === "Terkirim" || p.status === "Siap Diambil") {
      tombol.push(`<button type="button" class="btn-kecil" data-selesai="${p.id}">${ikon("selesai", 16)}<span>Tandai Selesai</span></button>`);
    }
    tombol.push(`<button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 16)}<span>Lihat / Cetak Invoice</span></button>`);
    if (p.status !== "Selesai" && p.status !== "Dibatalkan") {
      tombol.push(`<button type="button" class="bahaya btn-kecil" data-batal="${p.id}">${ikon("batal", 16)}<span>Batalkan</span></button>`);
    }
    return `<div class="row">${tombol.join("")}</div>`;
  }

  function daftarTersaring() {
    const q = kataKunci.toLowerCase().trim();
    return semuaPesanan.filter(p => {
      if (filterStatus && p.status !== filterStatus) return false;
      if (!q) return true;
      const cocokMenu = Array.isArray(p.detail) && p.detail.some(d => String(d.nama || "").toLowerCase().includes(q));
      return p.noInvoice.toLowerCase().includes(q) ||
        p.namaPelanggan.toLowerCase().includes(q) ||
        String(p.pelanggan || "").toLowerCase().includes(q) ||
        cocokMenu;
    });
  }

  function renderDaftar() {
    renderStat();
    renderChip();
    const hasil = daftarTersaring();

    if (semuaPesanan.length === 0) {
      daftarEl.innerHTML = '<div class="kosong">Belum ada pesanan yang masuk dari pelanggan.</div>';
      return;
    }
    if (hasil.length === 0) {
      daftarEl.innerHTML = '<div class="kosong">Tidak ada pesanan yang cocok dengan filter atau pencarian.</div>';
      return;
    }

    daftarEl.innerHTML = hasil.map(p => kartuPesanan(p, isiKartu(p))).join("");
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

  cariEl.addEventListener("input", () => {
    kataKunci = cariEl.value;
    renderDaftar();
  });

  chipEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-status]");
    if (!btn) return;
    filterStatus = btn.dataset.status;
    renderDaftar();
  });

  daftarEl.addEventListener("click", async e => {
    const btnInv = e.target.closest("[data-invoice]");
    if (btnInv) {
      const p = semuaPesanan.find(x => x.id === Number(btnInv.dataset.invoice));
      if (p) bukaModalInvoice(p);
      return;
    }

    const btnSelesai = e.target.closest("[data-selesai]");
    if (btnSelesai) {
      const p = semuaPesanan.find(x => x.id === Number(btnSelesai.dataset.selesai));
      if (!p) return;
      const ok = await konfirmasi(
        `Selesaikan pesanan ${p.noInvoice}?`,
        `Pesanan milik ${p.namaPelanggan} akan ditandai Selesai dan masuk ke laporan penjualan.`,
        "Ya, tandai selesai"
      );
      if (!ok) return;
      const res = await API.pesanan.selesai(p.id);
      if (!res.ok) {
        toast(res.message || "Gagal menyelesaikan pesanan.", "galat");
        return;
      }
      toast(`Pesanan ${p.noInvoice} selesai.`, "sukses");
      await muatPesanan();
      return;
    }

    const btnBatal = e.target.closest("[data-batal]");
    if (btnBatal) {
      const p = semuaPesanan.find(x => x.id === Number(btnBatal.dataset.batal));
      if (!p) return;
      const alasan = await mintaBatalPesanan(p, "admin");
      if (!alasan) return;
      const res = await API.pesanan.batal(p.id, alasan);
      if (!res.ok) {
        toast(res.message || "Gagal membatalkan pesanan.", "galat");
        return;
      }
      toast(`Pesanan ${p.noInvoice} dibatalkan dan stok dikembalikan.`, "peringatan");
      await muatPesanan();
    }
  });

  muatPesanan();
})();
