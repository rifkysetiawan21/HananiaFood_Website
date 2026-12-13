tampilNavbar();

wajibLogin("admin"); tampilStatistik();

// Tahap produksi diatur sendiri oleh admin. Status pesanan mengikuti tahap yang dipilih.
const TAHAP = ["Belum dijadwalkan", "Dijadwalkan", "Sedang diproses", "Selesai dikemas"];

function tahapDari(p) {
  if (p.produksi && p.produksi.status) return p.produksi.status;
  if (p.status === "Diproses") return "Sedang diproses";
  if (p.status === "Siap Dikirim" || p.status === "Siap Diambil") return "Selesai dikemas";
  return "Belum dijadwalkan";
}
function statusPesananDari(p, tahap) {
  if (tahap === "Selesai dikemas") return p.serah === "Ambil" ? "Siap Diambil" : "Siap Dikirim";
  if (tahap === "Sedang diproses") return "Diproses";
  return "Diterima";
}
function isiKartu(p) {
  const prod = p.produksi || {}, tahap = tahapDari(p);
  const opsi = TAHAP.map(t => `<option${t === tahap ? " selected" : ""}>${t}</option>`).join("");
  return `<form class="f" onsubmit="simpanProduksi(event, ${p.id})">
    <label>Jadwal produksi <input type="date" id="pj${p.id}" value="${prod.jadwal || p.tglButuh || ""}"></label>
    <label>Status produksi <select id="ps${p.id}">${opsi}</select></label>
    <label>Catatan hasil <input type="text" id="pc${p.id}" maxlength="120" value="${prod.catatan || ""}" placeholder="Misalnya jumlah porsi sudah dikemas"></label>
    <button class="kecil">Simpan status produksi</button></form>`;
}
function tampil() {
  const antre = db.pesanan.filter(p => ["Diterima", "Diproses", "Siap Dikirim", "Siap Diambil"].includes(p.status) && !p.kurir);
  document.getElementById("daftar").innerHTML = daftarPesanan(antre, isiKartu, "Belum ada pesanan yang siap diproduksi.");
}
function simpanProduksi(e, id) {
  e.preventDefault();
  const p = cariPesanan(id), jadwal = document.getElementById("pj" + id).value, tahap = document.getElementById("ps" + id).value;
  if (tahap !== "Belum dijadwalkan" && !jadwal) { toast("Isi jadwal produksi dulu"); return; }
  if (jadwal && p.tglButuh && jadwal > p.tglButuh) { toast("Jadwal produksi melewati tanggal pesanan dibutuhkan"); return; }
  p.produksi = { jadwal: jadwal, status: tahap, catatan: bersihkan(document.getElementById("pc" + id).value) };
  p.status = statusPesananDari(p, tahap);
  simpan(); toast("Status produksi disimpan: " + tahap); tampilStatistik(); tampil();
}
tampil();
