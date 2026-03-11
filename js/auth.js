// js/auth.js
(function () {
  const USERS_KEY = "musicspace_users";     // simpan daftar akun
  const CURR_KEY  = "musicspace_current";   // user yang sedang login

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch { return []; }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function setCurrentUser(user) {
    localStorage.setItem(CURR_KEY, JSON.stringify(user));
  }

  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(CURR_KEY) || "null"); }
    catch { return null; }
  }

  function logout() {
    localStorage.removeItem(CURR_KEY);
  }

  function findUserByEmail(email) {
    const users = getUsers();
    return users.find(u => (u.email || "").toLowerCase() === (email || "").toLowerCase()) || null;
  }

  function register({ username, email, password }) {
    const users = getUsers();
    const exists = users.some(u => (u.email || "").toLowerCase() === email.toLowerCase());
    if (exists) return { ok: false, message: "Email sudah terdaftar. Silakan Sign in." };

    const user = { username, email, password, plan: "Free Plan" };
    users.push(user);
    saveUsers(users);
    return { ok: true, user };
  }

  function login({ email, password }) {
    const user = findUserByEmail(email);
    if (!user) return { ok: false, message: "Email belum terdaftar. Silakan Create account." };
    if (user.password !== password) return { ok: false, message: "Password salah." };

    // simpan current user (jangan simpan password ke current)
    setCurrentUser({ username: user.username, email: user.email, plan: user.plan || "Free Plan" });
    return { ok: true };
  }

  // expose API
  window.MusicSpaceAuth = {
    getUsers,
    register,
    login,
    getCurrentUser,
    logout
  };

  // auto-update sidebar username + plan
document.addEventListener("DOMContentLoaded", () => {
  // ambil user dari auth kamu (pilih yang ada)
  const u =
    (window.MusicSpaceAuth?.getCurrentUser && window.MusicSpaceAuth.getCurrentUser()) ||
    (window.MusicSpaceAuth?.getUser && window.MusicSpaceAuth.getUser()) ||
    null;

  // ===== (A) Optional: update user text (kalau elemen ada di page manapun) =====
  const nameEl = document.querySelector("[data-user-name]");
  const planEl = document.querySelector("[data-user-plan]");
  if (nameEl) nameEl.textContent = u?.username || "User";
  if (planEl) planEl.textContent = u?.plan || "Free Plan";

  // ===== (B) Toggle guest vs user top-right =====
  // Pastikan kamu kasih atribut ini di HTML:
  // - Sign in button: data-auth="guest"
  // - user dropdown wrapper: data-auth="user"
  const guestEls = document.querySelectorAll('[data-auth="guest"]');
  const userEls  = document.querySelectorAll('[data-auth="user"]');

  if (u) {
    guestEls.forEach(el => (el.style.display = "none"));
    userEls.forEach(el => (el.style.display = "inline-flex"));
  } else {
    guestEls.forEach(el => (el.style.display = ""));
    userEls.forEach(el => (el.style.display = "none"));
  }

  // set nama username di top right
  const topName = document.querySelector("[data-top-username]");
  if (topName) topName.textContent = u?.username || "User";

  // ===== (C) Dropdown behavior (hanya kalau user login) =====
  const dd = document.getElementById("userDropdown"); // wrapper dropdown
  const btnUser = document.getElementById("btnUser"); // tombol user pill
  const btnLogout = document.getElementById("btnLogout"); // tombol logout

  if (dd && btnUser && u) {
    const close = () => {
      dd.classList.remove("open");
      btnUser.setAttribute("aria-expanded", "false");
    };

    btnUser.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = dd.classList.toggle("open");
      btnUser.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    // klik di luar => close
    document.addEventListener("click", () => close());

    // klik di dalam menu => jangan close otomatis (biar bisa klik item)
    dd.addEventListener("click", (e) => e.stopPropagation());

    // Esc => close
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  // ===== (D) Logout =====
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      // pakai yang tersedia di auth kamu
      if (window.MusicSpaceAuth?.logout) window.MusicSpaceAuth.logout();
      else if (window.MusicSpaceAuth?.clearUser) window.MusicSpaceAuth.clearUser();
      else localStorage.removeItem("musicspace_user");

      location.href = "../index.html"; // kalau file ini dipakai di pages/*
      // Kalau auth.js dipakai juga di index.html (root), ganti jadi:
      // location.href = "index.html";
    });
  }


    const sideBtn = document.getElementById("sidebarAccountBtn");
    if (sideBtn) {
    sideBtn.addEventListener("click", () => {
        const u2 = MusicSpaceAuth.getCurrentUser();
        if (!u2) {
        // menuju login (works for root index)
        location.href = "pages/login.html";
        return;
        }
        if (confirm("Sign out?")) {
        MusicSpaceAuth.logout();
        location.reload();
        }
    });
    }
});
})();