(function () {
  const u = userAktif();
  if (u) {
    location.replace(BERANDA_ROLE[u.role] || "index.html");
    return;
  }

  const form = document.getElementById("form-daftar");
  const inputNama = document.getElementById("rn");
  const inputUser = document.getElementById("ru");
  const inputTelp = document.getElementById("rt");
  const inputAlamat = document.getElementById("ra");
  const inputSandi = document.getElementById("rp");
  const inputUlang = document.getElementById("rp2");
  const cekSetuju = document.getElementById("rsetuju");

  document.querySelectorAll("[data-toggle-sandi]").forEach(btn => {
    btn.innerHTML = ikon("mata", 18);
  });
  pasangToggleSandi(document);
  siapkanCarouselAuth();

  async function daftar(e) {
    e.preventDefault();
    const nama = bersihkan(inputNama.value);
    const username = bersihkan(inputUser.value);
    const noTelp = bersihkan(inputTelp.value);
    const alamat = bersihkan(inputAlamat.value);
    const password = inputSandi.value;
    const ulang = inputUlang.value;

    if (!teksValid(nama, 2)) {
      toast("Nama lengkap minimal 2 karakter.", "peringatan");
      inputNama.focus();
      return;
    }
    if (!teksValid(username, 3) || /\s/.test(username)) {
      toast("Username minimal 3 karakter dan tanpa spasi.", "peringatan");
      inputUser.focus();
      return;
    }
    if (!teksValid(noTelp, 8) || !/^[0-9+\-\s()]{8,20}$/.test(noTelp)) {
      toast("Masukkan nomor WhatsApp/telepon yang valid.", "peringatan");
      inputTelp.focus();
      return;
    }
    if (!teksValid(alamat, 5)) {
      toast("Alamat lengkap minimal 5 karakter.", "peringatan");
      inputAlamat.focus();
      return;
    }
    if (password.length < 3) {
      toast("Kata sandi minimal 3 karakter.", "peringatan");
      inputSandi.focus();
      return;
    }
    if (password !== ulang) {
      toast("Kata sandi dan ulangannya tidak sama.", "galat");
      inputUlang.focus();
      return;
    }
    if (!cekSetuju.checked) {
      toast("Centang persetujuan data pribadi terlebih dulu.", "peringatan");
      cekSetuju.focus();
      return;
    }

    const res = await API.auth.register({
      nama,
      username,
      password,
      noTelp,
      alamat,
      setujuDataPribadi: true
    });

    if (!res.ok) {
      toast(res.message || "Pendaftaran gagal.", res.status === 409 ? "galat" : "peringatan");
      if (res.status === 409) inputUser.focus();
      return;
    }

    toast("Pendaftaran berhasil. Tunggu admin mengaktifkan akunmu sebelum masuk.", "sukses");
    form.reset();
    setTimeout(() => { location.href = "login.html"; }, 1600);
  }

  form.addEventListener("submit", daftar);
})();
