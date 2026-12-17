(function () {
  tampilNavbar();
  const user = wajibLogin("pelanggan");
  if (!user) return;

  const idPesanan = Number(new URLSearchParams(location.search).get("id"));
  const kotak = document.getElementById("isi");

  const REK_BCA = "1234567890";
  const REK_NAMA = "Hanania Food";

  let dataUrlDipilih = "";
  let namaFileDipilih = "";

  function metodeNormal(m) {
    return m === "QRIS" ? "QRIS" : "Transfer BCA";
  }

  // Menghasilkan SVG pola QR lokal deterministik tanpa memanggil CDN eksternal.
  function buatSvgQris(kodeSeed) {
    const size = 21;
    let seed = 2166136261;
    const teks = String(kodeSeed || "HANANIA");
    for (let i = 0; i < teks.length; i++) {
      seed ^= teks.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    function dalamFinder(r, c, fr, fc) {
      const dr = r - fr, dc = c - fc;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    }

    const kotakRects = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let on = dalamFinder(r, c, 0, 0);
        if (on === null) on = dalamFinder(r, c, 0, size - 7);
        if (on === null) on = dalamFinder(r, c, size - 7, 0);
        if (on === null) {
          if ((r === 7 && c < 8) || (c === 7 && r < 8) || (r === 7 && c >= size - 8) || (c === size - 8 && r < 8) || (r === size - 8 && c < 8) || (c === 7 && r >= size - 8)) {
            on = false;
          } else if (r === 6 || c === 6) {
            on = (r + c) % 2 === 0;
          } else {
            seed = Math.imul(seed ^ (r * 31 + c), 1664525) + 1013904223;
            on = ((seed >>> 24) & 3) !== 0;
          }
        }
        if (on) {
          kotakRects.push(`<rect x="${c}" y="${r}" width="1" height="1" rx="0.16"/>`);
        }
      }
    }

    return `<svg viewBox="-1.5 -1.5 ${size + 3} ${size + 3}" class="qris-svg" role="img" aria-label="Kode QRIS Hanania Food untuk ${escHtml(kodeSeed)}">
      <rect x="-1.5" y="-1.5" width="${size + 3}" height="${size + 3}" rx="1.2" fill="#ffffff"/>
      <g fill="#233818">${kotakRects.join("")}</g>
    </svg>`;
  }

  // Kompres foto bukti ke DataURL JPEG ringan agar aman tersimpan di localStorage mode mock.
  function kompresGambarKeDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Berkas bukan gambar yang valid."));
        img.onload = () => {
          const maxSisi = 1080;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxSisi || h > maxSisi) {
            const skala = Math.min(maxSisi / w, maxSisi / h);
            w = Math.round(w * skala);
            h = Math.round(h * skala);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function buatRingkasanKanan(p) {
    const detail = Array.isArray(p.detail) ? p.detail : [];
    let totalPorsi = 0;
    const itemHtml = detail.map(d => {
      const qty = Number(d.jumlah) || 0;
      totalPorsi += qty;
      const m = cariMenuItemPesanan(d);
      const satuan = d.satuan || (m ? (m.kategori === "Paket" ? "porsi" : (m.satuan || satuanBawaan(m.kategori))) : "porsi");
      const inisialItem = escHtml(String(d.nama || "?").trim().charAt(0).toUpperCase());
      const sub = (Number(d.harga) || 0) * qty;
      return `<div class="co-item">
        <div class="co-thumb">${m ? `<img src="${fotoMenu(m)}" alt="" width="52" height="52" onerror="this.remove()">` : `<span class="stand">${inisialItem}</span>`}</div>
        <div class="co-info">
          <b>${escHtml(d.nama)}</b>
          <div class="co-item-meta">
            <span class="aturan-pil">${qty} ${escHtml(satuan)}</span>
            <span class="co-harga-unit">${rp(d.harga)} / ${escHtml(satuan)}</span>
          </div>
        </div>
        <div class="co-sub">
          <small>Subtotal</small>
          <b>${rp(sub)}</b>
        </div>
      </div>`;
    }).join("");

    const tahap = TAHAP_WARNA[p.status] || "tunggu";
    const tglAcara = p.tglButuh ? `${fmtTanggal(p.tglButuh)}${p.jamButuh ? `, pukul ${p.jamButuh} WIB` : ""}` : "-";

    return `<aside class="box ringkas-box bayar-ringkas" id="checkout">
      <div class="co-ringkas-kepala">
        <div>
          <span class="kp-invoice">${escHtml(p.noInvoice)}</span>
          <h2 class="ringkas-judul">Rincian tagihan</h2>
        </div>
        <span class="lencana st-${tahap}">${escHtml(p.status)}</span>
      </div>
      <div class="bayar-jadwal-info">
        <small>${p.serah === "Ambil" ? "Ambil sendiri di dapur" : "Diantar kurir"}</small>
        <b>${escHtml(tglAcara)}</b>
      </div>
      <div class="co-daftar">${itemHtml}</div>
      <div class="co-total-box">
        <div>
          <small>Total yang harus dibayar</small>
          <span class="co-total-porsi">${detail.length} menu, ${totalPorsi} porsi</span>
        </div>
        <b class="hrg" id="bayar-total">${rp(p.total)}</b>
      </div>
      <button type="button" class="out btn-kecil salin-btn-full" id="btn-salin-nominal">${ikon("salin", 16)}<span>Salin Nominal (${escHtml(rp(p.total))})</span></button>
    </aside>`;
  }

  function htmlInstruksiMetode(p) {
    const metode = metodeNormal(p.metode);
    const switcher = `<div class="bayar-metode-tab" role="tablist" aria-label="Pilih metode pembayaran">
      <button type="button" class="tab-btn" data-pilih-metode="Transfer BCA" aria-selected="${metode === "Transfer BCA"}">${ikon("bayar", 16)}<span>Transfer BCA</span></button>
      <button type="button" class="tab-btn" data-pilih-metode="QRIS" aria-selected="${metode === "QRIS"}">${ikon("qris", 16)}<span>QRIS</span></button>
    </div>`;

    if (metode === "QRIS") {
      return `${switcher}
      <div class="qris-kartu">
        <div class="qris-svg-box">${buatSvgQris(p.noInvoice + "-" + p.total)}</div>
        <div class="qris-info">
          <span class="lencana st-siap">QRIS Merchant Resmi</span>
          <h3>Hanania Food Surabaya</h3>
          <p>Pindai kode QR menggunakan aplikasi m-banking atau e-wallet (GoPay, OVO, DANA, ShopeePay), lalu pastikan nominal transfer sesuai <b>${rp(p.total)}</b>.</p>
          <div class="qris-aksi">
            <button type="button" class="out btn-kecil salin-btn" id="btn-salin-nominal-2">${ikon("salin", 15)}<span>Salin Nominal</span></button>
          </div>
        </div>
      </div>`;
    }

    return `${switcher}
    <div class="rekening-kartu">
      <div class="rekening-baris">
        <div>
          <small>Bank Tujuan</small>
          <b>Bank Central Asia (BCA)</b>
        </div>
        <span class="lencana st-siap">Transfer Bank</span>
      </div>
      <div class="rekening-nomor-blok">
        <div>
          <small>Nomor Rekening</small>
          <b class="rekening-angka">1234 5678 90</b>
          <span>a.n. ${escHtml(REK_NAMA)}</span>
        </div>
        <button type="button" class="out btn-kecil salin-btn" id="btn-salin-rek">${ikon("salin", 15)}<span>Salin No. Rekening</span></button>
      </div>
      <p class="rekening-petunjuk">Transfer tepat sesuai nominal <b>${rp(p.total)}</b> agar proses verifikasi admin berjalan cepat.</p>
    </div>`;
  }

  function render() {
    const p = cariPesanan(idPesanan);
    if (!p || p.pelanggan !== user.username) {
      kotak.innerHTML = `<div class="kosong kosong-pesanan">
        <img src="img/brand/stiker-nasi-box.png" alt="Ilustrasi nasi box Hanania Food" width="110" height="110">
        <h2>Pesanan tidak ditemukan</h2>
        <p>Pastikan tautan pembayaran sesuai dengan pesanan pada akunmu.</p>
        <a class="btn" href="pesanan.html">Lihat pesanan saya</a>
      </div>`;
      return;
    }

    const metode = metodeNormal(p.metode);
    const alasanTolak = p.alasanTolakBayar || p.catatan;
    const pesanWa = `Halo admin Hanania Food, saya ${user.nama} ingin konfirmasi pembayaran pesanan ${p.noInvoice} (${rp(p.total)}).`;

    let panelKiri = "";

    if (p.status === "Menunggu Pembayaran") {
      const bannerTolak = alasanTolak
        ? `<div class="bayar-tolak-banner" role="alert">
            ${ikon("batal", 20)}
            <div>
              <b>Bukti pembayaran sebelumnya ditolak admin</b>
              <p>Alasan: ${escHtml(alasanTolak)}. Silakan periksa kembali nominal/foto bukti lalu unggah ulang.</p>
            </div>
          </div>`
        : "";

      panelKiri = `<div class="box bayar-card">
        ${bannerTolak}
        <div class="bayar-blok">
          <h2>1. Pilih metode &amp; selesaikan tagihan</h2>
          ${htmlInstruksiMetode(p)}
        </div>

        <form class="bayar-blok" id="form-bukti" novalidate>
          <h2>2. Unggah bukti pembayaran</h2>
          <div class="dropzone" id="dropzone">
            <input type="file" id="bukti" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden>
            <div class="dropzone-kosong" id="dz-kosong">
              <span class="dropzone-ik">${ikon("unggah", 26)}</span>
              <b>Pilih atau seret foto bukti bayar ke sini</b>
              <small>Format JPG, PNG, atau WebP (maksimal 5 MB)</small>
              <button type="button" class="out btn-kecil" id="btn-pilih-foto">Pilih foto bukti</button>
            </div>
            <div class="dropzone-pratinjau" id="dz-pratinjau" hidden>
              <img id="preview-foto" alt="Pratinjau bukti pembayaran">
              <div class="dropzone-meta">
                <div>
                  <b id="preview-nama"></b>
                  <small>Foto siap dikirim untuk dicek admin</small>
                </div>
                <div class="row">
                  <button type="button" class="out btn-kecil" id="btn-zoom-preview">${ikon("zoom", 15)}<span>Perbesar</span></button>
                  <button type="button" class="out btn-kecil" id="btn-ganti-foto">Ganti foto</button>
                </div>
              </div>
            </div>
          </div>

          <div class="co-field-grid">
            <label>Nama pengirim / pemilik rekening (opsional)
              <input id="nama-pengirim" value="${escHtml(p.namaPengirim || user.nama)}" placeholder="Contoh: Budi Santoso">
            </label>
            <label>Catatan pembayaran (opsional)
              <input id="catatan-bayar" value="${escHtml(p.catatanBayar || "")}" placeholder="Contoh: Transfer dari BCA mobile">
            </label>
          </div>

          <div class="row">
            <button type="submit" id="btn-kirim-bukti">${ikon("unggah", 17)}<span>Kirim Bukti Pembayaran</span></button>
            <a class="btn out" href="${escHtml(linkWhatsApp(pesanWa))}" target="_blank" rel="noopener">${ikon("pesan", 17)}<span>Butuh bantuan?</span></a>
          </div>
        </form>
      </div>`;
    } else if (p.status === "Menunggu Verifikasi") {
      panelKiri = `<div class="box bayar-card bayar-status-card">
        <div class="bayar-status-kepala">
          <span class="bayar-status-ik tunggu">${ikon("waktu", 24)}</span>
          <div>
            <span class="lencana st-tunggu">Menunggu Verifikasi Admin</span>
            <h2>Bukti pembayaran sudah terkirim</h2>
          </div>
        </div>
        <p class="sub">Admin sedang memeriksa kesesuaian bukti pembayaranmu. Kamu akan menerima notifikasi begitu pembayaran diverifikasi.</p>
        <div class="verif-meta-grid">
          <div class="verif-meta-item"><small>Metode bayar</small><b>${escHtml(metode)}</b></div>
          <div class="verif-meta-item"><small>Nama berkas</small><b>${escHtml(p.bukti || "-")}</b></div>
          <div class="verif-meta-item"><small>Pengirim</small><b>${escHtml(p.namaPengirim || p.namaPelanggan)}</b></div>
          <div class="verif-meta-item"><small>Waktu unggah</small><b>${escHtml(waktuRelatif(p.tglUnggahBukti) || "Baru saja")}</b></div>
        </div>
        ${p.buktiData ? `<button type="button" class="bayar-preview-btn" id="btn-lihat-bukti-terkirim">
          <img src="${p.buktiData}" alt="Bukti pembayaran ${escHtml(p.noInvoice)}">
          <span>${ikon("zoom", 16)} Klik untuk perbesar bukti</span>
        </button>` : ""}
        <div class="row">
          <a class="btn" href="pesanan.html">Lihat status pesanan</a>
          <a class="btn out" href="${escHtml(linkWhatsApp(pesanWa))}" target="_blank" rel="noopener">${ikon("pesan", 17)}<span>Hubungi Admin</span></a>
        </div>
      </div>`;
    } else if (p.status === "Dibatalkan") {
      panelKiri = `<div class="box bayar-card bayar-status-card">
        <div class="bayar-status-kepala">
          <span class="bayar-status-ik batal">${ikon("batal", 24)}</span>
          <div>
            <span class="lencana st-batal">Dibatalkan</span>
            <h2>Pesanan ${escHtml(p.noInvoice)} dibatalkan</h2>
          </div>
        </div>
        <p class="sub">${p.catatanBatal ? "Alasan: " + escHtml(p.catatanBatal) : "Pesanan ini tidak lagi memerlukan pembayaran."}</p>
        <div class="row">
          <a class="btn" href="index.html">Pesan menu lain</a>
          <a class="btn out" href="pesanan.html">Daftar pesanan</a>
        </div>
      </div>`;
    } else {
      panelKiri = `<div class="box bayar-card bayar-status-card">
        <div class="bayar-status-kepala">
          <span class="bayar-status-ik lunas">${ikon("selesai", 24)}</span>
          <div>
            <span class="lencana st-siap">Pembayaran Terverifikasi</span>
            <h2>Tagihan ${escHtml(p.noInvoice)} sudah lunas</h2>
          </div>
        </div>
        <p class="sub">Pembayaran via ${escHtml(metode)} telah diverifikasi admin. Status pesanan saat ini: <b>${escHtml(p.status)}</b>.</p>
        <div class="row">
          <button type="button" id="btn-lihat-invoice">${ikon("dokumen", 17)}<span>Lihat / Cetak Invoice</span></button>
          <a class="btn out" href="pesanan.html">Pantau pesanan saya</a>
        </div>
      </div>`;
    }

    kotak.innerHTML = `<div class="dua bayar-grid">${panelKiri}${buatRingkasanKanan(p)}</div>`;

    const elTotal = document.getElementById("bayar-total");
    if (elTotal) animasiAngka(elTotal, p.total, { durasi: 280 });

    const btnSalinNominal = document.getElementById("btn-salin-nominal");
    if (btnSalinNominal) btnSalinNominal.addEventListener("click", () => salinTeks(String(Math.round(p.total)), "Nominal pembayaran"));
    const btnSalinNominal2 = document.getElementById("btn-salin-nominal-2");
    if (btnSalinNominal2) btnSalinNominal2.addEventListener("click", () => salinTeks(String(Math.round(p.total)), "Nominal pembayaran"));
    const btnSalinRek = document.getElementById("btn-salin-rek");
    if (btnSalinRek) btnSalinRek.addEventListener("click", () => salinTeks(REK_BCA, "Nomor rekening BCA"));

    kotak.querySelectorAll("[data-pilih-metode]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const pilihan = btn.dataset.pilihMetode;
        if (metodeNormal(p.metode) === pilihan) return;
        const res = await API.pembayaran.ubahMetode(p.id, pilihan);
        if (!res.ok) {
          toast(res.message || "Gagal mengubah metode pembayaran.", "galat");
          return;
        }
        toast("Metode pembayaran diubah ke " + pilihan + ".", "info");
        render();
      });
    });

    const btnBuktiTerkirim = document.getElementById("btn-lihat-bukti-terkirim");
    if (btnBuktiTerkirim) btnBuktiTerkirim.addEventListener("click", () => bukaLightboxBukti(p));
    const btnInvoice = document.getElementById("btn-lihat-invoice");
    if (btnInvoice) btnInvoice.addEventListener("click", () => bukaModalInvoice(p));

    if (p.status === "Menunggu Pembayaran") {
      pasangFormUnggah(p);
    }
  }

  function pasangFormUnggah(p) {
    const form = document.getElementById("form-bukti");
    const dropzone = document.getElementById("dropzone");
    const inputFile = document.getElementById("bukti");
    const dzKosong = document.getElementById("dz-kosong");
    const dzPratinjau = document.getElementById("dz-pratinjau");
    const previewImg = document.getElementById("preview-foto");
    const previewNama = document.getElementById("preview-nama");
    const btnPilih = document.getElementById("btn-pilih-foto");
    const btnGanti = document.getElementById("btn-ganti-foto");
    const btnZoomPreview = document.getElementById("btn-zoom-preview");
    const btnKirim = document.getElementById("btn-kirim-bukti");

    dataUrlDipilih = "";
    namaFileDipilih = "";

    async function tanganiFile(file) {
      if (!file) return;
      const tipeOk = ["image/jpeg", "image/png", "image/webp"].includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!tipeOk) {
        toast("Format bukti harus JPG, PNG, atau WebP.", "peringatan");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast("Ukuran gambar maksimal 5 MB.", "peringatan");
        return;
      }
      try {
        const hasilDataUrl = await kompresGambarKeDataUrl(file);
        dataUrlDipilih = hasilDataUrl;
        namaFileDipilih = file.name;
        previewImg.src = hasilDataUrl;
        previewNama.textContent = file.name;
        dzKosong.hidden = true;
        dzPratinjau.hidden = false;
      } catch (err) {
        toast("Gagal membaca foto bukti. Coba gambar lain.", "galat");
      }
    }

    btnPilih.addEventListener("click", () => inputFile.click());
    btnGanti.addEventListener("click", () => inputFile.click());
    inputFile.addEventListener("change", () => {
      if (inputFile.files && inputFile.files[0]) tanganiFile(inputFile.files[0]);
    });

    dropzone.addEventListener("dragover", e => {
      e.preventDefault();
      dropzone.classList.add("dropzone-aktif");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dropzone-aktif"));
    dropzone.addEventListener("drop", e => {
      e.preventDefault();
      dropzone.classList.remove("dropzone-aktif");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        tanganiFile(e.dataTransfer.files[0]);
      }
    });

    btnZoomPreview.addEventListener("click", () => {
      bukaLightboxBukti({
        noInvoice: p.noInvoice,
        metode: metodeNormal(p.metode),
        total: p.total,
        namaPelanggan: p.namaPelanggan,
        namaPengirim: bersihkan(document.getElementById("nama-pengirim").value) || p.namaPelanggan,
        bukti: namaFileDipilih,
        buktiData: dataUrlDipilih
      });
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!namaFileDipilih || !dataUrlDipilih) {
        toast("Pilih foto bukti pembayaran terlebih dulu.", "peringatan");
        return;
      }
      btnKirim.disabled = true;
      const res = await API.pembayaran.unggahBukti(p.id, {
        namaFile: namaFileDipilih,
        dataUrl: dataUrlDipilih,
        namaPengirim: bersihkan(document.getElementById("nama-pengirim").value),
        catatanPengirim: bersihkan(document.getElementById("catatan-bayar").value),
        metode: metodeNormal(p.metode)
      });
      if (!res.ok) {
        btnKirim.disabled = false;
        toast(res.message || "Gagal mengirim bukti pembayaran.", "galat");
        return;
      }
      toast("Bukti terkirim. Admin akan segera memverifikasi pembayaranmu.", "sukses");
      render();
    });
  }

  render();
})();
