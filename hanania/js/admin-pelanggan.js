tampilNavbar();

wajibLogin("admin");
// Akun tanpa properti "aktif" (akun demo) dianggap aktif. Akun baru dari daftar.js dibuat aktif:false.
function pelanggan() { return db.users.filter(u => u.role === "pelanggan"); }
function tampilStat() {
  const p = pelanggan(), menunggu = p.filter(u => u.aktif === false).length;
  document.getElementById("stat-pelanggan").innerHTML =
    kpi("pelanggan", "Total pelanggan", p.length, "hijau") +
    kpi("waktu", "Menunggu aktivasi", menunggu, "jingga") +
    kpi("selesai", "Aktif", p.length - menunggu, "kuning");
}
function tampil() {
  const daftar = pelanggan();
  document.getElementById("isi").innerHTML = daftar.length === 0
    ? `<tr><td colspan="5">Belum ada pelanggan terdaftar.</td></tr>`
    : daftar.map(u => {
      const aktif = u.aktif !== false;
      return `<tr><td>${u.nama}</td><td>${u.username}</td><td>${u.alamat || "-"}</td>
        <td><span class="lencana ${aktif ? "" : "w"}">${aktif ? "Aktif" : "Menunggu aktivasi"}</span></td>
        <td><label class="saklar"><input type="checkbox" role="switch" ${aktif ? "checked" : ""} aria-label="Akun ${u.nama} aktif" onchange="ubahStatus('${u.username}')"><span class="trek" aria-hidden="true"></span></label></td></tr>`;
    }).join("");
  tampilStat();
}
function ubahStatus(username) {
  const u = db.users.find(x => x.username === username);
  u.aktif = u.aktif === false;
  simpan(); toast(u.aktif ? "Akun diaktifkan" : "Akun dinonaktifkan"); tampil();
}
tampil();
