// HTML overlays: captions, documents, time-lock dial, evidence, terminal.
import { C } from "./content.js";
import { SFX } from "./sfx.js";

const AU = window.TriviAudio;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const UI = { open: null, onOpen: null, onClose: null };

// ---------- caption ----------
let capT;
UI.caption = (text, ms = 3600) => {
  const el = $("caption"); el.textContent = text; el.classList.add("show");
  clearTimeout(capT); capT = setTimeout(() => el.classList.remove("show"), ms);
};
UI.hideCaption = () => $("caption").classList.remove("show");

// ---------- generic open/close ----------
let closeCb = null;
function show(id, cb) {
  if (UI.open) hide(true);
  UI.open = id; closeCb = cb || null; $(id).hidden = false;
  UI.hideCaption(); $("prompt").hidden = true;
  if (UI.onOpen) UI.onOpen(id);
}
function hide(silent) {
  if (!UI.open) return;
  const id = UI.open; $(id).hidden = true; UI.open = null;
  const cb = closeCb; closeCb = null;
  if (!silent) { AU.click(700, 0.03); if (UI.onClose) UI.onClose(id); }
  if (cb) cb();
}
UI.close = () => hide(false);
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => UI.close()));
["doc", "evidence", "lock"].forEach((id) => $(id).addEventListener("click", (e) => { if (e.target.id === id) UI.close(); }));

// ---------- documents & items ----------
UI.showDoc = (key, extra = {}) => new Promise((res) => {
  const d = C.docs[key], p = $("doc-paper");
  p.className = "doc-paper" + (d.kind === "burned" ? " burned" : "") + (extra.image ? " polaroid" : "") + (key === "key" ? " item" : "");
  if (extra.image) {
    p.innerHTML = `<img alt="A photograph of this room taken from the corner camera. Someone is lying on the floor among scattered papers." src="${extra.image}"><div class="hand">${esc(d.caption)}</div>`;
  } else {
    p.innerHTML = `<h3>${esc(d.title)}</h3>` + d.lines.map((l) => `<p>${esc(l)}</p>`).join("") + (d.burned ? `<p class="burnnote">${esc(d.burned)}</p>` : "");
  }
  SFX.rustle(0.1, 0.35);
  show("doc", res);
});

// ---------- time-lock dial ----------
// The value is minutes on a 12-hour dial (0..719). The hour hand follows the minute hand like a real clock.
UI.lockValue = 0;
const svg = $("dial");
svg.innerHTML = (() => {
  let h = '<circle r="100" fill="#2a2925" stroke="#b8a36a" stroke-width="5"/><circle r="92" fill="#d9d3c0"/>';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = big ? 74 : 82;
    h += `<line x1="${Math.sin(a) * r1}" y1="${-Math.cos(a) * r1}" x2="${Math.sin(a) * 88}" y2="${-Math.cos(a) * 88}" stroke="#1d1c18" stroke-width="${big ? 3.5 : 1.2}"/>`;
  }
  h += '<line id="hh" x1="0" y1="0" x2="0" y2="-46" stroke="#1d1c18" stroke-width="7" stroke-linecap="round"/>';
  h += '<line id="mh" x1="0" y1="0" x2="0" y2="-80" stroke="#1d1c18" stroke-width="4" stroke-linecap="round"/>';
  h += '<circle r="7" fill="#b8a36a"/>';
  return h;
})();
function drawDial() {
  const v = ((UI.lockValue % 720) + 720) % 720, m = v % 60;
  $("mh").setAttribute("transform", `rotate(${m * 6})`); $("hh").setAttribute("transform", `rotate(${v * 0.5})`);
}
let dragging = false, lastAng = null;
const angAt = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))); };
svg.addEventListener("pointerdown", (e) => { dragging = true; lastAng = angAt(e); svg.setPointerCapture(e.pointerId); });
svg.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const a = angAt(e); let d = a - lastAng; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  const mins = Math.round((d / (2 * Math.PI)) * 60);
  if (mins !== 0) { UI.lockValue += mins; lastAng += (mins / 60) * 2 * Math.PI; drawDial(); AU.click(2600, 0.01); }
});
svg.addEventListener("pointerup", () => (dragging = false));
svg.addEventListener("wheel", (e) => { e.preventDefault(); UI.lockValue += e.deltaY > 0 ? 1 : -1; drawDial(); AU.click(2600, 0.01); }, { passive: false });
document.querySelectorAll(".lk").forEach((b) => b.addEventListener("click", () => { UI.lockValue += +b.dataset.d; drawDial(); AU.click(2600, 0.015); }));

UI.showLock = (onTry) => {
  $("lock-msg").textContent = ""; drawDial();
  $("lock-try").onclick = () => {
    const v = ((UI.lockValue % 720) + 720) % 720, ok = v === C.lock.answer.h * 60 + C.lock.answer.m;
    if (ok) { $("lock-msg").textContent = C.lock.right; setTimeout(() => { UI.close(); onTry(true); }, 600); }
    else { $("lock-msg").textContent = C.lock.wrong; SFX.clunk(0.5); onTry(false); }
  };
  show("lock");
};

// ---------- evidence ----------
UI.showEvidence = (entries, openEntry) => {
  const ul = $("ev-list"); ul.innerHTML = "";
  if (!entries.length) ul.innerHTML = '<li class="empty">Nothing collected yet.</li>';
  entries.forEach((en) => {
    const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
    b.innerHTML = `${esc(en.title)}<small>${esc(en.sub)}</small>`;
    b.addEventListener("click", () => { hide(true); openEntry(en); });
    li.appendChild(b); ul.appendChild(li);
  });
  show("evidence");
};

// ---------- terminal ----------
let termSel = 0, termFiles = [], termOpenFile = null;
UI.showTerminal = ({ boot, onPlayTape, camlog }) => {
  termFiles = C.terminal.files; termSel = 0;
  const list = $("term-files"); list.innerHTML = "";
  termFiles.forEach((f, i) => {
    const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = f.name;
    b.addEventListener("click", () => { termSel = i; renderSel(); openFile(f); });
    li.appendChild(b); list.appendChild(li);
  });
  const view = $("term-view");
  function renderSel() { [...list.querySelectorAll("button")].forEach((b, i) => b.classList.toggle("sel", i === termSel)); }
  function type(text, done) {
    view.textContent = ""; let i = 0; clearInterval(UI._typ);
    UI._typ = setInterval(() => { i += 3; view.textContent = text.slice(0, i); if (i % 9 === 0) AU.key(); if (i >= text.length) { clearInterval(UI._typ); done && done(); } }, 14);
  }
  function openFile(f) {
    termOpenFile = f; AU.click(1200, 0.03);
    if (f.tape) {
      type(`${f.name}\n\nVHS · 1 TAPE · DURATION UNKNOWN\nSOURCE: CAMERA B\n\n`, () => {
        const b = document.createElement("button"); b.className = "play"; b.type = "button"; b.textContent = "▶ PLAY TAPE";
        b.addEventListener("click", () => onPlayTape()); view.appendChild(b); b.focus();
      });
    } else if (f.camlog) type([...C.terminal.camlog, camlog()].join("\n"));
    else if (f.corrupt) { type(f.lines.join("\n") + "\n\n" + "▒░▓█▒░ ▓▒░█ ░▒▓█▒░▓ ▒░█▓▒".repeat(4)); AU.glitch(0.2, 0.12); }
    else type(f.lines.join("\n"));
  }
  UI._termOpenSel = () => openFile(termFiles[termSel]);
  UI._termMove = (d) => { termSel = (termSel + d + termFiles.length) % termFiles.length; renderSel(); AU.click(1600, 0.015); };
  renderSel();
  const now = new Date();
  $("term-clock").textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  show("term");
  if (boot) type(C.terminal.boot.join("\n") + "\nSELECT A FILE.");
  else view.textContent = "SELECT A FILE.";
};
addEventListener("keydown", (e) => {
  if (UI.open !== "term") return;
  if (e.key === "ArrowDown") { e.preventDefault(); UI._termMove(1); }
  if (e.key === "ArrowUp") { e.preventDefault(); UI._termMove(-1); }
  if (e.key === "Enter" && document.activeElement?.className !== "play") { e.preventDefault(); UI._termOpenSel(); }
});
