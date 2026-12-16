tampilNavbar();

const user = wajibLogin("pelanggan");
function instruksi(p) {
  if (p.metode === "QRIS") return "Pindai QRIS merchant Hanania Food dan bayar " + rp(p.total) + ".";
  return "Transfer " + rp(p.total) + " ke BCA 1234567890 a.n. Hanania Food.";
}
function isiKartu(p) {
  let html = "";
  if (p.status === "Menunggu Pembayaran") {
    html += `<p>${instruksi(p)}</p>`;
    if (p.catatan) html += `<p><span class="lencana r">Bukti ditolak: ${p.catatan}. Unggah ulang.</span></p>`;
    html += `<div class="row"><a class="btn kecil" href="bayar.html?id=${p.id}">Unggah bukti</a></div>`;
  }
  if (p.status === "Siap Diambil") html += `<p><span class="lencana">Siap diambil di ${KONTAK.alamat}</span></p>`;
  if (p.kurir) html += `<p>Kurir: ${p.kurir}, jadwal ${p.jadwal}.</p>`;
  html += `<div class="row"><button class="kecil out" onclick="bantuan(\x27${p.noInvoice}\x27)">Hubungi admin</button></div>`;
  return html;
}
function tampil() {
  if (!user) return;
  const milik = db.pesanan.filter(p => p.pelanggan === user.username).reverse();
  document.getElementById("daftar").innerHTML = daftarPesanan(milik, isiKartu, `Belum ada pesanan. <a href="index.html">Lihat menu</a>`);
}
function bantuan(invoice) {
  kirimEmail("Bantuan untuk pesanan " + invoice);
}
tampil();
