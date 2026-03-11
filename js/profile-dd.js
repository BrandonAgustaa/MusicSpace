// js/profile-dd.js
(function () {
  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return [...root.querySelectorAll(sel)]; }

  function closeMenu(wrapper, menu, btn) {
    if (!wrapper || !menu || !btn) return;
    wrapper.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-expanded", "false");
  }

  function openMenu(wrapper, menu, btn) {
    if (!wrapper || !menu || !btn) return;
    wrapper.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    btn.setAttribute("aria-expanded", "true");
  }

  document.addEventListener("DOMContentLoaded", () => {
    // user dari auth.js
    const user = (window.MusicSpaceAuth && MusicSpaceAuth.getUser)
      ? MusicSpaceAuth.getUser()
      : null;

    // elemen guest/user switch
    const guestEls = qsa('[data-auth="guest"]');
    const userWrap = qs('[data-auth="user"]'); // wrapper dropdown
    const topName  = qs("[data-top-username]");

    // dropdown elements
    const btn  = qs("#btnUserMenu");
    const menu = qs("#userMenu");
    const btnLogout = qs("#btnLogout");

    // 1) show/hide
    if (user) {
      guestEls.forEach(el => el.style.display = "none");
      if (userWrap) userWrap.style.display = "inline-flex";
      if (topName) topName.textContent = user.username || "User";
    } else {
      guestEls.forEach(el => el.style.display = "");
      if (userWrap) userWrap.style.display = "none";
      return; // ga perlu pasang listener kalau belum login
    }

    // 2) toggle menu
    if (btn && menu && userWrap) {
      // a11y init
      btn.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-hidden", "true");

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = userWrap.classList.contains("open");
        if (isOpen) closeMenu(userWrap, menu, btn);
        else openMenu(userWrap, menu, btn);
      });

      // click outside
      document.addEventListener("click", () => closeMenu(userWrap, menu, btn));

      // close on ESC
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeMenu(userWrap, menu, btn);
      });
    }

    // 3) logout
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        if (!confirm("Log out?")) return;
        MusicSpaceAuth.clearUser();
        location.href = "pages/login.html"; // dari index.html
      });
    }
  });
})();