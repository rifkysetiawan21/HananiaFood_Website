tampilNavbar();

const user = wajibLogin("pelanggan");
if (user) document.getElementById("alamat").value = user.alamat || "";

const elSerah = document.getElementById("serah"), elTgl = document.getElementById("tgl"), elJam = document.getElementById("jam");
elTgl.min = tglMinimal();
elJam.min = LAYANAN.jamBuka; elJam.max = LAYANAN.jamTutup;
document.getElementById("info-waktu").textContent =
  "Pesanan minimal H-" + LAYANAN.hariMinimal + ". Jam layanan " + LAYANAN.jamBuka + " - " + LAYANAN.jamTutup + " WIB, Senin - Sabtu.";

function aturSerah() {
  const ambil = elSerah.value === "Ambil";
  document.getElementById("wrap-alamat").hidden = ambil;
  document.getElementById("alamat").required = !ambil;
  const info = document.getElementById("info-ambil");
  info.hidden = !ambil;
  info.textContent = "Ambil di: " + KONTAK.alamat + ". Datang setelah status pesanan Siap Diambil.";
}
elSerah.addEventListener("change", aturSerah);
aturSerah();

function ambilKeranjang() { if (!user) return []; return (db.keranjang[user.username] || []).filter(i => cariMenu(i.id)); }

function tampilRingkasan() {
  const k = ambilKeranjang();
  if (k.length === 0) { location.href = "keranjang.html"; return; }
  let total = 0;
  document.getElementById("ringkasan").innerHTML = k.map(i => {
    const m = cariMenu(i.id), sub = hargaMenu(m) * i.jumlah, ada = menuTersedia(m);
    if (ada) total += sub;
    return `<div class="row sp"><span>${m.nama} x ${i.jumlah} ${lencanaStok(m)}</span><b>${ada ? rp(sub) : "Menu kosong"}</b></div>`;
  }).join("") + `<p class="sub" role="status">${ringkasStok(k)}</p>`;
  document.querySelector("form.f button").disabled = k.some(i => !menuTersedia(cariMenu(i.id)));
  document.getElementById("total").textContent = rp(total);
}

function buatPesanan(e) {
  e.preventDefault();
  if (ambilKeranjang().some(i => !menuTersedia(cariMenu(i.id)))) { toast("Ada menu yang sedang kosong. Hapus dulu dari keranjang."); return; }
  const detail = ambilKeranjang().map(i => ({ nama: cariMenu(i.id).nama, jumlah: i.jumlah, harga: hargaMenu(cariMenu(i.id)) }));
  const total = detail.reduce((t, d) => t + d.harga * d.jumlah, 0);
  const serah = elSerah.value, tglButuh = elTgl.value, jamButuh = elJam.value;
  if (tglButuh < tglMinimal()) { toast("Tanggal minimal H-" + LAYANAN.hariMinimal + " (" + fmtTanggal(tglMinimal()) + ")"); return; }
  if (LAYANAN.hariLibur.includes(new Date(tglButuh + "T00:00").getDay())) { toast("Hari Minggu kami libur. Pilih tanggal lain."); return; }
  if (jamButuh < LAYANAN.jamBuka || jamButuh > LAYANAN.jamTutup) { toast("Jam harus antara " + LAYANAN.jamBuka + " dan " + LAYANAN.jamTutup + " WIB"); return; }
  const alamat = serah === "Antar" ? bersihkan(document.getElementById("alamat").value) : "";
  if (serah === "Antar") user.alamat = alamat;
  const id = db.nextPesanan;
  db.pesanan.push({
    id: id, noInvoice: "INV-" + String(id).padStart(4, "0"),
    pelanggan: user.username, namaPelanggan: user.nama, detail: detail, alamat: alamat,
    serah: serah, tglButuh: tglButuh, jamButuh: jamButuh,
    tanggal: new Date().toISOString(), total: total, metode: document.getElementById("metode").value,
    status: "Menunggu Pembayaran", bukti: "", catatan: "", kurir: "", jadwal: ""
  });
  db.nextPesanan++; db.keranjang[user.username] = [];
  simpan(); location.href = "bayar.html?id=" + id;
}

tampilRingkasan();
document.querySelector("form.f").addEventListener("submit", buatPesanan);
