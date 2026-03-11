// MusicSpace/js/player.js
(() => {
  const STORAGE_KEY = "musicspace_player_state";

  // fallback playlist (kalau page gak punya .mini)
  const FALLBACK_LIST = [
    { title: "Pine Night Sessions", artist: "Chill • Focus" },
    { title: "Midnight Pine", artist: "Aster" },
    { title: "Greenline", artist: "Echo" },
    { title: "Soft Static", artist: "Drift" },
  ];

  const $player = document.querySelector(".player");
  if (!$player) return;

  const $title  = $player.querySelector(".player-meta .t");
  const $artist = $player.querySelector(".player-meta .s");
  const $cover  = $player.querySelector(".player-cover");
  const $bar    = $player.querySelector(".progress > div");
  const $tNow   = document.getElementById("tNow");
  const $tDur   = document.getElementById("tDur");
  const $pBar = document.getElementById("pBar");

  const $btnPlay   = $player.querySelector('[data-action="play"]');
  const $btnPrev   = $player.querySelector('[data-action="prev"]');
  const $btnNext   = $player.querySelector('[data-action="next"]');
  const $btnShuffle= $player.querySelector('[data-action="shuffle"]');
  const $btnLoop   = $player.querySelector('[data-action="loop"]');
  const $btnVolume = $player.querySelector('[data-action="volume"]');

  const $volPop = document.getElementById("volPop");
  const $volVal = document.getElementById("volVal");
  const $volSlider = $volPop ? $volPop.querySelector(".vol-slider") : null;
  const $qDrawer  = document.getElementById("qDrawer");
  const $qOverlay = document.getElementById("qOverlay");
  const $qClose   = document.getElementById("qClose");
  const $qList    = document.getElementById("qList");

  // ---------- state ----------
  let state = {
    playlist: [],          // [{title, artist, coverCss, duration}]
    index: 0,
    isPlaying: false,
    progressSec: 0,
    shuffle: false,
    loop: false,           // loop track
    volume: 80,
    shuffleHistory: [],    // stack untuk "prev" saat shuffle
  };

  let tickTimer = null;

  // ---------- helpers ----------
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function moveItem(arr, from, to){
    if (from === to) return;
    const item = arr.splice(from, 1)[0];
    arr.splice(to, 0, item);
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      state = { ...state, ...data };
    } catch {}
  }

  function getPlaylistFromPage() {
    const minis = Array.from(document.querySelectorAll(".mini"));
    if (!minis.length) {
      return FALLBACK_LIST.map(x => ({
        ...x,
        coverCss: "",
        duration: 160 + Math.floor(Math.random() * 90), // 160-250 detik
      }));
    }

    return minis.map(($m) => {
      const title  = ($m.querySelector(".mini-title")?.textContent || "").trim();
      const artist = ($m.querySelector(".mini-sub")?.textContent || "").trim();
      const $mc = $m.querySelector(".mini-cover");
      let coverCss = "";
      if ($mc) {
        const cs = getComputedStyle($mc);
        coverCss = cs.background || cs.backgroundImage || "";
      }
      return {
        title,
        artist,
        coverCss,
        duration: 160 + Math.floor(Math.random() * 90),
      };
    });
  }

  function setActiveBtn($btn, on) {
    if (!$btn) return;
    $btn.classList.toggle("is-active", !!on);
  }

  function setPlayIcon(isPlaying) {
    if (!$btnPlay) return;
    $btnPlay.textContent = isPlaying ? "⏸" : "▶";
    $btnPlay.setAttribute("aria-pressed", isPlaying ? "true" : "false");
  }

  function applyVolumeUI() {
    if ($volSlider) $volSlider.value = String(state.volume);
    if ($volVal) $volVal.textContent = `${state.volume}%`;
    if ($btnVolume) $btnVolume.textContent = state.volume === 0 ? "🔇" : "🔊";
  }

  function renderProgress() {
    const t = state.playlist[state.index];
    const dur = t?.duration || 200;

    const p = clamp(state.progressSec / dur, 0, 1);
    if ($bar) $bar.style.width = `${(p * 100).toFixed(2)}%`;

    if ($tNow) $tNow.textContent = fmtTime(state.progressSec);
    if ($tDur) $tDur.textContent = fmtTime(dur);

    if ($qDrawer?.classList.contains("open")) renderQueue();
    applyVolumeUI();
  }

  function renderTrack() {
    const t = state.playlist[state.index] || FALLBACK_LIST[0];
    if ($title)  $title.textContent = t.title || "-";
    if ($artist) $artist.textContent = t.artist || "-";
    if ($cover && t.coverCss) $cover.style.background = t.coverCss;

    setActiveBtn($btnShuffle, state.shuffle);
    setActiveBtn($btnLoop, state.loop);
    setPlayIcon(state.isPlaying);

    renderProgress();
    applyVolumeUI();
  }

  function play() {
    state.isPlaying = true;
    setPlayIcon(true);
    startTicker();
    save();
  }

  function pause() {
    state.isPlaying = false;
    setPlayIcon(false);
    stopTicker();
    save();
  }

  function togglePlay() {
    state.isPlaying ? pause() : play();
  }

  function startTicker() {
    stopTicker();
    tickTimer = setInterval(() => {
      if (!state.isPlaying) return;

      state.progressSec += 0.25; // 250ms
      const t = state.playlist[state.index];
      const dur = t?.duration || 200;

      // finish
      if (state.progressSec >= dur) {
        if (state.loop) {
          state.progressSec = 0;
          renderProgress();
          save();
          return;
        }
        nextTrack(true);
        return;
      }

      renderProgress();
      // gak perlu save terlalu sering; tapi biar "persist" lumayan:
      // save tiap ~1 detik
      if (Math.floor(state.progressSec * 4) % 4 === 0) save();
    }, 250);
  }

  function stopTicker() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = null;
  }

  function setTrackByIndex(i, { autoplay = true, resetProgress = true } = {}) {
    const n = state.playlist.length || 1;
    state.index = ((i % n) + n) % n;
    if (resetProgress) state.progressSec = 0;
    renderTrack();
    autoplay ? play() : pause();
    save();
  }

  function nextTrack(fromAutoEnd = false) {
    const n = state.playlist.length || 1;
    if (n <= 1) return;

    if (state.shuffle) {
      // simpan current utk prev stack
      state.shuffleHistory.push(state.index);

      let next = state.index;
      // cari random yg beda
      for (let tries = 0; tries < 10; tries++) {
        const cand = Math.floor(Math.random() * n);
        if (cand !== state.index) { next = cand; break; }
      }
      setTrackByIndex(next, { autoplay: true, resetProgress: true });
      return;
    }

    setTrackByIndex(state.index + 1, { autoplay: true, resetProgress: true });
  }

  function prevTrack() {
    const n = state.playlist.length || 1;
    if (n <= 1) return;

    if (state.shuffle && state.shuffleHistory.length) {
      const prev = state.shuffleHistory.pop();
      setTrackByIndex(prev, { autoplay: true, resetProgress: true });
      return;
    }

    setTrackByIndex(state.index - 1, { autoplay: true, resetProgress: true });
  }

function openQueue() {
  if (!$qDrawer || !$qOverlay) return;
  $qOverlay.hidden = false;
  $qDrawer.classList.add("open");
  $qDrawer.setAttribute("aria-hidden", "false");
  renderQueue();
}

function closeQueue() {
  if (!$qDrawer || !$qOverlay) return;
  $qDrawer.classList.remove("open");
  $qDrawer.setAttribute("aria-hidden", "true");
  $qOverlay.hidden = true;
}

function renderQueue(){
  if (!$qList) return;

  const list = state.playlist || [];
  $qList.innerHTML = "";

  list.forEach((t, i) => {
    const item = document.createElement("div");
    item.className = "q-item" + (i === state.index ? " is-current" : "");

    const cover = document.createElement("div");
    cover.className = "q-cover";
    if (t.coverCss) cover.style.background = t.coverCss;

    const meta = document.createElement("div");
    meta.className = "q-meta";

    const name = document.createElement("div");
    name.className = "q-name";
    name.textContent = t.title || "-";

    const artist = document.createElement("div");
    artist.className = "q-artist";
    artist.textContent = t.artist || "-";

    meta.appendChild(name);
    meta.appendChild(artist);

    const dur = document.createElement("div");
    dur.className = "q-dur";
    dur.textContent = fmtTime(t.duration || 200);

    const rm = document.createElement("button");
    rm.className = "q-remove";
    rm.type = "button";
    rm.title = "Remove from queue";
    rm.textContent = "✕";

    // click item = play track
    item.addEventListener("click", () => {
      setTrackByIndex(i, { autoplay: true, resetProgress: true });
      renderQueue();
    });

    // remove track
    rm.addEventListener("click", (e) => {
      e.stopPropagation();

      const removingCurrent = (i === state.index);
      state.playlist.splice(i, 1);

      // adjust index
      if (state.playlist.length === 0) {
        state.index = 0;
        state.progressSec = 0;
        pause();
        renderTrack();
        renderQueue();
        save();
        return;
      }

      if (removingCurrent) {
        // kalau hapus current, tetap di index yang sama (yang sekarang jadi track berikutnya)
        state.index = Math.min(i, state.playlist.length - 1);
        state.progressSec = 0;
        renderTrack();
        play();
      } else {
        // kalau hapus sebelum current, index current geser -1
        if (i < state.index) state.index = Math.max(0, state.index - 1);
        renderTrack();
      }

      renderQueue();
      save();
    });

    item.appendChild(cover);
    item.appendChild(meta);
    item.appendChild(dur);
    item.appendChild(rm);

    $qList.appendChild(item);

    item.draggable = true;
    item.dataset.index = String(i);

    item.addEventListener("dragstart", (e) => {
    item.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(i)); // source index
    });

    item.addEventListener("dragend", () => {
    item.classList.remove("dragging");
    // bersihin highlight drag-over
    $qList?.querySelectorAll(".q-item.drag-over").forEach(el => el.classList.remove("drag-over"));
    });

    item.addEventListener("dragover", (e) => {
    e.preventDefault(); // wajib supaya bisa drop
    item.classList.add("drag-over");
    });

    item.addEventListener("dragleave", () => {
    item.classList.remove("drag-over");
    });

    item.addEventListener("drop", (e) => {
    e.preventDefault();
    item.classList.remove("drag-over");

    const from = parseInt(e.dataTransfer.getData("text/plain") || "-1", 10);
    const to   = parseInt(item.dataset.index || "-1", 10);
    if (from < 0 || to < 0 || from === to) return;

    // simpan track current biar tidak “loncat” setelah reorder
    const cur = state.playlist[state.index];

    moveItem(state.playlist, from, to);

    // cari lagi posisi track current berdasarkan reference object
    // (karena objeknya sama, index akan ketemu)
    const newIndex = state.playlist.indexOf(cur);
    state.index = newIndex >= 0 ? newIndex : clamp(state.index, 0, state.playlist.length - 1);

    save();
    renderTrack();
    renderQueue();
    });
  });
} 

  // ---------- bindings ----------
  function bindControls() {
    $btnPlay?.addEventListener("click", togglePlay);
    $btnNext?.addEventListener("click", () => nextTrack(false));
    $btnPrev?.addEventListener("click", prevTrack);

    $btnShuffle?.addEventListener("click", () => {
      state.shuffle = !state.shuffle;
      if (!state.shuffle) state.shuffleHistory = [];
      setActiveBtn($btnShuffle, state.shuffle);
      save();
    });

    $btnLoop?.addEventListener("click", () => {
      state.loop = !state.loop;
      setActiveBtn($btnLoop, state.loop);
      save();
    });

    // volume pop
    $btnVolume?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!$volPop) return;
      $volPop.hidden = !$volPop.hidden;
    });

    document.addEventListener("click", () => {
      if ($volPop) $volPop.hidden = true;
    });

    $volPop?.addEventListener("click", (e) => e.stopPropagation());

    $volSlider?.addEventListener("input", () => {
      state.volume = clamp(parseInt($volSlider.value || "0", 10), 0, 100);
      applyVolumeUI();
      save();
    });

    // queue button
    const $btnQueue = $player.querySelector('[data-action="queue"]');
    $btnQueue?.addEventListener("click", (e) => {
    e.stopPropagation();
    openQueue();
    });

    $qClose?.addEventListener("click", closeQueue);
    $qOverlay?.addEventListener("click", closeQueue);

    // esc close
    document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeQueue();
    });
  }

  function bindRecentlyPlayedClick() {
    document.querySelectorAll(".mini").forEach(($mini) => {
      const pick = () => {
        const title  = ($mini.querySelector(".mini-title")?.textContent || "").trim();
        const artist = ($mini.querySelector(".mini-sub")?.textContent || "").trim();

        let coverCss = "";
        const $mc = $mini.querySelector(".mini-cover");
        if ($mc) {
          const cs = getComputedStyle($mc);
          coverCss = cs.background || cs.backgroundImage || "";
        }

        // cari by title (stabil walau index playlist berubah)
        const idx = state.playlist.findIndex(t => (t.title || "").trim() === title);

        if (idx >= 0) {
          setTrackByIndex(idx, { autoplay: true, resetProgress: true });
        } else {
          // kalau belum ada di playlist (mis. beda page), tambahin ke akhir
          state.playlist.push({
            title,
            artist,
            coverCss,
            duration: 160 + Math.floor(Math.random() * 90),
          });
          setTrackByIndex(state.playlist.length - 1, { autoplay: true, resetProgress: true });
          save();
        }
      };

      $mini.addEventListener("click", (e) => {
        e.preventDefault();
        pick();
      });

      const $miniPlay = $mini.querySelector(".mini-play");
      $miniPlay?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        pick();
      });
    });
  }

  function bindFeaturedPlay(){
    const btn = document.getElementById("featuredPlay");
    if (!btn) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();

      const title = btn.dataset.title || "Gym Fuel";
      const artist = btn.dataset.artist || "Workout";
      const coverCss = btn.dataset.cover || "";

      // pastikan lagu ini ada di playlist, kalau belum, masukin depan
      const idx = state.playlist.findIndex(t => t.title === title);
      if (idx >= 0) {
        setTrackByIndex(idx, { autoplay: true, resetProgress: true });
      } else {
        state.playlist.unshift({
          title,
          artist,
          coverCss,
          duration: 170 + Math.floor(Math.random() * 80),
        });
        setTrackByIndex(0, { autoplay: true, resetProgress: true });
        save();
      }
    });
  }

  function fmtTime(sec){
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2,"0")}`;
  }

    function bindFeaturedCarousel(){
    const root = document.getElementById("featuredCarousel");
    const track = document.getElementById("featuredTrack");
    if (!root || !track) return;

    const slides = Array.from(track.querySelectorAll(".featured-slide"));
    const allDots = Array.from(root.querySelectorAll(".featured-dots .dot"));

    let idx = 0;
    let timer = null;

    function syncDots(){
        allDots.forEach(d => {
        const dotIdx = parseInt(d.dataset.dot || "0", 10);
        d.classList.toggle("is-active", dotIdx === idx);
        });
    }

    function applyCover(){
        const active = slides[idx];
        const coverCss = active?.dataset.cover || "";
        const coverEl = active?.querySelector(".featured-cover");
        if (coverEl && coverCss) coverEl.style.background = coverCss;
    }

    function go(i){
        idx = (i + slides.length) % slides.length;
        track.style.transform = `translateX(${-idx * 100}%)`;
        syncDots();
        applyCover();
    }

    function start(){
        stop();
        timer = setInterval(() => go(idx + 1), 5000);
    }
    function stop(){
        if (timer) clearInterval(timer);
        timer = null;
    }

    // dots click
    allDots.forEach(d => {
        d.addEventListener("click", () => {
        const to = parseInt(d.dataset.dot || "0", 10);
        go(to);
        start();
        });
    });

    // play on active slide
    root.querySelectorAll(".featured-play").forEach(btn => {
        btn.addEventListener("click", (e) => {
        e.preventDefault();

        const active = slides[idx];
        const title = active.dataset.title || "Featured";
        const artist = active.dataset.artist || "";
        const coverCss = active.dataset.cover || "";

        const found = state.playlist.findIndex(t => (t.title || "").trim() === title.trim());
        if (found >= 0) {
            setTrackByIndex(found, { autoplay: true, resetProgress: true });
        } else {
            state.playlist.unshift({
            title,
            artist,
            coverCss,
            duration: 170 + Math.floor(Math.random() * 80),
            });
            setTrackByIndex(0, { autoplay: true, resetProgress: true });
            save();
        }
        });
    });

    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);

    go(0);
    start();
    }

    function bindSeekBar(){
    if (!$pBar) return;

    let isSeeking = false;

    function seekFromClientX(clientX){
        const rect = $pBar.getBoundingClientRect();
        const x = clamp(clientX - rect.left, 0, rect.width);
        const ratio = rect.width ? (x / rect.width) : 0;

        const t = state.playlist[state.index];
        const dur = t?.duration || 200;

        state.progressSec = ratio * dur;
        renderProgress();
        save();
    }

    // click to seek
    $pBar.addEventListener("click", (e) => {
        seekFromClientX(e.clientX);
    });

    // drag / scrub
    $pBar.addEventListener("mousedown", (e) => {
        isSeeking = true;
        seekFromClientX(e.clientX);
        e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
        if (!isSeeking) return;
        seekFromClientX(e.clientX);
    });

    document.addEventListener("mouseup", () => {
        isSeeking = false;
    });
    }

// ---------- init ----------
state.playlist = getPlaylistFromPage();
load();

// kalau playlist kosong/beda page, refresh playlist tapi pertahankan track jika ketemu by title
const fresh = getPlaylistFromPage();
if (fresh.length) {
  const curTitle = state.playlist[state.index]?.title || "";
  state.playlist = fresh;
  const found = fresh.findIndex(t => t.title === curTitle);
  if (found >= 0) state.index = found;
  state.index = clamp(state.index, 0, fresh.length - 1);
}

state.volume = clamp(state.volume ?? 80, 0, 100);
state.progressSec = clamp(state.progressSec ?? 0, 0, 999999);

/* ✅ INSERT DI SINI */
const req = localStorage.getItem("ms_play_request");
if (req) {
  localStorage.removeItem("ms_play_request");
  const { title, artist } = JSON.parse(req);

  let idx = state.playlist.findIndex(t => (t.title || "") === title);

  // kalau ga ada di page ini, tambahin biar bisa diputar
  if (idx < 0) {
    state.playlist.unshift({
      title,
      artist,
      duration: 180,
      coverCss: "linear-gradient(135deg, rgba(34,192,139,.25), rgba(8,12,16,.85))"
    });
    idx = 0;
    save();
  }

  setTrackByIndex(idx, { autoplay: true, resetProgress: true });
}
/* ✅ END INSERT */

bindControls();
bindRecentlyPlayedClick();
bindFeaturedCarousel();
bindSeekBar();
renderTrack();

if (state.isPlaying) startTicker();
})();