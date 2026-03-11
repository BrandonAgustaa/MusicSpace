(function(){
  const params = new URLSearchParams(location.search);
  const genre = (params.get("genre") || "Workout").trim();

  const $title = document.getElementById("genreTitle");
  const $sub   = document.getElementById("genreSub");
  const $wrap  = document.getElementById("genreWrap");

  if (!$wrap) return;

  if ($title) $title.textContent = `Genre: ${genre}`;
  if ($sub)   $sub.textContent = "Artists & tracks curated for you";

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

$wrap.innerHTML = rows.map((row) => {
  const list = row.songs.map((s) => {
    return `
      <div class="genre-track" data-title="${escAttr(s)}" data-artist="${escAttr(row.artist)}">
        <div class="genre-track-left">
          <div class="genre-track-dot"></div>
          <div class="genre-track-text">
            <div class="genre-track-title">${esc(s)}</div>
            <div class="genre-track-artist">${esc(row.artist)}</div>
          </div>
        </div>

        <div class="genre-track-btn" title="Play">▶</div>
      </div>
    `;
  }).join("");

  return `
    <section class="genre-artist">
      <div class="genre-artist-top">
        <div class="genre-artist-name">${esc(row.artist)}</div>
        <div class="genre-artist-meta">${esc(genre)} • 5 tracks</div>
      </div>
      <div class="genre-tracks">${list}</div>
    </section>
  `;
}).join("");

$wrap.querySelectorAll(".genre-track").forEach((row) => {
  row.addEventListener("click", () => {
    const title = row.dataset.title || "";
    const artist = row.dataset.artist || "";
    localStorage.setItem("ms_play_request", JSON.stringify({ title, artist }));
    location.href = "../index.html";
  });
});

if ($title) $title.textContent = genre;
const $badge = document.getElementById("genreBadge");
if ($badge) $badge.textContent = "Genre";

  // klik play -> balik ke home lalu autoplay via localStorage
  $wrap.querySelectorAll(".mini-play").forEach((btn) => {
    btn.addEventListener("click", () => {
      const title = btn.dataset.title || "";
      const artist = btn.dataset.artist || "";
      localStorage.setItem("ms_play_request", JSON.stringify({ title, artist }));
      location.href = "../index.html";
    });
  });

  function esc(s){
    return String(s).replace(/[&<>"']/g, m => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[m]));
  }
  function escAttr(s){
    // untuk data-attr (sama aja cukup escape quotes)
    return esc(s).replace(/"/g, "&quot;");
  }
})();