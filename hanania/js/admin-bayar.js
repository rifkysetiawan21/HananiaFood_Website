(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const cariEl = document.getElementById("cari-bayar");
  const chipEl = document.getElementById("chip-bayar");
  const daftarEl = document.getElementById("daftar");

  const STATUS_TERVERIFIKASI = ["Diterima", "Diproses", "Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim", "Selesai"];

  let semuaPesanan = [];
  let filterTab = "menunggu";
  let kataKunci = "";

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function adalahDitolak(p) {
    return p.status === "Menunggu Pembayaran" && Boolean(p.alasanTolakBayar || p.catatan);
  }

  function adalahTerverifikasi(p) {
    return STATUS_TERVERIFIKASI.includes(p.status);
  }

  function renderStat() {
    const menunggu = semuaPesanan.filter(p => p.status === "Menunggu Verifikasi");
    const nilaiPending = menunggu.reduce((t, p) => t + (Number(p.total) || 0), 0);
    const terverifikasi = semuaPesanan.filter(adalahTerverifikasi);
    const ditolak = semuaPesanan.filter(adalahDitolak);

    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        kpi("waktu", "Menunggu verifikasi", '<span id="ab-tunggu">0</span>', "jingga"),
        kpi("uang", "Total nilai pending", '<span id="ab-pending">Rp0</span>', "kuning"),
        kpi("selesai", "Terverifikasi", '<span id="ab-ok">0</span>', "hijau"),
        kpi("batal", "Ditolak / ulang", '<span id="ab-tolak">0</span>', "merah")
      ].join("");
    }
    animasiAngka(document.getElementById("ab-tunggu"), menunggu.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ab-pending"), nilaiPending, { format: rp, durasi: 340 });
    animasiAngka(document.getElementById("ab-ok"), terverifikasi.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ab-tolak"), ditolak.length, { format: fmtBulat, durasi: 280 });
  }

  function renderChip() {
    const cMenunggu = semuaPesanan.filter(p => p.status === "Menunggu Verifikasi").length;
    const cTerverif = semuaPesanan.filter(adalahTerverifikasi).length;
    const cDitolak = semuaPesanan.filter(adalahDitolak).length;
    const opsi = [
      ["menunggu", "Menunggu Verifikasi", cMenunggu],
      ["terverifikasi", "Terverifikasi", cTerverif],
      ["ditolak", "Ditolak", cDitolak],
      ["semua", "Semua", semuaPesanan.length]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-tab="${kode}" aria-pressed="${filterTab === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function daftarTersaring() {
    const q = kataKunci.toLowerCase().trim();
    return semuaPesanan.filter(p => {
      if (filterTab === "menunggu" && p.status !== "Menunggu Verifikasi") return false;
      if (filterTab === "terverifikasi" && !adalahTerverifikasi(p)) return false;
      if (filterTab === "ditolak" && !adalahDitolak(p)) return false;
      if (!q) return true;
      return [p.noInvoice, p.namaPelanggan, p.namaPengirim, p.metode, p.bukti]
        .some(v => String(v || "").toLowerCase().includes(q));
    });
  }

  function htmlBuktiKiri(p) {
    if (p.buktiData) {
      return `<button type="button" class="verif-thumb-btn" data-zoom="${p.id}" aria-label="Perbesar bukti ${escHtml(p.noInvoice)}">
        <img src="${p.buktiData}" alt="Bukti bayar ${escHtml(p.noInvoice)}">
        <span class="verif-zoom-badge">${ikon("zoom", 14)} Perbesar</span>
      </button>`;
    }
    if (p.bukti) {
      return `<button type="button" class="verif-file-kartu" data-zoom="${p.id}">
        <span class="verif-file-ik">${ikon("foto", 24)}</span>
        <b>${escHtml(p.bukti)}</b>
        <small>Klik untuk detail berkas</small>
      </button>`;
    }
    return `<div class="verif-file-kartu kosong-bukti">
      <span class="verif-file-ik">${ikon("bayar", 22)}</span>
      <b>Belum ada bukti</b>
      <small>Menunggu unggahan pelanggan</small>
    </div>`;
  }

  function isiKartu(p) {
    const waktuUnggah = p.tglUnggahBukti
      ? (waktuRelatif(p.tglUnggahBukti) || fmtTanggalSingkat(p.tglUnggahBukti))
      : (fmtTanggalSingkat(p.tanggal) || "-");
    const pengirim = p.namaPengirim
      ? `${p.namaPengirim}${p.bukti ? " (" + p.bukti + ")" : ""}`
      : (p.bukti || p.namaPelanggan);
    const alasanTolak = p.alasanTolakBayar || p.catatan;

    const tombol = [];
    if (p.status === "Menunggu Verifikasi") {
      tombol.push(`<button type="button" class="btn-kecil" data-terima="${p.id}">${ikon("selesai", 16)}<span>Terima Pembayaran</span></button>`);
      tombol.push(`<button type="button" class="bahaya btn-kecil" data-tolak="${p.id}">${ikon("batal", 16)}<span>Tolak Pembayaran</span></button>`);
    }
    if (p.buktiData || p.bukti) {
      tombol.push(`<button type="button" class="out btn-kecil" data-zoom="${p.id}">${ikon("zoom", 15)}<span>Perbesar Bukti</span></button>`);
    }
    tombol.push(`<button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>`);

    return `<div class="verif-panel">
      <div class="verif-bukti-box">${htmlBuktiKiri(p)}</div>
      <div class="verif-detail-box">
        ${alasanTolak ? `<div class="verif-tolak-banner"><b>Catatan penolakan terakhir:</b> <span>${escHtml(alasanTolak)}</span></div>` : ""}
        <div class="verif-meta-grid">
          <div class="verif-meta-item">
            <small>Metode bayar</small>
            <b>${escHtml(p.metode || "Transfer BCA")}</b>
          </div>
          <div class="verif-meta-item">
            <small>Nominal tagihan</small>
            <b class="verif-nominal">${rp(p.total)}</b>
          </div>
          <div class="verif-meta-item">
            <small>Waktu unggah</small>
            <b>${escHtml(waktuUnggah)}</b>
          </div>
          <div class="verif-meta-item">
            <small>Pengirim / berkas</small>
            <b>${escHtml(pengirim)}</b>
          </div>
          ${p.catatanBayar ? `<div class="verif-meta-item verif-span-2">
            <small>Catatan pengirim</small>
            <b>${escHtml(p.catatanBayar)}</b>
          </div>` : ""}
        </div>
        <div class="row">${tombol.join("")}</div>
      </div>
    </div>`;
  }

  function mintaTolakBayar(p) {
    const opsi = [
      "Nominal tidak sesuai",
      "Bukti buram atau terpotong",
      "Dana belum masuk mutasi",
      "Rekening tujuan tidak sesuai"
    ];
    return new Promise(selesai => {
      const latar = document.createElement("div");
      latar.className = "popup-latar";
      latar.innerHTML = `<div class="popup popup-batal" role="dialog" aria-modal="true" aria-labelledby="tb-judul">
        <div class="ak-header">
          <div>
            <h2 id="tb-judul">Tolak pembayaran ${escHtml(p.noInvoice)}</h2>
            <p class="sub">Pilih alasan cepat atau tulis catatan agar pelanggan bisa mengunggah bukti ulang.</p>
          </div>
          <button type="button" class="out ikon-saja popup-tutup" id="tb-silang" aria-label="Tutup dialog">${ikon("tutup", 18)}</button>
        </div>
        <div class="batal-chips" role="group" aria-label="Alasan penolakan cepat">
          ${opsi.map(a => `<button type="button" class="tolak-chip" data-alasan="${escHtml(a)}">${escHtml(a)}</button>`).join("")}
        </div>
        <label class="bt-label">Alasan penolakan
          <textarea id="tb-isi" rows="3" maxlength="180" placeholder="Tulis alasan penolakan minimal 3 karakter..."></textarea>
        </label>
        <p class="galat" id="tb-galat" hidden></p>
        <div class="row">
          <button type="button" class="bahaya" id="tb-kirim">Tolak &amp; Minta Ulang</button>
          <button type="button" class="out" id="tb-batal">Batal</button>
        </div>
      </div>`;

      document.body.appendChild(latar);
      const input = latar.querySelector("#tb-isi");
      const galat = latar.querySelector("#tb-galat");
      const tutup = hasil => {
        document.removeEventListener("keydown", onEsc);
        if (gerakDikurangi()) { latar.remove(); selesai(hasil); return; }
        latar.classList.add("tutup");
        setTimeout(() => { latar.remove(); selesai(hasil); }, 180);
      };
      const onEsc = e => { if (e.key === "Escape") tutup(null); };
      document.addEventListener("keydown", onEsc);
      latar.addEventListener("click", e => { if (e.target === latar) tutup(null); });
      latar.querySelector("#tb-silang").addEventListener("click", () => tutup(null));
      latar.querySelector("#tb-batal").addEventListener("click", () => tutup(null));

      latar.querySelectorAll(".tolak-chip").forEach(chip => {
        chip.addEventListener("click", () => {
          latar.querySelectorAll(".tolak-chip").forEach(x => x.classList.remove("on"));
          chip.classList.add("on");
          input.value = chip.dataset.alasan;
          galat.hidden = true;
        });
      });

      latar.querySelector("#tb-kirim").addEventListener("click", () => {
        const nilai = bersihkan(input.value);
        if (!teksValid(nilai, 3)) {
          galat.textContent = "Alasan penolakan minimal 3 karakter.";
          galat.hidden = false;
          input.focus();
          return;
        }
        tutup(nilai);
      });
      input.focus();
    });
  }

  function renderDaftar() {
    renderStat();
    renderChip();
    const hasil = daftarTersaring();

    if (hasil.length === 0) {
      const pesanKosong = filterTab === "menunggu"
        ? "Tidak ada bukti pembayaran yang menunggu verifikasi saat ini."
        : "Tidak ada data pembayaran yang cocok dengan filter atau pencarian.";
      daftarEl.innerHTML = `<div class="kosong">${pesanKosong}</div>`;
      return;
    }

    daftarEl.innerHTML = hasil.map(p => kartuPesanan(p, isiKartu(p))).join("");
  }

  async function muatData() {
    const res = await API.pesanan.list();
    if (!res.ok) {
      toast(res.message || "Gagal memuat data verifikasi pembayaran.", "galat");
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
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    filterTab = btn.dataset.tab;
    renderDaftar();
  });

  daftarEl.addEventListener("click", async e => {
    const btnZoom = e.target.closest("[data-zoom]");
    if (btnZoom) {
      const p = semuaPesanan.find(x => x.id === Number(btnZoom.dataset.zoom));
      if (p) bukaLightboxBukti(p);
      return;
    }

    const btnInv = e.target.closest("[data-invoice]");
    if (btnInv) {
      const p = semuaPesanan.find(x => x.id === Number(btnInv.dataset.invoice));
      if (p) bukaModalInvoice(p);
      return;
    }

    const btnTerima = e.target.closest("[data-terima]");
    if (btnTerima) {
      const p = semuaPesanan.find(x => x.id === Number(btnTerima.dataset.terima));
      if (!p) return;
      const ok = await konfirmasi(
        `Terima pembayaran ${p.noInvoice}?`,
        `Dana sebesar ${rp(p.total)} dari ${p.namaPelanggan} akan dinyatakan valid dan pesanan masuk ke produksi.`,
        "Ya, terima pembayaran"
      );
      if (!ok) return;
      const res = await API.pembayaran.verifikasi(p.id, true);
      if (!res.ok) {
        toast(res.message || "Gagal memverifikasi pembayaran.", "galat");
        return;
      }
      toast(`Pembayaran ${p.noInvoice} diterima.`, "sukses");
      await muatData();
      return;
    }

    const btnTolak = e.target.closest("[data-tolak]");
    if (btnTolak) {
      const p = semuaPesanan.find(x => x.id === Number(btnTolak.dataset.tolak));
      if (!p) return;
      const alasan = await mintaTolakBayar(p);
      if (!alasan) return;
      const res = await API.pembayaran.verifikasi(p.id, false, alasan);
      if (!res.ok) {
        toast(res.message || "Gagal menolak pembayaran.", "galat");
        return;
      }
      toast(`Pembayaran ${p.noInvoice} ditolak. Notifikasi dikirim ke pelanggan.`, "peringatan");
      await muatData();
    }
  });

  muatData();
})();
