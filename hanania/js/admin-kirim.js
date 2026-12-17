(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const cariEl = document.getElementById("cari-kirim");
  const chipEl = document.getElementById("chip-kirim");
  const daftarEl = document.getElementById("daftar");

  const STATUS_KIRIM = ["Siap Dikirim", "Siap Diambil", "Dikirim", "Terkirim"];

  let semuaPesanan = [];
  let daftarKurir = [];
  let kataKunci = "";
  let filterStatus = "semua";

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function buatWaKurir(telp, p) {
    const digit = String(telp || "").replace(/\D/g, "");
    if (!digit) return "";
    const intl = digit.startsWith("0") ? "62" + digit.slice(1) : digit;
    const pesan = `Halo ${p.kurir || "kurir"}, mohon update pengantaran pesanan ${p.noInvoice} (${p.namaPelanggan}).`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(pesan)}`;
  }

  function butuhCekBukti(p) {
    return p.status === "Dikirim" && Boolean(p.buktiAntar);
  }

  function sedangDiantar(p) {
    return p.status === "Dikirim" && !p.buktiAntar;
  }

  function renderStat() {
    const cSiap = semuaPesanan.filter(p => p.status === "Siap Dikirim").length;
    const cJalan = semuaPesanan.filter(sedangDiantar).length;
    const cCek = semuaPesanan.filter(butuhCekBukti).length;
    const cTerkirim = semuaPesanan.filter(p => p.status === "Terkirim").length;

    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        kpi("paket", "Siap kirim", '<span id="ak-siap">0</span>', "kuning"),
        kpi("kirim", "Sedang dikirim", '<span id="ak-jalan">0</span>', "jingga"),
        kpi("foto", "Cek bukti antar", '<span id="ak-cek">0</span>', "merah"),
        kpi("selesai", "Terkirim", '<span id="ak-terkirim">0</span>', "hijau")
      ].join("");
    }
    animasiAngka(document.getElementById("ak-siap"), cSiap, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ak-jalan"), cJalan, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ak-cek"), cCek, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("ak-terkirim"), cTerkirim, { format: fmtBulat, durasi: 280 });
  }

  function renderChip() {
    const opsi = [
      ["semua", "Semua", semuaPesanan.length],
      ["siap", "Siap Kirim", semuaPesanan.filter(p => p.status === "Siap Dikirim").length],
      ["jalan", "Sedang Dikirim", semuaPesanan.filter(sedangDiantar).length],
      ["cek", "Cek Bukti Antar", semuaPesanan.filter(butuhCekBukti).length],
      ["terkirim", "Terkirim", semuaPesanan.filter(p => p.status === "Terkirim").length],
      ["ambil", "Siap Diambil", semuaPesanan.filter(p => p.status === "Siap Diambil").length]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-status="${kode}" aria-pressed="${filterStatus === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function htmlThumbAntar(p, labelKosong) {
    if (p.buktiAntarData) {
      return `<button type="button" class="verif-thumb-btn" data-zoom-antar="${p.id}" aria-label="Perbesar bukti pengiriman ${escHtml(p.noInvoice)}">
        <img src="${p.buktiAntarData}" alt="Bukti pengiriman ${escHtml(p.noInvoice)}">
        <span class="verif-zoom-badge">${ikon("zoom", 14)} Perbesar</span>
      </button>`;
    }
    if (p.buktiAntar) {
      return `<button type="button" class="verif-file-kartu" data-zoom-antar="${p.id}">
        <span class="verif-file-ik">${ikon("foto", 24)}</span>
        <b>${escHtml(p.buktiAntar)}</b>
        <small>Klik untuk detail berkas</small>
      </button>`;
    }
    return `<div class="verif-file-kartu kosong-bukti">
      <span class="verif-file-ik">${ikon("kirim", 22)}</span>
      <b>${escHtml(labelKosong || "Belum ada bukti")}</b>
    </div>`;
  }

  function isiKartu(p) {
    if (p.status === "Siap Diambil") {
      return `<div class="kirim-form-panel">
        <div class="kp-info-konfirmasi">Pesanan siap diambil oleh pelanggan di dapur (${escHtml(KONTAK.alamat)}).</div>
        <div class="row">
          <button type="button" class="btn-kecil" data-selesai="${p.id}">${ikon("selesai", 16)}<span>Tandai Sudah Diambil (Selesai)</span></button>
          <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
        </div>
      </div>`;
    }

    if (p.status === "Siap Dikirim") {
      const opsiKurir = daftarKurir.map(k => {
        const info = [k.nama, k.kendaraan, k.noTelp].filter(Boolean).join(" · ");
        return `<option value="${escHtml(k.username)}">${escHtml(info)}</option>`;
      }).join("");
      const tglDefault = p.jadwal || p.tglButuh || tglLokal(new Date());
      const jamDefault = p.estimasiTiba || p.jamButuh || "10:00";

      return `<form class="kirim-form-panel" data-form-kurir="${p.id}" novalidate>
        <div class="prod-form-grid">
          <label>Pilih kurir bertugas
            <select name="kurirUsername" required>${opsiKurir || '<option value="">Belum ada kurir aktif</option>'}</select>
          </label>
          <label>Tanggal antar
            <input type="date" name="jadwal" value="${escHtml(tglDefault)}" required>
          </label>
          <label>Estimasi jam tiba (WIB)
            <input type="time" name="estimasiTiba" value="${escHtml(jamDefault)}" required>
          </label>
          <label class="prod-span-full">Catatan pengiriman untuk kurir (opsional)
            <input type="text" name="catatanKirim" maxlength="160" value="${escHtml(p.catatanKirim || "")}" placeholder="Contoh: hubungi penerima 15 menit sebelum tiba">
          </label>
        </div>
        <div class="row">
          <button type="submit" class="btn-kecil" ${daftarKurir.length ? "" : "disabled"}>${ikon("kirim", 16)}<span>Tugaskan Kurir &amp; Kirim</span></button>
          <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
        </div>
      </form>`;
    }

    if (butuhCekBukti(p)) {
      const waktuUpload = p.tglAntar ? (waktuRelatif(p.tglAntar) || fmtTanggalSingkat(p.tglAntar)) : "-";
      return `<div class="verif-panel">
        <div class="verif-bukti-box">${htmlThumbAntar(p)}</div>
        <div class="verif-detail-box">
          <div class="verif-meta-grid">
            <div class="verif-meta-item">
              <small>Kurir pengantar</small>
              <b>${escHtml(p.kurir || "-")}</b>
            </div>
            <div class="verif-meta-item">
              <small>Waktu unggah bukti</small>
              <b>${escHtml(waktuUpload)}</b>
            </div>
            <div class="verif-meta-item">
              <small>Berkas bukti</small>
              <b>${escHtml(p.buktiAntar)}</b>
            </div>
            <div class="verif-meta-item">
              <small>Estimasi jadwal</small>
              <b>${escHtml(p.estimasiTiba ? p.estimasiTiba + " WIB" : "-")}</b>
            </div>
            ${p.catatanSerahTerima ? `<div class="verif-meta-item verif-span-2">
              <small>Catatan serah terima dari kurir</small>
              <b>${escHtml(p.catatanSerahTerima)}</b>
            </div>` : ""}
          </div>
          <div class="row">
            <button type="button" class="btn-kecil" data-verif-terima="${p.id}">${ikon("selesai", 16)}<span>Verifikasi Terkirim</span></button>
            <button type="button" class="bahaya btn-kecil" data-verif-tolak="${p.id}">${ikon("cekUlang", 16)}<span>Minta Unggah Ulang</span></button>
            <button type="button" class="out btn-kecil" data-zoom-antar="${p.id}">${ikon("zoom", 15)}<span>Perbesar</span></button>
            <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Invoice</span></button>
          </div>
        </div>
      </div>`;
    }

    if (p.status === "Terkirim") {
      const waktuUpload = p.tglAntar ? (waktuRelatif(p.tglAntar) || fmtTanggalSingkat(p.tglAntar)) : "-";
      return `<div class="verif-panel">
        <div class="verif-bukti-box">${htmlThumbAntar(p, "Bukti terverifikasi")}</div>
        <div class="verif-detail-box">
          <div class="kp-info-konfirmasi">Bukti pengiriman telah diverifikasi. Menunggu konfirmasi diterima dari pelanggan atau selesaikan langsung.</div>
          <div class="verif-meta-grid">
            <div class="verif-meta-item"><small>Kurir</small><b>${escHtml(p.kurir || "-")}</b></div>
            <div class="verif-meta-item"><small>Diantar pada</small><b>${escHtml(waktuUpload)}</b></div>
          </div>
          <div class="row">
            <button type="button" class="btn-kecil" data-selesai="${p.id}">${ikon("selesai", 16)}<span>Tandai Selesai</span></button>
            ${p.buktiAntarData || p.buktiAntar ? `<button type="button" class="out btn-kecil" data-zoom-antar="${p.id}">${ikon("zoom", 15)}<span>Perbesar Bukti</span></button>` : ""}
            <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
          </div>
        </div>
      </div>`;
    }

    // Sedang Dikirim (menunggu kurir mengunggah bukti antar)
    const kurirObj = daftarKurir.find(k => k.username === p.kurirUsername || k.nama === p.kurir);
    const telpKurir = p.kurirTelp || (kurirObj && kurirObj.noTelp) || "";
    const waKurir = buatWaKurir(telpKurir, p);

    return `<div class="kirim-form-panel">
      ${p.alasanTolakBuktiKirim ? `<div class="verif-tolak-banner"><b>Menunggu unggah ulang dari kurir:</b> <span>${escHtml(p.alasanTolakBuktiKirim)}</span></div>` : ""}
      <div class="kurir-aktif-kartu">
        <span class="avatar ${warnaAvatar(p.kurirUsername || p.kurir)}" aria-hidden="true">${escHtml(inisial(p.kurir || "K"))}</span>
        <div class="kurir-aktif-info">
          <b>${escHtml(p.kurir || "Kurir bertugas")}</b>
          <small>${telpKurir ? "Telp: " + escHtml(telpKurir) : "Sedang dalam perjalanan mengantar"}</small>
        </div>
        ${waKurir ? `<a class="btn out btn-kecil" href="${escHtml(waKurir)}" target="_blank" rel="noopener">${ikon("pesan", 15)}<span>WhatsApp Kurir</span></a>` : ""}
      </div>
      <form class="row" data-form-estimasi="${p.id}">
        <label>Perbarui estimasi jam tiba
          <input type="time" name="estimasiTiba" value="${escHtml(p.estimasiTiba || p.jamButuh || "")}" required>
        </label>
        <button type="submit" class="out btn-kecil">Simpan estimasi</button>
        <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
      </form>
    </div>`;
  }

  function mintaTolakBuktiKirim(p) {
    const opsi = [
      "Foto bukti buram atau gelap",
      "Foto paket / lokasi tidak terlihat jelas",
      "Foto tidak sesuai penerima pesanan",
      "Mohon foto ulang bersama penerima"
    ];
    return new Promise(selesai => {
      const latar = document.createElement("div");
      latar.className = "popup-latar";
      latar.innerHTML = `<div class="popup popup-batal" role="dialog" aria-modal="true" aria-labelledby="tk-judul">
        <div class="ak-header">
          <div>
            <h2 id="tk-judul">Minta unggah ulang bukti ${escHtml(p.noInvoice)}</h2>
            <p class="sub">Kurir ${escHtml(p.kurir || "")} akan mendapat notifikasi untuk mengirim ulang foto serah terima.</p>
          </div>
          <button type="button" class="out ikon-saja popup-tutup" id="tk-silang" aria-label="Tutup dialog">${ikon("tutup", 18)}</button>
        </div>
        <div class="batal-chips" role="group" aria-label="Alasan cepat">
          ${opsi.map(a => `<button type="button" class="tolak-chip" data-alasan="${escHtml(a)}">${escHtml(a)}</button>`).join("")}
        </div>
        <label class="bt-label">Catatan untuk kurir
          <textarea id="tk-isi" rows="3" maxlength="180" placeholder="Tulis alasan minimal 3 karakter..."></textarea>
        </label>
        <p class="galat" id="tk-galat" hidden></p>
        <div class="row">
          <button type="button" class="bahaya" id="tk-kirim">Kirim Permintaan Ulang</button>
          <button type="button" class="out" id="tk-batal">Batal</button>
        </div>
      </div>`;

      document.body.appendChild(latar);
      const input = latar.querySelector("#tk-isi");
      const galat = latar.querySelector("#tk-galat");
      const tutup = hasil => {
        document.removeEventListener("keydown", onEsc);
        if (gerakDikurangi()) { latar.remove(); selesai(hasil); return; }
        latar.classList.add("tutup");
        setTimeout(() => { latar.remove(); selesai(hasil); }, 180);
      };
      const onEsc = e => { if (e.key === "Escape") tutup(null); };
      document.addEventListener("keydown", onEsc);
      latar.addEventListener("click", e => { if (e.target === latar) tutup(null); });
      latar.querySelector("#tk-silang").addEventListener("click", () => tutup(null));
      latar.querySelector("#tk-batal").addEventListener("click", () => tutup(null));

      latar.querySelectorAll(".tolak-chip").forEach(chip => {
        chip.addEventListener("click", () => {
          latar.querySelectorAll(".tolak-chip").forEach(x => x.classList.remove("on"));
          chip.classList.add("on");
          input.value = chip.dataset.alasan;
          galat.hidden = true;
        });
      });

      latar.querySelector("#tk-kirim").addEventListener("click", () => {
        const nilai = bersihkan(input.value);
        if (!teksValid(nilai, 3)) {
          galat.textContent = "Catatan permintaan ulang minimal 3 karakter.";
          galat.hidden = false;
          input.focus();
          return;
        }
        tutup(nilai);
      });
      input.focus();
    });
  }

  function daftarTersaring() {
    const q = kataKunci.toLowerCase().trim();
    return semuaPesanan.filter(p => {
      if (filterStatus === "siap" && p.status !== "Siap Dikirim") return false;
      if (filterStatus === "jalan" && !sedangDiantar(p)) return false;
      if (filterStatus === "cek" && !butuhCekBukti(p)) return false;
      if (filterStatus === "terkirim" && p.status !== "Terkirim") return false;
      if (filterStatus === "ambil" && p.status !== "Siap Diambil") return false;
      if (!q) return true;
      return [p.noInvoice, p.namaPelanggan, p.kurir, p.alamat].some(v => String(v || "").toLowerCase().includes(q));
    });
  }

  function renderDaftar() {
    renderStat();
    renderChip();
    const hasil = daftarTersaring();

    if (hasil.length === 0) {
      daftarEl.innerHTML = semuaPesanan.length === 0
        ? '<div class="kosong">Belum ada pesanan yang siap dikirim atau sedang dalam pengiriman.</div>'
        : '<div class="kosong">Tidak ada data pengiriman yang cocok dengan pencarian atau filter.</div>';
      return;
    }

    daftarEl.innerHTML = hasil.map(p => kartuPesanan(p, isiKartu(p))).join("");
  }

  async function muatData() {
    const [resPesanan, resKurir] = await Promise.all([
      API.pesanan.list(),
      API.pengiriman.daftarKurir()
    ]);
    if (!resPesanan.ok) {
      toast(resPesanan.message || "Gagal memuat data pengiriman.", "galat");
      return;
    }
    const semua = Array.isArray(resPesanan.data) ? resPesanan.data : [];
    semuaPesanan = semua.filter(p => STATUS_KIRIM.includes(p.status));
    daftarKurir = (resKurir.ok && Array.isArray(resKurir.data)) ? resKurir.data : [];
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

  daftarEl.addEventListener("submit", async e => {
    const formKurir = e.target.closest("[data-form-kurir]");
    if (formKurir) {
      e.preventDefault();
      const id = Number(formKurir.dataset.formKurir);
      const res = await API.pengiriman.tetapkanKurir(id, {
        kurirUsername: formKurir.elements.kurirUsername.value,
        jadwal: formKurir.elements.jadwal.value,
        estimasiTiba: formKurir.elements.estimasiTiba.value,
        catatanKirim: formKurir.elements.catatanKirim.value
      });
      if (!res.ok) {
        toast(res.message || "Gagal menugaskan kurir.", "peringatan");
        return;
      }
      toast(`Kurir ${res.data.kurir} ditugaskan. Notifikasi terkirim ke kurir dan pelanggan.`, "sukses");
      await muatData();
      return;
    }

    const formEst = e.target.closest("[data-form-estimasi]");
    if (formEst) {
      e.preventDefault();
      const id = Number(formEst.dataset.formEstimasi);
      const res = await API.pengiriman.ubahEstimasi(id, formEst.elements.estimasiTiba.value);
      if (!res.ok) {
        toast(res.message || "Gagal memperbarui estimasi.", "peringatan");
        return;
      }
      toast("Estimasi tiba diperbarui dan diberitahukan ke pelanggan.", "info");
      await muatData();
    }
  });

  daftarEl.addEventListener("click", async e => {
    const btnZoom = e.target.closest("[data-zoom-antar]");
    if (btnZoom) {
      const p = semuaPesanan.find(x => x.id === Number(btnZoom.dataset.zoomAntar));
      if (p) bukaLightboxBukti(p, { jenis: "antar" });
      return;
    }

    const btnInv = e.target.closest("[data-invoice]");
    if (btnInv) {
      const p = semuaPesanan.find(x => x.id === Number(btnInv.dataset.invoice));
      if (p) bukaModalInvoice(p);
      return;
    }

    const btnVerifTerima = e.target.closest("[data-verif-terima]");
    if (btnVerifTerima) {
      const p = semuaPesanan.find(x => x.id === Number(btnVerifTerima.dataset.verifTerima));
      if (!p) return;
      const ok = await konfirmasi(
        `Verifikasi bukti pengiriman ${p.noInvoice}?`,
        `Pesanan akan berstatus Terkirim dan pelanggan dapat langsung mengonfirmasi pesanan diterima.`,
        "Ya, verifikasi terkirim"
      );
      if (!ok) return;
      const res = await API.pengiriman.verifikasiAntar(p.id, true);
      if (!res.ok) {
        toast(res.message || "Gagal memverifikasi bukti antar.", "galat");
        return;
      }
      toast(`Bukti pengiriman ${p.noInvoice} terverifikasi.`, "sukses");
      await muatData();
      return;
    }

    const btnVerifTolak = e.target.closest("[data-verif-tolak]");
    if (btnVerifTolak) {
      const p = semuaPesanan.find(x => x.id === Number(btnVerifTolak.dataset.verifTolak));
      if (!p) return;
      const alasan = await mintaTolakBuktiKirim(p);
      if (!alasan) return;
      const res = await API.pengiriman.verifikasiAntar(p.id, false, alasan);
      if (!res.ok) {
        toast(res.message || "Gagal mengirim permintaan ulang.", "galat");
        return;
      }
      toast(`Kurir diminta mengunggah ulang bukti ${p.noInvoice}.`, "peringatan");
      await muatData();
      return;
    }

    const btnSelesai = e.target.closest("[data-selesai]");
    if (btnSelesai) {
      const p = semuaPesanan.find(x => x.id === Number(btnSelesai.dataset.selesai));
      if (!p) return;
      const ok = await konfirmasi(
        `Selesaikan pesanan ${p.noInvoice}?`,
        `Pesanan milik ${p.namaPelanggan} akan dinyatakan Selesai dan masuk ke laporan penjualan.`,
        "Ya, tandai selesai"
      );
      if (!ok) return;
      const res = await API.pesanan.selesai(p.id);
      if (!res.ok) {
        toast(res.message || "Gagal menyelesaikan pesanan.", "galat");
        return;
      }
      toast(`Pesanan ${p.noInvoice} selesai.`, "sukses");
      await muatData();
    }
  });

  muatData();
})();
