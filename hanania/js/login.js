(function () {
  const u = userAktif();
  if (u) {
    location.replace(BERANDA_ROLE[u.role] || "index.html");
    return;
  }

  const form = document.getElementById("form-login");
  const inputUser = document.getElementById("lu");
  const inputSandi = document.getElementById("lp");
  const btnLupa = document.getElementById("btn-lupa");

  // Isi ikon awal untuk tombol lihat/sembunyikan kata sandi.
  document.querySelectorAll("[data-toggle-sandi]").forEach(btn => {
    btn.innerHTML = ikon("mata", 18);
  });
  pasangToggleSandi(document);
  siapkanCarouselAuth();

  if (new URLSearchParams(location.search).get("nonaktif") === "1") {
    toast("Akunmu sedang dinonaktifkan admin. Hubungi admin lewat WhatsApp.", "peringatan");
  }

  document.querySelectorAll("[data-demo-user]").forEach(btn => {
    btn.addEventListener("click", () => {
      inputUser.value = btn.dataset.demoUser;
      inputSandi.value = "123";
      inputSandi.focus();
      toast("Akun demo " + btn.dataset.demoUser + " diisikan.", "info");
    });
  });

  async function masuk(e) {
    e.preventDefault();
    const username = bersihkan(inputUser.value);
    const password = inputSandi.value;

    if (!teksValid(username, 2)) {
      toast("Isi username terlebih dulu.", "peringatan");
      inputUser.focus();
      return;
    }
    if (!password) {
      toast("Isi kata sandi terlebih dulu.", "peringatan");
      inputSandi.focus();
      return;
    }

    const res = await API.auth.login({ username, password });
    if (!res.ok) {
      if (res.status === 403) {
        toast("Akun belum diaktifkan admin. Hubungi admin lewat WhatsApp (" + KONTAK.telepon + ").", "peringatan");
      } else {
        toast(res.message || "Username atau kata sandi salah.", "galat");
      }
      return;
    }

    const user = res.data && res.data.user;
    location.href = (user && BERANDA_ROLE[user.role]) || "index.html";
  }

  function lupa() {
    const uKetik = bersihkan(inputUser.value);
    const pesan = uKetik
      ? `Halo admin Hanania Food, saya lupa kata sandi untuk akun "${uKetik}". Mohon bantu reset kata sandi saya.`
      : "Halo admin Hanania Food, saya lupa kata sandi akun pelanggan saya. Mohon bantu reset kata sandi.";
    window.open(linkWhatsApp(pesan), "_blank", "noopener");
  }

  form.addEventListener("submit", masuk);
  btnLupa.addEventListener("click", lupa);
})();
