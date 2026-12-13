tampilNavbar();

wajibLogin("admin");
const HARI = 24 * 60 * 60 * 1000;

// Dashboard hanya memakai pesanan yang sudah berstatus Selesai.
function pesananSelesai() { return db.pesanan.filter(p => p.status === "Selesai"); }

function produkLaris() {
  const hitung = {};
  pesananSelesai().forEach(p => p.detail.forEach(d => {
    hitung[d.nama] = hitung[d.nama] || { nama: d.nama, jumlah: 0, pendapatan: 0 };
    hitung[d.nama].jumlah += d.jumlah;
    hitung[d.nama].pendapatan += d.jumlah * d.harga;
  }));
  return Object.values(hitung).sort((a, b) => b.jumlah - a.jumlah || b.pendapatan - a.pendapatan);
}
function statistik(laris) {
  const selesai = pesananSelesai();
  document.getElementById("stat").innerHTML =
    kpi("selesai", "Pesanan selesai", selesai.length, "hijau") +
    kpi("uang", "Total penjualan", rp(selesai.reduce((t, p) => t + p.total, 0)), "merah") +
    kpi("piala", "Produk terlaris", laris.length ? laris[0].nama : "-", "jingga");
}
function tabelLaris(laris) {
  document.getElementById("laris").innerHTML = laris.length === 0
    ? `<tr><td colspan="4">Belum ada pesanan selesai.</td></tr>`
    : laris.slice(0, 5).map((x, i) => `<tr><td><span class="peringkat${i < 3 ? " p" + (i + 1) : ""}">${i + 1}</span></td><td>${x.nama}</td><td>${x.jumlah} porsi</td><td>${rp(x.pendapatan)}</td></tr>`).join("");
}
function bulanan() {
  const mulai = new Date(Date.now() - 30 * HARI);
  const data = pesananSelesai().filter(p => tglSelesaiPesanan(p) >= mulai).sort((a, b) => tglSelesaiPesanan(b) - tglSelesaiPesanan(a));
  document.getElementById("bulanan").innerHTML = data.length === 0
    ? `<tr><td colspan="4">Belum ada pesanan selesai dalam 30 hari terakhir.</td></tr>`
    : data.map(p => `<tr><td>${p.noInvoice}</td><td>${p.namaPelanggan}</td><td>${tglSelesaiPesanan(p).toLocaleDateString("id-ID")}</td><td>${rp(p.total)}</td></tr>`).join("");
}
const laris = produkLaris();
statistik(laris); tabelLaris(laris); bulanan();
