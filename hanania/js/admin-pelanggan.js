tampilNavbar();

wajibLogin("admin");
// Akun tanpa properti "aktif" (akun demo) dianggap aktif. Akun baru dari daftar.js dibuat aktif:false.
function pelanggan() { return db.users.filter(u => u.role === "pelanggan"); }
function tampilStat() {
  const p = pelanggan(), menunggu = p.filter(u => u.aktif === false).length;
  document.getElementById("stat-pelanggan").innerHTML =
    `<span>Total pelanggan: <b>${p.length}</b></span>
     <span>Menunggu aktivasi: <b>${menunggu}</b></span>
     <span>Aktif: <b>${p.length - menunggu}</b></span>`;
}
function tampil() {
  const daftar = pelanggan();
  document.getElementById("isi").innerHTML = daftar.length === 0
    ? `<tr><td colspan="5">Belum ada pelanggan terdaftar.</td></tr>`
    : daftar.map(u => {
      const aktif = u.aktif !== false;
      return `<tr><td>${u.nama}</td><td>${u.username}</td><td>${u.alamat || "-"}</td>
        <td><span class="lencana ${aktif ? "" : "w"}">${aktif ? "Aktif" : "Menunggu aktivasi"}</span></td>
        <td><button class="kecil ${aktif ? "bahaya" : ""}" onclick="ubahStatus('${u.username}')">${aktif ? "Nonaktifkan" : "Aktifkan"}</button></td></tr>`;
    }).join("");
  tampilStat();
}
function ubahStatus(username) {
  const u = db.users.find(x => x.username === username);
  u.aktif = u.aktif === false;
  simpan(); toast(u.aktif ? "Akun diaktifkan" : "Akun dinonaktifkan"); tampil();
}
tampil();
