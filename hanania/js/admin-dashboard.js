(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat");
  const antreanEl = document.getElementById("antrean-grid");
  const periodeEl = document.getElementById("tren-periode");
  const trenWrapEl = document.getElementById("grafik-tren");
  const trenRingkasEl = document.getElementById("tren-ringkas");
  const larisEl = document.getElementById("grafik-laris");
  const statusEl = document.getElementById("grafik-status");
  const terbaruEl = document.getElementById("terbaru");

  let hariAktif = 7;
  let pesananTerbaruCache = [];

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function renderKpi(kpiData) {
    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        `<a class="kpi k-hijau kpi-tautan" href="admin-pesanan.html"><span class="kpi-ikon">${ikon("pesanan", 24)}</span><div><small>Total pesanan</small><b id="dkpi-total">0</b></div></a>`,
        `<a class="kpi k-jingga kpi-tautan" href="admin-pesanan.html"><span class="kpi-ikon">${ikon("waktu", 24)}</span><div><small>Menunggu tindakan</small><b id="dkpi-tunggu">0</b></div></a>`,
        `<a class="kpi k-merah kpi-tautan" href="admin-laporan.html"><span class="kpi-ikon">${ikon("uang", 24)}</span><div><small>Pendapatan terverifikasi</small><b id="dkpi-uang">Rp0</b></div></a>`,
        `<a class="kpi k-kuning kpi-tautan" href="admin-pelanggan.html"><span class="kpi-ikon">${ikon("pelanggan", 24)}</span><div><small>Pelanggan aktif</small><b id="dkpi-pelanggan">0</b></div></a>`
      ].join("");
    }
    animasiAngka(document.getElementById("dkpi-total"), kpiData.totalPesanan, { format: fmtBulat, durasi: 340 });
    animasiAngka(document.getElementById("dkpi-tunggu"), kpiData.menungguTindakan, { format: fmtBulat, durasi: 340 });
    animasiAngka(document.getElementById("dkpi-uang"), kpiData.pendapatanTerverifikasi, { format: rp, durasi: 420 });
    animasiAngka(document.getElementById("dkpi-pelanggan"), kpiData.pelangganAktif, { format: fmtBulat, durasi: 340 });
  }

  function renderAntrean(antrean) {
    const daftar = [
      {
        href: "admin-bayar.html",
        ikon: "bayar",
        judul: "Verifikasi pembayaran",
        ket: "Bukti bayar menunggu dicek admin",
        jumlah: antrean.verifikasiBayar || 0,
        warna: "jingga"
      },
      {
        href: "admin-produksi.html",
        ikon: "produksi",
        judul: "Jadwal & produksi dapur",
        ket: "Pesanan diterima untuk dimasak",
        jumlah: antrean.produksi || 0,
        warna: "kuning"
      },
      {
        href: "admin-kirim.html",
        ikon: "kirim",
        judul: "Pengiriman & serah terima",
        ket: "Tugaskan kurir atau verifikasi bukti antar",
        jumlah: antrean.pengiriman || 0,
        warna: "biru"
      },
      {
        href: "admin-pelanggan.html",
        ikon: "pelanggan",
        judul: "Aktivasi pelanggan baru",
        ket: "Akun baru menunggu verifikasi admin",
        jumlah: antrean.aktivasiPelanggan || 0,
        warna: "hijau"
      }
    ];

    antreanEl.innerHTML = daftar.map(a => `<a class="antrean-kartu ant-${a.warna}" href="${a.href}">
      <span class="antrean-ik">${ikon(a.ikon, 20)}</span>
      <div class="antrean-teks">
        <b>${escHtml(a.judul)}</b>
        <small>${escHtml(a.ket)}</small>
      </div>
      <span class="antrean-angka${a.jumlah === 0 ? " nol" : ""}">${a.jumlah > 99 ? "99+" : a.jumlah}</span>
    </a>`).join("");
  }

  function formatSumbuRp(val) {
    if (val >= 1000000) {
      const jt = val / 1000000;
      return "Rp" + (Number.isInteger(jt) ? jt : jt.toFixed(1).replace(".", ",")) + " jt";
    }
    if (val >= 1000) return "Rp" + Math.round(val / 1000) + " rb";
    return "Rp" + Math.round(val);
  }

  function renderGrafikTren(tren) {
    const totalRentang = tren.reduce((s, x) => s + x.total, 0);
    const totalOrder = tren.reduce((s, x) => s + x.jumlahPesanan, 0);
    trenRingkasEl.textContent = `Total ${hariAktif} hari terakhir: ${rp(totalRentang)} dari ${totalOrder} pesanan terverifikasi`;

    const lamaSvg = trenWrapEl.querySelector("svg, .kosong");
    if (lamaSvg) lamaSvg.remove();
    const tooltip = document.getElementById("tren-tooltip");
    tooltip.hidden = true;

    if (!tren.length || totalRentang === 0) {
      const div = document.createElement("div");
      div.className = "kosong";
      div.innerHTML = "Belum ada pendapatan terverifikasi pada rentang " + hariAktif + " hari terakhir.";
      trenWrapEl.appendChild(div);
      return;
    }

    const W = 680, H = 230;
    const padL = 68, padR = 20, padT = 20, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maks = Math.max(...tren.map(d => d.total), 100000);
    const n = tren.length;

    const titik = tren.map((d, i) => {
      const x = n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
      const y = padT + plotH - (d.total / maks) * plotH;
      return Object.assign({ x, y, idx: i }, d);
    });

    // Garis horizontal Y (4 tingkat)
    const gridHtml = [0, 0.33, 0.66, 1].map(ratio => {
      const y = padT + plotH - ratio * plotH;
      const nilai = maks * ratio;
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" class="tren-grid"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="tren-sumbu">${escHtml(formatSumbuRp(nilai))}</text>`;
    }).join("");

    // Path garis dan area
    const linePath = titik.map((t, i) => `${i === 0 ? "M" : "L"}${t.x.toFixed(1)} ${t.y.toFixed(1)}`).join(" ");
    const baseY = padT + plotH;
    const areaPath = `${linePath} L${titik[titik.length - 1].x.toFixed(1)} ${baseY} L${titik[0].x.toFixed(1)} ${baseY} Z`;

    // Label sumbu X (tampilkan maksimal ~7 label supaya tidak menumpuk)
    const langkahLabel = n <= 7 ? 1 : n <= 14 ? 2 : 5;
    const xLabelHtml = titik.map((t, i) => {
      if (i % langkahLabel !== 0 && i !== n - 1) return "";
      return `<text x="${t.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="tren-sumbu">${escHtml(t.label)}</text>`;
    }).join("");

    const dotsHtml = titik.map(t => `<g class="tren-titik-grup" tabindex="0" role="button" aria-label="${escHtml(t.label)}: ${escHtml(rp(t.total))}, ${t.jumlahPesanan} pesanan" data-idx="${t.idx}">
      <circle cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="14" fill="transparent"/>
      <circle cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="4.5" class="tren-titik"/>
    </g>`).join("");

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "tren-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Grafik tren pendapatan harian");
    svg.innerHTML = `<defs>
        <linearGradient id="trenAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#486C2F" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#486C2F" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridHtml}
      ${xLabelHtml}
      <path d="${areaPath}" fill="url(#trenAreaGrad)" class="tren-area"/>
      <path d="${linePath}" fill="none" stroke="#486C2F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="tren-garis"/>
      ${dotsHtml}`;

    trenWrapEl.appendChild(svg);

    function tampilTooltip(idx) {
      const t = titik[idx];
      if (!t) return;
      svg.querySelectorAll(".tren-titik-grup").forEach((g, i) => g.classList.toggle("aktif", i === idx));
      tooltip.innerHTML = `<b>${escHtml(fmtTanggal(t.tanggal))}</b>
        <span>${escHtml(rp(t.total))}</span>
        <small>${t.jumlahPesanan} pesanan terverifikasi</small>`;
      tooltip.hidden = false;
      const pctX = (t.x / W) * 100;
      const pctY = (t.y / H) * 100;
      tooltip.style.left = Math.min(82, Math.max(18, pctX)) + "%";
      tooltip.style.top = Math.max(10, pctY - 12) + "%";
    }

    svg.querySelectorAll(".tren-titik-grup").forEach(g => {
      const idx = Number(g.dataset.idx);
      g.addEventListener("mouseenter", () => tampilTooltip(idx));
      g.addEventListener("focus", () => tampilTooltip(idx));
      g.addEventListener("click", () => tampilTooltip(idx));
    });
    trenWrapEl.addEventListener("mouseleave", () => {
      tooltip.hidden = true;
      svg.querySelectorAll(".tren-titik-grup").forEach(g => g.classList.remove("aktif"));
    }, { once: false });
  }

  function renderLaris(laris) {
    if (!laris.length) {
      larisEl.innerHTML = '<div class="kosong">Belum ada data penjualan menu yang terverifikasi.</div>';
      return;
    }
    const maxTerjual = Math.max(...laris.map(x => x.terjual), 1);
    larisEl.innerHTML = `<div class="laris-daftar">${laris.map((x, i) => {
      const lebar = Math.max(8, Math.round((x.terjual / maxTerjual) * 100));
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
        <small class="laris-persen">Kontribusi ${x.persen}% dari total porsi terjual</small>
      </div>`;
    }).join("")}</div>`;

    requestAnimationFrame(() => {
      larisEl.querySelectorAll(".laris-isi").forEach(el => {
        el.style.width = el.dataset.lebar;
      });
    });
  }

  function renderStatusDonut(distribusi, totalPesanan) {
    if (!totalPesanan) {
      statusEl.innerHTML = '<div class="kosong">Belum ada pesanan masuk.</div>';
      return;
    }
    const r = 56, cx = 74, cy = 74;
    const keliling = 2 * Math.PI * r;
    let offset = 0;

    const segmenHtml = distribusi.map((d, idx) => {
      if (d.jumlah <= 0) return "";
      const panjang = (d.jumlah / totalPesanan) * keliling;
      const dashArray = `${panjang.toFixed(2)} ${(keliling - panjang).toFixed(2)}`;
      const rotasi = (offset / keliling) * 360 - 90;
      offset += panjang;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.warna}" stroke-width="18"
        stroke-dasharray="${dashArray}" transform="rotate(${rotasi.toFixed(2)} ${cx} ${cy})"
        class="donut-seg" data-seg="${idx}" tabindex="0" role="button" aria-label="${escHtml(d.label)}: ${d.jumlah} pesanan (${d.persen}%)"/>`;
    }).join("");

    const legendaHtml = distribusi.map((d, idx) => `<button type="button" class="donut-item" data-seg="${idx}">
      <span class="donut-warna" style="background:${d.warna}"></span>
      <span class="donut-label">${escHtml(d.label)}</span>
      <span class="donut-nilai"><b>${d.jumlah}</b> <small>(${d.persen}%)</small></span>
    </button>`).join("");

    statusEl.innerHTML = `<div class="donut-wrap">
      <div class="donut-box">
        <svg viewBox="0 0 148 148" class="donut-svg" role="img" aria-label="Proporsi status pesanan">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe9c7" stroke-width="18"/>
          ${segmenHtml}
        </svg>
        <div class="donut-tengah" id="donut-tengah">
          <b id="donut-angka">${totalPesanan}</b>
          <small id="donut-ket">Total pesanan</small>
        </div>
      </div>
      <div class="donut-legenda">${legendaHtml}</div>
    </div>`;

    const angkaEl = document.getElementById("donut-angka");
    const ketEl = document.getElementById("donut-ket");
    function sorot(idx) {
      statusEl.querySelectorAll("[data-seg]").forEach(el => {
        el.classList.toggle("sorot", idx !== null && Number(el.dataset.seg) === idx);
      });
      if (idx === null) {
        angkaEl.textContent = String(totalPesanan);
        ketEl.textContent = "Total pesanan";
      } else {
        const d = distribusi[idx];
        angkaEl.textContent = String(d.jumlah);
        ketEl.textContent = d.label + " (" + d.persen + "%)";
      }
    }

    statusEl.querySelectorAll("[data-seg]").forEach(el => {
      const idx = Number(el.dataset.seg);
      el.addEventListener("mouseenter", () => sorot(idx));
      el.addEventListener("focus", () => sorot(idx));
      el.addEventListener("click", () => sorot(idx));
    });
    statusEl.addEventListener("mouseleave", () => sorot(null));
  }

  function renderTerbaru(daftar) {
    pesananTerbaruCache = daftar || [];
    if (!pesananTerbaruCache.length) {
      terbaruEl.innerHTML = '<div class="kosong">Belum ada pesanan yang masuk.</div>';
      return;
    }

    terbaruEl.innerHTML = `<div class="dash-pesanan-daftar">${pesananTerbaruCache.map(p => {
      const tahap = TAHAP_WARNA[p.status] || "tunggu";
      const detail = Array.isArray(p.detail) ? p.detail : [];
      const totalPorsi = detail.reduce((t, d) => t + (Number(d.jumlah) || 0), 0);
      const tglKirim = p.tglButuh ? fmtTanggalSingkat(p.tglButuh + "T00:00") : "-";
      return `<article class="dash-pesanan-item">
        <div class="dash-pesanan-kiri">
          <div class="dash-pesanan-atas">
            <span class="kp-invoice">${escHtml(p.noInvoice)}</span>
            <b>${escHtml(p.namaPelanggan)}</b>
            <span class="lencana st-${tahap}">${escHtml(p.status)}</span>
          </div>
          <div class="dash-pesanan-meta">
            <span class="aturan-pil">${detail.length} menu</span>
            <span class="aturan-pil">${totalPorsi} porsi</span>
            <span class="aturan-pil">${escHtml(p.serah || "Antar")} · ${escHtml(tglKirim)}</span>
          </div>
        </div>
        <div class="dash-pesanan-kanan">
          <b class="dash-pesanan-total">${rp(p.total)}</b>
          <button type="button" class="out btn-kecil" data-inv-terbaru="${p.id}">${ikon("dokumen", 15)}<span>Invoice</span></button>
        </div>
      </article>`;
    }).join("")}</div>`;
  }

  async function muatDashboard() {
    const res = await API.dashboard.ringkasan({ hari: hariAktif });
    if (!res.ok) {
      toast(res.message || "Gagal memuat ringkasan dashboard.", "galat");
      return;
    }
    const d = res.data;
    renderKpi(d.kpi);
    renderAntrean(d.antrean);
    renderGrafikTren(d.trenPendapatan);
    renderLaris(d.menuTerlaris);
    renderStatusDonut(d.distribusiStatus, d.kpi.totalPesanan);
    renderTerbaru(d.pesananTerbaru);
    pasangReveal(document);
  }

  periodeEl.addEventListener("click", async e => {
    const btn = e.target.closest("[data-hari]");
    if (!btn) return;
    hariAktif = Number(btn.dataset.hari) || 7;
    periodeEl.querySelectorAll("[data-hari]").forEach(b => {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    await muatDashboard();
  });

  terbaruEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-inv-terbaru]");
    if (!btn) return;
    const p = pesananTerbaruCache.find(x => x.id === Number(btn.dataset.invTerbaru));
    if (p) bukaModalInvoice(p);
  });

  muatDashboard();
})();
