(function () {
  const btn = document.getElementById("btnFilter");
  const dd  = document.getElementById("filterDD");
  if (!btn || !dd) return;

  function open(){ dd.hidden = false; }
  function close(){ dd.hidden = true; }

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dd.hidden ? open() : close();
  });

  // klik di dalam dropdown jangan nutup
  dd.addEventListener("click", (e) => e.stopPropagation());

  // klik di luar => tutup
  document.addEventListener("click", close);

  // chip navigate (Workout/Pop/Chill/Focus)
  dd.querySelectorAll("[data-genre]").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      const g = chip.dataset.genre || "Workout";
      openGenreInHome(g);
      dd.hidden = true;
    });
  });
})();

function esc(s){
  return String(s).replace(/[&<>"']/g, m => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[m]));
}
function escAttr(s){ return esc(s).replace(/"/g, "&quot;"); }

function openGenreInHome(genre){
  const view  = document.getElementById("genreView");
  const main  = document.getElementById("genreMain");
  const title = document.getElementById("genreHeroTitle");
  const sub   = document.getElementById("genreHeroSub");
  const back  = document.getElementById("genreBack");
  const home  = document.getElementById("homeView"); // optional kalau ada wrapper

  if (!view || !main) return;

  const DB = {
    Workout: [
      { artist: "Aster", songs: ["Midnight Pine", "Pulse Run", "Core Drive", "Neon Sprint", "Last Rep"] },
      { artist: "Echo",  songs: ["Greenline", "Power Lane", "Fast Track", "Circuit Mode", "Finish Strong"] },
    ],
    Pop: [
      { artist: "Maroon 5", songs: ["Sugar Rush", "City Lights", "Neon Smile", "Weekend", "Pop Vibes"] },
      { artist: "Akon",     songs: ["Bounce", "Low Key", "Sunset", "Stay", "Bright Mood"] },
    ],
    Chill: [
      { artist: "Drift", songs: ["Soft Static", "Late Fog", "Slow Tide", "Cloud Room", "Warm Noise"] },
      { artist: "Pine",  songs: ["Pine Night Sessions", "Forest Haze", "Calm Neon", "Quiet City", "Moon Sleep"] },
    ],
    Focus: [
      { artist: "Lo-fi", songs: ["Deep Work", "Minimal Lines", "Flow State", "Silent Keys", "Study Lamp"] },
      { artist: "Mono",  songs: ["Clear Mind", "Small Wins", "Long Form", "Calm Desk", "No Distractions"] },
    ],
  };

  const rows = DB[genre] || DB.Workout;

  if (title) title.textContent = genre;
const recoSub = document.getElementById("genreRecoSub");
if (recoSub) recoSub.textContent = `Top picks for ${genre.toLowerCase()} vibes`;

  main.innerHTML = rows.map(r => {
    const pills = r.songs.map(s => `
      <div class="track-pill" data-title="${escAttr(s)}" data-artist="${escAttr(r.artist)}">
        <div class="track-pill-left">
          <div class="track-pill-dot"></div>
          <div style="min-width:0;">
            <div class="track-pill-title">${esc(s)}</div>
            <div class="track-pill-sub">${esc(r.artist)}</div>
          </div>
        </div>
        <div class="track-pill-btn">▶</div>
      </div>
    `).join("");

    return `
    <div class="artist-card">
        <div class="artist-head">
        <div class="artist-avatar"></div>
        <div>
            <div class="artist-name">${esc(r.artist)}</div>
            <div class="artist-meta">${esc(genre)} • ${r.songs.length} tracks</div>
        </div>

        <div class="artist-badge">Recommended</div>
        </div>
        ${pills}
    </div>
    `;
  }).join("");

  // show genre view, hide home view (kalau ada)
  view.hidden = false;
  if (home) home.hidden = true;

  // back button
  back?.addEventListener("click", () => {
    view.hidden = true;
    if (home) home.hidden = false;
  }, { once: true });

  // play request (biar player.js nangkep)
  main.querySelectorAll(".track-pill").forEach(el => {
    el.addEventListener("click", () => {
      const t = el.dataset.title || "";
      const a = el.dataset.artist || "";
      localStorage.setItem("ms_play_request", JSON.stringify({ title: t, artist: a }));
      location.reload();
    });
  });

  view.scrollIntoView({ behavior: "smooth", block: "start" });
}