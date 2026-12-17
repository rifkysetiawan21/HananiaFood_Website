(function () {
  tampilNavbar();
  const user = wajibLogin("kurir");
  if (!user) return;

  const infoEl = document.getElementById("info");
  const statEl = document.getElementById("stat-kurir");
  const chipEl = document.getElementById("chip-kurir");
  const daftarEl = document.getElementById("daftar");

  infoEl.textContent = [
    user.nama,
    user.kendaraan ? "Kendaraan: " + user.kendaraan : "",
    user.noTelp ? "Telp: " + user.noTelp : ""
  ].filter(Boolean).join(" · ");

  let semuaTugas = [];
  let filterTab = "aktif";
  const fotoTerpilih = {};

  function fmtBulat(n) {
    return String(Math.round(n));
  }

  function kelompokTugas(p) {
    if (p.status === "Terkirim" || p.status === "Selesai") return "riwayat";
    if (p.status === "Dikirim" && p.buktiAntar) return "menunggu";
    return "aktif";
  }

  function cariTelpPelanggan(p) {
    if (p.noTelp) return p.noTelp;
    const u = db.users.find(x => x.username === p.pelanggan);
    return (u && u.noTelp) || "";
  }

  function linkWaPelanggan(telp, p) {
    const digit = String(telp || "").replace(/\D/g, "");
    if (!digit) return "";
    const intl = digit.startsWith("0") ? "62" + digit.slice(1) : digit;
    const pesan = `Halo Kak ${p.namaPelanggan}, saya ${user.nama} kurir Hanania Food sedang mengantarkan pesanan ${p.noInvoice}.`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(pesan)}`;
  }

  function linkMapsAlamat(alamat) {
    if (!alamat) return "";
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(alamat);
  }

  function renderStat() {
    const cAktif = semuaTugas.filter(p => kelompokTugas(p) === "aktif").length;
    const cMenunggu = semuaTugas.filter(p => kelompokTugas(p) === "menunggu").length;
    const cSelesai = semuaTugas.filter(p => kelompokTugas(p) === "riwayat").length;

    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML = [
        `<div class="kpi k-jingga"><span class="kpi-ikon">${ikon("kirim", 22)}</span><div><small>Tugas aktif</small><b id="kr-aktif">0</b></div></div>`,
        `<div class="kpi k-kuning"><span class="kpi-ikon">${ikon("waktu", 22)}</span><div><small>Menunggu cek admin</small><b id="kr-tunggu">0</b></div></div>`,
        `<div class="kpi k-hijau"><span class="kpi-ikon">${ikon("selesai", 22)}</span><div><small>Selesai antar</small><b id="kr-selesai">0</b></div></div>`
      ].join("");
    }
    animasiAngka(document.getElementById("kr-aktif"), cAktif, { format: fmtBulat, durasi: 260 });
    animasiAngka(document.getElementById("kr-tunggu"), cMenunggu, { format: fmtBulat, durasi: 260 });
    animasiAngka(document.getElementById("kr-selesai"), cSelesai, { format: fmtBulat, durasi: 260 });
  }

  function renderChip() {
    const opsi = [
      ["aktif", "Aktif", semuaTugas.filter(p => kelompokTugas(p) === "aktif").length],
      ["menunggu", "Menunggu Cek", semuaTugas.filter(p => kelompokTugas(p) === "menunggu").length],
      ["riwayat", "Riwayat", semuaTugas.filter(p => kelompokTugas(p) === "riwayat").length]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-tab="${kode}" aria-pressed="${filterTab === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function renderItemList(p) {
    const detail = Array.isArray(p.detail) ? p.detail : [];
    return `<div class="kurir-item-list">${detail.map(d => {
      const qty = Number(d.jumlah) || 0;
      const m = cariMenuItemPesanan(d);
      const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
      return `<div class="kurir-item-baris">
        <b>${escHtml(d.nama)}</b>
        <span class="kp-qty-pil">${qty} ${escHtml(satuan)}</span>
      </div>`;
    }).join("")}</div>`;
  }

  function renderBlokAksi(p) {
    if (p.status === "Terkirim" || p.status === "Selesai") {
      return `<div class="kurir-status-info lunas">
        <div>
          <b>Bukti pengantaran terverifikasi</b>
          <small>${p.tglAntar ? "Diantar " + escHtml(waktuRelatif(p.tglAntar) || fmtTanggalSingkat(p.tglAntar)) : "Pengiriman selesai"}</small>
        </div>
        ${p.buktiAntarData || p.buktiAntar ? `<button type="button" class="out btn-kecil" data-zoom="${p.id}">${ikon("zoom", 15)}<span>Lihat bukti</span></button>` : ""}
      </div>`;
    }

    if (p.status === "Dikirim" && p.buktiAntar) {
      return `<div class="kurir-status-info tunggu">
        <div>
          <b>Menunggu verifikasi admin</b>
          <small>Berkas ${escHtml(p.buktiAntar)} dikirim ${escHtml(waktuRelatif(p.tglAntar) || "baru saja")}</small>
        </div>
        ${p.buktiAntarData || p.buktiAntar ? `<button type="button" class="out btn-kecil" data-zoom="${p.id}">${ikon("zoom", 15)}<span>Lihat bukti</span></button>` : ""}
      </div>`;
    }

    const tolakBanner = p.alasanTolakBuktiKirim
      ? `<div class="bayar-tolak-banner" role="alert">
          ${ikon("batal", 18)}
          <div>
            <b>Admin meminta unggah ulang foto bukti</b>
            <p>Alasan: ${escHtml(p.alasanTolakBuktiKirim)}</p>
          </div>
        </div>`
      : "";

    const draft = fotoTerpilih[p.id];
    const htmlUpload = p.status === "Dikirim"
      ? `<form class="kurir-upload-box" data-form-bukti="${p.id}" novalidate>
          ${tolakBanner}
          <div class="dropzone" data-dz="${p.id}">
            <input type="file" id="fb-${p.id}" accept="image/*" capture="environment" data-input-foto="${p.id}" hidden>
            <div class="dropzone-kosong" id="kdz-kosong-${p.id}" ${draft ? "hidden" : ""}>
              <span class="dropzone-ik">${ikon("unggah", 24)}</span>
              <b>Ambil atau pilih foto bukti pengiriman</b>
              <small>Foto serah terima di lokasi tujuan (JPG/PNG/WebP)</small>
              <button type="button" class="out btn-kecil" data-pilih-foto="${p.id}">Pilih / Ambil Foto</button>
            </div>
            <div class="dropzone-pratinjau" id="kdz-prev-${p.id}" ${draft ? "" : "hidden"}>
              <img id="kimg-${p.id}" src="${draft ? draft.dataUrl : ""}" alt="Pratinjau bukti ${escHtml(p.noInvoice)}">
              <div class="dropzone-meta">
                <div>
                  <b id="knama-${p.id}">${draft ? escHtml(draft.namaFile) : ""}</b>
                  <small>Siap dikirim ke admin</small>
                </div>
                <div class="row">
                  <button type="button" class="out btn-kecil" data-zoom-draft="${p.id}">${ikon("zoom", 15)}<span>Perbesar</span></button>
                  <button type="button" class="out btn-kecil" data-pilih-foto="${p.id}">Ganti foto</button>
                </div>
              </div>
            </div>
          </div>
          <label>Catatan serah terima (opsional)
            <input type="text" name="catatanSerahTerima" maxlength="140" value="${escHtml(p.catatanSerahTerima || "")}" placeholder="Contoh: diterima langsung oleh Ibu Rina di resepsionis">
          </label>
          <button type="submit" class="kurir-submit-btn">${ikon("selesai", 17)}<span>Kirim Bukti Pengiriman</span></button>
        </form>`
      : "";

    return `<form class="kurir-estimasi-form" data-form-est="${p.id}">
        <label>Estimasi tiba (WIB)
          <input type="time" name="estimasiTiba" value="${escHtml(p.estimasiTiba || p.jamButuh || "")}" required>
        </label>
        <button type="submit" class="out btn-kecil">Perbarui estimasi</button>
      </form>
      ${htmlUpload}`;
  }

  function renderKartu(p) {
    const tahap = TAHAP_WARNA[p.status] || "jalan";
    const telp = cariTelpPelanggan(p);
    const waHref = linkWaPelanggan(telp, p);
    const mapsHref = linkMapsAlamat(p.alamat);
    const tglKirim = p.jadwal || p.tglButuh;

    return `<article class="box pesanan kurir-tugas-kartu" data-tahap="${tahap}" data-reveal>
      <header class="kp-kepala">
        <div class="kp-identitas">
          <div class="kp-invoice-baris">
            <span class="kp-invoice">${escHtml(p.noInvoice)}</span>
            ${tglKirim ? `<span class="kp-tanggal-pesan">${escHtml(fmtTanggal(tglKirim))}${p.estimasiTiba ? " · Est. " + escHtml(p.estimasiTiba) + " WIB" : ""}</span>` : ""}
          </div>
          <strong class="kp-pelanggan">${escHtml(p.namaPelanggan)}</strong>
        </div>
        <span class="lencana st-${tahap}">${escHtml(p.status)}</span>
      </header>

      <div class="kurir-pelanggan-box">
        <div class="kurir-alamat">
          <small>Alamat tujuan</small>
          <b>${escHtml(p.alamat || "-")}</b>
          ${telp ? `<span>Telepon penerima: ${escHtml(telp)}</span>` : ""}
        </div>
        <div class="kurir-aksi-cepat">
          ${waHref ? `<a class="btn out btn-kecil" href="${escHtml(waHref)}" target="_blank" rel="noopener">${ikon("pesan", 16)}<span>WhatsApp Pelanggan</span></a>` : ""}
          ${mapsHref ? `<a class="btn out btn-kecil" href="${escHtml(mapsHref)}" target="_blank" rel="noopener">${ikon("peta", 16)}<span>Buka Maps</span></a>` : ""}
        </div>
      </div>

      ${p.catatanKirim ? `<div class="kp-meta-blok">
        <span class="kp-meta-ik">${ikon("catatan", 16)}</span>
        <div><small>Catatan pengiriman dari admin</small><b>${escHtml(p.catatanKirim)}</b></div>
      </div>` : ""}

      ${p.catatanPesanan ? `<div class="kp-meta-blok">
        <span class="kp-meta-ik">${ikon("info", 16)}</span>
        <div><small>Catatan pelanggan</small><b>${escHtml(p.catatanPesanan)}</b></div>
      </div>` : ""}

      ${renderItemList(p)}

      <div class="kp-aksi">${renderBlokAksi(p)}</div>
    </article>`;
  }

  function renderDaftar() {
    renderStat();
    renderChip();
    const hasil = semuaTugas.filter(p => kelompokTugas(p) === filterTab);

    if (hasil.length === 0) {
      const stiker = semuaTugas.length === 0 ? "img/brand/stiker-tudung-saji.png" : "img/brand/stiker-nasi-box.png";
      const judul = semuaTugas.length === 0 ? "Belum ada tugas antar" : "Tidak ada tugas di kategori ini";
      const ket = semuaTugas.length === 0
        ? "Tugas baru akan muncul di sini otomatis saat admin menugaskanmu mengantar pesanan."
        : "Pilih tab status lain untuk melihat tugas aktif atau riwayat pengantaranmu.";
      daftarEl.innerHTML = `<div class="kosong kosong-pesanan" data-reveal>
        <img src="${stiker}" alt="Ilustrasi pengantaran Hanania Food" width="110" height="110">
        <h2>${judul}</h2>
        <p>${ket}</p>
      </div>`;
      pasangReveal(daftarEl);
      return;
    }

    daftarEl.innerHTML = hasil.map(renderKartu).join("");
    pasangReveal(daftarEl);
  }

  async function muatTugas() {
    const res = await API.pesanan.list();
    if (!res.ok) {
      toast(res.message || "Gagal memuat daftar tugas kurir.", "galat");
      return;
    }
    semuaTugas = Array.isArray(res.data) ? res.data : [];
    renderDaftar();
  }

  chipEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    filterTab = btn.dataset.tab;
    renderDaftar();
  });

  daftarEl.addEventListener("change", async e => {
    const input = e.target.closest("[data-input-foto]");
    if (!input) return;
    const id = Number(input.dataset.inputFoto);
    const file = input.files && input.files[0];
    if (!file) return;

    const tipeOk = file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic)$/i.test(file.name);
    if (!tipeOk) {
      toast("Pilih berkas foto (JPG, PNG, atau WebP).", "peringatan");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast("Ukuran foto maksimal 8 MB.", "peringatan");
      return;
    }

    try {
      const dataUrl = await kompresFotoKeDataUrl(file, 1080, 0.78);
      fotoTerpilih[id] = { namaFile: file.name, dataUrl };
      const kosongEl = document.getElementById("kdz-kosong-" + id);
      const prevEl = document.getElementById("kdz-prev-" + id);
      const imgEl = document.getElementById("kimg-" + id);
      const namaEl = document.getElementById("knama-" + id);
      if (imgEl) imgEl.src = dataUrl;
      if (namaEl) namaEl.textContent = file.name;
      if (kosongEl) kosongEl.hidden = true;
      if (prevEl) prevEl.hidden = false;
    } catch (err) {
      toast("Gagal membaca foto bukti. Coba ambil ulang.", "galat");
    }
  });

  daftarEl.addEventListener("click", e => {
    const btnPilih = e.target.closest("[data-pilih-foto]");
    if (btnPilih) {
      const inp = document.getElementById("fb-" + btnPilih.dataset.pilihFoto);
      if (inp) inp.click();
      return;
    }

    const btnZoomDraft = e.target.closest("[data-zoom-draft]");
    if (btnZoomDraft) {
      const id = Number(btnZoomDraft.dataset.zoomDraft);
      const p = semuaTugas.find(x => x.id === id);
      const draft = fotoTerpilih[id];
      if (p && draft) {
        bukaLightboxBukti({
          noInvoice: p.noInvoice,
          kurir: user.nama,
          tglAntar: new Date().toISOString(),
          buktiAntar: draft.namaFile,
          buktiAntarData: draft.dataUrl
        }, { jenis: "antar" });
      }
      return;
    }

    const btnZoom = e.target.closest("[data-zoom]");
    if (btnZoom) {
      const p = semuaTugas.find(x => x.id === Number(btnZoom.dataset.zoom));
      if (p) bukaLightboxBukti(p, { jenis: "antar" });
    }
  });

  daftarEl.addEventListener("submit", async e => {
    const formEst = e.target.closest("[data-form-est]");
    if (formEst) {
      e.preventDefault();
      const id = Number(formEst.dataset.formEst);
      const res = await API.pengiriman.ubahEstimasi(id, formEst.elements.estimasiTiba.value);
      if (!res.ok) {
        toast(res.message || "Gagal memperbarui estimasi tiba.", "peringatan");
        return;
      }
      toast("Estimasi tiba diperbarui. Pelanggan mendapat notifikasi.", "info");
      await muatTugas();
      return;
    }

    const formBukti = e.target.closest("[data-form-bukti]");
    if (formBukti) {
      e.preventDefault();
      const id = Number(formBukti.dataset.formBukti);
      const draft = fotoTerpilih[id];
      if (!draft || !draft.dataUrl) {
        toast("Ambil atau pilih foto bukti pengiriman terlebih dulu.", "peringatan");
        return;
      }
      const btnSubmit = formBukti.querySelector('button[type="submit"]');
      if (btnSubmit) btnSubmit.disabled = true;

      const res = await API.pengiriman.unggahBuktiAntar(id, {
        namaFile: draft.namaFile,
        dataUrl: draft.dataUrl,
        catatanSerahTerima: formBukti.elements.catatanSerahTerima.value
      });
      if (!res.ok) {
        if (btnSubmit) btnSubmit.disabled = false;
        toast(res.message || "Gagal mengirim bukti pengiriman.", "galat");
        return;
      }
      delete fotoTerpilih[id];
      toast("Bukti pengiriman dikirim. Menunggu verifikasi admin.", "sukses");
      filterTab = "menunggu";
      await muatTugas();
    }
  });

  muatTugas();
})();
