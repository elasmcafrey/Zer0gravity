const $ = id => document.getElementById(id);

const on = (id, event, handler) => {
  const element = $(id);
  if (element) element.addEventListener(event, handler);
  return element;
};

const setText = (id, value) => {
  const element = $(id);
  if (element) element.textContent = value;
};

const setDisabled = (id, value) => {
  const element = $(id);
  if (element) element.disabled = value;
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[char]);

// =====================================
// SUPABASE CONNECTION
// =====================================

const SUPABASE_URL = "https://gfiwmixybteornxhorhz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_sjNM6uMpg5jFXS9gNikn8Q_KvFgaFPX";

let supabaseClient = null;

if (window.supabase?.createClient) {
  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
} else {
  console.error("ZER0CHAT: Supabase library could not load.");
}

// =====================================
// GAMES
// =====================================

const games = [
  {
    name: "Space Runner",
    category: "arcade",
    icon: "🚀",
    url: "games/space-runner/index.html"
  }
];

const STORAGE_KEY = "zer0gravity-settings-v2";
const FAVORITES_KEY = "zer0gravity-favorites-v2";
const RECENT_KEY = "zer0gravity-recent-v2";

const DEFAULT_SETTINGS = {
  accent: "#36a8ff",
  background: "default",
  particleCount: 65,
  particleSpeed: 3,
  glow: true,
  compact: false,
  animations: true,
  greeting: "Explore Beyond."
};

function getSaved(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn("Could not read saved data:", error);
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Could not save data:", error);
    notify("Could not save changes. Check your browser storage.");
    return false;
  }
}

function getValidSettings(saved) {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    return { ...DEFAULT_SETTINGS };
  }

  const backgrounds = ["default", "midnight", "purple", "black"];

  return {
    accent: /^#[0-9a-f]{6}$/i.test(saved.accent)
      ? saved.accent
      : DEFAULT_SETTINGS.accent,

    background: backgrounds.includes(saved.background)
      ? saved.background
      : "default",

    particleCount: Number.isFinite(Number(saved.particleCount))
      ? Math.max(0, Math.min(200, Number(saved.particleCount)))
      : DEFAULT_SETTINGS.particleCount,

    particleSpeed: Number.isFinite(Number(saved.particleSpeed))
      ? Math.max(0, Math.min(10, Number(saved.particleSpeed)))
      : DEFAULT_SETTINGS.particleSpeed,

    glow: typeof saved.glow === "boolean"
      ? saved.glow
      : DEFAULT_SETTINGS.glow,

    compact: typeof saved.compact === "boolean"
      ? saved.compact
      : DEFAULT_SETTINGS.compact,

    animations: typeof saved.animations === "boolean"
      ? saved.animations
      : DEFAULT_SETTINGS.animations,

    greeting: typeof saved.greeting === "string"
      ? saved.greeting.slice(0, 80)
      : DEFAULT_SETTINGS.greeting
  };
}

let settings = getValidSettings(
  getSaved(STORAGE_KEY, DEFAULT_SETTINGS)
);

// =====================================
// NOTIFICATIONS
// =====================================

function notify(message) {
  const toast = $("zg-toast");
  if (!toast) return;

  toast.textContent = String(message);
  toast.classList.add("show");

  clearTimeout(notify.timer);

  notify.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

// =====================================
// NAVIGATION
// =====================================

function showPage(name) {
  const target = $("page-" + name);

  if (!target) {
    console.warn("Page not found:", name);
    return;
  }

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  target.classList.add("active");

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === name
    );
  });

  if (name === "favorites") renderFavorites();
  if (name === "recent") renderRecent();

  if (name === "chat" && chatState.user) {
    refreshChatLists();
  }

  target.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Close the mobile sidebar after navigation.
  if (window.innerWidth <= 800) {
    document.body.classList.add("sidebar-collapsed");
  }
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

// =====================================
// SIDEBAR
// =====================================

const menuToggle = $("menu-toggle");

menuToggle?.addEventListener("click", () => {
  document.body.classList.toggle("sidebar-collapsed");
});

if (window.innerWidth <= 800) {
  document.body.classList.add("sidebar-collapsed");
}

// =====================================
// ALL APPS LAUNCHER
// =====================================

const appsOverlay = $("apps-overlay");
const allAppsButton = $("all-apps-btn");
const dockAppsButton = $("dock-all-apps-btn");
const appsCloseButton = $("apps-close");

function openAppsLauncher() {
  if (!appsOverlay) return;

  appsOverlay.hidden = false;
  document.body.classList.add("apps-open");
}

function closeAppsLauncher() {
  if (!appsOverlay) return;

  appsOverlay.hidden = true;
  document.body.classList.remove("apps-open");
}

allAppsButton?.addEventListener("click", openAppsLauncher);
dockAppsButton?.addEventListener("click", openAppsLauncher);
appsCloseButton?.addEventListener("click", closeAppsLauncher);

appsOverlay?.addEventListener("click", event => {
  if (event.target === appsOverlay) {
    closeAppsLauncher();
  }
});

document.querySelectorAll("[data-launch-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.launchPage);
    closeAppsLauncher();
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (appsOverlay && !appsOverlay.hidden) {
      closeAppsLauncher();
    }

    if ($("chat-modal") && !$("chat-modal").hidden) {
      closeChatModal();
    }
  }
});

// =====================================
// GAME LIBRARY
// =====================================

function getFavorites() {
  const saved = getSaved(FAVORITES_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

function getRecent() {
  const saved = getSaved(RECENT_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

function isFavorite(name) {
  return getFavorites().includes(name);
}

function toggleFavorite(name) {
  let favorites = getFavorites();

  if (favorites.includes(name)) {
    favorites = favorites.filter(item => item !== name);
    notify("Removed from favorites.");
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
      <div class="game-card-art">${escapeHTML(game.icon)}</div>

      <div class="game-card-body">
        <h3>${escapeHTML(game.name)}</h3>
        <p>${escapeHTML(
          game.category.charAt(0).toUpperCase() +
          game.category.slice(1)
        )}</p>

        <div class="game-card-actions">
          <button data-play="${escapeHTML(game.name)}">
            PLAY ↗
          </button>

          <button
            data-fav="${escapeHTML(game.name)}"
            aria-label="${saved ? "Remove from" : "Add to"} favorites"
            aria-pressed="${saved}"
          >
            ${saved ? "★" : "☆"}
          </button>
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
    button.addEventListener("click", () => {
      openGame(button.dataset.play);
    });
  });

  element.querySelectorAll("[data-fav]").forEach(button => {
    button.addEventListener("click", () => {
      toggleFavorite(button.dataset.fav);
    });
  });
}

function renderGames() {
  const search = $("game-search")?.value.toLowerCase().trim() || "";
  const category = $("game-category")?.value || "all";

  const filtered = games.filter(game => {
    const matchesSearch = game.name.toLowerCase().includes(search);
    const matchesCategory =
      category === "all" || game.category === category;

    return matchesSearch && matchesCategory;
  });

  renderGrid("games-grid", filtered);
  setText("game-count", `${filtered.length} games available`);
}

function renderFavorites() {
  const list = games.filter(game =>
    getFavorites().includes(game.name)
  );

  renderGrid("favorites-grid", list);

  const empty = $("favorites-empty");
  if (empty) empty.style.display = list.length ? "none" : "block";
}

function renderRecent() {
  const list = getRecent()
    .map(name => games.find(game => game.name === name))
    .filter(Boolean);

  renderGrid("recent-grid", list);

  const empty = $("recent-empty");
  if (empty) empty.style.display = list.length ? "none" : "block";
}

function renderHomeRecent() {
  const list = getRecent()
    .slice(0, 4)
    .map(name => games.find(game => game.name === name))
    .filter(Boolean);

  renderGrid("home-recent", list);
}

function openGame(name) {
  const game = games.find(item => item.name === name);
  if (!game) return;

  const frame = $("game-frame");
  if (!frame) {
    notify("The game player is unavailable.");
    return;
  }

  setText("player-title", game.name);
  frame.src = game.url;

  const openButton = $("game-open");
  if (openButton) {
    openButton.onclick = () => {
      window.open(game.url, "_blank", "noopener,noreferrer");
    };
  }

  const fullscreenButton = $("game-fullscreen");
  if (fullscreenButton) {
    fullscreenButton.onclick = async () => {
      try {
        await frame.requestFullscreen();
      } catch {
        notify("Could not enter fullscreen.");
      }
    };
  }

  addRecent(name);
  showPage("player");
}

on("game-search", "input", renderGames);
on("game-category", "change", renderGames);

// =====================================
// MOVIES
// =====================================

document.querySelectorAll(".movie-platform").forEach(card => {
  card.addEventListener("click", () => {
    const link = card.getAttribute("href");
    if (link) window.open(link, "_blank", "noopener,noreferrer");
  });
});

// =====================================
// BROWSER
// =====================================

let currentBrowserUrl = "";

function openBrowserUrl(value) {
  let url = String(value || "").trim();
  if (!url) return;

  if (!/^https?:\/\//i.test(url)) {
    url = url.includes(".") && !/\s/.test(url)
      ? "https://" + url
      : "https://www.google.com/search?q=" + encodeURIComponent(url);
  }

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      notify("That address is not supported.");
      return;
    }

    url = parsed.href;
  } catch {
    notify("Please enter a valid website or search.");
    return;
  }

  currentBrowserUrl = url;

  const address = $("browser-url");
  const label = $("browser-label");
  const frame = $("browser-frame");

  if (address) address.value = url;
  if (label) label.textContent = url;

  if (frame) {
    frame.src = url;
  } else {
    notify("The browser frame is unavailable.");
  }
}

on("browser-form", "submit", event => {
  event.preventDefault();
  openBrowserUrl($("browser-url")?.value);
});

document.querySelectorAll("[data-url]").forEach(button => {
  button.addEventListener("click", () => {
    openBrowserUrl(button.dataset.url);
  });
});

on("browser-open", "click", () => {
  if (currentBrowserUrl) {
    window.open(currentBrowserUrl, "_blank", "noopener,noreferrer");
  } else {
    notify("Enter a website first.");
  }
});

// =====================================
// SETTINGS
// =====================================

function applySettings() {
  document.documentElement.style.setProperty("--accent", settings.accent);

  const rgb = settings.accent.match(/[0-9a-f]{2}/gi)?.map(value =>
    parseInt(value, 16)
  ) || [54, 168, 255];

  document.documentElement.style.setProperty(
    "--accent-rgb",
    rgb.join(", ")
  );

  document.body.classList.remove(
    "bg-midnight",
    "bg-purple",
    "bg-black",
    "no-glow",
    "compact-mode",
    "no-animations"
  );

  if (settings.background !== "default") {
    document.body.classList.add("bg-" + settings.background);
  }

  if (!settings.glow) document.body.classList.add("no-glow");
  if (settings.compact) document.body.classList.add("compact-mode");
  if (!settings.animations) document.body.classList.add("no-animations");

  const background = $("background-select");
  if (background) background.value = settings.background;

  const count = $("particle-count");
  if (count) count.value = settings.particleCount;

  const speed = $("particle-speed");
  if (speed) speed.value = settings.particleSpeed;

  setText("particle-count-value", settings.particleCount);
  setText("particle-speed-value", settings.particleSpeed);

  if ($("glow-toggle")) $("glow-toggle").checked = settings.glow;
  if ($("compact-toggle")) $("compact-toggle").checked = settings.compact;
  if ($("animation-toggle")) $("animation-toggle").checked = settings.animations;

  if ($("greeting-input")) $("greeting-input").value = settings.greeting;

  setText("greeting", settings.greeting);

  document.querySelectorAll(".color-dot").forEach(dot => {
    dot.classList.toggle(
      "active",
      dot.dataset.color === settings.accent
    );
  });

  updateParticleCount();
  restartParticleAnimation();
}

function saveSettings() {
  saveData(STORAGE_KEY, settings);
  applySettings();
}

document.querySelectorAll(".color-dot").forEach(button => {
  button.addEventListener("click", () => {
    const color = button.dataset.color;
    if (!/^#[0-9a-f]{6}$/i.test(color || "")) return;

    settings.accent = color;
    saveSettings();
  });
});

on("background-select", "change", event => {
  const allowed = ["default", "midnight", "purple", "black"];
  if (!allowed.includes(event.target.value)) return;

  settings.background = event.target.value;
  saveSettings();
});

on("particle-count", "input", event => {
  settings.particleCount = Math.max(
    0,
    Math.min(200, Number(event.target.value) || 0)
  );

  setText("particle-count-value", settings.particleCount);
  updateParticleCount();
  saveData(STORAGE_KEY, settings);
});

on("particle-speed", "input", event => {
  settings.particleSpeed = Math.max(
    0,
    Math.min(10, Number(event.target.value) || 0)
  );

  setText("particle-speed-value", settings.particleSpeed);
  saveData(STORAGE_KEY, settings);
});

on("glow-toggle", "change", event => {
  settings.glow = event.target.checked;
  saveSettings();
});

on("compact-toggle", "change", event => {
  settings.compact = event.target.checked;
  saveSettings();
});

on("animation-toggle", "change", event => {
  settings.animations = event.target.checked;
  saveSettings();
});

on("greeting-save", "click", () => {
  settings.greeting =
    $("greeting-input")?.value.trim().slice(0, 80) ||
    DEFAULT_SETTINGS.greeting;

  saveSettings();
  typeWelcomeMessage();
  notify("Greeting updated!");
});

on("reset-settings", "click", () => {
  settings = { ...DEFAULT_SETTINGS };
  saveSettings();
  typeWelcomeMessage();
  notify("Settings reset!");
});

// =====================================
// PARTICLES
// =====================================

const canvas = $("particles");
const ctx = canvas?.getContext("2d") || null;

let particleArray = [];
let canvasWidth = 0;
let canvasHeight = 0;
let animationFrame = null;

const reducedMotion = window.matchMedia?.(
  "(prefers-reduced-motion: reduce)"
);

function resizeCanvas() {
  if (!canvas || !ctx) return;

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
    radius: Math.random() * 1.6 + 0.3,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    alpha: Math.random() * 0.65 + 0.15
  };
}

function updateParticleCount() {
  const wanted = Math.max(
    0,
    Math.min(200, Number(settings.particleCount) || 0)
  );

  while (particleArray.length < wanted) {
    particleArray.push(createParticle());
  }

  if (particleArray.length > wanted) {
    particleArray.length = wanted;
  }
}

function drawParticles() {
  if (!ctx) return;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  for (const particle of particleArray) {
    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = `rgba(160,205,255,${particle.alpha})`;
    ctx.fill();
  }
}

function animateParticles() {
  if (!ctx || !canvas) return;

  if (
    document.hidden ||
    !settings.animations ||
    reducedMotion?.matches
  ) {
    drawParticles();
    animationFrame = null;
    return;
  }

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const speed = (Number(settings.particleSpeed) || 0) * 0.35;

  for (const particle of particleArray) {
    particle.x += particle.vx * speed;
    particle.y += particle.vy * speed;

    if (particle.x < 0) particle.x = canvasWidth;
    if (particle.x > canvasWidth) particle.x = 0;
    if (particle.y < 0) particle.y = canvasHeight;
    if (particle.y > canvasHeight) particle.y = 0;

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = `rgba(160,205,255,${particle.alpha})`;
    ctx.fill();
  }

  animationFrame = requestAnimationFrame(animateParticles);
}

function restartParticleAnimation() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }

  if (
    settings.animations &&
    !reducedMotion?.matches &&
    !document.hidden
  ) {
    animateParticles();
  } else {
    drawParticles();
  }
}

window.addEventListener("resize", resizeCanvas);
document.addEventListener("visibilitychange", restartParticleAnimation);
reducedMotion?.addEventListener?.("change", restartParticleAnimation);

// =====================================
// MUSIC PLAYER
// =====================================

let currentAudioUrl = null;

on("music-file", "change", event => {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("audio/")) {
    notify("Please choose a valid audio file.");
    event.target.value = "";
    return;
  }

  const audio = $("music-audio");
  if (!audio) return;

  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
  }

  currentAudioUrl = URL.createObjectURL(file);
  audio.src = currentAudioUrl;

  setText("track-name", file.name);
  setText("music-status", "Your selected track is ready.");

  audio.load();
  notify("Music loaded!");
});

on("music-audio", "error", () => {
  setText("music-status", "This audio file could not be played.");
});

window.addEventListener("beforeunload", () => {
  if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
});

// =====================================
// WEATHER
// =====================================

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

let weatherRequestId = 0;

async function loadWeather(city) {
  city = String(city || "").trim();

  if (!city) {
    notify("Enter a city first.");
    return;
  }

  const requestId = ++weatherRequestId;

  setText("weather-place", "Loading...");
  setText("weather-description", "Getting current weather...");

  try {
    const geoResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!geoResponse.ok) throw new Error("Could not search for that city.");

    const geoData = await geoResponse.json();
    if (requestId !== weatherRequestId) return;

    const place = geoData.results?.[0];
    if (!place) throw new Error("City not found. Try another spelling.");

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph`
    );

    if (!weatherResponse.ok) throw new Error("Weather service unavailable.");

    const weatherData = await weatherResponse.json();
    if (requestId !== weatherRequestId) return;

    const current = weatherData.current;
    if (!current) throw new Error("Weather data was unavailable.");

    const [icon, description] = weatherDescription(current.weather_code);

    setText("weather-icon", icon);
    setText("weather-temp", Math.round(current.temperature_2m) + "°F");
    setText(
      "weather-place",
      `${place.name}, ${place.admin1 || place.country || ""}`
    );
    setText("weather-description", description);
    setText("weather-wind", Math.round(current.wind_speed_10m) + " mph");
    setText("weather-humidity", current.relative_humidity_2m + "%");
    setText("weather-updated", "Updated: " + current.time.replace("T", " "));

  } catch (error) {
    if (requestId !== weatherRequestId) return;

    setText("weather-place", "Weather unavailable");
    setText("weather-description", error.message || "Something went wrong.");
    notify(error.message || "Could not load weather.");
  }
}

on("weather-form", "submit", event => {
  event.preventDefault();
  loadWeather($("weather-city")?.value);
});

// =====================================
// CLOCK
// =====================================

function updateClock() {
  const clock = $("clock");
  if (!clock) return;

  clock.textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

// =====================================
// WELCOME MESSAGE
// =====================================

function typeWelcomeMessage() {
  const heading = $("greeting");
  if (!heading) return;

  const message = settings.greeting || DEFAULT_SETTINGS.greeting;

  heading.classList.remove("typing");

  if (!settings.animations || reducedMotion?.matches) {
    heading.textContent = message;
    return;
  }

  heading.textContent = "";
  heading.classList.add("typing");

  let index = 0;

  function typeNext() {
    if (!heading.isConnected) return;

    if (index < message.length) {
      heading.textContent += message.charAt(index);
      index++;
      setTimeout(typeNext, 28);
    } else {
      heading.classList.remove("typing");
    }
  }
  typeNext();
}

// =====================================
// ZER0CHAT
// =====================================

const chatState = {
  user: null,
  profile: null,
  current: null,
  messagesChannel: null,
  authBusy: false,
  messageBusy: false,
  modalBusy: false,
  modalKind: "group",
  selectionVersion: 0,
  messageRequestVersion: 0
};

let knownChannels = [];
/* =========================================
   ZER0CHAT — ONLINE PRESENCE
   ========================================= */

let chatPresenceChannel = null;

function renderOnlineMembers(entries = []) {
  const container = $("chat-online-list");
  const count = $("chat-online-count");

  if (!container) return;

  const uniqueUsers = new Map();

  entries.forEach(entry => {
    if (entry.user_id) {
      uniqueUsers.set(entry.user_id, entry);
    }
  });

  const users = [...uniqueUsers.values()];

  if (count) count.textContent = users.length;

  if (!users.length) {
    container.innerHTML = `
      <p class="chat-muted">Nobody is online yet.</p>
    `;
    return;
  }

  container.innerHTML = users.map(user => `
    <div class="chat-online-user">
      <div class="chat-online-avatar">
        ${escapeHTML(chatInitial(user.username))}
        <span class="chat-online-dot"></span>
      </div>
      <span class="chat-online-name">
        ${escapeHTML(user.username || "Member")}
      </span>
    </div>
  `).join("");
}

async function startChatPresence() {
  if (!supabaseClient || !chatState.user) return;

  if (chatPresenceChannel) {
    await supabaseClient.removeChannel(chatPresenceChannel);
    chatPresenceChannel = null;
  }

  const user = chatState.user;
  const username = chatState.profile?.username || "Member";

  const channel = supabaseClient.channel("zer0chat-presence", {
    config: {
      presence: {
        key: user.id
      }
    }
  });

  chatPresenceChannel = channel;

  channel
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const entries = Object.values(state).flat();

      renderOnlineMembers(entries);
    })
    .subscribe(async status => {
      if (status === "SUBSCRIBED") {
        await channel.track({
          user_id: user.id,
          username,
          online_at: new Date().toISOString()
        });
      }
    });
}

async function stopChatPresence() {
  if (!chatPresenceChannel || !supabaseClient) return;

  const channel = chatPresenceChannel;
  chatPresenceChannel = null;

  await supabaseClient.removeChannel(channel);

  renderOnlineMembers([]);
}

/* =========================================
   ZER0CHAT — TOP SHORTCUTS
   ========================================= */

let chatLastMainConversation = null;

on("chat-dms-toggle", "click", async () => {
  const layout = $("chat-layout");
  const button = $("chat-dms-toggle");

  if (!layout || !button) return;

  if (layout.classList.contains("dm-mode")) {
    layout.classList.remove("dm-mode");
    const dmScreen = $("chat-dm-screen");
if (dmScreen) dmScreen.hidden = true;
    button.setAttribute("aria-expanded", "false");

    if (chatLastMainConversation) {
      await selectConversation(chatLastMainConversation);
    }

    return;
  }

  if (chatState.current?.kind !== "dm") {
    chatLastMainConversation = chatState.current;
  }

  layout.classList.add("dm-mode");
  const dmScreen = $("chat-dm-screen");
if (dmScreen) dmScreen.hidden = false;
  button.setAttribute("aria-expanded", "true");

  await refreshChatLists();
});

on("chat-streak-btn", "click", () => {
  notify("Daily Streaks are coming soon!");
});

on("chat-leaderboard-btn", "click", () => {
  notify("The ZER0CHAT leaderboard is coming soon!");
});

on("chat-balance-btn", "click", () => {
  notify("Your virtual ZC balance: 0 ZC");
});

on("chat-profile-btn", "click", () => {
  notify("Profile customization is coming soon!");
});
function chatReady() {
  if (!supabaseClient) {
    notify("ZER0CHAT could not connect. Please refresh the page.");
    return false;
  }

  return true;
}

function setStatus(elementId, message, type = "") {
  const el = $(elementId);
  if (!el) return;

  el.textContent = message;
  el.className = "chat-status" + (type ? " " + type : "");
}

function chatInitial(value) {
  const cleaned = String(value || "?").trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() : "?";
}

function setChatSignedIn(isSignedIn) {
  const auth = $("chat-auth");
  const layout = $("chat-layout");

  if (auth) auth.hidden = isSignedIn;
  if (layout) layout.hidden = !isSignedIn;
}

function usernameToAuthEmail(username) {
  return username.trim().toLowerCase() + "@zer0chat.example.com";
}

// =====================================
// PROFILE
// =====================================

async function ensureProfile(user, preferredUsername) {
  if (!chatReady()) throw new Error("Chat is unavailable.");

  const metadataName = user.user_metadata?.username;

  let username = String(
    preferredUsername ||
    metadataName ||
    user.email?.split("@")[0] ||
    "member"
  )
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 24)
    .toLowerCase();

  if (username.length < 3) {
    username = "member" + user.id.slice(0, 5);
  }

  const { data: existing, error: readError } =
    await supabaseClient
      .from("profiles")
      .select("id,username")
      .eq("id", user.id)
      .maybeSingle();

  if (readError) {
    throw new Error("Profile lookup failed: " + readError.message);
  }

  let profile = existing;

  if (!profile) {
    const { data, error } = await supabaseClient
      .from("profiles")
      .insert({
        id: user.id,
        username
      })
      .select("id,username")
      .single();

    if (error) {
      const retry = await supabaseClient
        .from("profiles")
        .select("id,username")
        .eq("id", user.id)
        .maybeSingle();

      if (retry.error || !retry.data) {
        throw new Error("Profile creation failed: " + error.message);
      }

      profile = retry.data;
    } else {
      profile = data;
    }
  }

  chatState.profile = profile;

  setText("chat-my-name", profile.username);
  setText("chat-my-avatar", chatInitial(profile.username));

  return profile;
}

// =====================================
// CREATE ACCOUNT
// =====================================

async function chatSignUp() {
  if (chatState.authBusy || !chatReady()) return;

  const username = $("chat-username")?.value.trim() || "";
  const normalizedUsername = username.toLowerCase();
  const password = $("chat-password")?.value || "";

  if (
    username.length < 3 ||
    username.length > 24 ||
    !/^[a-zA-Z0-9_-]+$/.test(username)
  ) {
    setStatus(
      "chat-auth-status",
      "Username must be 3–24 characters and use letters, numbers, _ or -.",
      "error"
    );
    return;
  }

  if (password.length < 6) {
    setStatus(
      "chat-auth-status",
      "Your password must contain at least 6 characters.",
      "error"
    );
    return;
  }

  chatState.authBusy = true;
  setDisabled("chat-signup", true);
  setDisabled("chat-login", true);

  setStatus("chat-auth-status", "Checking username...");

  try {
    const { data: usernameTaken, error: checkError } =
      await supabaseClient.rpc("username_is_taken", {
        check_username: normalizedUsername
      });

    if (checkError) throw checkError;

    if (usernameTaken) {
      throw new Error("That username is already taken. Choose another one.");
    }

    setStatus("chat-auth-status", "Creating your account...");

    const { data, error } = await supabaseClient.auth.signUp({
      email: usernameToAuthEmail(normalizedUsername),
      password,
      options: {
        data: {
          username: normalizedUsername
        }
      }
    });

    if (error) throw error;

    if (!data.user || !data.session) {
      setStatus(
        "chat-auth-status",
        "Account created, but no session was returned. Check whether email confirmation is enabled in Supabase.",
        "error"
      );
      return;
    }

    chatState.user = data.user;

    await ensureProfile(data.user, normalizedUsername);

    setChatSignedIn(true);
    await initializeChat();

    setStatus("chat-auth-status", "");
    notify("Welcome to ZER0CHAT!");

  } catch (error) {
    console.error("ZER0CHAT signup error:", error);

    setStatus(
      "chat-auth-status",
      error.message || "Could not create account.",
      "error"
    );

  } finally {
    chatState.authBusy = false;
    setDisabled("chat-signup", false);
    setDisabled("chat-login", false);
  }
}

// =====================================
// SIGN IN
// =====================================

async function chatSignIn() {
  if (chatState.authBusy || !chatReady()) return;

  const username = $("chat-username")?.value.trim() || "";
  const password = $("chat-password")?.value || "";

  if (
    username.length < 3 ||
    username.length > 24 ||
    !/^[a-zA-Z0-9_-]+$/.test(username)
  ) {
    setStatus("chat-auth-status", "Enter a valid username.", "error");
    return;
  }

  if (!password) {
    setStatus("chat-auth-status", "Enter your password.", "error");
    return;
  }

  chatState.authBusy = true;
  setDisabled("chat-login", true);
  setDisabled("chat-signup", true);

  setStatus("chat-auth-status", "Signing in...");

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: usernameToAuthEmail(username),
      password
    });

    if (error) throw error;

    chatState.user = data.user;

    await ensureProfile(data.user);

    setChatSignedIn(true);
    await initializeChat();

    setStatus("chat-auth-status", "");
    notify("Signed in!");

  } catch (error) {
    console.error("ZER0CHAT sign-in error:", error);

    setStatus(
      "chat-auth-status",
      error.message || "Could not sign in.",
      "error"
    );

  } finally {
    chatState.authBusy = false;
    setDisabled("chat-login", false);
    setDisabled("chat-signup", false);
  }
}

// =====================================
// SIGN OUT
// =====================================

async function chatSignOut() {
  if (!chatReady()) return;

  try {
    await removeMessageSubscription();
    await stopChatPresence();
    
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;

    chatState.user = null;
    chatState.profile = null;
    chatState.current = null;
    chatState.selectionVersion++;
    chatState.messageRequestVersion++;

    setChatSignedIn(false);

    const messages = $("chat-messages");

    if (messages) {
      messages.innerHTML = `
        <div class="chat-empty-state">
          <div>✦</div>
          <h3>Signed out</h3>
          <p>Sign in again to return to the community.</p>
        </div>
      `;
    }

    notify("Signed out.");

  } catch (error) {
    notify("Could not sign out: " + error.message);
  }
}

// =====================================
// AUTH BUTTONS
// =====================================

on("chat-signup", "click", chatSignUp);
on("chat-login", "click", chatSignIn);
on("chat-logout", "click", chatSignOut);

on("chat-password", "keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    chatSignIn();
  }
});

// =====================================
// INITIALIZE CHAT
// =====================================

async function initializeChat() {
  if (!chatReady() || !chatState.user) return;

  const userId = chatState.user.id;
  setChatSignedIn(true);
  
  try {
    await startChatPresence();
    await refreshChatLists();

    if (chatState.user?.id !== userId) return;

    const { data: channels, error } = await supabaseClient
      .from("conversations")
      .select("id,name,kind,created_by,created_at")
      .eq("kind", "channel")
      .order("created_at", { ascending: true });

    if (error) throw error;

    knownChannels = channels || [];

    if (chatState.user?.id !== userId) return;

    renderChatList("chat-channel-list", knownChannels, "channel");

    if (knownChannels.length) {
      const currentStillExists = knownChannels.some(
        channel => channel.id === chatState.current?.id
      );

      if (!currentStillExists) {
        await selectConversation(knownChannels[0]);
      }
    } else {
      const list = $("chat-channel-list");

      if (list) {
        list.innerHTML = `
          <p class="chat-muted">
            No public channels found. Check that the general channel exists in Supabase.
          </p>
        `;
      }

      chatState.current = null;
    }

  } catch (error) {
    console.error("Chat initialization error:", error);
    showChatError("Could not initialize chat: " + error.message);
  }
}

// =====================================
// REFRESH CHAT LISTS
// =====================================

async function refreshChatLists() {
  if (!chatReady() || !chatState.user) return;

  const userId = chatState.user.id;

  const { data: memberships, error: memberError } =
    await supabaseClient
      .from("conversation_members")
      .select("conversation_id,user_id,role")
      .eq("user_id", userId);

  if (memberError) {
    console.warn("Could not load memberships:", memberError.message);
    notify("Could not refresh your conversation list.");
    return;
  }

  if (chatState.user?.id !== userId) return;

  const ids = (memberships || []).map(row => row.conversation_id);

  if (!ids.length) {
    const privateList = $("chat-private-list");
    const dmList = $("chat-dm-list");

    if (privateList) {
      privateList.innerHTML = `<p class="chat-muted">No private groups yet.</p>`;
    }

    if (dmList) {
      dmList.innerHTML = `<p class="chat-muted">No DMs yet.</p>`;
    }

    return;
  }

  const { data: conversations, error } = await supabaseClient
    .from("conversations")
    .select("id,name,kind,created_by,created_at")
    .in("id", ids)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("Could not load conversations:", error.message);
    return;
  }

  if (chatState.user?.id !== userId) return;

  const groups = (conversations || []).filter(item => item.kind === "group");
  const dms = (conversations || []).filter(item => item.kind === "dm");

  renderChatList("chat-private-list", groups, "group");
  renderChatList("chat-dm-list", dms, "dm");
}

// =====================================
// RENDER CHAT LIST
// =====================================

function renderChatList(elementId, conversations, kind) {
  const container = $(elementId);
  if (!container) return;

  if (!conversations.length) {
    container.innerHTML = `
      <p class="chat-muted">
        ${
          kind === "channel"
            ? "No channels found."
            : kind === "group"
              ? "No private groups yet."
              : "No DMs yet."
        }
      </p>
    `;
    return;
  }

  container.innerHTML = conversations.map(item => {
    const active = chatState.current?.id === item.id ? " active" : "";

    const symbol =
      kind === "channel" ? "#" :
      kind === "group" ? "◆" : "@";

    return `
      <button
        class="chat-list-item${active}"
        data-conversation-id="${escapeHTML(item.id)}"
        type="button"
      >
        <span class="chat-list-symbol">${symbol}</span>
        ${escapeHTML(
          item.name ||
          (kind === "dm" ? "Direct message" : "Untitled")
        )}
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-conversation-id]").forEach(button => {
    button.addEventListener("click", async () => {
      const conversation = conversations.find(
        item => item.id === button.dataset.conversationId
      );

      if (conversation) await selectConversation(conversation);
    });
  });
}

// =====================================
// SELECT CONVERSATION
// =====================================

async function selectConversation(conversation) {
  if (!conversation || !chatState.user) return;

  const selectionId = ++chatState.selectionVersion;

  chatState.current = conversation;
  chatState.messageRequestVersion++;

  const isChannel = conversation.kind === "channel";
  const isGroup = conversation.kind === "group";

  setText(
    "chat-current-type",
    isChannel ? "PUBLIC CHANNEL" :
    isGroup ? "PRIVATE GROUP" : "DIRECT MESSAGE"
  );

  setText(
    "chat-current-symbol",
    isChannel ? "#" : isGroup ? "◆" : "@"
  );

  setText("chat-current-name", conversation.name || "Conversation");

  setText(
    "chat-current-description",
    isChannel
      ? "A public space for the community."
      : isGroup
        ? "Private space — visible only to group members."
        : "A private direct conversation."
  );

  const input = $("chat-message-input");

  if (input) {
    input.placeholder =
      "Message " +
      (isChannel ? "#" : "") +
      (conversation.name || "conversation") +
      "...";

    input.disabled = false;
  }

  setDisabled("chat-send", false);

  renderChatList("chat-channel-list", knownChannels, "channel");

  await loadMessages(selectionId);

  if (selectionId !== chatState.selectionVersion) return;

  await subscribeToMessages(selectionId);

  if (selectionId !== chatState.selectionVersion) return;

  refreshChatLists();
}

// =====================================
// LOAD MESSAGES
// =====================================

async function loadMessages(selectionId = chatState.selectionVersion) {
  if (!chatState.current || !chatState.user) return;

  const conversationId = chatState.current.id;
  const requestId = ++chatState.messageRequestVersion;

  const container = $("chat-messages");

  if (container) {
    container.innerHTML = `
      <div class="chat-empty-state">
        <div>…</div>
        <h3>Loading messages</h3>
        <p>Connecting to the conversation.</p>
      </div>
    `;
  }

  try {
    const { data, error } = await supabaseClient
      .from("messages")
      .select("id,conversation_id,sender_id,content,created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(150);

    if (error) throw error;

    if (
      requestId !== chatState.messageRequestVersion ||
      selectionId !== chatState.selectionVersion ||
      chatState.current?.id !== conversationId
    ) {
      return;
    }

    const senderIds = [
      ...new Set((data || []).map(message => message.sender_id))
    ];

    let profiles = [];

    if (senderIds.length) {
      const result = await supabaseClient
        .from("profiles")
        .select("id,username")
        .in("id", senderIds);

      if (!result.error) profiles = result.data || [];
    }

    if (
      requestId !== chatState.messageRequestVersion ||
      selectionId !== chatState.selectionVersion ||
      chatState.current?.id !== conversationId
    ) {
      return;
    }

    const names = new Map(
      profiles.map(profile => [profile.id, profile.username])
    );

    renderMessages(data || [], names);

  } catch (error) {
    if (
      requestId !== chatState.messageRequestVersion ||
      selectionId !== chatState.selectionVersion
    ) {
      return;
    }

    showChatError("Could not load messages: " + error.message);
  }
}

// =====================================
// RENDER MESSAGES
// =====================================

function renderMessages(messages, names = new Map()) {
  const container = $("chat-messages");
  if (!container) return;

  if (!messages.length) {
    container.innerHTML = `
      <div class="chat-empty-state">
        <div>✦</div>
        <h3>This is the beginning</h3>
        <p>Send the first message in this conversation.</p>
      </div>
    `;
    return;
  }

  const wasNearBottom =
    container.scrollHeight - container.scrollTop - container.clientHeight < 100;

  container.innerHTML = messages.map(message => {
    const username =
      names.get(message.sender_id) ||
      (
        message.sender_id === chatState.user?.id
          ? chatState.profile?.username
          : "Member"
      ) ||
      "Member";

    const date = message.created_at
      ? new Date(message.created_at)
      : new Date();

    const time = Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit"
        });

    return `
      <article
        class="chat-message"
        data-message-id="${escapeHTML(message.id)}"
      >
        <div class="chat-message-avatar">
          ${escapeHTML(chatInitial(username))}
        </div>

        <div class="chat-message-body">
          <div class="chat-message-meta">
            <b>${escapeHTML(username)}</b>
            <time>${escapeHTML(time)}</time>
          </div>

          <p class="chat-message-text">${escapeHTML(message.content)}</p>
        </div>
      </article>
    `;
  }).join("");

  if (wasNearBottom) {
    container.scrollTop = container.scrollHeight;
  }
}

// =====================================
// CHAT ERRORS
// =====================================

function showChatError(message) {
  const container = $("chat-messages");
  if (!container) return;

  container.innerHTML = `
    <div class="chat-message-error">
      ${escapeHTML(message)}
    </div>
  `;
}

// =====================================
// REALTIME MESSAGES
// =====================================

async function removeMessageSubscription() {
  if (!supabaseClient || !chatState.messagesChannel) return;

  const channel = chatState.messagesChannel;
  chatState.messagesChannel = null;

  try {
    await supabaseClient.removeChannel(channel);
  } catch (error) {
    console.warn("Could not remove old chat subscription:", error);
  }
}

async function subscribeToMessages(
  selectionId = chatState.selectionVersion
) {
  await removeMessageSubscription();

  if (
    !chatState.current ||
    !chatState.user ||
    selectionId !== chatState.selectionVersion
  ) {
    return;
  }

  const conversationId = chatState.current.id;

  const channel = supabaseClient
    .channel("messages-" + conversationId)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "messages",
        filter: "conversation_id=eq." + conversationId
      },
      async payload => {
        if (
          selectionId !== chatState.selectionVersion ||
          chatState.current?.id !== conversationId
        ) {
          return;
        }

        if (payload.eventType === "INSERT") {
          const message = payload.new;
          const container = $("chat-messages");
          if (!container) return;

          const alreadyShown = [
            ...container.querySelectorAll(".chat-message")
          ].some(item => item.dataset.messageId === String(message.id));

          if (alreadyShown) return;

          let username = "Member";

          if (message.sender_id === chatState.user?.id) {
            username = chatState.profile?.username || "Member";
          } else {
            const { data: profile, error } = await supabaseClient
              .from("profiles")
              .select("id,username")
              .eq("id", message.sender_id)
              .maybeSingle();

            if (
              selectionId !== chatState.selectionVersion ||
              chatState.current?.id !== conversationId
            ) {
              return;
            }

            if (!error && profile?.username) {
              username = profile.username;
            }
          }

          appendSingleMessage(message, username);
        } else {
          await loadMessages(selectionId);
        }
      }
    );

  chatState.messagesChannel = channel;

  channel.subscribe(status => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      console.warn("Chat realtime connection:", status);
    }
  });
}

// =====================================
// APPEND MESSAGE
// =====================================

function appendSingleMessage(message, username) {
  const container = $("chat-messages");
  if (!container) return;

  const alreadyShown = [
    ...container.querySelectorAll(".chat-message")
  ].some(item => item.dataset.messageId === String(message.id));

  if (alreadyShown) return;

  const wasNearBottom =
    container.scrollHeight - container.scrollTop - container.clientHeight < 120;

  container.querySelector(".chat-empty-state")?.remove();

  const article = document.createElement("article");
  article.className = "chat-message";
  article.dataset.messageId = message.id;

  const avatar = document.createElement("div");
  avatar.className = "chat-message-avatar";
  avatar.textContent = chatInitial(username);

  const body = document.createElement("div");
  body.className = "chat-message-body";

  const meta = document.createElement("div");
  meta.className = "chat-message-meta";

  const author = document.createElement("b");
  author.textContent = username;

  const time = document.createElement("time");
  const date = new Date(message.created_at || Date.now());

  time.textContent = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
      });

  const text = document.createElement("p");
  text.className = "chat-message-text";
  text.textContent = message.content;

  meta.append(author, time);
  body.append(meta, text);
  article.append(avatar, body);

  container.append(article);

  if (wasNearBottom) {
    container.scrollTop = container.scrollHeight;
  }
}

// =====================================
// SEND MESSAGE
// =====================================

async function sendChatMessage(event) {
  event.preventDefault();

  if (
    chatState.messageBusy ||
    !chatState.user ||
    !chatState.current ||
    !chatReady()
  ) {
    return;
  }

  const input = $("chat-message-input");
  const sendButton = $("chat-send");

  if (!input) return;

  const content = input.value.trim();
  if (!content) return;

  if (content.length > 2000) {
    notify("Messages must be 2,000 characters or less.");
    return;
  }

  const conversationId = chatState.current.id;
  const senderId = chatState.user.id;

  chatState.messageBusy = true;
  if (sendButton) sendButton.disabled = true;

  input.value = "";

  try {
    const { error } = await supabaseClient
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content
      });

    if (error) throw error;

  } catch (error) {
    if (
      chatState.current?.id === conversationId &&
      input.value.trim() === ""
    ) {
      input.value = content;
    }

    notify("Message could not send: " + error.message);

  } finally {
    chatState.messageBusy = false;

    if (sendButton) {
      sendButton.disabled = !chatState.current || !chatState.user;
    }
  }
}

on("chat-message-form", "submit", sendChatMessage);

on("chat-refresh", "click", async () => {
  if (chatState.current) await loadMessages();
});

// =====================================
// CREATE PRIVATE GROUP OR DM
// =====================================

function openChatModal(kind) {
  chatState.modalKind = kind;

  const isDM = kind === "dm";

  setText(
    "chat-modal-kicker",
    isDM ? "DIRECT MESSAGE" : "PRIVATE COMMUNITY"
  );

  setText(
    "chat-modal-title",
    isDM ? "Start a direct message" : "Create a private group"
  );

  setText(
    "chat-modal-description",
    isDM
      ? "Enter the exact username of the person you want to message."
      : "Create a private space and optionally invite someone by username."
  );

  setText(
    "chat-name-label",
    isDM ? "Their username" : "Group name"
  );

  const nameInput = $("chat-new-name");

  if (nameInput) {
    nameInput.placeholder = isDM ? "Username" : "e.g. Project Crew";
    nameInput.value = "";
  }

  const inviteInput = $("chat-invite-username");
  if (inviteInput) inviteInput.value = "";

  const inviteLabel = $("chat-invite-label");
  const inviteField = $("chat-invite-username");

  if (inviteLabel) inviteLabel.style.display = isDM ? "none" : "block";
  if (inviteField) inviteField.style.display = isDM ? "none" : "block";

  setText(
    "chat-modal-help",
    isDM
      ? "The other person must already have a ZER0CHAT account."
      : "Only members can see a private group."
  );

  setText("chat-modal-create", isDM ? "START DM" : "CREATE GROUP");
  setStatus("chat-modal-status", "");

  const modal = $("chat-modal");
  if (modal) modal.hidden = false;

  nameInput?.focus();
}

function closeChatModal() {
  const modal = $("chat-modal");
  if (modal) modal.hidden = true;
}

on("chat-create-group", "click", () => openChatModal("group"));
on("chat-create-dm", "click", () => openChatModal("dm"));
on("chat-modal-close", "click", closeChatModal);

on("chat-modal", "click", event => {
  if (event.target === $("chat-modal")) {
    closeChatModal();
  }
});

// =====================================
// CREATE CONVERSATION
// =====================================

async function createPrivateConversation() {
  if (
    chatState.modalBusy ||
    !chatState.user ||
    !chatReady()
  ) {
    return;
  }

  const kind = chatState.modalKind;
  const nameValue = $("chat-new-name")?.value.trim() || "";
  const inviteName = $("chat-invite-username")?.value.trim() || "";

  if (!nameValue) {
    setStatus(
      "chat-modal-status",
      kind === "dm" ? "Enter a username." : "Enter a group name.",
      "error"
    );
    return;
  }

  if (kind === "group" && nameValue.length > 50) {
    setStatus(
      "chat-modal-status",
      "Group names must be 50 characters or less.",
      "error"
    );
    return;
  }

  const createButton = $("chat-modal-create");

  chatState.modalBusy = true;
  if (createButton) createButton.disabled = true;

  setStatus("chat-modal-status", "Setting things up...");

  try {
    // DIRECT MESSAGE
    if (kind === "dm") {
      const { data: target, error: targetError } =
        await supabaseClient
          .from("profiles")
          .select("id,username")
          .ilike("username", nameValue)
          .maybeSingle();

      if (targetError) throw targetError;
      if (!target) throw new Error("No account found with that username.");

      if (target.username.toLowerCase() !== nameValue.toLowerCase()) {
        throw new Error("Enter the exact username.");
      }

      if (target.id === chatState.user.id) {
        throw new Error("You can't start a DM with yourself.");
      }

      const { data: existingMemberships, error: membershipsError } =
        await supabaseClient
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", chatState.user.id);

      if (membershipsError) throw membershipsError;

      const ids = (existingMemberships || []).map(
        row => row.conversation_id
      );

      if (ids.length) {
        const { data: existingDMs, error: dmError } =
          await supabaseClient
            .from("conversations")
            .select("id,name,kind,created_by,created_at")
            .in("id", ids)
            .eq("kind", "dm");

        if (dmError) throw dmError;

        for (const dm of existingDMs || []) {
          const { data: members, error: membersError } =
            await supabaseClient
              .from("conversation_members")
              .select("user_id")
              .eq("conversation_id", dm.id);

          if (membersError) continue;

          const memberIds = (members || []).map(row => row.user_id);

          if (
            memberIds.includes(target.id) &&
            memberIds.includes(chatState.user.id)
          ) {
            closeChatModal();
            await selectConversation(dm);
            return;
          }
        }
      }

      const dmName = [
        chatState.profile.username,
        target.username
      ]
        .sort((a, b) => a.localeCompare(b))
        .join(" & ")
        .slice(0, 40);
     const { data: { user }, error: authError } =
  await supabaseClient.auth.getUser();

console.log("DM AUTH CHECK:", {
  authUserId: user?.id,
  chatUserId: chatState.user?.id,
  profileId: chatState.profile?.id,
  authError: authError?.message
});
      const { data: conversation, error: createError } =
        await supabaseClient
          .from("conversations")
          .insert({
            name: dmName,
            kind: "dm",
            created_by: chatState.user.id
          })
          .select("id,name,kind,created_by,created_at")
          .single();

      if (createError) throw createError;

      const { error: inviteError } =
        await supabaseClient
          .from("conversation_members")
          .insert([
            {
              conversation_id: conversation.id,
              user_id: chatState.user.id,
              role: "member"
            },
            {
              conversation_id: conversation.id,
              user_id: target.id,
              role: "member"
            }
          ]);

      if (inviteError) {
        throw new Error(
          "The DM was created, but adding members failed: " +
          inviteError.message
        );
      }

      closeChatModal();
      await refreshChatLists();
      await selectConversation(conversation);

      notify("Direct message created!");
      return;
    }

    // PRIVATE GROUP
    const { data: conversation, error: createError } =
      await supabaseClient
        .from("conversations")
        .insert({
          name: nameValue,
          kind: "group",
          created_by: chatState.user.id
        })
        .select("id,name,kind,created_by,created_at")
        .single();

    if (createError) throw createError;

    const { data: ownerMembership, error: ownerLookupError } =
      await supabaseClient
        .from("conversation_members")
        .select("conversation_id")
        .eq("conversation_id", conversation.id)
        .eq("user_id", chatState.user.id)
        .maybeSingle();

    if (ownerLookupError) throw ownerLookupError;

    if (!ownerMembership) {
      const { error: ownerError } =
        await supabaseClient
          .from("conversation_members")
          .insert({
            conversation_id: conversation.id,
            user_id: chatState.user.id,
            role: "member"
          });

      if (ownerError) throw ownerError;
    }

    let inviteWarning = "";

    if (inviteName) {
      const { data: invited, error: profileError } =
        await supabaseClient
          .from("profiles")
          .select("id,username")
          .ilike("username", inviteName)
          .maybeSingle();

      if (profileError) throw profileError;

      if (!invited) {
        inviteWarning = "Group created, but that username wasn't found.";
      } else if (invited.id === chatState.user.id) {
        inviteWarning = "Group created. You're already a member.";
      } else {
        const { error: inviteError } =
          await supabaseClient
            .from("conversation_members")
            .insert({
              conversation_id: conversation.id,
              user_id: invited.id,
              role: "member"
            });

        if (inviteError) {
          inviteWarning =
            "Group created, but the invite failed: " +
            inviteError.message;
        }
      }
    }

    closeChatModal();
    await refreshChatLists();
    await selectConversation(conversation);

    notify(inviteWarning || "Private group created!");

  } catch (error) {
    console.error("Conversation creation error:", error);

    setStatus(
      "chat-modal-status",
      error.message || "Could not create conversation.",
      "error"
    );

  } finally {
    chatState.modalBusy = false;
    if (createButton) createButton.disabled = false;
  }
}

on("chat-modal-create", "click", createPrivateConversation);

// =====================================
// RESTORE LOGIN SESSION
// =====================================

async function restoreChatSession() {
  if (!chatReady()) return;

  try {
    const {
      data: { session },
      error
    } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (!session?.user) {
      setChatSignedIn(false);
      return;
    }

    chatState.user = session.user;

    await ensureProfile(session.user);

    setChatSignedIn(true);
    await initializeChat();

  } catch (error) {
    console.warn("Could not restore ZER0CHAT session:", error);

    chatState.user = null;
    chatState.profile = null;

    setChatSignedIn(false);
  }
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      chatState.user = null;
      chatState.profile = null;
      chatState.current = null;
      chatState.selectionVersion++;
      chatState.messageRequestVersion++;

      removeMessageSubscription();
      setChatSignedIn(false);
    }

    if (event === "SIGNED_IN" && session?.user) {
      chatState.user = session.user;
    }
  });
}

// =====================================
// STARTUP
// =====================================

let clockInterval = null;

function startWebsite() {
  showPage("home");

  applySettings();

  resizeCanvas();
  renderGames();
  renderFavorites();
  renderRecent();
  renderHomeRecent();

  updateClock();

  if (clockInterval) {
    clearInterval(clockInterval);
  }

  clockInterval = setInterval(updateClock, 1000);

  restartParticleAnimation();

  const loadingScreen = $("loading-screen");

  setTimeout(() => {
    loadingScreen?.classList.add("hidden");

    setTimeout(() => {
      typeWelcomeMessage();
    }, 550);

  }, 1100);

  restoreChatSession();
}
// ZER0GRAVITY — COLLAPSIBLE TOP NAVIGATION
const navToggle = document.getElementById("nav-collapse-toggle");
const topbar = document.querySelector(".topbar");

if (navToggle && topbar) {
  navToggle.addEventListener("click", () => {
    const collapsed = topbar.classList.toggle("nav-collapsed");
    document.body.classList.toggle("nav-is-collapsed", collapsed);
    navToggle.textContent = collapsed ? "⌄" : "⌃";
    navToggle.setAttribute("aria-expanded", String(!collapsed));
    navToggle.setAttribute(
      "aria-label",
      collapsed ? "Expand navigation" : "Collapse navigation"
    );
  });
}
startWebsite();
