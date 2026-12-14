// RECOVERED_FILE_001.VHS played on TERM-B. Room shots are rendered live from the corner camera,
// so the trailer footage is literally this room. The last 8 seconds were never in the trailer.
import { C } from "./content.js";
import { SFX } from "./sfx.js";

const AU = window.TriviAudio;
const $ = (id) => document.getElementById(id);
const D25 = "AUG.25.2020";
const SEG = [
  { a: 0.0, b: 1.0, k: "static" },
  { a: 1.0, b: 5.0, k: "cam", clock: 3 * 3600 + 12 * 60 + 7, date: D25, title: true },
  { a: 5.0, b: 5.8, k: "static" },
  { a: 5.8, b: 10.5, k: "intake", clock: 4 * 3600 + 31 * 60 + 8, date: D25, cap: "pa1" },
  { a: 10.5, b: 11.2, k: "static" },
  { a: 11.2, b: 15.6, k: "tomorrow", clock: 5 * 3600 + 58 * 60 + 8, date: D25, cap: "pa2" },
  { a: 15.6, b: 16.1, k: "static" },
  { a: 16.1, b: 19.0, k: "end" },
  { a: 19.0, b: 21.5, k: "black" },
  { a: 21.5, b: 29.5, k: "cam", clock: 6 * 3600 + 14 * 60 + 2, date: null, fig: true, zoom: true },
  { a: 29.5, b: 31.2, k: "freeze" },
];
const DUR = 31.2;
const CUES = [
  { t: 0.0, f: () => AU.glitch(0.4, 0.18) }, { t: 5.0, f: () => AU.glitch(0.5, 0.2) },
  { t: 5.85, f: () => AU.chime(null, 0.12) }, { t: 6.5, f: () => AU.say("attention", { vol: 0.9 }) },
  { t: 10.5, f: () => AU.glitch(0.5, 0.2) }, { t: 11.25, f: () => AU.chime(null, 0.12) }, { t: 11.95, f: () => AU.say("disregard", { vol: 0.9 }) },
  { t: 15.6, f: () => AU.glitch(0.4, 0.22) }, { t: 19.0, f: () => AU.glitch(0.25, 0.1) },
  { t: 20.3, f: () => AU.glitch(0.12, 0.25) }, { t: 21.5, f: () => AU.glitch(0.3, 0.16) },
  { t: 29.5, f: () => { AU.tapeHiss(false); AU.glitch(0.08, 0.3); } },
];

export const Tape = { active: false, t: 0, speed: 1, seg: null };
let R, post, cv, x, opts, baseFov;
const noise = document.createElement("canvas"); noise.width = 160; noise.height = 120;
(() => { const n = noise.getContext("2d"), img = n.createImageData(160, 120); for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } n.putImageData(img, 0, 0); })();

const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x2 = s % 60; return `AM ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x2).padStart(2, "0")}`; };

Tape.start = (room, postFx, o) => {
  R = room; post = postFx; opts = o; cv = $("tape2d"); x = cv.getContext("2d");
  Tape.active = true; Tape.t = 0; Tape.speed = 1; baseFov = R.recCam.fov; Tape._q = R.recCam.quaternion.clone();
  $("tape").hidden = false; $("tape-ff").textContent = "▸▸ FF";
  AU.tapeHiss(true);
  Tape._cue = 0;
};
Tape.stop = (finished) => {
  Tape.active = false; $("tape").hidden = true; cv.classList.remove("on");
  AU.tapeHiss(false); AU.stopVoices && AU.stopVoices();
  R.recCam.fov = baseFov; R.recCam.updateProjectionMatrix(); R.recCam.layers.enable(1); R.recCam.quaternion.copy(Tape._q);
  post.uniforms.grain.value = 0.075; post.uniforms.curve.value = 0.06; post.uniforms.tear.value = 0;
  if (finished) opts.onEnd(); else opts.onStop();
};
$("tape-ff").addEventListener("click", () => { Tape.speed = Tape.speed === 1 ? 3 : 1; $("tape-ff").textContent = Tape.speed === 1 ? "▸▸ FF" : "▶ x1"; AU.click(900, 0.04); });
$("tape-stop").addEventListener("click", () => { AU.click(600, 0.05); Tape.stop(false); });

// Returns true when the 3D view (corner camera) should be rendered this frame.
Tape.update = (dt) => {
  if (!Tape.active) return false;
  const frozen = Tape.t >= 29.5;
  Tape.t += dt * (frozen ? 1 : Tape.speed);
  while (Tape._cue < CUES.length && CUES[Tape._cue].t <= Tape.t) { try { CUES[Tape._cue].f(); } catch (e) {} Tape._cue++; }
  if (Tape.t >= DUR) { Tape.stop(true); return false; }
  const s = SEG.find((g) => Tape.t >= g.a && Tape.t < g.b) || SEG[SEG.length - 1];
  Tape.seg = s;
  const lt = Tape.t - s.a, tape = $("tape");
  // OSD
  const osdOn = s.clock !== undefined || s.k === "freeze";
  tape.classList.toggle("no-osd", !osdOn);
  if (s.clock !== undefined) { $("osd-clock").textContent = fmt(s.clock + lt); $("osd-date").textContent = s.date || C.tape.extraDate; }
  $("osd-title").textContent = s.title ? C.tape.title : "";
  const cap = $("osd-cap"); if (s.cap) { cap.textContent = C.tape[s.cap]; cap.style.display = "block"; } else cap.style.display = "none";
  $("osd-deck").textContent = s.k === "freeze" ? "❚❚ PAUSE" : Tape.speed > 1 ? "▸▸ FF" : "▶ PLAY";
  // post look
  post.uniforms.grain.value = 0.16; post.uniforms.curve.value = 0.11;
  post.uniforms.tear.value = s.k === "freeze" ? 1.0 : s.fig ? 0.25 : 0.12;
  const use3D = s.k === "cam" || s.k === "freeze";
  cv.classList.toggle("on", !use3D);
  if (use3D) {
    if (s.fig || s.k === "freeze") R.recCam.layers.enable(1); else R.recCam.layers.disable(1);
    if (s.zoom) { R.recCam.fov = baseFov - Math.min(1, lt / 8) * 16; R.recCam.updateProjectionMatrix(); }
    if (s.k === "freeze") { R.recCam.quaternion.copy(Tape._q); R.recCam.rotateZ((Math.random() - 0.5) * 0.006); }
  } else draw2D(s, lt);
  return use3D;
};

function draw2D(s, lt) {
  const W = 640, H = 480;
  x.save(); x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const amber = "#ffae22", glow = "rgba(255,140,0,.85)";
  const t = (str, px, y, col, opt = {}) => { x.font = `${px}px VT323, monospace`; x.textAlign = opt.align || "left"; x.shadowColor = opt.glow || "transparent"; x.shadowBlur = opt.glow ? 14 : 0; x.fillStyle = col; x.fillText(str, opt.x ?? 96, y); };
  if (s.k === "static") { x.imageSmoothingEnabled = false; x.drawImage(noise, (Math.random() * 40) | 0, (Math.random() * 30) | 0, 120, 90, 0, 0, W, H); }
  if (s.k === "intake") {
    x.fillStyle = "#120a02"; x.fillRect(28, 18, W - 56, H - 36);
    const L = C.tape.intake; t(L[0], 34, 132, amber, { glow }); t(L[1], 34, 170, amber, { glow }); t(L[2], 64, 268, amber, { glow }); t(L[3], 32, 342, amber, { glow });
    if (Math.floor(lt * 2.4) % 2 === 0) { x.fillStyle = amber; x.fillRect(262, 318, 14, 28); }
  }
  if (s.k === "tomorrow") {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#5a6457"); g.addColorStop(1, "#262c25"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "#8b9384"; x.fillRect(70, 44, 500, 372); x.fillStyle = "#6f7a78"; x.fillRect(112, 80, 416, 296);
    x.fillStyle = "rgba(10,8,4,.85)"; x.fillRect(176, 196, 288, 108);
    t(C.tape.tomorrow[0], 36, 236, amber, { glow, align: "center", x: 320 }); t(C.tape.tomorrow[1], 36, 280, amber, { glow, align: "center", x: 320 });
  }
  if (s.k === "end") {
    const jx = Math.random() < 0.1 ? Math.random() * 4 - 2 : 0;
    t(C.tape.endCard[0], 50, 218, "#f3f2ec", { align: "center", x: 320 + jx }); t(C.tape.endCard[1], 50, 268, "#f3f2ec", { align: "center", x: 320 + jx });
  }
  if (s.k === "black" && Math.random() < 0.06) { x.globalAlpha = 0.5; x.drawImage(noise, 0, 0, 160, 10, 0, Math.random() * H, W, 30); }
  // scanlines + tracking band
  x.globalAlpha = 1; x.shadowBlur = 0; x.fillStyle = "rgba(0,0,0,.28)"; for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
  if (s.k !== "black") { x.globalAlpha = 0.25; x.drawImage(noise, 0, (Math.random() * 100) | 0, 160, 6, 0, ((Tape.t * 70) % (H + 60)) - 30, W, 18); }
  x.restore();
}
