const $ = id => document.getElementById(id);

const games = [
  {name:"Retro Bowl",category:"sports",icon:"🏈",url:"https://retrobowl.me/"},
  {name:"Basketball Stars",category:"sports",icon:"🏀",url:"https://www.crazygames.com/game/basketball-stars"},
  {name:"Drift Hunters",category:"sports",icon:"🏎️",url:"https://www.drifthunters.com/"},
  {name:"Slope",category:"arcade",icon:"🔵",url:"https://slopegame.online/"},
  {name:"Space Runner",category:"arcade",icon:"🚀",url:"games/space-runner/index.html"},
  {name:"BuildNow GG",category:"arcade",icon:"🏗️",url:"https://buildnow.gg/"},
  {name:"Pac-Man",category:"arcade",icon:"🟡",url:"https://www.google.com/search?q=play+pacman"},
  {name:"Crossy Road",category:"arcade",icon:"🐔",url:"https://www.crazygames.com/game/crossy-road"},
  {name:"2048",category:"puzzle",icon:"🔢",url:"https://play2048.co/"},
  {name:"Mahjong",category:"puzzle",icon:"🀄",url:"https://www.mahjong.com/"},
  {name:"Chess",category:"strategy",icon:"♟️",url:"https://www.chess.com/play"},
  {name:"Checkers",category:"strategy",icon:"🔴",url:"https://www.crazygames.com/game/checkers"},
  {name:"Little Alchemy 2",category:"creative",icon:"🧪",url:"https://littlealchemy2.com/"},
  {name:"Minecraft Classic",category:"creative",icon:"🟩",url:"https://classic.minecraft.net/"},
  {name:"Fireboy & Watergirl",category:"puzzle",icon:"🔥",url:"https://www.crazygames.com/game/fireboy-and-watergirl-forest-temple"},
  {name:"Google Snake",category:"arcade",icon:"🐍",url:"https://www.google.com/search?q=google+snake+game"},
  {name:"Run 3",category:"arcade",icon:"🚀",url:"https://www.coolmathgames.com/0-run-3"},
  {name:"Tetris",category:"puzzle",icon:"🧩",url:"https://tetris.com/play-tetris"}
];

const STORAGE_KEY = "zer0gravity-settings-v2";
const FAVORITES_KEY = "zer0gravity-favorites-v2";
const RECENT_KEY = "zer0gravity-recent-v2";

function getSaved(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save settings:", error);
  }
}

function notify(message) {
  const toast = $("zg-toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

/* NAVIGATION */

function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const target = $("page-" + name);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  if (name === "favorites") renderFavorites();
  if (name === "recent") renderRecent();

  if (window.innerWidth <= 800) {
    $("sidebar").classList.add("closed");
  }

  window.scrollTo({top: 0, behavior: "smooth"});
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

$("menu-toggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("closed");
});

if (window.innerWidth <= 800) {
  $("sidebar").classList.add("closed");
}

/* GAME LIBRARY */

function getFavorites() {
  return getSaved(FAVORITES_KEY, []);
}

function getRecent() {
  return getSaved(RECENT_KEY, []);
}

function isFavorite(name) {
  return getFavorites().includes(name);
}

function toggleFavorite(name) {
  let favorites = getFavorites();

  if (favorites.includes(name)) {
    favorites = favorites.filter(item => item !== name);
    notify("Removed from favorites");
  } else {
    favorites.push(name);
    notify("Added to favorites!");
  }

  saveData(FAVORITES_KEY, favorites);
  renderGames();
  renderFavorites();
  renderRecent();
  renderHomeRecent();
}

function addRecent(name) {
  let recent = getRecent().filter(item => item !== name);
  recent.unshift(name);
  recent = recent.slice(0, 12);
  saveData(RECENT_KEY, recent);
  renderHomeRecent();
}

function gameCard(game) {
  const saved = isFavorite(game.name);

  return `
    <article class="game-card">
      <div class="game-art">${game.icon}</div>
      <div class="game-info">
        <h3>${game.name}</h3>
        <p>${game.category.charAt(0).toUpperCase() + game.category.slice(1)}</p>
        <div class="game-bottom">
          <button class="play-btn" data-play="${game.name}">PLAY ↗</button>
          <button class="favorite-btn ${saved ? "saved" : ""}" data-fav="${game.name}" aria-label="Toggle favorite">${saved ? "★" : "☆"}</button>
        </div>
      </div>
    </article>
  `;
}

function renderGrid(elementId, list) {
  const element = $(elementId);
  if (!element) return;

  element.innerHTML = list.map(gameCard).join("");

  element.querySelectorAll("[data-play]").forEach(button => {
    button.addEventListener("click", () => openGame(button.dataset.play));
  });

  element.querySelectorAll("[data-fav]").forEach(button => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.fav));
  });
}

function renderGames() {
  const search = $("game-search").value.toLowerCase().trim();
  const category = $("game-category").value;

  const filtered = games.filter(game => {
    const matchesSearch = game.name.toLowerCase().includes(search);
    const matchesCategory = category === "all" || game.category === category;
    return matchesSearch && matchesCategory;
  });

  renderGrid("games-grid", filtered);
  $("game-count").textContent = `${filtered.length} games available`;
}

function renderFavorites() {
  const favorites = getFavorites();
  const list = games.filter(game => favorites.includes(game.name));

  renderGrid("favorites-grid", list);
  $("favorites-empty").style.display = list.length ? "none" : "block";
}

function renderRecent() {
  const recent = getRecent();
  const list = recent.map(name => games.find(game => game.name === name)).filter(Boolean);

  renderGrid("recent-grid", list);
  $("recent-empty").style.display = list.length ? "none" : "block";
}

function renderHomeRecent() {
  const recent = getRecent();
  const list = recent.slice(0, 4).map(name => games.find(game => game.name === name)).filter(Boolean);
  renderGrid("home-recent", list);
}

function openGame(name) {
  const game = games.find(item => item.name === name);
  if (!game) return;

  $("player-title").textContent = game.name;
  $("game-frame").src = game.url;
  $("game-open").onclick = () => window.open(game.url, "_blank", "noopener");
  $("game-fullscreen").onclick = () => {
    const frame = $("game-frame");
    if (frame.requestFullscreen) frame.requestFullscreen();
  };

  addRecent(name);
  showPage("player");
}

$("game-search").addEventListener("input", renderGames);
$("game-category").addEventListener("change", renderGames);

/* BROWSER */

let currentBrowserUrl = "";

function openBrowserUrl(value) {
  let url = value.trim();
  if (!url) return;

  if (!/^https?:\/\//i.test(url)) {
    if (url.includes(".") && !url.includes(" ")) {
      url = "https://" + url;
    } else {
      url = "https://www.google.com/search?q=" + encodeURIComponent(url);
    }
  }

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      notify("That address is not supported.");
      return;
    }
  } catch {
    notify("Please enter a valid website or search.");
    return;
  }

  currentBrowserUrl = url;
  $("browser-url").value = url;
  $("browser-label").textContent = url;
  $("browser-frame").src = url;
}

$("browser-form").addEventListener("submit", event => {
  event.preventDefault();
  openBrowserUrl($("browser-url").value);
});

document.querySelectorAll("[data-url]").forEach(button => {
  button.addEventListener("click", () => openBrowserUrl(button.dataset.url));
});

$("browser-open").addEventListener("click", () => {
  if (currentBrowserUrl) {
    window.open(currentBrowserUrl, "_blank", "noopener");
  } else {
    notify("Enter a website first.");
  }
});

/* SETTINGS */

let settings = getSaved(STORAGE_KEY, {
  accent: "#36a8ff",
  background: "default",
  particleCount: 65,
  particleSpeed: 3,
  glow: true,
  compact: false,
  animations: true,
  greeting: "Explore Beyond."
});

function applySettings() {
  document.documentElement.style.setProperty("--accent", settings.accent);

  document.body.classList.remove(
    "bg-midnight", "bg-purple", "bg-black",
    "no-glow", "compact", "no-animations"
  );

  if (settings.background !== "default") {
    document.body.classList.add("bg-" + settings.background);
  }

  if (!settings.glow) document.body.classList.add("no-glow");
  if (settings.compact) document.body.classList.add("compact");
  if (!settings.animations) document.body.classList.add("no-animations");

  $("background-select").value = settings.background;
  $("particle-count").value = settings.particleCount;
  $("particle-speed").value = settings.particleSpeed;
  $("particle-count-value").textContent = settings.particleCount;
  $("particle-speed-value").textContent = settings.particleSpeed;
  $("glow-toggle").checked = settings.glow;
  $("compact-toggle").checked = settings.compact;
  $("animation-toggle").checked = settings.animations;
  $("greeting-input").value = settings.greeting;
  $("greeting").textContent = settings.greeting;

  document.querySelectorAll(".color-dot").forEach(dot => {
    dot.classList.toggle("selected", dot.dataset.color === settings.accent);
  });

  updateParticleCount();
}

function saveSettings() {
  saveData(STORAGE_KEY, settings);
  applySettings();
}

document.querySelectorAll(".color-dot").forEach(button => {
  button.addEventListener("click", () => {
    settings.accent = button.dataset.color;
    saveSettings();
  });
});

$("background-select").addEventListener("change", event => {
  settings.background = event.target.value;
  saveSettings();
});

$("particle-count").addEventListener("input", event => {
  settings.particleCount = Number(event.target.value);
  $("particle-count-value").textContent = settings.particleCount;
  updateParticleCount();
  saveData(STORAGE_KEY, settings);
});

$("particle-speed").addEventListener("input", event => {
  settings.particleSpeed = Number(event.target.value);
  $("particle-speed-value").textContent = settings.particleSpeed;
  saveData(STORAGE_KEY, settings);
});

$("glow-toggle").addEventListener("change", event => {
  settings.glow = event.target.checked;
  saveSettings();
});

$("compact-toggle").addEventListener("change", event => {
  settings.compact = event.target.checked;
  saveSettings();
});

$("animation-toggle").addEventListener("change", event => {
  settings.animations = event.target.checked;
  saveSettings();
});

$("greeting-save").addEventListener("click", () => {
  const value = $("greeting-input").value.trim();
  settings.greeting = value || "Explore Beyond.";
  saveSettings();
  notify("Greeting updated!");
});

$("reset-settings").addEventListener("click", () => {
  settings = {
    accent: "#36a8ff",
    background: "default",
    particleCount: 65,
    particleSpeed: 3,
    glow: true,
    compact: false,
    animations: true,
    greeting: "Explore Beyond."
  };

  saveSettings();
  notify("Settings reset!");
});

/* PARTICLES */

const canvas = $("particles");
const ctx = canvas.getContext("2d");

let particleArray = [];
let canvasWidth = 0;
let canvasHeight = 0;
let animationFrame = null;

function resizeCanvas() {
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(canvasWidth * ratio);
  canvas.height = Math.floor(canvasHeight * ratio);
  canvas.style.width = canvasWidth + "px";
  canvas.style.height = canvasHeight + "px";

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  updateParticleCount();
}

function createParticle() {
  return {
    x: Math.random() * canvasWidth,
    y: Math.random() * canvasHeight,
    radius: Math.random() * 2 + .5,
    vx: (Math.random() - .5) * .35,
    vy: (Math.random() - .5) * .35,
    alpha: Math.random() * .55 + .2
  };
}

function updateParticleCount() {
  const wanted = Number(settings.particleCount) || 65;

  while (particleArray.length < wanted) {
    particleArray.push(createParticle());
  }

  if (particleArray.length > wanted) {
    particleArray.length = wanted;
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const speed = (Number(settings.particleSpeed) || 3) * .35;

  for (const particle of particleArray) {
    particle.x += particle.vx * speed;
    particle.y += particle.vy * speed;

    if (particle.x < 0) particle.x = canvasWidth;
    if (particle.x > canvasWidth) particle.x = 0;
    if (particle.y < 0) particle.y = canvasHeight;
    if (particle.y > canvasHeight) particle.y = 0;

    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(87,180,255,${particle.alpha})`;
    ctx.fill();
  }

  animationFrame = requestAnimationFrame(animateParticles);
}

window.addEventListener("resize", resizeCanvas);

/* MUSIC PLAYER */

let currentAudioUrl = null;

$("music-file").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);

  currentAudioUrl = URL.createObjectURL(file);
  $("music-audio").src = currentAudioUrl;
  $("track-name").textContent = file.name;
  $("music-status").textContent = "Your selected track is ready.";
  $("album-art").textContent = "♫";
  $("music-audio").load();

  notify("Music loaded!");
});

/* WEATHER */

function weatherDescription(code) {
  if (code === 0) return ["☀️", "Clear sky"];
  if ([1, 2].includes(code)) return ["🌤️", "Mostly clear"];
  if (code === 3) return ["☁️", "Cloudy"];
  if ([45, 48].includes(code)) return ["🌫️", "Foggy"];
  if ([51, 53, 55, 56, 57].includes(code)) return ["🌦️", "Drizzle"];
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ["🌧️", "Rain"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["❄️", "Snow"];
  if ([95, 96, 99].includes(code)) return ["⛈️", "Thunderstorm"];
  return ["🌡️", "Current conditions"];
}

async function loadWeather(city) {
  if (!city.trim()) {
    notify("Enter a city first.");
    return;
  }

  $("weather-place").textContent = "Loading...";
  $("weather-description").textContent = "Getting current weather...";

  try {
    const geoResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!geoResponse.ok) throw new Error("Could not search for that city.");

    const geoData = await geoResponse.json();
    const place = geoData.results && geoData.results[0];

    if (!place) throw new Error("City not found. Try another spelling.");

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph`
    );

    if (!weatherResponse.ok) throw new Error("Weather service unavailable.");

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    const [icon, description] = weatherDescription(current.weather_code);

    $("weather-icon").textContent = icon;
    $("weather-temp").textContent = Math.round(current.temperature_2m) + "°F";
    $("weather-place").textContent = `${place.name}, ${place.admin1 || place.country || ""}`;
    $("weather-description").textContent = description;
    $("weather-wind").textContent = Math.round(current.wind_speed_10m) + " mph";
    $("weather-humidity").textContent = current.relative_humidity_2m + "%";
    $("weather-updated").textContent = "Updated: " + current.time.replace("T", " ");

  } catch (error) {
    $("weather-place").textContent = "Weather unavailable";
    $("weather-description").textContent = error.message;
    notify(error.message);
  }
}

$("weather-form").addEventListener("submit", event => {
  event.preventDefault();
  loadWeather($("weather-city").value);
});

/* CLOCK */

function updateClock() {
  $("clock").textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

/* STARTUP */

function startWebsite() {
  applySettings();
  resizeCanvas();
  renderGames();
  renderFavorites();
  renderRecent();
  renderHomeRecent();
  updateClock();

  if (animationFrame) cancelAnimationFrame(animationFrame);
  animateParticles();

  setInterval(updateClock, 1000);

  setTimeout(() => {
    $("loading-screen").classList.add("hidden");
  }, 1100);
}

startWebsite();
