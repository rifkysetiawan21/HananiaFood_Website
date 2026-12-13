tampilNavbar();

wajibLogin("admin"); tampilStatistik();
function isiKartu(p) {
  if (p.serah === "Ambil") return `<button class="kecil alt" onclick="sudahDiambil(${p.id})">Sudah diambil pelanggan</button>`;
  if (p.kurir) return `<p>Kurir: ${p.kurir}, jadwal ${p.jadwal}.</p>`;
  let opsi = "";
  db.users.filter(u => u.role === "kurir").forEach(u => { opsi += `<option>${u.nama}</option>`; });
  return `<div class="row"><select id="k${p.id}">${opsi}</select><input type="date" id="j${p.id}" value="${p.tglButuh || ""}">
          <button class="kecil" onclick="tetapkan(${p.id})">Tetapkan kurir</button></div>`;
}
function tampil() {
  const antre = db.pesanan.filter(p => p.status === "Siap Dikirim" || p.status === "Siap Diambil" || p.status === "Dikirim");
  document.getElementById("daftar").innerHTML = daftarPesanan(antre, isiKartu, "Belum ada pesanan siap kirim.");
}
function sudahDiambil(id) { cariPesanan(id).status = "Selesai"; simpan(); toast("Pesanan ditandai selesai"); tampil(); }
function tetapkan(id) {
  const p = cariPesanan(id);
  p.kurir = document.getElementById("k" + id).value;
  p.jadwal = document.getElementById("j" + id).value || p.tglButuh || tglLokal(new Date());
  simpan(); toast("Notifikasi dikirim ke " + p.kurir); tampil();
}
tampil();
