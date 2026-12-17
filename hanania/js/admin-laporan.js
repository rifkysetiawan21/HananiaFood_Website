(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const presetEl = document.getElementById("lap-preset");
  const elDari = document.getElementById("dari");
  const elSampai = document.getElementById("sampai");
  const elStatus = document.getElementById("filter-status");
  const elMetode = document.getElementById("filter-metode");
  const rekapMetodeEl = document.getElementById("rekap-metode");
  const rekapMenuEl = document.getElementById("rekap-menu");
  const isiEl = document.getElementById("isi");
  const subPeriodeEl = document.getElementById("lap-sub-periode");
  const kopKontakEl = document.getElementById("lap-kop-kontak");
  const kopPeriodeEl = document.getElementById("lap-kop-periode");
  const btnCsv = document.getElementById("btn-csv");
  const btnCetak = document.getElementById("btn-cetak");

  btnCsv.innerHTML = `${ikon("unduh", 16)}<span>Ekspor CSV</span>`;
  btnCetak.innerHTML = `${ikon("cetak", 16)}<span>Cetak / Simpan PDF</span>`;
  kopKontakEl.innerHTML = `${escHtml(KONTAK.alamat)}<br>WhatsApp ${escHtml(KONTAK.telepon)} · ${escHtml(KONTAK.email)}`;

  const hariIni = tglLokal(new Date());
  elDari.max = hariIni;
  elSampai.max = hariIni;

  let transaksiCache = [];

  function setPreset(kode) {
    presetEl.querySelectorAll("[data-preset]").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.preset === kode));
    });
    const skrg = new Date();
    if (kode === "7" || kode === "30") {
      const awal = new Date(skrg.getFullYear(), skrg.getMonth(), skrg.getDate() - (Number(kode) - 1));
      elDari.value = tglLokal(awal);
      elSampai.value = tglLokal(skrg);
    } else if (kode === "bulan") {
      const awal = new Date(skrg.getFullYear(), skrg.getMonth(), 1);
      elDari.value = tglLokal(awal);
      elSampai.value = tglLokal(skrg);
    } else if (kode === "semua") {
      elDari.value = "";
      elSampai.value = "";
    }
  }

  function formatRentangTeks() {
    const labelStatus = elStatus.options[elStatus.selectedIndex].text;
    const labelMetode = elMetode.value || "Semua metode";
    const rentang = (elDari.value && elSampai.value)
      ? `${fmtTanggal(elDari.value)} – ${fmtTanggal(elSampai.value)}`
      : (elDari.value ? `Sejak ${fmtTanggal(elDari.value)}` : (elSampai.value ? `Sampai ${fmtTanggal(elSampai.value)}` : "Semua periode"));
    return `${rentang} · ${labelStatus} · ${labelMetode}`;
  }

  function renderStat(kpiData) {
    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        kpi("uang", "Total pendapatan", '<span id="lp-uang">Rp0</span>', "hijau"),
        kpi("pesanan", "Jumlah pesanan", '<span id="lp-jml">0</span>', "kuning"),
        kpi("paket", "Total porsi terjual", '<span id="lp-porsi">0</span>', "jingga"),
        kpi("piala", "Rata-rata transaksi", '<span id="lp-rata">Rp0</span>', "merah")
      ].join("");
    }
    const fmtBulat = n => String(Math.round(n));
    animasiAngka(document.getElementById("lp-uang"), kpiData.totalPendapatan, { format: rp, durasi: 340 });
    animasiAngka(document.getElementById("lp-jml"), kpiData.jumlahPesanan, { format: fmtBulat, durasi: 280 });
    animasiAngka(document.getElementById("lp-porsi"), kpiData.totalPorsi, { format: fmtBulat, durasi: 300 });
    animasiAngka(document.getElementById("lp-rata"), kpiData.rataRata, { format: rp, durasi: 340 });
  }

  function renderRekapMetode(rekap) {
    const totalSemua = rekap.reduce((t, x) => t + x.total, 0);
    if (!totalSemua) {
      rekapMetodeEl.innerHTML = '<div class="kosong">Belum ada transaksi pembayaran pada filter ini.</div>';
      return;
    }

    rekapMetodeEl.innerHTML = `<div class="lap-metode-daftar">${rekap.map(x => {
      const kelasBar = x.metode === "QRIS" ? "bar-qris" : "bar-bca";
      return `<div class="laris-baris">
        <div class="laris-kepala">
          <div class="laris-nama">
            <b>${escHtml(x.metode)}</b>
            <span class="aturan-pil">${x.jumlahTransaksi} transaksi</span>
          </div>
          <div class="laris-angka">
            <b>${rp(x.total)}</b>
            <span class="aturan-pil">${x.persen}%</span>
          </div>
        </div>
        <div class="laris-trek" aria-hidden="true">
          <span class="laris-isi ${kelasBar}" data-lebar="${Math.max(4, x.persen)}%" style="width:0%"></span>
        </div>
      </div>`;
    }).join("")}</div>`;

    requestAnimationFrame(() => {
      rekapMetodeEl.querySelectorAll(".laris-isi").forEach(el => {
        el.style.width = el.dataset.lebar;
      });
    });
  }

  function renderRekapMenu(rekapMenu) {
    if (!rekapMenu.length) {
      rekapMenuEl.innerHTML = '<div class="kosong">Belum ada penjualan menu pada filter ini.</div>';
      return;
    }
    const maxOmzet = Math.max(...rekapMenu.map(x => x.pendapatan), 1);
    rekapMenuEl.innerHTML = `<div class="laris-daftar">${rekapMenu.slice(0, 8).map((x, i) => {
      const lebar = Math.max(8, Math.round((x.pendapatan / maxOmzet) * 100));
      return `<div class="laris-baris">
        <div class="laris-kepala">
          <div class="laris-nama">
            <span class="peringkat${i < 3 ? " p" + (i + 1) : ""}">${i + 1}</span>
            <b>${escHtml(x.nama)}</b>
          </div>
          <div class="laris-angka">
            <span class="kp-qty-pil">${x.terjual} ${escHtml(x.satuan || "porsi")}</span>
            <b>${rp(x.pendapatan)}</b>
          </div>
        </div>
        <div class="laris-trek" aria-hidden="true">
          <span class="laris-isi" data-lebar="${lebar}%" style="width:0%"></span>
        </div>
        <small class="laris-persen">Kontribusi ${x.persen}% dari total omzet</small>
      </div>`;
    }).join("")}</div>`;

    requestAnimationFrame(() => {
      rekapMenuEl.querySelectorAll(".laris-isi").forEach(el => {
        el.style.width = el.dataset.lebar;
      });
    });
  }

  function renderTransaksi(daftar, kpiData) {
    transaksiCache = daftar || [];
    const ket = formatRentangTeks();
    subPeriodeEl.textContent = ket;
    kopPeriodeEl.textContent = ket;

    if (elDari.value && elSampai.value && elDari.value > elSampai.value) {
      isiEl.innerHTML = '<div class="kosong">Tanggal awal tidak boleh setelah tanggal akhir.</div>';
      return;
    }

    if (!transaksiCache.length) {
      isiEl.innerHTML = '<div class="kosong">Belum ada transaksi yang sesuai dengan filter laporan.</div>';
      return;
    }

    const baris = transaksiCache.map(p => {
      const detail = Array.isArray(p.detail) ? p.detail : [];
      const totalPorsi = detail.reduce((t, d) => t + (Number(d.jumlah) || 0), 0);
      const tglTampil = tglSelesaiPesanan(p).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      const tahap = TAHAP_WARNA[p.status] || "tunggu";
      return `<tr>
        <td data-label="Invoice"><span class="kp-invoice">${escHtml(p.noInvoice)}</span></td>
        <td data-label="Tanggal">${escHtml(tglTampil)}</td>
        <td data-label="Pelanggan"><b>${escHtml(p.namaPelanggan)}</b></td>
        <td data-label="Ringkasan">${detail.length} menu, ${totalPorsi} porsi</td>
        <td data-label="Metode">${escHtml(p.metode || "Transfer BCA")}</td>
        <td data-label="Status"><span class="lencana st-${tahap}">${escHtml(p.status)}</span></td>
        <td data-label="Total"><b>${rp(p.total)}</b></td>
        <td data-label="Nota" class="no-print"><button type="button" class="out btn-kecil" data-inv="${p.id}">${ikon("dokumen", 15)}<span>Invoice</span></button></td>
      </tr>`;
    }).join("");

    isiEl.innerHTML = `<div class="scroll tabel-kartu">
      <table>
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Tanggal</th>
            <th>Pelanggan</th>
            <th>Ringkasan</th>
            <th>Metode</th>
            <th>Status</th>
            <th>Total</th>
            <th class="no-print">Nota</th>
          </tr>
        </thead>
        <tbody>${baris}</tbody>
        <tfoot>
          <tr>
            <th colspan="6">Total (${kpiData.jumlahPesanan} pesanan, ${kpiData.totalPorsi} porsi)</th>
            <th colspan="2">${rp(kpiData.totalPendapatan)}</th>
          </tr>
        </tfoot>
      </table>
    </div>`;
  }

  async function muatLaporan() {
    if (elDari.value && elSampai.value && elDari.value > elSampai.value) {
      renderStat({ totalPendapatan: 0, jumlahPesanan: 0, totalPorsi: 0, rataRata: 0 });
      renderRekapMetode([]);
      renderRekapMenu([]);
      renderTransaksi([], { jumlahPesanan: 0, totalPorsi: 0, totalPendapatan: 0 });
      return;
    }

    const res = await API.laporan.ringkasan({
      dari: elDari.value,
      sampai: elSampai.value,
      status: elStatus.value,
      metode: elMetode.value
    });
    if (!res.ok) {
      toast(res.message || "Gagal memuat laporan penjualan.", "galat");
      return;
    }
    const d = res.data;
    renderStat(d.kpi);
    renderRekapMetode(d.rekapMetode);
    renderRekapMenu(d.rekapMenu);
    renderTransaksi(d.transaksi, d.kpi);
    pasangReveal(document);
  }

  presetEl.addEventListener("click", async e => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    setPreset(btn.dataset.preset);
    await muatLaporan();
  });

  [elDari, elSampai].forEach(inp => inp.addEventListener("change", async () => {
    presetEl.querySelectorAll("[data-preset]").forEach(b => b.setAttribute("aria-pressed", "false"));
    await muatLaporan();
  }));

  [elStatus, elMetode].forEach(sel => sel.addEventListener("change", muatLaporan));

  isiEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-inv]");
    if (!btn) return;
    const p = transaksiCache.find(x => x.id === Number(btn.dataset.inv));
    if (p) bukaModalInvoice(p);
  });

  btnCsv.addEventListener("click", () => {
    if (!transaksiCache.length) {
      toast("Tidak ada data transaksi untuk diekspor.", "peringatan");
      return;
    }
    const csv = buatCsvLaporan(transaksiCache);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-hanania-${tglLokal(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("File CSV laporan berhasil diunduh.", "sukses");
  });

  btnCetak.addEventListener("click", () => window.print());

  setPreset("30");
  muatLaporan();
})();
