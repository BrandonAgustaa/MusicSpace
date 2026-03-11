// js/settings.js
(function () {
  const KEY = "musicspace_settings";

  const defaults = {
    compact: false,
    friendActivity: true,
    reduceMotion: false,
    autoplay: false,
    hq: false,
    privateSession: false,
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
    } catch {
      return { ...defaults };
    }
  }

  function save(s) {
    localStorage.setItem(KEY, JSON.stringify(s));
  }

  function applyToBody(s) {
    // ini buat efek global (simple)
    document.body.classList.toggle("is-compact", !!s.compact);
    document.body.classList.toggle("reduce-motion", !!s.reduceMotion);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const s = load();
    applyToBody(s);

    // bind inputs
    const $compact = document.getElementById("setCompact");
    const $fa = document.getElementById("setFriendActivity");
    const $rm = document.getElementById("setReduceMotion");
    const $auto = document.getElementById("setAutoplay");
    const $hq = document.getElementById("setHQ");
    const $priv = document.getElementById("setPrivate");

    if ($compact) $compact.checked = !!s.compact;
    if ($fa) $fa.checked = !!s.friendActivity;
    if ($rm) $rm.checked = !!s.reduceMotion;
    if ($auto) $auto.checked = !!s.autoplay;
    if ($hq) $hq.checked = !!s.hq;
    if ($priv) $priv.checked = !!s.privateSession;

    function update(partial) {
      const next = { ...load(), ...partial };
      save(next);
      applyToBody(next);
    }

    $compact?.addEventListener("change", () => update({ compact: $compact.checked }));
    $fa?.addEventListener("change", () => update({ friendActivity: $fa.checked }));
    $rm?.addEventListener("change", () => update({ reduceMotion: $rm.checked }));
    $auto?.addEventListener("change", () => update({ autoplay: $auto.checked }));
    $hq?.addEventListener("change", () => update({ hq: $hq.checked }));
    $priv?.addEventListener("change", () => update({ privateSession: $priv.checked }));

    // reset
    document.getElementById("btnResetSettings")?.addEventListener("click", () => {
      if (!confirm("Reset all settings?")) return;
      save({ ...defaults });
      location.reload();
    });

    // logout from settings
    document.getElementById("btnLogoutSettings")?.addEventListener("click", () => {
      if (!confirm("Log out?")) return;
      if (window.MusicSpaceAuth?.clearUser) {
        window.MusicSpaceAuth.clearUser();
      }
      location.href = "../index.html";
    });
  });

  // expose if you want to read from other pages later
  window.MusicSpaceSettings = { load };
})();