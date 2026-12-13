tampilNavbar();

wajibLogin("admin");
const HARI = 24 * 60 * 60 * 1000;

function mingguan() {
  let baris = "";
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * HARI), kunci = tglLokal(d);
    const hariIni = db.pesanan.filter(p => p.status === "Selesai" && tglLokal(new Date(p.tanggal)) === kunci);
    baris += `<tr><td>${fmtTanggal(kunci)}</td><td>${hariIni.length}</td><td>${rp(hariIni.reduce((t, p) => t + p.total, 0))}</td></tr>`;
  }
  document.getElementById("mingguan").innerHTML = baris;
}
function bulanan() {
  const mulai = new Date(Date.now() - 30 * HARI);
  const data = db.pesanan.filter(p => new Date(p.tanggal) >= mulai).reverse();
  document.getElementById("bulanan").innerHTML = data.length === 0
    ? `<tr><td colspan="5">Belum ada transaksi dalam 30 hari terakhir.</td></tr>`
    : data.map(p => `<tr><td>${p.noInvoice}</td><td>${p.namaPelanggan}</td><td>${new Date(p.tanggal).toLocaleDateString("id-ID")}</td><td>${rp(p.total)}</td><td>${p.status}</td></tr>`).join("");
}
function isiKartu(p) {
  const opsi = STATUS.map(s => `<option${s === p.status ? " selected" : ""}>${s}</option>`).join("");
  return `<div class="row"><label>Ubah status <select id="s${p.id}">${opsi}</select></label>
    <button class="kecil" onclick="ubahStatus(${p.id})">Simpan</button></div>`;
}
function kelola() {
  document.getElementById("kelola").innerHTML = daftarPesanan(db.pesanan.slice().reverse(), isiKartu, "Belum ada pesanan.");
}
function ubahStatus(id) {
  cariPesanan(id).status = document.getElementById("s" + id).value;
  simpan(); toast("Status diperbarui"); muat();
}
function muat() { tampilStatistik(); mingguan(); bulanan(); kelola(); }
muat();
