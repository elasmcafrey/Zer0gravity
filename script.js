const $ = id => document.getElementById(id);

// =====================================
// SUPABASE CONNECTION
// =====================================
const SUPABASE_URL = "https://gfiwmixybteornxhorhz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_sjNM6uMpg5jFXS9gNikn8Q_KvFgaFPX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("ZER0CHAT: Supabase client initialized!");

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
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(notify.timer);

  notify.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// =====================================
// NAVIGATION
// =====================================
function showPage(name) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const target = $("page-" + name);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  document.querySelectorAll(".dock-app[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  if (name === "favorites") renderFavorites();
  if (name === "recent") renderRecent();

  if (name === "chat" && chatState.user) {
    refreshChatLists();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.querySelectorAll(".nav-btn, .dock-app[data-page]").forEach(button => {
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
// ALL APPS LAUNCHER
// =====================================
const appsOverlay = $("apps-overlay");
const allAppsButton = $("all-apps-btn");
const appsCloseButton = $("apps-close");

function openAppsLauncher() {
  if (!appsOverlay) return;

  appsOverlay.hidden = false;
  document.body.classList.add("apps-open");
  appsCloseButton?.focus();
}

function closeAppsLauncher() {
  if (!appsOverlay) return;

  appsOverlay.hidden = true;
  document.body.classList.remove("apps-open");
  allAppsButton?.focus();
}

allAppsButton?.addEventListener("click", openAppsLauncher);
appsCloseButton?.addEventListener("click", closeAppsLauncher);

appsOverlay?.addEventListener("click", event => {
  if (event.target === appsOverlay) {
    closeAppsLauncher();
  }
});

document.querySelectorAll("[data-launch-page]").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.launchPage;

    showPage(page);
    closeAppsLauncher();
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && appsOverlay && !appsOverlay.hidden) {
    closeAppsLauncher();
  }
});

// =====================================
// GAME LIBRARY
// =====================================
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

        <p>
          ${game.category.charAt(0).toUpperCase() + game.category.slice(1)}
        </p>

        <div class="game-bottom">
          <button class="play-btn" data-play="${game.name}">
            PLAY ↗
          </button>

          <button
            class="favorite-btn ${saved ? "saved" : ""}"
            data-fav="${game.name}"
            aria-label="Toggle favorite"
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
  const search = $("game-search").value.toLowerCase().trim();
  const category = $("game-category").value;

  const filtered = games.filter(game =>
    game.name.toLowerCase().includes(search) &&
    (category === "all" || game.category === category)
  );

  renderGrid("games-grid", filtered);

  $("game-count").textContent =
    `${filtered.length} games available`;
}

function renderFavorites() {
  const list = games.filter(game =>
    getFavorites().includes(game.name)
  );

  renderGrid("favorites-grid", list);

  $("favorites-empty").style.display =
    list.length ? "none" : "block";
}

function renderRecent() {
  const list = getRecent()
    .map(name => games.find(game => game.name === name))
    .filter(Boolean);

  renderGrid("recent-grid", list);

  $("recent-empty").style.display =
    list.length ? "none" : "block";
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

  $("player-title").textContent = game.name;
  $("game-frame").src = game.url;

  $("game-open").onclick = () => {
    window.open(game.url, "_blank", "noopener");
  };

  $("game-fullscreen").onclick = () => {
    const frame = $("game-frame");

    if (frame.requestFullscreen) {
      frame.requestFullscreen();
    }
  };

  addRecent(name);
  showPage("player");
}

$("game-search").addEventListener("input", renderGames);
$("game-category").addEventListener("change", renderGames);

// =====================================
// BROWSER
// =====================================
let currentBrowserUrl = "";

function openBrowserUrl(value) {
  let url = value.trim();
  if (!url) return;

  if (!/^https?:\/\//i.test(url)) {
    url = url.includes(".") && !url.includes(" ")
      ? "https://" + url
      : "https://www.google.com/search?q=" + encodeURIComponent(url);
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
  button.addEventListener("click", () => {
    openBrowserUrl(button.dataset.url);
  });
});

$("browser-open").addEventListener("click", () => {
  if (currentBrowserUrl) {
    window.open(currentBrowserUrl, "_blank", "noopener");
  } else {
    notify("Enter a website first.");
  }
});

// =====================================
// SETTINGS
// =====================================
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
  document.documentElement.style.setProperty(
    "--accent",
    settings.accent
  );

  document.body.classList.remove(
    "bg-midnight",
    "bg-purple",
    "bg-black",
    "no-glow",
    "compact",
    "no-animations"
  );

  if (settings.background !== "default") {
    document.body.classList.add("bg-" + settings.background);
  }

  if (!settings.glow) {
    document.body.classList.add("no-glow");
  }

  if (settings.compact) {
    document.body.classList.add("compact");
  }

  if (!settings.animations) {
    document.body.classList.add("no-animations");
  }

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
    dot.classList.toggle(
      "selected",
      dot.dataset.color === settings.accent
    );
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

  $("particle-count-value").textContent =
    settings.particleCount;

  updateParticleCount();
  saveData(STORAGE_KEY, settings);
});

$("particle-speed").addEventListener("input", event => {
  settings.particleSpeed = Number(event.target.value);

  $("particle-speed-value").textContent =
    settings.particleSpeed;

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
  settings.greeting =
    $("greeting-input").value.trim() || "Explore Beyond.";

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

// =====================================
// PARTICLES
// =====================================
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
    radius: Math.random() * 2 + 0.5,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    alpha: Math.random() * 0.55 + 0.2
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

  const speed = (Number(settings.particleSpeed) || 3) * 0.35;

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

    ctx.fillStyle = `rgba(87,180,255,${particle.alpha})`;
    ctx.fill();
  }

  animationFrame = requestAnimationFrame(animateParticles);
}

window.addEventListener("resize", resizeCanvas);

// =====================================
// MUSIC PLAYER
// =====================================
let currentAudioUrl = null;

$("music-file").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
  }

  currentAudioUrl = URL.createObjectURL(file);

  $("music-audio").src = currentAudioUrl;
  $("track-name").textContent = file.name;
  $("music-status").textContent = "Your selected track is ready.";
  $("album-art").textContent = "♫";

  $("music-audio").load();

  notify("Music loaded!");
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

    if (!geoResponse.ok) {
      throw new Error("Could not search for that city.");
    }

    const geoData = await geoResponse.json();
    const place = geoData.results && geoData.results[0];

    if (!place) {
      throw new Error("City not found. Try another spelling.");
    }

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph`
    );

    if (!weatherResponse.ok) {
      throw new Error("Weather service unavailable.");
    }

    const current = (await weatherResponse.json()).current;

    const [icon, description] =
      weatherDescription(current.weather_code);

    $("weather-icon").textContent = icon;
    $("weather-temp").textContent =
      Math.round(current.temperature_2m) + "°F";

    $("weather-place").textContent =
      `${place.name}, ${place.admin1 || place.country || ""}`;

    $("weather-description").textContent = description;

    $("weather-wind").textContent =
      Math.round(current.wind_speed_10m) + " mph";

    $("weather-humidity").textContent =
      current.relative_humidity_2m + "%";

    $("weather-updated").textContent =
      "Updated: " + current.time.replace("T", " ");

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

// =====================================
// CLOCK
// =====================================
function updateClock() {
  $("clock").textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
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
  modalKind: "group"
};

function setStatus(elementId, message, type = "") {
  const el = $(elementId);
  if (!el) return;

  el.textContent = message;
  el.className = "chat-status" + (type ? " " + type : "");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function chatInitial(value) {
  const cleaned = String(value || "?").trim();

  return cleaned
    ? cleaned.charAt(0).toUpperCase()
    : "?";
}

function setChatSignedIn(isSignedIn) {
  $("chat-auth").hidden = isSignedIn;
  $("chat-layout").hidden = !isSignedIn;
}

// =====================================
// USERNAME LOGIN SYSTEM
// =====================================

// Supabase Auth uses an internal email format.
// Users only enter their username on the website.
function usernameToAuthEmail(username) {
  return username.trim().toLowerCase() + "@zer0chat.example.com";
}

// =====================================
// PROFILE
// =====================================
async function ensureProfile(user, preferredUsername) {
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

  console.log("ZER0CHAT: Checking profile...", user.id);

  const { data: existing, error: readError } =
    await supabaseClient
      .from("profiles")
      .select("id,username")
      .eq("id", user.id)
      .maybeSingle();

  if (readError) {
    throw new Error("PROFILE LOOKUP FAILED: " + readError.message);
  }

  if (existing) {
    chatState.profile = existing;

    $("chat-my-name").textContent = existing.username;
    $("chat-my-avatar").textContent =
      chatInitial(existing.username);

    return existing;
  }

  console.log("ZER0CHAT: Creating profile...");

  const { data, error } = await supabaseClient
    .from("profiles")
    .insert({
      id: user.id,
      username
    })
    .select("id,username")
    .single();

  if (error) {
    throw new Error("PROFILE CREATION FAILED: " + error.message);
  }

  chatState.profile = data;

  $("chat-my-name").textContent = data.username;
  $("chat-my-avatar").textContent =
    chatInitial(data.username);

  return data;
}

// =====================================
// CREATE ACCOUNT
// =====================================
async function chatSignUp() {
  if (chatState.authBusy) return;

  const username = $("chat-username").value.trim();
  const normalizedUsername = username.toLowerCase();
  const password = $("chat-password").value;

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
  $("chat-signup").disabled = true;

  setStatus(
    "chat-auth-status",
    "Checking username..."
  );

  try {
    // Check whether the username already exists.
    const { data: usernameTaken, error: checkError } =
      await supabaseClient.rpc("username_is_taken", {
        check_username: normalizedUsername
      });

    if (checkError) throw checkError;

    if (usernameTaken) {
      throw new Error("That username is already taken. Choose another one.");
    }

    const authEmail =
      usernameToAuthEmail(normalizedUsername);

    setStatus(
      "chat-auth-status",
      "Creating your account..."
    );

    const { data, error } =
      await supabaseClient.auth.signUp({
        email: authEmail,
        password,

        options: {
          data: {
            username: normalizedUsername
          }
        }
      });

    if (error) throw error;

    if (data.user && data.session) {
      chatState.user = data.user;

      await ensureProfile(
        data.user,
        normalizedUsername
      );

      setChatSignedIn(true);

      await initializeChat();

      setStatus("chat-auth-status", "");

      notify("Welcome to ZER0CHAT!");

    } else {
      setStatus(
        "chat-auth-status",
        "Account created, but no session was returned. Check that Confirm email is OFF in Supabase.",
        "error"
      );
    }

  } catch (error) {
    setStatus(
      "chat-auth-status",
      error.message || "Could not create account.",
      "error"
    );

  } finally {
    chatState.authBusy = false;
    $("chat-signup").disabled = false;
  }
}

// =====================================
// SIGN IN
// =====================================
async function chatSignIn() {
  if (chatState.authBusy) return;

  const username = $("chat-username").value.trim();
  const password = $("chat-password").value;

  if (
    username.length < 3 ||
    username.length > 24 ||
    !/^[a-zA-Z0-9_-]+$/.test(username)
  ) {
    setStatus(
      "chat-auth-status",
      "Enter a valid username.",
      "error"
    );

    return;
  }

  if (!password) {
    setStatus(
      "chat-auth-status",
      "Enter your password.",
      "error"
    );

    return;
  }

  chatState.authBusy = true;
  $("chat-login").disabled = true;

  setStatus(
    "chat-auth-status",
    "Signing in..."
  );

  try {
    const authEmail =
      usernameToAuthEmail(username);

    const { data, error } =
      await supabaseClient.auth.signInWithPassword({
        email: authEmail,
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
    setStatus(
      "chat-auth-status",
      error.message || "Could not sign in.",
      "error"
    );

  } finally {
    chatState.authBusy = false;
    $("chat-login").disabled = false;
  }
}

// =====================================
// SIGN OUT
// =====================================
async function chatSignOut() {
  await removeMessageSubscription();

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    notify(error.message);
    return;
  }

  chatState.user = null;
  chatState.profile = null;
  chatState.current = null;

  setChatSignedIn(false);

  $("chat-messages").innerHTML = `
    <div class="chat-empty-state">
      <div>✦</div>
      <h3>Signed out</h3>
      <p>Sign in again to return to the community.</p>
    </div>
  `;

  notify("Signed out.");
}

// =====================================
// AUTH BUTTONS
// =====================================
$("chat-signup").addEventListener("click", chatSignUp);
$("chat-login").addEventListener("click", chatSignIn);
$("chat-logout").addEventListener("click", chatSignOut);

$("chat-password").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    chatSignIn();
  }
});

// =====================================
// INITIALIZE CHAT
// =====================================
async function initializeChat() {
  setChatSignedIn(true);

  await refreshChatLists();

  const { data: channels, error } =
    await supabaseClient
      .from("conversations")
      .select("id,name,kind,created_by,created_at")
      .eq("kind", "channel")
      .order("created_at", { ascending: true });

  if (error) {
    showChatError(
      "Could not load channels: " + error.message
    );

    return;
  }

  if (channels && channels.length) {
    renderChatList(
      "chat-channel-list",
      channels,
      "channel"
    );

    if (
      !chatState.current ||
      chatState.current.kind !== "channel"
    ) {
      await selectConversation(channels[0]);
    }

  } else {
    $("chat-channel-list").innerHTML = `
      <p class="chat-muted">
        No public channels found. Check that the general channel exists in Supabase.
      </p>
    `;
  }
}

// =====================================
// REFRESH CHAT LISTS
// =====================================
async function refreshChatLists() {
  if (!chatState.user) return;

  const { data: memberships, error: memberError } =
    await supabaseClient
      .from("conversation_members")
      .select("conversation_id,user_id,role")
      .eq("user_id", chatState.user.id);

  if (memberError) {
    console.warn(
      "Could not load memberships:",
      memberError.message
    );

    return;
  }

  const ids = (memberships || []).map(
    row => row.conversation_id
  );

  if (!ids.length) {
    $("chat-private-list").innerHTML =
      `<p class="chat-muted">No private groups yet.</p>`;

    $("chat-dm-list").innerHTML =
      `<p class="chat-muted">No DMs yet.</p>`;

    return;
  }

  const { data: conversations, error } =
    await supabaseClient
      .from("conversations")
      .select("id,name,kind,created_by,created_at")
      .in("id", ids)
      .order("created_at", { ascending: true });

  if (error) {
    console.warn(
      "Could not load conversations:",
      error.message
    );

    return;
  }

  const groups = (conversations || []).filter(
    item => item.kind === "group"
  );

  const dms = (conversations || []).filter(
    item => item.kind === "dm"
  );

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
    const active =
      chatState.current?.id === item.id ? " active" : "";

    const symbol =
      kind === "channel" ? "#" :
      kind === "group" ? "◆" : "@";

    return `
      <button
        class="chat-list-item${active}"
        data-conversation-id="${escapeHTML(item.id)}"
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

      if (conversation) {
        await selectConversation(conversation);
      }
    });
  });
}

// =====================================
// SELECT CONVERSATION
// =====================================
async function selectConversation(conversation) {
  chatState.current = conversation;

  const isChannel = conversation.kind === "channel";
  const isGroup = conversation.kind === "group";

  $("chat-current-type").textContent =
    isChannel
      ? "PUBLIC CHANNEL"
      : isGroup
        ? "PRIVATE GROUP"
        : "DIRECT MESSAGE";

  $("chat-current-symbol").textContent =
    isChannel ? "#" : isGroup ? "◆" : "@";

  $("chat-current-name").textContent =
    conversation.name || "Conversation";

  $("chat-current-description").textContent =
    isChannel
      ? "A public space for the community."
      : isGroup
        ? "Private space — visible only to group members."
        : "A private direct conversation.";

  $("chat-message-input").placeholder =
    "Message " +
    (isChannel ? "#" : "") +
    (conversation.name || "conversation") +
    "...";

  $("chat-message-input").disabled = false;
  $("chat-send").disabled = false;

  await loadMessages();
  await subscribeToMessages();

  refreshChatLists();
}

// =====================================
// LOAD MESSAGES
// =====================================
async function loadMessages() {
  if (!chatState.current) return;

  $("chat-messages").innerHTML = `
    <div class="chat-empty-state">
      <div>…</div>
      <h3>Loading messages</h3>
      <p>Connecting to the conversation.</p>
    </div>
  `;

  const { data, error } =
    await supabaseClient
      .from("messages")
      .select("id,conversation_id,sender_id,content,created_at")
      .eq("conversation_id", chatState.current.id)
      .order("created_at", { ascending: true })
      .limit(150);

  if (error) {
    showChatError(
      "Could not load messages: " + error.message
    );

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

    if (!result.error) {
      profiles = result.data || [];
    }
  }

  const names = new Map(
    profiles.map(profile => [
      profile.id,
      profile.username
    ])
  );

  renderMessages(data || [], names);
}

// =====================================
// RENDER MESSAGES
// =====================================
function renderMessages(messages, names = new Map()) {
  const container = $("chat-messages");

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

    const time = date.toLocaleTimeString([], {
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

          <p class="chat-message-text">
            ${escapeHTML(message.content)}
          </p>
        </div>
      </article>
    `;
  }).join("");

  container.scrollTop = container.scrollHeight;
}

// =====================================
// CHAT ERRORS
// =====================================
function showChatError(message) {
  $("chat-messages").innerHTML = `
    <div class="chat-message-error">
      ${escapeHTML(message)}
    </div>
  `;
}

// =====================================
// REALTIME MESSAGES
// =====================================
async function removeMessageSubscription() {
  if (chatState.messagesChannel) {
    await supabaseClient.removeChannel(
      chatState.messagesChannel
    );

    chatState.messagesChannel = null;
  }
}

async function subscribeToMessages() {
  await removeMessageSubscription();

  if (!chatState.current) return;

  const conversationId = chatState.current.id;

  chatState.messagesChannel = supabaseClient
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
        if (payload.eventType === "INSERT") {
          const message = payload.new;

          const { data: profile } =
            await supabaseClient
              .from("profiles")
              .select("id,username")
              .eq("id", message.sender_id)
              .maybeSingle();

          const currentItems = [
            ...$("chat-messages").querySelectorAll(".chat-message")
          ];

          const alreadyShown = currentItems.some(
            item => item.dataset.messageId === message.id
          );

          if (!alreadyShown) {
            appendSingleMessage(
              message,
              profile?.username || "Member"
            );
          }

        } else {
          await loadMessages();
        }
      }
    )

    .subscribe();
}

// =====================================
// APPEND MESSAGE
// =====================================
function appendSingleMessage(message, username) {
  const container = $("chat-messages");

  const empty = container.querySelector(".chat-empty-state");
  if (empty) empty.remove();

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

  time.textContent = new Date(
    message.created_at || Date.now()
  ).toLocaleTimeString([], {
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
  container.scrollTop = container.scrollHeight;
}

// =====================================
// SEND MESSAGE
// =====================================
async function sendChatMessage(event) {
  event.preventDefault();

  if (!chatState.user || !chatState.current) return;

  const input = $("chat-message-input");
  const content = input.value.trim();

  if (!content) return;

  if (content.length > 2000) {
    notify("Messages must be 2,000 characters or less.");
    return;
  }

  input.value = "";
  $("chat-send").disabled = true;

  const { error } = await supabaseClient
    .from("messages")
    .insert({
      conversation_id: chatState.current.id,
      sender_id: chatState.user.id,
      content
    });

  $("chat-send").disabled = false;

  if (error) {
    input.value = content;

    notify("Message could not send: " + error.message);
  }
}

$("chat-message-form").addEventListener(
  "submit",
  sendChatMessage
);

$("chat-refresh").addEventListener("click", loadMessages);

// =====================================
// CREATE PRIVATE GROUP OR DM
// =====================================
function openChatModal(kind) {
  chatState.modalKind = kind;

  const isDM = kind === "dm";

  $("chat-modal-kicker").textContent =
    isDM ? "DIRECT MESSAGE" : "PRIVATE COMMUNITY";

  $("chat-modal-title").textContent =
    isDM
      ? "Start a direct message"
      : "Create a private group";

  $("chat-modal-description").textContent =
    isDM
      ? "Enter the exact username of the person you want to message."
      : "Create a private space and optionally invite someone by username.";

  $("chat-name-label").textContent =
    isDM ? "Their username" : "Group name";

  $("chat-new-name").placeholder =
    isDM ? "Username" : "e.g. Project Crew";

  $("chat-new-name").value = "";
  $("chat-invite-username").value = "";

  $("chat-invite-label").style.display =
    isDM ? "none" : "block";

  $("chat-invite-username").style.display =
    isDM ? "none" : "block";

  $("chat-modal-help").textContent =
    isDM
      ? "The other person must already have a ZER0CHAT account."
      : "Only members can see a private group.";

  $("chat-modal-create").textContent =
    isDM ? "START DM" : "CREATE GROUP";

  setStatus("chat-modal-status", "");

  $("chat-modal").hidden = false;
  $("chat-new-name").focus();
}

function closeChatModal() {
  $("chat-modal").hidden = true;
}

$("chat-create-group").addEventListener("click", () => {
  openChatModal("group");
});

$("chat-create-dm").addEventListener("click", () => {
  openChatModal("dm");
});

$("chat-modal-close").addEventListener(
  "click",
  closeChatModal
);

$("chat-modal").addEventListener("click", event => {
  if (event.target === $("chat-modal")) {
    closeChatModal();
  }
});

// =====================================
// CREATE CONVERSATION
// =====================================
async function createPrivateConversation() {
  const kind = chatState.modalKind;

  const nameValue = $("chat-new-name").value.trim();
  const inviteName = $("chat-invite-username").value.trim();

  if (!nameValue) {
    setStatus(
      "chat-modal-status",
      kind === "dm"
        ? "Enter a username."
        : "Enter a group name.",
      "error"
    );

    return;
  }

  const createButton = $("chat-modal-create");

  createButton.disabled = true;

  setStatus(
    "chat-modal-status",
    "Setting things up..."
  );

  try {
    // =================================
    // DIRECT MESSAGE
    // =================================
    if (kind === "dm") {
      const { data: target, error: targetError } =
        await supabaseClient
          .from("profiles")
          .select("id,username")
          .ilike("username", nameValue)
          .maybeSingle();

      if (targetError) throw targetError;

      if (!target) {
        throw new Error(
          "No account found with that username."
        );
      }

      if (target.id === chatState.user.id) {
        throw new Error(
          "You can't start a DM with yourself."
        );
      }

      const {
        data: existingMemberships,
        error: membershipsError
      } = await supabaseClient
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", chatState.user.id);

      if (membershipsError) throw membershipsError;

      const ids = (existingMemberships || []).map(
        row => row.conversation_id
      );

      if (ids.length) {
        const {
          data: existingDMs,
          error: dmError
        } = await supabaseClient
          .from("conversations")
          .select("id,name,kind,created_by,created_at")
          .in("id", ids)
          .eq("kind", "dm");

        if (dmError) throw dmError;

        for (const dm of existingDMs || []) {
          const { data: members } =
            await supabaseClient
              .from("conversation_members")
              .select("user_id")
              .eq("conversation_id", dm.id);

          const memberIds = (members || []).map(
            row => row.user_id
          );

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

      const {
        data: conversation,
        error: createError
      } = await supabaseClient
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

      if (inviteError) throw inviteError;

      closeChatModal();

      await refreshChatLists();
      await selectConversation(conversation);

      notify("Direct message created!");

      return;
    }

    // =================================
    // PRIVATE GROUP
    // =================================
    const {
      data: conversation,
      error: createError
    } = await supabaseClient
      .from("conversations")
      .insert({
        name: nameValue,
        kind: "group",
        created_by: chatState.user.id
      })
      .select("id,name,kind,created_by,created_at")
      .single();

    if (createError) throw createError;

    // Check whether the database added the creator.
    const { data: ownerMembership } =
      await supabaseClient
        .from("conversation_members")
        .select("conversation_id")
        .eq("conversation_id", conversation.id)
        .eq("user_id", chatState.user.id)
        .maybeSingle();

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

    // =================================
    // INVITE MEMBER
    // =================================
    if (inviteName) {
      const {
        data: invited,
        error: profileError
      } = await supabaseClient
        .from("profiles")
        .select("id,username")
        .ilike("username", inviteName)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!invited) {
        throw new Error(
          "Group created, but that username wasn't found. You can invite them later."
        );
      }

      if (invited.id === chatState.user.id) {
        throw new Error(
          "Group created. You're already a member."
        );
      }

      const { error: inviteError } =
        await supabaseClient
          .from("conversation_members")
          .insert({
            conversation_id: conversation.id,
            user_id: invited.id,
            role: "member"
          });

      if (inviteError) {
        throw new Error(
          "Group created, but the invite failed: " +
          inviteError.message
        );
      }
    }

    closeChatModal();

    await refreshChatLists();
    await selectConversation(conversation);

    notify("Private group created!");

  } catch (error) {
    setStatus(
      "chat-modal-status",
      error.message || "Could not create conversation.",
      "error"
    );

  } finally {
    createButton.disabled = false;
  }
}

$("chat-modal-create").addEventListener(
  "click",
  createPrivateConversation
);

// =====================================
// RESTORE LOGIN SESSION
// =====================================
async function restoreChatSession() {
  try {
    const {
      data: { session }
    } = await supabaseClient.auth.getSession();

    if (!session?.user) return;

    chatState.user = session.user;

    await ensureProfile(session.user);

    setChatSignedIn(true);

    await initializeChat();

  } catch (error) {
    console.warn(
      "Could not restore ZER0CHAT session:",
      error.message
    );
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    chatState.user = null;
    chatState.profile = null;
    chatState.current = null;

    setChatSignedIn(false);
  }
});

// =====================================
// WELCOME TYPING ANIMATION
// =====================================
function typeWelcomeMessage() {
  const heading = $("greeting");
  if (!heading) return;

  const message = "WELCOME TO ZER0GRAVITY";

  heading.textContent = "";
  heading.classList.add("typing");

  let index = 0;

  function typeNext() {
    if (index < message.length) {
      heading.textContent += message.charAt(index);
      index++;

      if (settings.animations) {
        setTimeout(typeNext, 28);
      } else {
        typeNext();
      }
    } else {
      heading.classList.remove("typing");
    }
  }

  typeNext();
}

// =====================================
// STARTUP
// =====================================
function startWebsite() {
  // Always start on Home
  showPage("home");

  applySettings();

  resizeCanvas();

  renderGames();
  renderFavorites();
  renderRecent();
  renderHomeRecent();

  updateClock();

  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
  }

  animateParticles();

  setInterval(updateClock, 1000);

  // Hide loading screen, then type the welcome message
  setTimeout(() => {
    $("loading-screen").classList.add("hidden");

    setTimeout(() => {
      typeWelcomeMessage();
    }, 550);

  }, 1100);

  restoreChatSession();
}

startWebsite();
