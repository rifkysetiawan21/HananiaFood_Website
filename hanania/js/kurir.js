tampilNavbar();

const user = wajibLogin("kurir");
document.getElementById("info").textContent = "Kendaraan: " + user.kendaraan;
function isiKartu(p) {
  let html = `<p>Alamat: ${p.alamat}. Jadwal ${p.jadwal}.</p>`;
  if (p.status === "Siap Dikirim" || p.status === "Dikirim") {
    const mulai = p.status === "Siap Dikirim";
    html += `<div class="row"><label>Estimasi tiba <input type="time" id="e${p.id}" value="${p.estimasiTiba || p.jamButuh || ""}"></label>
      <button class="kecil" onclick="${mulai ? "mulaiKirim" : "ubahEstimasi"}(${p.id})">${mulai ? "Mulai kirim" : "Perbarui estimasi"}</button></div>`;
  }
  if (p.status === "Dikirim") html += `<div class="row"><button class="kecil alt" onclick="ubahStatus(${p.id}, \x27Selesai\x27)">Konfirmasi diterima</button></div>`;
  return html;
}
function tampil() {
  const tugas = db.pesanan.filter(p => p.kurir === user.nama);
  document.getElementById("daftar").innerHTML = daftarPesanan(tugas, isiKartu, "Belum ada tugas antar.");
}
function simpanEstimasi(id) {
  const jam = document.getElementById("e" + id).value;
  if (!jam) { toast("Isi estimasi waktu tiba dulu"); return null; }
  const p = cariPesanan(id); p.estimasiTiba = jam; return p;
}
function mulaiKirim(id) {
  const p = simpanEstimasi(id); if (!p) return;
  p.status = "Dikirim"; simpan(); toast("Pengantaran dimulai"); tampil();
}
function ubahEstimasi(id) { if (simpanEstimasi(id)) { simpan(); toast("Estimasi tiba diperbarui"); tampil(); } }
function ubahStatus(id, status) { cariPesanan(id).status = status; simpan(); tampil(); }
tampil();
