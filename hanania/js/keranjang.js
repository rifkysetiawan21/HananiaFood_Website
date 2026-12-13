tampilNavbar();

const user = wajibLogin("pelanggan");

function ambilKeranjang() { if (!user) return []; return (db.keranjang[user.username] || []).filter(i => cariMenu(i.id)); }

function tampil() {
  const k = ambilKeranjang();
  let html = "", total = 0;
  k.forEach(i => {
    const m = cariMenu(i.id), sub = hargaMenu(m) * i.jumlah, ada = menuTersedia(m);
    if (ada) total += sub;
    const info = ada ? `${rp(hargaMenu(m))} x ${i.jumlah} = ${rp(sub)}` : `Menu sedang kosong. Hapus dari keranjang.`;
    html += `<div class="item"><div class="k ${m.kategori.split(' ').pop()}"><img src="${fotoMenu(m)}" alt="" width="64" height="64" loading="lazy" data-kat="${m.nama.charAt(0)}"></div>
      <div><h3>${m.nama} ${lencanaStok(m)}</h3><p>${info}</p></div>
      <div class="aksi"><div class="row">
        <button class="kecil out" onclick="ubah(${i.id}, -1)">-</button><b>${i.jumlah}</b>
        <button class="kecil out" onclick="ubah(${i.id}, 1)">+</button></div>
      <button class="kecil bahaya" onclick="ubah(${i.id}, -999)">Hapus</button></div></div>`;
  });
  document.getElementById("isi").innerHTML = html || `<div class="kosong">Keranjang masih kosong. <a href="index.html">Pilih menu</a></div>`;
  document.getElementById("total").textContent = rp(total);
  pasangFotoCadangan(document.getElementById("isi"));
  document.getElementById("checkout").style.display = k.length ? "block" : "none";
  document.getElementById("info-stok").innerHTML = ringkasStok(k);
  const lanjut = document.getElementById("lanjut"), adaHabis = k.some(i => !menuTersedia(cariMenu(i.id)));
  lanjut.setAttribute("aria-disabled", String(adaHabis));
  lanjut.tabIndex = adaHabis ? -1 : 0;
}
function ubah(id, selisih) {
  const k = ambilKeranjang(), i = k.find(x => x.id === id);
  i.jumlah += selisih;
  db.keranjang[user.username] = k.filter(x => x.jumlah > 0);
  simpan(); tampil();
}
tampil();

document.getElementById("lanjut").addEventListener("click", e => {
  if (e.currentTarget.getAttribute("aria-disabled") === "true") { e.preventDefault(); toast("Ada menu yang tidak tersedia. Hapus dulu dari keranjang."); }
});
