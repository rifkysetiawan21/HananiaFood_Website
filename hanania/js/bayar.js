tampilNavbar();

const user = wajibLogin("pelanggan");
const idPesanan = Number(new URLSearchParams(location.search).get("id"));
const pesanan = user ? cariPesanan(idPesanan) : null;
const kotak = document.getElementById("isi");

function instruksi(p) {
  if (p.metode === "QRIS") return "Pindai QRIS merchant Hanania Food dan bayar " + rp(p.total) + ".";
  return "Transfer " + rp(p.total) + " ke BCA 1234567890 a.n. Hanania Food.";
}

function tampil() {
  if (!pesanan || pesanan.pelanggan !== user.username) {
    kotak.innerHTML = `<div class="kosong">Pesanan tidak ditemukan. <a href="pesanan.html">Lihat pesanan saya</a></div>`; return;
  }
  if (pesanan.status !== "Menunggu Pembayaran") {
    kotak.innerHTML = `<div class="kosong">Pesanan ${pesanan.noInvoice} sudah berstatus <b>${pesanan.status}</b>. <a href="pesanan.html">Lihat pesanan saya</a></div>`; return;
  }
  const ditolak = pesanan.catatan ? `<p><span class="lencana r">Bukti sebelumnya ditolak: ${pesanan.catatan}. Unggah ulang.</span></p>` : "";
  kotak.innerHTML = `<div class="box">
    <div class="row sp"><b>${pesanan.noInvoice}</b><span class="lencana w">${pesanan.status}</span></div>
    <p>${instruksi(pesanan)}</p>${ditolak}
    <form class="f" id="form-bukti">
      <label>Bukti pembayaran (jpg, png, atau pdf)
        <input type="file" id="bukti" accept=".jpg,.jpeg,.png,.pdf" required></label>
      <button>Kirim bukti</button>
    </form></div>`;
  document.getElementById("form-bukti").addEventListener("submit", unggah);
}

function unggah(e) {
  e.preventDefault();
  const file = document.getElementById("bukti").files[0];
  if (!file) { toast("Pilih file bukti dulu"); return; }
  if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) { toast("Format file harus jpg, png, atau pdf"); return; }
  pesanan.bukti = file.name; pesanan.catatan = ""; pesanan.status = "Menunggu Verifikasi";
  simpan(); toast("Bukti terkirim, menunggu verifikasi admin");
  setTimeout(() => { location.href = "pesanan.html"; }, 900);
}
tampil();
