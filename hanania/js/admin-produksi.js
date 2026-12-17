(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const rekapEl = document.getElementById("rekap-dapur");
  const cariEl = document.getElementById("cari-produksi");
  const chipEl = document.getElementById("chip-produksi");
  const daftarEl = document.getElementById("daftar");

  const STATUS_ANTRE = ["Diterima", "Diproses", "Siap Dikirim", "Siap Diambil"];

  let semuaAntre = [];
  let kataKunci = "";
  let filterTahap = "semua";

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function hitungPorsiPesanan(daftar) {
    return daftar.reduce((tot, p) => {
      const sub = (Array.isArray(p.detail) ? p.detail : []).reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
      return tot + sub;
    }, 0);
  }

  function renderStat() {
    const diterima = semuaAntre.filter(p => p.status === "Diterima");
    const diproses = semuaAntre.filter(p => p.status === "Diproses");
    const siap = semuaAntre.filter(p => p.status === "Siap Dikirim" || p.status === "Siap Diambil");
    const porsiAktif = hitungPorsiPesanan(diterima.concat(diproses));

    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        kpi("waktu", "Perlu dijadwalkan", '<span id="pr-terima">0</span>', "jingga"),
        kpi("produksi", "Sedang diproses", '<span id="pr-proses">0</span>', "kuning"),
        kpi("selesai", "Siap kirim / diambil", '<span id="pr-siap">0</span>', "hijau"),
        kpi("paket", "Total porsi aktif", '<span id="pr-porsi">0</span>', "merah")
      ].join("");
    }
    animasiAngka(document.getElementById("pr-terima"), diterima.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("pr-proses"), diproses.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("pr-siap"), siap.length, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("pr-porsi"), porsiAktif, { format: fmtBulat, durasi: 320 });
  }

  function renderRekapDapur() {
    const aktif = semuaAntre.filter(p => p.status === "Diterima" || p.status === "Diproses");
    const kelompok = {};
    aktif.forEach(p => {
      (Array.isArray(p.detail) ? p.detail : []).forEach(d => {
        const qty = Number(d.jumlah) || 0;
        const m = cariMenuItemPesanan(d);
        const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
        const kat = (m && m.kategori) || d.kategori || "Menu";
        kelompok[d.nama] = kelompok[d.nama] || { nama: d.nama, satuan, kategori: kat, total: 0, pesananCount: 0 };
        kelompok[d.nama].total += qty;
        kelompok[d.nama].pesananCount += 1;
      });
    });
    const list = Object.values(kelompok).sort((a, b) => b.total - a.total);

    if (list.length === 0) {
      rekapEl.innerHTML = `<div class="rekap-dapur-kepala">
          <div>
            <h2 id="judul-rekap-dapur">Rekap kebutuhan dapur</h2>
            <p class="chart-sub">Ringkasan total bahan masak dari pesanan berstatus Diterima dan Diproses.</p>
          </div>
          <span class="lencana">Dapur santai</span>
        </div>
        <p class="rekap-kosong">Tidak ada antrean masak aktif saat ini.</p>`;
      return;
    }

    rekapEl.innerHTML = `<div class="rekap-dapur-kepala">
        <div>
          <h2 id="judul-rekap-dapur">Rekap kebutuhan dapur (${aktif.length} pesanan aktif)</h2>
          <p class="chart-sub">Volume total hidangan yang perlu disiapkan dari pesanan berstatus Diterima dan Diproses.</p>
        </div>
        <span class="lencana st-olah">${list.length} jenis hidangan</span>
      </div>
      <div class="rekap-dapur-grid">${list.map(item => `<div class="rekap-item">
        <div class="rekap-item-info">
          <b>${escHtml(item.nama)}</b>
          <small>${escHtml(item.kategori)} · Dari ${item.pesananCount} pesanan</small>
        </div>
        <span class="rekap-item-jml">${item.total} ${escHtml(item.satuan)}</span>
      </div>`).join("")}</div>`;
  }

  function renderChip() {
    const cTerima = semuaAntre.filter(p => p.status === "Diterima").length;
    const cProses = semuaAntre.filter(p => p.status === "Diproses").length;
    const cSiap = semuaAntre.filter(p => p.status === "Siap Dikirim" || p.status === "Siap Diambil").length;
    const opsi = [
      ["semua", "Semua", semuaAntre.length],
      ["Diterima", "Perlu dijadwalkan", cTerima],
      ["Diproses", "Sedang diproses", cProses],
      ["siap", "Siap kirim / ambil", cSiap]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-tahap="${kode}" aria-pressed="${filterTahap === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function isiKartu(p) {
    const prod = p.produksi || {};
    const ambil = p.serah === "Ambil";

    if (p.status === "Diterima") {
      const tglDefault = prod.jadwal || p.tglButuh || tglLokal(new Date());
      return `<form class="prod-form-panel" data-form-mulai="${p.id}" novalidate>
        <div class="prod-form-grid">
          <label>Tanggal produksi
            <input type="date" name="jadwal" value="${escHtml(tglDefault)}" required>
          </label>
          <label>Jam mulai masak
            <input type="time" name="jamMulai" value="${escHtml(prod.jamMulai || "06:00")}">
          </label>
          <label>Estimasi selesai
            <input type="time" name="estimasiSelesai" value="${escHtml(prod.estimasiSelesai || p.jamButuh || "08:30")}">
          </label>
          <label class="prod-span-full">Catatan dapur (opsional)
            <input type="text" name="catatan" maxlength="140" value="${escHtml(prod.catatan || "")}" placeholder="Contoh: tingkat pedas sedang, kemasan dipisah">
          </label>
        </div>
        <div class="row">
          <button type="submit" class="btn-kecil">${ikon("produksi", 16)}<span>Mulai Produksi</span></button>
          <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
        </div>
      </form>`;
    }

    if (p.status === "Diproses") {
      const labelSelesai = ambil ? "Tandai Siap Diambil" : "Tandai Siap Kirim";
      return `<div class="prod-form-panel">
        <div class="prod-info-grid">
          <div class="verif-meta-item">
            <small>Jadwal masak</small>
            <b>${prod.jadwal ? escHtml(fmtTanggal(prod.jadwal)) : "-"}</b>
          </div>
          <div class="verif-meta-item">
            <small>Estimasi jam dapur</small>
            <b>${escHtml(prod.jamMulai || "--:--")} – ${escHtml(prod.estimasiSelesai || "--:--")} WIB</b>
          </div>
          ${prod.catatan ? `<div class="verif-meta-item verif-span-2">
            <small>Catatan dapur</small>
            <b>${escHtml(prod.catatan)}</b>
          </div>` : ""}
        </div>
        <div class="row">
          <button type="button" class="btn-kecil" data-selesai-masak="${p.id}">${ikon("cek", 16)}<span>${labelSelesai}</span></button>
          <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
        </div>
      </div>`;
    }

    if (p.status === "Siap Diambil") {
      return `<div class="prod-form-panel">
        <div class="kp-info-konfirmasi">Pesanan sudah selesai dikemas dan siap diambil pelanggan di dapur (${escHtml(KONTAK.alamat)}).</div>
        <div class="row">
          <button type="button" class="btn-kecil" data-sudah-ambil="${p.id}">${ikon("selesai", 16)}<span>Tandai Sudah Diambil (Selesai)</span></button>
          <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
        </div>
      </div>`;
    }

    return `<div class="prod-form-panel">
      <div class="kp-info-konfirmasi">Pesanan sudah selesai dikemas dan siap dijadwalkan kurir pengantar.</div>
      <div class="row">
        <a class="btn btn-kecil" href="admin-kirim.html">${ikon("kirim", 16)}<span>Tugaskan Kurir di Pengiriman</span></a>
        <button type="button" class="out btn-kecil" data-invoice="${p.id}">${ikon("dokumen", 15)}<span>Lihat Invoice</span></button>
      </div>
    </div>`;
  }

  function daftarTersaring() {
    const q = kataKunci.toLowerCase().trim();
    return semuaAntre.filter(p => {
      if (filterTahap === "Diterima" && p.status !== "Diterima") return false;
      if (filterTahap === "Diproses" && p.status !== "Diproses") return false;
      if (filterTahap === "siap" && p.status !== "Siap Dikirim" && p.status !== "Siap Diambil") return false;
      if (!q) return true;
      const cocokMenu = Array.isArray(p.detail) && p.detail.some(d => String(d.nama || "").toLowerCase().includes(q));
      return p.noInvoice.toLowerCase().includes(q) || p.namaPelanggan.toLowerCase().includes(q) || cocokMenu;
    });
  }

  function renderDaftar() {
    renderStat();
    renderRekapDapur();
    renderChip();
    const hasil = daftarTersaring();

    if (hasil.length === 0) {
      daftarEl.innerHTML = semuaAntre.length === 0
        ? '<div class="kosong">Belum ada pesanan terverifikasi yang masuk ke antrean produksi.</div>'
        : '<div class="kosong">Tidak ada pesanan produksi yang cocok dengan pencarian atau filter.</div>';
      return;
    }

    daftarEl.innerHTML = hasil.map(p => kartuPesanan(p, isiKartu(p))).join("");
  }

  async function muatData() {
    const res = await API.pesanan.list();
    if (!res.ok) {
      toast(res.message || "Gagal memuat antrean produksi.", "galat");
      return;
    }
    const semua = Array.isArray(res.data) ? res.data : [];
    semuaAntre = semua.filter(p => STATUS_ANTRE.includes(p.status));
    renderDaftar();
  }

  cariEl.addEventListener("input", () => {
    kataKunci = cariEl.value;
    renderDaftar();
  });

  chipEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-tahap]");
    if (!btn) return;
    filterTahap = btn.dataset.tahap;
    renderDaftar();
  });

  daftarEl.addEventListener("submit", async e => {
    const form = e.target.closest("[data-form-mulai]");
    if (!form) return;
    e.preventDefault();
    const id = Number(form.dataset.formMulai);
    const jadwal = form.elements.jadwal.value;
    if (!jadwal) {
      toast("Isi tanggal produksi terlebih dulu.", "peringatan");
      form.elements.jadwal.focus();
      return;
    }
    const res = await API.produksi.mulai(id, {
      jadwal,
      jamMulai: form.elements.jamMulai.value,
      estimasiSelesai: form.elements.estimasiSelesai.value,
      catatan: form.elements.catatan.value
    });
    if (!res.ok) {
      toast(res.message || "Gagal memulai produksi.", "peringatan");
      return;
    }
    toast("Produksi dimulai. Pelanggan mendapat notifikasi.", "sukses");
    await muatData();
  });

  daftarEl.addEventListener("click", async e => {
    const btnInv = e.target.closest("[data-invoice]");
    if (btnInv) {
      const p = semuaAntre.find(x => x.id === Number(btnInv.dataset.invoice));
      if (p) bukaModalInvoice(p);
      return;
    }

    const btnSelesaiMasak = e.target.closest("[data-selesai-masak]");
    if (btnSelesaiMasak) {
      const id = Number(btnSelesaiMasak.dataset.selesaiMasak);
      const res = await API.produksi.selesaiMasak(id);
      if (!res.ok) {
        toast(res.message || "Gagal memperbarui status produksi.", "galat");
        return;
      }
      toast(res.message + ". Pelanggan mendapat notifikasi.", "sukses");
      await muatData();
      return;
    }

    const btnAmbil = e.target.closest("[data-sudah-ambil]");
    if (btnAmbil) {
      const p = semuaAntre.find(x => x.id === Number(btnAmbil.dataset.sudahAmbil));
      if (!p) return;
      const ok = await konfirmasi(
        `Pesanan ${p.noInvoice} sudah diambil?`,
        `Pesanan milik ${p.namaPelanggan} akan ditandai Selesai setelah serah terima di dapur.`,
        "Ya, sudah diambil"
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
