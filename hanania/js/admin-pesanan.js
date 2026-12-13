tampilNavbar();

wajibLogin("admin"); tampilStatistik();

// Daftar semua pesanan untuk dipantau. Perubahan status dilakukan di halaman tiap tahap.
const TAHAP_HALAMAN = {
  "Menunggu Verifikasi": ["admin-bayar.html", "Verifikasi bayar"],
  "Diterima": ["admin-produksi.html", "Atur produksi"],
  "Diproses": ["admin-produksi.html", "Atur produksi"],
  "Siap Dikirim": ["admin-kirim.html", "Atur pengiriman"],
  "Siap Diambil": ["admin-kirim.html", "Atur pengambilan"],
  "Dikirim": ["admin-kirim.html", "Pantau pengiriman"],
  "Terkirim": ["admin-kirim.html", "Verifikasi bukti antar"]
};
const elFilter = document.getElementById("filter"), elCari = document.getElementById("cari");
elFilter.innerHTML = `<option value="">Semua status</option>` + STATUS.map(s => `<option>${s}</option>`).join("");

function isiKartu(p) {
  const t = TAHAP_HALAMAN[p.status];
  return t ? `<div class="row"><a class="btn kecil out" href="${t[0]}">${t[1]}</a></div>` : "";
}
function tampil() {
  const kata = elCari.value.toLowerCase().trim(), status = elFilter.value;
  const daftar = db.pesanan.filter(p => (!status || p.status === status)
    && (!kata || p.noInvoice.toLowerCase().includes(kata) || p.namaPelanggan.toLowerCase().includes(kata))).reverse();
  document.getElementById("daftar").innerHTML = daftarPesanan(daftar, isiKartu, "Tidak ada pesanan yang cocok.");
}
elFilter.addEventListener("change", tampil);
elCari.addEventListener("input", tampil);
tampil();
