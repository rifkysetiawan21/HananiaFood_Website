tampilNavbar();

const user = wajibLogin("kurir");
if (user) {
  document.getElementById("info").textContent = "Kendaraan: " + user.kendaraan;
}
function isiKartu(p) {
  let html = `<p>Alamat: ${p.alamat}. Jadwal ${p.jadwal}.</p>`;
  if (p.status === "Siap Dikirim" || p.status === "Dikirim") {
    const mulai = p.status === "Siap Dikirim";
    html += `<div class="row"><label>Estimasi tiba <input type="time" id="e${p.id}" value="${p.estimasiTiba || p.jamButuh || ""}"></label>
      <button class="kecil" onclick="${mulai ? "mulaiKirim" : "ubahEstimasi"}(${p.id})">${mulai ? "Mulai kirim" : "Perbarui estimasi"}</button></div>`;
  }
  if (p.status === "Dikirim") {
    if (p.catatanAntar) html += `<p><span class="lencana r">Bukti ditolak admin: ${p.catatanAntar}. Unggah ulang.</span></p>`;
    html += `<form class="f" onsubmit="kirimBukti(event, ${p.id})">
      <label>Bukti serah terima (jpg, png, atau pdf) <input type="file" id="b${p.id}" accept=".jpg,.jpeg,.png,.pdf" required></label>
      <button class="kecil alt">Kirim bukti, pesanan sudah diantar</button></form>`;
  }
  if (p.status === "Terkirim") html += `<p>Bukti antar terkirim (${p.buktiAntar}). Menunggu verifikasi admin.</p>`;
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
  p.status = "Dikirim"; simpan(); toast("Pengantaran dimulai"); if (user) tampil();
}
function ubahEstimasi(id) { if (simpanEstimasi(id)) { simpan(); toast("Estimasi tiba diperbarui"); if (user) tampil(); } }
function kirimBukti(e, id) {
  e.preventDefault();
  const file = document.getElementById("b" + id).files[0];
  if (!file) { toast("Pilih file bukti dulu"); return; }
  if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) { toast("Format file harus jpg, png, atau pdf"); return; }
  const p = cariPesanan(id);
  p.buktiAntar = file.name; p.tglAntar = new Date().toISOString(); p.catatanAntar = ""; p.dilihat = {};
  p.status = "Terkirim";
  simpan(); toast("Bukti terkirim, menunggu verifikasi admin"); if (user) tampil();
}
if (user) tampil();
