"use strict";

const $ = id => document.getElementById(id);
const gameCanvas = $("game");
const gameContext = gameCanvas.getContext("2d", { alpha: false });
const found = new Set();
const params = new URLSearchParams(location.search);
const requestedRoom = params.get("salle");
const fixedRoom = Arcade.rooms.find((room, index) => requestedRoom === room.id || requestedRoom === String(index + 1));
const roomHelp = new Map([
  ["course", "Cours vers la droite. Près du conduit turquoise, ↓ mène à une salle secrète. En kart, vise les étoiles dorées et évite les bananes, les bombes et les karts accidentés."],
  ["chateau", "Depuis l’entrée, longe le mur gauche pour trouver la clé. La porte est au coin supérieur droit du plan. Face à une ombre, éclaire-la avec Espace."],
  ["ville", "Relie l’atelier à la tour radio et le marché au quai en kart. Pollen te conseille pour le signal du poste."],
  ["arene", "Maintiens la flèche du bas quand « PARE ! » apparaît. Relâche-la et utilise la lampe juste après le ruban."]
]);
const keyMap = new Map([
  ["ArrowLeft", "left"], ["KeyA", "left"], ["KeyQ", "left"],
  ["ArrowRight", "right"], ["KeyD", "right"],
  ["ArrowUp", "up"], ["KeyW", "up"], ["KeyZ", "up"],
  ["ArrowDown", "down"], ["KeyS", "down"], ["Space", "action"], ["KeyL", "throw"]
]);
const keyboard = new Set();
let oldInput = new Set();
let room, game, mode = "home", audio, muted = true, lastTime, lastHud = [], rotationEnd = 0;
let pauseHeld = false;

function sound(frequency) {
  if (muted || !audio || audio.state !== "running") return;
  const tone = audio.createOscillator();
  const level = audio.createGain();
  const now = audio.currentTime;
  tone.type = "triangle";
  tone.frequency.setValueAtTime(frequency, now);
  level.gain.setValueAtTime(.065, now);
  level.gain.exponentialRampToValueAtTime(.002, now + .13);
  tone.connect(level).connect(audio.destination);
  tone.start(now);
  tone.stop(now + .14);
}

function showOverlay(label, title, copy, primaryText, onPrimary, secondaryText, onSecondary, focus = true) {
  $("panel-label").textContent = label;
  $("panel-title").textContent = title;
  $("panel-text").textContent = copy;
  $("primary").textContent = primaryText;
  $("primary").onclick = onPrimary;
  $("secondary").hidden = !secondaryText;
  $("secondary").textContent = secondaryText ?? "";
  $("secondary").onclick = onSecondary ?? null;
  $("overlay").hidden = false;
  if (focus) $("primary").focus({preventScroll: true});
}

function createGame() {
  game = room.create({
    easy: $("assistance").checked,
    sound,
    win: completed,
    lose(message) {
      mode = "result";
      $("pause").disabled = true;
      showOverlay("Fin de partie", "On réessaie ?", message, "Réessayer", start,
        "Voir un indice", () => { $("panel-text").textContent = roomHelp.get(room.id); });
    }
  });
  lastHud = [];
  refreshHud();
  game.draw(gameContext);
}

function briefing(next, focus = true) {
  room = next;
  mode = "brief";
  rotationEnd = 0;
  $("home").hidden = true;
  $("station").hidden = false;
  $("room-number").textContent = "Salle " + (Arcade.rooms.indexOf(room) + 1) + " / 4 · " + room.genre;
  $("room-title").textContent = room.title;
  $("controls").textContent = room.controls;
  $("back").hidden = Boolean(fixedRoom);
  $("pause").disabled = true;
  $("hud").hidden = true;
  createGame();
  showOverlay("Objectif", room.title, room.briefing, "Jouer", start, "Indice",
    () => { $("panel-text").textContent = roomHelp.get(room.id); }, focus);
  refreshTimer();
}

function start() {
  keyboard.clear();
  mode = "play";
  if (!rotationEnd) rotationEnd = Date.now() + 12 * 60 * 1000;
  $("overlay").hidden = true;
  $("hud").hidden = false;
  $("pause").disabled = false;
  $("pause").textContent = "Pause";
  document.activeElement?.blur();
  createGame();
  refreshTimer();
}

function completed() {
  if (mode === "complete") return;
  mode = "complete";
  found.add(room.id);
  document.querySelector('[data-room="' + room.id + '"] small').textContent = "Salle " + (Arcade.rooms.indexOf(room) + 1) + " · Réussie";
  $("pause").disabled = true;
  $("hud").hidden = true;
  sound(940);
  const next = Arcade.rooms[Arcade.rooms.indexOf(room) + 1];
  if (!fixedRoom && next) {
    showOverlay("Épreuve réussie", "Bravo, équipe !", room.success, "Salle suivante", () => briefing(next), "Rejouer", start);
  } else if (fixedRoom) {
    showOverlay("Épreuve réussie", next ? "Bravo, équipe !" : "Mica est libre !", room.success, "Équipe suivante", () => briefing(room), "Rejouer", start);
  } else {
    showOverlay("Mission terminée", "Mica est libre !", room.success, "Retour aux salles", home, "Rejouer", start);
  }
}

function home() {
  mode = "home";
  room = null;
  game = null;
  rotationEnd = 0;
  keyboard.clear();
  $("station").hidden = true;
  $("home").hidden = false;
  const cards = [...document.querySelectorAll(".mission")];
  const next = cards.find(card => !found.has(card.dataset.room)) ?? cards[0];
  next.focus({preventScroll: true});
}

function togglePause() {
  if (mode === "play") {
    keyboard.clear();
    mode = "paused";
    $("pause").textContent = "Reprendre";
    showOverlay("Partie en pause", "On reprend ?", "L’équipe peut changer de pilote avant de reprendre.", "Reprendre", togglePause,
      "Voir un indice", () => { $("panel-text").textContent = roomHelp.get(room.id); });
  } else if (mode === "paused") {
    mode = "play";
    $("overlay").hidden = true;
    $("pause").textContent = "Pause";
    document.activeElement?.blur();
  }
}

function showAdmin() {
  if (mode === "play") togglePause();
  $("restart").hidden = !room;
  $("skip").hidden = !room || mode === "complete";
  $("reset-timer").hidden = !room;
  $("admin").showModal();
}

function refreshTimer() {
  const remaining = Math.max(0, Math.ceil((rotationEnd - Date.now()) / 1000));
  const formatted = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  $("rotation").textContent = rotationEnd ? "Rotation · " + formatted : "";
}

function refreshHud() {
  const values = game.hud();
  if (values.every((value, i) => value === lastHud[i])) return;
  lastHud = values;
  $("hud").replaceChildren(...values.map(value => {
    const span = document.createElement("span");
    span.textContent = value;
    return span;
  }));
}

function readInput() {
  const controller = Array.from(navigator.getGamepads?.() ?? []).find(pad => pad?.connected);
  const current = new Set(keyboard);
  const axis = (value = 0) => Math.abs(value) > .25 ? Math.sign(value) : 0;
  const leftRight = axis(controller?.axes[0]);
  const upDown = axis(controller?.axes[1]);
  if (leftRight < 0 || controller?.buttons[14]?.pressed) current.add("left");
  if (leftRight > 0 || controller?.buttons[15]?.pressed) current.add("right");
  if (upDown < 0 || controller?.buttons[12]?.pressed) current.add("up");
  if (upDown > 0 || controller?.buttons[13]?.pressed) current.add("down");
  if (controller?.buttons[0]?.pressed) current.add("action");
  if (room?.id === "course" && controller?.buttons[2]?.pressed) current.add("throw");
  const pause = Boolean(controller?.buttons[9]?.pressed);
  const previous = oldInput;
  const pressed = key => current.has(key) && !previous.has(key);
  const axisFromKeys = (negative, positive) => Number(current.has(positive)) - Number(current.has(negative));
  return { current, pressed, pause, x: axisFromKeys("left", "right"), y: axisFromKeys("up", "down"),
    down: key => current.has(key) };
}

function frame(now) {
  const dt = lastTime === undefined ? 0 : Math.min(.05, (now - lastTime) / 1000);
  lastTime = now;
  const input = readInput();
  if (!$("admin").open && input.pause && !pauseHeld) togglePause();
  pauseHeld = input.pause;
  const primaryController = input.pressed("action") && !keyboard.has("action");
  oldInput = input.current;
  if (mode === "home" && !$("admin").open) {
    const cards = [...document.querySelectorAll(".mission")];
    const focused = cards.indexOf(document.activeElement);
    const step = Number(input.pressed("right") || input.pressed("down"))
      - Number(input.pressed("left") || input.pressed("up"));
    if (step) cards[focused < 0 ? 0 : (focused + step + cards.length) % cards.length].focus({preventScroll: true});
    if (primaryController) cards[focused < 0 ? 0 : focused].click();
  } else if (!$("admin").open && mode !== "play" && primaryController) {
    $("primary").click();
    oldInput = input.current;
  } else if (mode === "play" && !$("admin").open) {
    game.update(dt, input);
    game.draw(gameContext);
    if (mode === "play") refreshHud();
  }
  requestAnimationFrame(frame);
}

for (const [index, item] of Arcade.rooms.entries()) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "mission";
  card.dataset.room = item.id;
  card.style.setProperty("--card", item.color);
  const preview = document.createElement("canvas");
  preview.width = 480;
  preview.height = 250;
  preview.setAttribute("aria-hidden", "true");
  const context = preview.getContext("2d", { alpha: false });
  context.scale(.5, .5);
  item.create({easy: false, sound() {}, win() {}, lose() {}}).draw(context, true);
  const copy = document.createElement("span");
  copy.className = "mission-copy";
  const meta = document.createElement("small");
  meta.textContent = "Salle " + (index + 1) + " · " + item.genre;
  const title = document.createElement("strong");
  title.textContent = item.title;
  copy.append(meta, title);
  card.append(preview, copy);
  card.addEventListener("click", () => briefing(item));
  $("missions").append(card);
}

window.addEventListener("keydown", event => {
  if (mode === "home" || $("admin").open) return;
  if (event.code === "Escape" || event.code === "KeyP") {
    if (!event.repeat) togglePause();
    return;
  }
  const action = keyMap.get(event.code);
  if (!action || mode !== "play" || event.target.closest("button, a")) return;
  if (action === "throw" && room.id !== "course") return;
  event.preventDefault();
  keyboard.add(action);
});
window.addEventListener("keyup", event => keyboard.delete(keyMap.get(event.code)));
window.addEventListener("blur", () => {
  keyboard.clear();
  if (mode === "play") togglePause();
});
$("pause").onclick = togglePause;
$("back").onclick = home;
$("home-admin").onclick = showAdmin;
$("room-admin").onclick = showAdmin;
$("restart").onclick = () => {
  $("admin").close();
  start();
};
$("skip").onclick = () => {
  $("admin").close();
  completed();
};
$("reset-timer").onclick = () => {
  rotationEnd = Date.now() + 12 * 60 * 1000;
  refreshTimer();
};
$("sound").onclick = async () => {
  muted = !muted;
  if (!muted && window.AudioContext) {
    audio ??= new AudioContext();
    try {
      await audio.resume();
    } catch {
      muted = true;
    }
  }
  $("sound").textContent = muted ? "Son coupé" : "Son activé";
  $("sound").setAttribute("aria-pressed", String(!muted));
  sound(660);
};
$("fullscreen").hidden = !document.fullscreenEnabled;
$("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("fullscreen").textContent = "Plein écran indisponible";
  } finally {
    $("fullscreen").blur();
  }
};
document.addEventListener("fullscreenchange", () => {
  $("fullscreen").textContent = document.fullscreenElement ? "Quitter le plein écran" : "Plein écran";
});
if (fixedRoom) {
  document.querySelector(".brand").removeAttribute("href");
  briefing(fixedRoom);
}
setInterval(refreshTimer, 500);
requestAnimationFrame(frame);
