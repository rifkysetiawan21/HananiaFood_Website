(function () {
  tampilNavbar();
  if (!wajibLogin("admin")) return;

  const statEl = document.getElementById("stat-pelanggan");
  const cariEl = document.getElementById("cari-pelanggan");
  const chipEl = document.getElementById("chip-status");
  const daftarEl = document.getElementById("daftar-pelanggan");

  const dlgReset = document.getElementById("dlg-reset");
  const formReset = document.getElementById("form-reset");
  const targetEl = document.getElementById("rs-target");
  const rsBaru = document.getElementById("rs-baru");
  const rsBaru2 = document.getElementById("rs-baru2");
  const rsTutup = document.getElementById("rs-tutup");
  const rsBatal = document.getElementById("rs-batal");

  rsTutup.innerHTML = ikon("tutup", 18);
  dlgReset.querySelectorAll("[data-toggle-sandi]").forEach(btn => {
    btn.innerHTML = ikon("mata", 18);
  });
  pasangToggleSandi(dlgReset);

  let daftarSemua = [];
  let kataKunci = "";
  let filterStatus = "semua";
  let targetUsername = "";

  function buatWaTautan(telp, nama) {
    const digit = String(telp || "").replace(/\D/g, "");
    if (!digit) return "";
    const internasional = digit.startsWith("0") ? "62" + digit.slice(1) : digit;
    const pesan = `Halo ${nama}, kami dari admin Hanania Food ingin mengonfirmasi akun pelanggan Anda.`;
    return `https://wa.me/${internasional}?text=${encodeURIComponent(pesan)}`;
  }

  function perbaruiStat(semua) {
    const menunggu = semua.filter(u => u.aktif === false).length;
    const aktif = semua.length - menunggu;
    if (!statEl.dataset.siap) {
      statEl.dataset.siap = "1";
      statEl.innerHTML =
        kpi("pelanggan", "Total pelanggan", '<span id="kpi-total">0</span>', "hijau") +
        kpi("waktu", "Menunggu / Nonaktif", '<span id="kpi-tunggu">0</span>', "jingga") +
        kpi("selesai", "Akun aktif", '<span id="kpi-aktif">0</span>', "kuning");
    }
    const fmtInt = n => String(Math.round(n));
    animasiAngka(document.getElementById("kpi-total"), semua.length, { format: fmtInt, durasi: 280 });
    animasiAngka(document.getElementById("kpi-tunggu"), menunggu, { format: fmtInt, durasi: 280 });
    animasiAngka(document.getElementById("kpi-aktif"), aktif, { format: fmtInt, durasi: 280 });
  }

  function renderChip(semua) {
    const jmlAktif = semua.filter(u => u.aktif !== false).length;
    const jmlNonaktif = semua.length - jmlAktif;
    const opsi = [
      ["semua", "Semua", semua.length],
      ["aktif", "Aktif", jmlAktif],
      ["nonaktif", "Menunggu / Nonaktif", jmlNonaktif]
    ];
    chipEl.innerHTML = opsi.map(([kode, label, jml]) =>
      `<button type="button" class="chip" data-status="${kode}" aria-pressed="${filterStatus === kode}">${label} <span>(${jml})</span></button>`
    ).join("");
  }

  function daftarTersaring() {
    const q = kataKunci.toLowerCase().trim();
    return daftarSemua.filter(u => {
      const aktif = u.aktif !== false;
      if (filterStatus === "aktif" && !aktif) return false;
      if (filterStatus === "nonaktif" && aktif) return false;
      if (!q) return true;
      return [u.nama, u.username, u.noTelp, u.alamat].some(v => String(v || "").toLowerCase().includes(q));
    });
  }

  function renderDaftar() {
    renderChip(daftarSemua);
    perbaruiStat(daftarSemua);

    const hasil = daftarTersaring();
    if (daftarSemua.length === 0) {
      daftarEl.innerHTML = '<div class="kosong">Belum ada pelanggan terdaftar.</div>';
      return;
    }
    if (hasil.length === 0) {
      daftarEl.innerHTML = '<div class="kosong">Tidak ada pelanggan yang cocok dengan pencarian atau filter.</div>';
      return;
    }

    daftarEl.innerHTML = hasil.map(u => {
      const aktif = u.aktif !== false;
      const waHref = buatWaTautan(u.noTelp, u.nama);
      const telpHtml = u.noTelp
        ? (waHref
          ? `<a href="${escHtml(waHref)}" target="_blank" rel="noopener">${escHtml(u.noTelp)}</a>`
          : escHtml(u.noTelp))
        : '<span class="redup">Belum diisi</span>';
      const alamatHtml = u.alamat ? escHtml(u.alamat) : '<span class="redup">Belum diisi</span>';

      return `<article class="pelanggan-kartu ${aktif ? "" : "nonaktif"}" data-username="${escHtml(u.username)}">
        <div class="pelanggan-identitas">
          <span class="avatar avatar-pelanggan ${warnaAvatar(u.username)}" aria-hidden="true">${escHtml(inisial(u.nama))}</span>
          <div class="pelanggan-nama-blok">
            <div class="pelanggan-baris-nama">
              <b>${escHtml(u.nama)}</b>
              <span class="pelanggan-user">@${escHtml(u.username)}</span>
            </div>
            <span class="lencana ${aktif ? "st-siap" : "st-tunggu"}">${aktif ? "Aktif" : "Menunggu / Nonaktif"}</span>
          </div>
        </div>

        <div class="pelanggan-meta">
          <div class="pelanggan-info">
            <span class="pelanggan-ik" aria-hidden="true">${ikon("telepon", 15)}</span>
            <div>
              <small>WhatsApp / Telepon</small>
              <span>${telpHtml}</span>
            </div>
          </div>
          <div class="pelanggan-info">
            <span class="pelanggan-ik" aria-hidden="true">${ikon("lokasi", 15)}</span>
            <div>
              <small>Alamat pengiriman</small>
              <span>${alamatHtml}</span>
            </div>
          </div>
        </div>

        <div class="pelanggan-aksi">
          <label class="saklar" title="${aktif ? "Nonaktifkan akun" : "Aktifkan akun"}">
            <input type="checkbox" role="switch" data-saklar="${escHtml(u.username)}" ${aktif ? "checked" : ""} aria-label="Akun ${escHtml(u.nama)} aktif">
            <span class="trek" aria-hidden="true"></span>
            <span class="${aktif ? "" : "mati"}">${aktif ? "Aktif" : "Nonaktif"}</span>
          </label>
          <button type="button" class="out btn-kecil" data-reset="${escHtml(u.username)}">${ikon("kunci", 16)}<span>Reset sandi</span></button>
        </div>
      </article>`;
    }).join("");
  }

  async function muatPelanggan() {
    const res = await API.pelanggan.list();
    if (!res.ok) {
      toast(res.message || "Gagal memuat data pelanggan.", "galat");
      return;
    }
    daftarSemua = Array.isArray(res.data) ? res.data : [];
    renderDaftar();
  }

  async function ubahStatus(username, aktifBaru, inputEl) {
    const res = await API.pelanggan.setAktif(username, aktifBaru);
    if (!res.ok) {
      if (inputEl) inputEl.checked = !aktifBaru;
      toast(res.message || "Gagal memperbarui status akun.", "galat");
      return;
    }
    const item = daftarSemua.find(x => x.username === username);
    if (item) item.aktif = aktifBaru;
    toast(aktifBaru ? "Akun pelanggan diaktifkan." : "Akun pelanggan dinonaktifkan.", aktifBaru ? "sukses" : "peringatan");
    renderDaftar();
  }

  function bukaDialogReset(username) {
    const u = daftarSemua.find(x => x.username === username);
    if (!u) return;
    targetUsername = u.username;
    targetEl.innerHTML = `<span class="avatar ${warnaAvatar(u.username)}" aria-hidden="true">${escHtml(inisial(u.nama))}</span>
      <div><b>${escHtml(u.nama)}</b><small>@${escHtml(u.username)} · ${escHtml(u.noTelp || "Tanpa nomor telepon")}</small></div>`;
    formReset.reset();
    [rsBaru, rsBaru2].forEach(inp => { inp.type = "password"; });
    dlgReset.querySelectorAll("[data-toggle-sandi]").forEach(btn => {
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", "Lihat kata sandi");
      btn.innerHTML = ikon("mata", 18);
    });
    if (typeof dlgReset.showModal === "function") dlgReset.showModal();
    else dlgReset.setAttribute("open", "");
    rsBaru.focus();
  }

  function tutupDialogReset() {
    targetUsername = "";
    if (typeof dlgReset.close === "function") dlgReset.close();
    else dlgReset.removeAttribute("open");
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

  daftarEl.addEventListener("change", e => {
    const sw = e.target.closest("[data-saklar]");
    if (!sw) return;
    ubahStatus(sw.dataset.saklar, sw.checked, sw);
  });

  daftarEl.addEventListener("click", e => {
    const btn = e.target.closest("[data-reset]");
    if (!btn) return;
    bukaDialogReset(btn.dataset.reset);
  });

  rsTutup.addEventListener("click", tutupDialogReset);
  rsBatal.addEventListener("click", tutupDialogReset);
  dlgReset.addEventListener("click", e => {
    if (e.target === dlgReset) tutupDialogReset();
  });

  formReset.addEventListener("submit", async e => {
    e.preventDefault();
    if (!targetUsername) return;
    const baru = rsBaru.value;
    const ulang = rsBaru2.value;
    if (baru.length < 3) {
      toast("Kata sandi baru minimal 3 karakter.", "peringatan");
      rsBaru.focus();
      return;
    }
    if (baru !== ulang) {
      toast("Ulangi kata sandi baru tidak sama.", "galat");
      rsBaru2.focus();
      return;
    }
    const res = await API.pelanggan.resetPassword(targetUsername, baru);
    if (!res.ok) {
      toast(res.message || "Gagal mereset kata sandi.", "galat");
      return;
    }
    tutupDialogReset();
    toast("Kata sandi pelanggan berhasil direset.", "sukses");
  });

  muatPelanggan();
})();
