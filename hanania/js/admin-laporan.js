tampilNavbar();

wajibLogin("admin"); tampilStatistik();

const elPeriode = document.getElementById("periode"), elDari = document.getElementById("dari"), elSampai = document.getElementById("sampai");
elDari.max = elSampai.max = tglLokal(new Date());

// Periode cepat mengisi rentang tanggal; mengubah tanggal manual memindahkan periode ke "Pilih tanggal".
function aturPeriode() {
  const hari = Number(elPeriode.value);
  if (!hari) return;
  const awal = new Date();
  awal.setDate(awal.getDate() - (hari - 1));
  elDari.value = tglLokal(awal); elSampai.value = tglLokal(new Date());
}
function tampil() {
  const kotak = document.getElementById("isi");
  if (!elDari.value || !elSampai.value) { kotak.innerHTML = `<div class="kosong">Pilih tanggal awal dan tanggal akhir laporan.</div>`; return; }
  if (elDari.value > elSampai.value) { kotak.innerHTML = `<div class="kosong">Tanggal awal tidak boleh setelah tanggal akhir.</div>`; return; }
  const judul = `<h2>Periode ${fmtTanggal(elDari.value)} sampai ${fmtTanggal(elSampai.value)}</h2>`;
  const data = db.pesanan.filter(p => {
    const tgl = tglLokal(tglSelesaiPesanan(p));
    return p.status === "Selesai" && tgl >= elDari.value && tgl <= elSampai.value;
  }).sort((a, b) => tglSelesaiPesanan(a) - tglSelesaiPesanan(b));
  if (data.length === 0) { kotak.innerHTML = judul + `<div class="kosong">Belum ada pesanan selesai pada periode ini.</div>`; return; }
  let baris = "", total = 0;
  data.forEach(p => {
    total += p.total;
    baris += `<tr><td>${p.noInvoice}</td><td>${p.namaPelanggan}</td><td>${tglSelesaiPesanan(p).toLocaleDateString("id-ID")}</td><td>${rp(p.total)}</td></tr>`;
  });
  kotak.innerHTML = judul + `<div class="scroll"><table><tr><th>Invoice</th><th>Pelanggan</th><th>Tanggal selesai</th><th>Total</th></tr>${baris}
    <tr><th colspan="3">Total penjualan (${data.length} pesanan)</th><th>${rp(total)}</th></tr></table></div>`;
}

elPeriode.addEventListener("change", () => { aturPeriode(); tampil(); });
[elDari, elSampai].forEach(el => el.addEventListener("change", () => { elPeriode.value = ""; tampil(); }));
document.getElementById("cetak").addEventListener("click", () => window.print());
aturPeriode(); tampil();
