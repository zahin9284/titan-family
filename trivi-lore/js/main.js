// TRIVI LORE — Chapter 1: The Awakening
import * as THREE from "three";
import { buildRoom, SPAWN, POS } from "./room.js";
import { createPost } from "./post.js";
import { createPlayer } from "./player.js";
import { SFX } from "./sfx.js";
import { UI } from "./ui.js";
import { Tape } from "./tape.js";
import { createStory } from "./story.js";
import { C } from "./content.js";
import { initBoards, initCompleteBoards, afterSignIn, initTitle, canPlay } from "./boardui.js";
import { Auth } from "./auth.js";

const AU = window.TriviAudio;
const $ = (id) => document.getElementById(id);
const SAVE_KEY = "trivi.ch1";
let save = {};
try { save = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

initBoards(); // the leaderboards work even where the game itself can't run
initTitle(); // Discord login gate on the title screen
Auth.handleRedirect().then(afterSignIn); // back from Discord sign-in?

// ---------- 3D support check: explain instead of failing silently ----------
const glOK = (() => { try { const c = document.createElement("canvas"); return !!(window.WebGL2RenderingContext && c.getContext("webgl2")) || !!c.getContext("webgl"); } catch (e) { return false; } })();
let renderer = null;
if (glOK) { try { renderer = new THREE.WebGLRenderer({ canvas: $("view"), antialias: false, powerPreference: "high-performance" }); } catch (e) { renderer = null; } }
if (!renderer) {
  document.body.classList.add("no-gl"); $("t-dev").textContent = "";
  const n = document.querySelector(".t-note");
  n.textContent = "This chapter needs 3D graphics (WebGL), which this browser or device has switched off. Try Chrome, Edge, Firefox or Safari on a recent device, or turn on hardware acceleration in your browser settings.";
  n.style.maxWidth = "560px"; n.style.lineHeight = "1.3"; n.style.color = "#c9c4b4";
  await new Promise(() => {});
}

// ---------- renderer / scene ----------
const canvas = $("view");
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, 0.03, 30);
camera.rotation.order = "YXZ";
const room = buildRoom(scene);
const post = createPost(renderer);
renderer.shadowMap.needsUpdate = true;
const player = createPlayer(camera, canvas, room.colliders);
if (player.touch) document.body.classList.add("is-touch");
AU.loadVoices && (window.__loadVoices = () => AU.loadVoices({ attention: "audio/pa-f-attention.mp3", disregard: "audio/pa-f-disregard.mp3" }));

const baseFov = () => (innerWidth < innerHeight ? 82 : 72);
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  if (!story || !story.isZoom()) camera.fov = baseFov();
  camera.updateProjectionMatrix(); post.resize(w, h, devicePixelRatio);
}

// ---------- tweens ----------
let tweens = [], events = [], openT = 0, opening = false, shake = 0, frame = 0;
const ease = (k) => k * k * (3 - 2 * k);
function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); }
const lerp = (a, b, k) => a + (b - a) * k;

// ---------- story ----------
let hintT;
function hint(msg, ms = 4000) { if (!msg) return; const h = $("hint"); h.textContent = msg; h.classList.add("show"); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove("show"), ms); }
const G = {
  scene, camera, renderer, post, room, player, save, persist, tween, hint, baseFov,
  shake: (a) => { shake = Math.max(shake, a); },
  showComplete, get frame() { return frame; },
};
const story = createStory(G);
addEventListener("resize", resize); resize();

// ---------- the opening ----------
const pose = { x: SPAWN.x, y: 0.14, z: SPAWN.z, yaw: 0.21, pitch: 1.12, roll: 0 };
function applyPose() { camera.position.set(pose.x, pose.y, pose.z); camera.rotation.set(pose.pitch, pose.yaw, pose.roll); }
function tweenPose(dur, to) { const from = { ...pose }; tween(dur, (k) => { const e = ease(k); for (const key in to) pose[key] = lerp(from[key], to[key], e); }); }
let blur = 0, bright = 1;
function setVision(b, br) { blur = b; bright = br; canvas.style.filter = b > 0.05 || br < 0.99 ? `blur(${b.toFixed(2)}px) brightness(${br.toFixed(2)})` : ""; }
function tweenVision(dur, b, br) { const b0 = blur, r0 = bright; tween(dur, (k) => setVision(lerp(b0, b, k), lerp(r0, br, k))); }
const lids = (state) => { $("eyelids").className = "eyelids" + (state ? " " + state : ""); };

let ambientOn = false;
function startAmbient() {
  if (ambientOn) return; ambientOn = true;
  AU.startHum(); SFX.startClock(POS.clock); SFX.startTubeBuzz(POS.tubeA); SFX.startCRT(POS.crt);
  window.__loadVoices && window.__loadVoices();
}

const HANDOFF = { yaw: -0.55, pitch: -0.06 };
function runOpening() {
  opening = true; openT = 0; tweens = [];
  player.enabled = false; $("reticle").hidden = true; $("hint").classList.remove("show");
  $("title").hidden = true; $("black").style.transition = "none"; $("black").style.opacity = 1;
  lids(""); Object.assign(pose, { x: SPAWN.x, y: 0.14, z: SPAWN.z, yaw: 0.21, pitch: 1.12, roll: 0 }); applyPose();
  setVision(10, 0.35);
  $("crt-flash").hidden = false; $("crt-flash").classList.remove("off");
  $("skip").hidden = !save.openingSeen; $("skip").textContent = player.touch ? "HOLD TO SKIP" : "HOLD SPACE TO SKIP";
  AU.glitch(0.2, 0.12);
  events = [
    [2.6, () => { $("crt-flash").classList.add("off"); SFX.tapeStop(); }],
    [3.2, () => { $("crt-flash").hidden = true; }],
    [4.4, () => startAmbient()],
    [6.0, () => { $("black").style.transition = "opacity 1.4s ease"; $("black").style.opacity = 0; SFX.ringing(8); tweenVision(7, 3.2, 0.85); }],
    [7.0, () => lids("half")], [7.6, () => lids("")], [8.7, () => lids("half")], [9.1, () => lids("")], [9.9, () => lids("open")],
    [11.0, () => tweenPose(4.5, { pitch: 1.0, yaw: 0.05 })],
    [16.0, () => { SFX.thud(); tweenPose(2.4, { yaw: -1.25, pitch: -0.32, roll: 1.05, y: 0.11 }); tweenVision(3, 0.6, 0.95); }],
    [17.0, () => SFX.rustle(0.14, 0.7)],
    [20.0, () => SFX.breath(0.06, 1.8)],
    [24.0, () => { SFX.breath(0.1, 1.6); SFX.rustle(0.1, 0.5); tweenPose(1.7, { y: 0.66, roll: 0, pitch: 0.12, yaw: -1.15 }); tweenVision(1.5, 0, 1); }],
    [26.3, () => { SFX.footstep(0.8); tweenPose(1.9, { y: 1.6, yaw: HANDOFF.yaw, pitch: HANDOFF.pitch }); }],
    [28.3, () => SFX.footstep(0.6)],
    [28.4, () => tween(2.2, (k) => { pose.roll = Math.sin(k * Math.PI * 2) * 0.012 * (1 - k); })],
    [31.0, () => handoff()],
  ];
}

function handoff(fromSave) {
  opening = false; tweens = []; events = [];
  $("crt-flash").hidden = true; $("black").style.transition = "opacity .6s ease"; $("black").style.opacity = 0;
  lids("open"); setVision(0, 1); $("skip").hidden = true; $("title").hidden = true;
  startAmbient();
  if (fromSave) story.restore();
  if (fromSave && save.pos) player.place(save.pos.x, save.pos.z, save.pos.yaw, save.pos.pitch);
  else player.place(SPAWN.x, SPAWN.z, HANDOFF.yaw, HANDOFF.pitch);
  player.enabled = true; $("reticle").hidden = false; $("btn-evidence").hidden = false;
  $("touch").hidden = !player.touch;
  save.openingSeen = true; save.started = save.started || Date.now(); persist();
  hint(player.touch ? C.hints.touch : C.hints.desktop, 7000);
}

// ---------- skip (hold Space / long-press) ----------
let skipHold = 0, skipping = false;
addEventListener("keydown", (e) => { if (e.code === "Space" && opening && save.openingSeen) { skipping = true; e.preventDefault(); } });
addEventListener("keyup", (e) => { if (e.code === "Space") { skipping = false; skipHold = 0; } });
addEventListener("pointerdown", () => { if (opening && save.openingSeen) skipping = true; });
addEventListener("pointerup", () => { if (opening) { skipping = false; skipHold = 0; } });

// ---------- title screen ----------
$("t-dev").textContent = "";
const hasSave = !!save.openingSeen;
$("btn-begin").hidden = hasSave; $("btn-continue").hidden = !hasSave; $("btn-new").hidden = !hasSave;
if (save.completed) {
  const tp = $("t-progress"); tp.hidden = false;
  tp.innerHTML = `CHAPTER 1 · <b>COMPLETE</b><br>${C.ending.next} · ${C.ending.locked}`;
}
// Play needs a Discord login (checked again here, not only by hiding the buttons).
const gate = () => { if (canPlay()) return true; $("t-play").hidden = true; $("t-login").hidden = false; return false; };
$("btn-begin").addEventListener("click", () => { if (!gate()) return; AU.init(); save.playTime = 0; runOpening(); });
$("btn-continue").addEventListener("click", () => { if (!gate()) return; AU.init(); handoff(true); player.lock(); });
$("btn-new").addEventListener("click", () => {
  if (!gate()) return; AU.init();
  for (const k of Object.keys(save)) if (k !== "openingSeen") delete save[k];
  save.docs = {}; save.items = {}; save.playTime = 0; persist(); runOpening();
});

// ---------- input ----------
canvas.addEventListener("click", () => {
  if (!player.enabled || player.touch) return;
  if (document.pointerLockElement !== canvas) player.lock(); else story.useTarget();
});
player.onTap = (x, y) => { if (player.enabled) story.tap(x, y); };
addEventListener("keydown", (e) => {
  if (opening) return;
  if (e.code === "KeyE") {
    if (UI.open === "doc" || UI.open === "evidence") { UI.close(); relock(); return; }
    if (!UI.open && player.enabled) story.useTarget();
  }
  if (e.code === "Tab") {
    e.preventDefault();
    if (UI.open === "evidence") { UI.close(); relock(); } else if (!UI.open && player.enabled) story.openEvidence();
  }
  if (e.code === "Escape") {
    if (UI.open) { UI.close(); hint(player.touch ? "" : "CLICK TO LOOK AROUND", 2500); }
    else if (story.isZoom()) story.endZoom();
  }
});
const relock = () => { if (!player.touch) player.lock(); };
$("btn-evidence").addEventListener("click", () => story.openEvidence());
UI.onOpen = () => { player.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); };
UI.onClose = (id) => { if (!story.cineActive()) { player.enabled = true; } };
story.cineActive = () => Tape.active || completeShown || story.cineFlag();
player.onUnlock = () => {
  if (opening || UI.open || Tape.active || completeShown) return;
  if (story.isZoom()) { story.endZoom(); return; }
  if (story.cineFlag()) return;
  $("paused").hidden = false;
};
player.onLock = () => { $("paused").hidden = true; };
$("btn-resume").addEventListener("click", () => { $("paused").hidden = true; if (player.touch) player.enabled = true; else player.lock(); });
$("btn-restart").addEventListener("click", () => { location.reload(); });
$("btn-restart").textContent = "RETURN TO TITLE";
$("t-pause").addEventListener("click", () => { $("paused").hidden = false; player.enabled = false; });
// close buttons on overlays: re-lock the mouse (this click is a user gesture)
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => relock()));

// ---------- chapter complete ----------
let completeShown = false;
function showComplete() {
  completeShown = true; if (document.pointerLockElement) document.exitPointerLock();
  const d = new Date(); d.setDate(d.getDate() + 1);
  const mon = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()];
  $("c-title").textContent = C.ending.complete;
  $("c-next").textContent = `${C.ending.next} · ${C.ending.locked}`;
  $("c-stamp").textContent = `${C.ending.stamp} ${mon}.${String(d.getDate()).padStart(2, "0")}.${d.getFullYear()}`;
  save.finalTime = save.finalTime || Math.round(save.playTime || 0); persist();
  const secs = save.finalTime;
  const found = Object.keys(save.docs || {}).length;
  $("c-stats").innerHTML = [["EVIDENCE", `${found}/8`], ["TIME", `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
  $("c-yt").href = C.links.channel;
  save.runId = save.runId || `${save.completed}-${Math.random().toString(36).slice(2, 8)}`; persist();
  initCompleteBoards({ id: save.runId, seconds: secs, evidence: found, date: new Date(save.completed).toISOString() },
    { get sent() { return save.globalSent; }, set sent(v) { save.globalSent = v; persist(); } });
  $("complete").hidden = false; $("touch").hidden = true; $("btn-evidence").hidden = true; $("reticle").hidden = true;
}
$("c-title-btn").addEventListener("click", () => location.reload());

// ---------- loop ----------
const clock = new THREE.Clock();
const pausedEl = $("paused"), touchEl = $("touch");
let elapsed = 0, saveT = 0, fpsAcc = 0, fpsN = 0;
const playingNow = () => !$("title").hidden ? false : true;
let playing = false;
window.__game = { fps: 0, calls: 0 };
setInterval(() => { if (playing && !completeShown) persist(); }, 5000);
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.1); elapsed += dt; frame++;
  playing = playingNow();
  tweens = tweens.filter((tw) => { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k); if (k >= 1) { tw.done && tw.done(); return false; } return true; });
  if (opening) {
    openT += dt;
    while (events.length && events[0][0] <= openT) events.shift()[1]();
    applyPose();
    if (skipping) { skipHold += dt; if (skipHold > 0.8) { skipping = false; skipHold = 0; handoff(); } }
  } else if (!story.cineFlag() && !UI.open) {
    if (pausedEl.hidden) player.update(dt);
    story.updatePrompt();
    saveT += dt;
    if (player.enabled && saveT > 2) { saveT = 0; save.pos = { x: +player.pos.x.toFixed(3), z: +player.pos.z.toFixed(3), yaw: +player.yaw.toFixed(3), pitch: +player.pitch.toFixed(3) }; persist(); }
  } else if (!story.cineFlag()) { story.updatePrompt(); }
  if (playing && !completeShown && pausedEl.hidden && !document.hidden) save.playTime = (save.playTime || 0) + dt;
  const touchVis = player.touch && !opening && !Tape.active && !completeShown && !story.cineFlag() && player.enabled;
  if (touchEl.hidden === touchVis) touchEl.hidden = !touchVis;
  if (shake > 0.0005) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= 0.9; }
  room.update(elapsed, dt);
  story.update(dt);
  SFX.tubeLevel(room.flicker.buzz);
  SFX.updateListener(camera);
  renderer.info.reset();
  if (Tape.active) {
    const use3D = Tape.update(dt);
    if (use3D) room.asRecorded(() => post.render(scene, room.recCam, elapsed));
  } else {
    post.uniforms.tear.value = room.flicker.buzz > 0.6 ? 0.6 : 0;
    post.render(scene, camera, elapsed);
  }
  window.__game.calls = renderer.info.render.calls;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { window.__game.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
}
applyPose();
loop();

// test / debug hooks (harmless)
Object.assign(window.__game, {
  THREE, camera, player, room, scene, renderer, post, story, UI, Tape, save: () => save,
  begin: () => $("btn-begin").click(), skip: () => handoff(),
  forceComplete: (secs) => { save.playTime = secs; save.completed = Date.now(); showComplete(); }, openT: () => openT, isOpening: () => opening,
  look: (x, z, yaw, pitch) => { player.place(x, z, yaw, pitch); player.enabled = true; player.apply(); },
});
