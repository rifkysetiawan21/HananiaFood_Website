tampilNavbar();

wajibLogin("admin"); tampilStatistik();
function isiKartu(p) {
  if (p.status === "Terkirim") {
    return `<p>Bukti antar: <b>${p.buktiAntar}</b>, diantar oleh ${p.kurir} (${new Date(p.tglAntar).toLocaleString("id-ID")}).</p>
      <div class="row"><button class="kecil alt" onclick="verifikasiAntar(${p.id}, true)">Verifikasi, selesaikan pesanan</button>
      <button class="kecil bahaya" onclick="verifikasiAntar(${p.id}, false)">Tolak bukti</button></div>`;
  }
  if (p.serah === "Ambil") return `<button class="kecil alt" onclick="sudahDiambil(${p.id})">Sudah diambil pelanggan</button>`;
  if (p.kurir) {
    let html = `<p>Kurir: ${p.kurir}, jadwal ${p.jadwal}.</p>`;
    if (p.status === "Siap Dikirim" || p.status === "Dikirim") {
      html += `<div class="row"><label>Estimasi tiba <input type="time" id="e${p.id}" value="${p.estimasiTiba || ""}"></label>
        <button class="kecil out" onclick="ubahEstimasi(${p.id})">Perbarui estimasi</button></div>`;
    }
    return html;
  }
  let opsi = "";
  db.users.filter(u => u.role === "kurir").forEach(u => { opsi += `<option>${u.nama}</option>`; });
  return `<div class="row"><label>Kurir <select id="k${p.id}">${opsi}</select></label>
          <label>Tanggal antar <input type="date" id="j${p.id}" value="${p.tglButuh || ""}"></label>
          <label>Estimasi tiba <input type="time" id="e${p.id}" value="${p.jamButuh || ""}"></label>
          <button class="kecil" onclick="tetapkan(${p.id})">Tetapkan kurir</button></div>`;
}
function tampil() {
  const antre = db.pesanan.filter(p => p.status === "Siap Dikirim" || p.status === "Siap Diambil" || p.status === "Dikirim" || p.status === "Terkirim");
  document.getElementById("daftar").innerHTML = daftarPesanan(antre, isiKartu, "Belum ada pesanan siap kirim.");
}
function sudahDiambil(id) { tandaiSelesai(cariPesanan(id)); simpan(); toast("Pesanan ditandai selesai"); tampil(); }
function verifikasiAntar(id, diterima) {
  const p = cariPesanan(id);
  if (diterima) { tandaiSelesai(p); simpan(); toast("Bukti diverifikasi, pesanan selesai"); tampilStatistik(); tampil(); return; }
  const alasan = prompt("Alasan penolakan bukti antar:");
  if (alasan === null) return;
  p.status = "Dikirim"; p.catatanAntar = bersihkan(alasan) || "bukti kurang jelas";
  simpan(); toast("Bukti ditolak, kurir diminta unggah ulang"); tampilStatistik(); tampil();
}
function ambilEstimasi(id) {
  const jam = document.getElementById("e" + id).value;
  if (!jam) { toast("Isi estimasi waktu tiba dulu"); return ""; }
  return jam;
}
function tetapkan(id) {
  const jam = ambilEstimasi(id); if (!jam) return;
  const p = cariPesanan(id);
  p.kurir = document.getElementById("k" + id).value;
  p.jadwal = document.getElementById("j" + id).value || p.tglButuh || tglLokal(new Date());
  p.estimasiTiba = jam;
  simpan(); toast("Notifikasi dikirim ke " + p.kurir); tampil();
}
function ubahEstimasi(id) {
  const jam = ambilEstimasi(id); if (!jam) return;
  cariPesanan(id).estimasiTiba = jam; simpan(); toast("Estimasi tiba diperbarui"); tampil();
}
tampil();
