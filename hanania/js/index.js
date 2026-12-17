tampilNavbar();
pasangReveal();

let katAktif = "";

// ---------- Hero Carousel & Parallax ----------
(function siapkanHero() {
  const hero = document.querySelector(".hero");
  const carousel = document.querySelector(".hero-carousel");
  const slides = [...document.querySelectorAll(".hero-slide")];
  const dots = [...document.querySelectorAll(".hero-dot")];
  const caption = document.getElementById("hero-caption");
  const fotoUtama = document.getElementById("foto-hero");

  if (fotoUtama) {
    const cekKosong = () => hero && hero.classList.add("tanpa-foto");
    if (fotoUtama.complete && fotoUtama.naturalWidth === 0) cekKosong();
    else fotoUtama.addEventListener("error", cekKosong, { once: true });
  }

  let idx = 0;
  let timer = null;

  function aturSlide(baru) {
    if (slides.length === 0) return;
    idx = (baru + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("aktif", i === idx));
    dots.forEach((d, i) => {
      const on = i === idx;
      d.classList.toggle("aktif", on);
      d.setAttribute("aria-selected", String(on));
    });
    if (caption) caption.textContent = slides[idx].dataset.caption || "";
  }

  function mulaiPutar() {
    if (gerakDikurangi() || slides.length < 2) return;
    clearInterval(timer);
    timer = setInterval(() => {
      if (!document.hidden) aturSlide(idx + 1);
    }, 5200);
  }

  dots.forEach(d => d.addEventListener("click", () => {
    aturSlide(Number(d.dataset.slide));
    mulaiPutar();
  }));

  if (hero) {
    hero.addEventListener("mouseenter", () => clearInterval(timer));
    hero.addEventListener("mouseleave", mulaiPutar);
  }
  mulaiPutar();

  // Parallax ringan saat hero discroll
  if (hero && carousel && !gerakDikurangi()) {
    let antreRaf = false;
    window.addEventListener("scroll", () => {
      if (antreRaf) return;
      antreRaf = true;
      requestAnimationFrame(() => {
        antreRaf = false;
        const rect = hero.getBoundingClientRect();
        if (rect.bottom <= 0) return;
        const geser = Math.min(72, Math.max(0, -rect.top * 0.24));
        carousel.style.transform = `translate3d(0, ${geser}px, 0)`;
      });
    }, { passive: true });
  }
})();

// ---------- Katalog Menu via API ----------
function metaMenu(m) {
  if (m.kategori === "Paket") {
    const porsi = m.minimalPorsi || 1;
    return `<div class="kartu-meta-bar">
      <span class="kartu-meta paket">Min. ${porsi} porsi</span>
      ${m.diskon ? `<span class="kartu-meta hemat">Hemat ${m.diskon}%</span>` : ""}
    </div>`;
  }
  const satuan = m.satuan || "porsi";
  const stok = typeof m.stok === "number" ? m.stok : 0;
  if (stok <= 0) {
    return `<div class="kartu-meta-bar"><span class="kartu-meta habis">Stok habis</span></div>`;
  }
  if (stok <= 10) {
    return `<div class="kartu-meta-bar"><span class="kartu-meta terbatas">Stok terbatas · ${stok} ${escHtml(satuan)}</span></div>`;
  }
  return `<div class="kartu-meta-bar"><span class="kartu-meta">Stok ${stok} ${escHtml(satuan)}</span></div>`;
}

async function tampil() {
  const q = document.getElementById("cari").value;
  const res = await API.menu.list({ tersedia: true, q, kategori: katAktif });
  const daftar = res.ok && Array.isArray(res.data) ? res.data : [];
  const wadah = document.getElementById("daftar");

  if (daftar.length === 0) {
    wadah.innerHTML = `<div class="kosong">Menu tidak ditemukan.</div>`;
    return;
  }

  wadah.innerHTML = `<div class="grid-menu">` + daftar.map(m => {
    const hrg = m.hargaTampil !== undefined ? m.hargaTampil : hargaMenu(m);
    const katKelas = escHtml(m.kategori.split(" ").pop());
    const habis = m.kategori !== "Paket" && typeof m.stok === "number" && m.stok <= 0;
    return `<div class="kartu-menu">
      <div class="foto ${katKelas}">
        <span class="kartu-kat">${escHtml(m.kategori)}</span>
        <img src="${fotoMenu(m)}" alt="${escHtml(m.nama)}" width="800" height="600" loading="lazy" data-kat="${escHtml(m.kategori)}">
      </div>
      <div class="isi">
        <h3>${escHtml(m.nama)}</h3>
        <p class="kartu-desk">${escHtml(m.deskripsi)}</p>
        ${metaMenu(m)}
        <div class="bawah">
          <span class="hrg">${rp(hrg)}</span>
          <button type="button" class="kecil btn-tambah" data-id="${m.id}"${habis ? " disabled" : ""}>${habis ? "Stok habis" : "+ Keranjang"}</button>
        </div>
      </div>
    </div>`;
  }).join("") + `</div>`;

  pasangFotoCadangan(wadah);
}

async function perbaruiHargaMulai() {
  const res = await API.menu.list({ tersedia: true, kategori: "Nasi Box" });
  const list = res.ok && Array.isArray(res.data) ? res.data : [];
  const el = document.getElementById("harga-mulai");
  if (el && list.length) {
    const min = Math.min(...list.map(m => m.hargaTampil !== undefined ? m.hargaTampil : hargaMenu(m)));
    el.textContent = rp(min);
  }
}

async function tambah(id, tombol) {
  const u = userAktif();
  if (!u || u.role !== "pelanggan") {
    toast("Masuk sebagai pelanggan dulu untuk memesan.", "peringatan");
    setTimeout(() => { location.href = "login.html"; }, 1400);
    return;
  }
  const m = cariMenu(id);
  if (!m || !menuTersedia(m)) {
    toast("Menu sedang tidak tersedia.", "peringatan");
    return;
  }

  const cartRes = await API.keranjang.get();
  const items = (cartRes.ok && cartRes.data && cartRes.data.items) || [];
  const existing = items.find(i => i.menuId === id);
  const qtyLama = existing ? existing.jumlah : 0;

  let qtyBaru = qtyLama + 1;
  if (m.kategori === "Paket" && qtyLama === 0 && (m.minimalPorsi || 1) > 1) {
    qtyBaru = m.minimalPorsi;
  }
  if (m.kategori !== "Paket" && typeof m.stok === "number" && qtyBaru > m.stok) {
    toast(`Stok ${m.nama} tersisa ${m.stok} ${m.satuan || "porsi"}.`, "peringatan");
    return;
  }

  const res = await API.keranjang.setItem(id, qtyBaru);
  if (!res.ok) {
    toast(res.message || "Gagal menambah ke keranjang.", "galat");
    return;
  }

  const kartu = tombol && tombol.closest(".kartu-menu");
  const imgEl = kartu ? kartu.querySelector(".foto img") || kartu.querySelector(".foto") : null;
  terbangKeKeranjang(imgEl, () => {
    perbaruiBadge();
    pantulBadge();
  });

  if (m.kategori === "Paket" && qtyLama === 0 && qtyBaru > 1) {
    toast(`${m.nama} (${qtyBaru} porsi minimal) masuk keranjang.`, "sukses");
  } else {
    toast(`${m.nama} masuk keranjang.`, "sukses");
  }
}

document.getElementById("daftar").addEventListener("click", e => {
  const b = e.target.closest(".btn-tambah");
  if (b && !b.disabled) tambah(Number(b.dataset.id), b);
});

document.getElementById("kat-chip").addEventListener("click", e => {
  const b = e.target.closest(".kat-chip");
  if (!b) return;
  katAktif = b.dataset.kat;
  document.querySelectorAll(".kat-chip").forEach(c => c.setAttribute("aria-pressed", String(c === b)));
  tampil();
});

document.getElementById("cari").addEventListener("input", tampil);

tampil();
perbaruiHargaMulai();
