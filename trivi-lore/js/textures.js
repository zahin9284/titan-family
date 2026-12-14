// Procedural placeholder textures (canvas). Swappable later for photo/PBR textures.
import * as THREE from "three";

const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function speckle(x, w, h, n, col, size = 1.5) {
  for (let i = 0; i < n; i++) { x.fillStyle = col(); x.fillRect(rnd(w), rnd(h), rnd(0.5, size), rnd(0.5, size)); }
}
function stain(x, cx, cy, r, color) {
  const g = x.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, color); g.addColorStop(0.7, color.replace(/[\d.]+\)$/, "0.08)")); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
}

export function ceilingTiles() {
  const [c, x] = cv(512, 512);
  x.fillStyle = "#cfcfc4"; x.fillRect(0, 0, 512, 512);
  speckle(x, 512, 512, 9000, () => `rgba(${rnd(60, 110) | 0},${rnd(60, 100) | 0},${rnd(50, 90) | 0},${rnd(0.15, 0.5)})`, 2.2);
  stain(x, 360, 140, 90, "rgba(150,120,60,0.35)"); stain(x, 380, 160, 40, "rgba(120,90,40,0.3)");
  x.strokeStyle = "#8e8e84"; x.lineWidth = 6; x.strokeRect(0, 0, 512, 512);
  x.strokeStyle = "#e6e6dc"; x.lineWidth = 2; x.strokeRect(5, 5, 502, 502);
  return tex(c, 8.33, 6.67); // 0.6 m tiles over 5 x 4 m
}

export function linoleum() {
  const [c, x] = cv(512, 512), S = 128;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = (i + j) % 2 ? 0 : 1;
    x.fillStyle = v ? "#5b6155" : "#4a4f45"; x.fillRect(i * S, j * S, S, S);
  }
  speckle(x, 512, 512, 14000, () => `rgba(${rnd(20, 200) | 0},${rnd(20, 200) | 0},${rnd(20, 180) | 0},${rnd(0.05, 0.22)})`, 2);
  x.strokeStyle = "rgba(10,10,8,.55)"; x.lineWidth = 2;
  for (let k = 0; k <= 512; k += S) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 512); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(512, k); x.stroke(); }
  for (let i = 0; i < 40; i++) { // scuffs
    x.strokeStyle = `rgba(15,15,12,${rnd(0.08, 0.3)})`; x.lineWidth = rnd(1, 4);
    const sx = rnd(512), sy = rnd(512); x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + rnd(-40, 40), sy + rnd(-20, 20), sx + rnd(-80, 80), sy + rnd(-30, 30)); x.stroke();
  }
  stain(x, 300, 300, 120, "rgba(20,20,10,0.25)");
  return tex(c, 5 / 1.2, 4 / 1.2); // 0.3 m tiles
}

export function blockWall() {
  const [c, x] = cv(1024, 512); // one texture = 2 m wide x 1 m tall
  x.fillStyle = "#a8b1a0"; x.fillRect(0, 0, 1024, 512);
  const bw = 205, bh = 102;
  for (let r = 0; r < 5; r++) for (let k = -1; k < 6; k++) {
    const off = r % 2 ? bw / 2 : 0, X = k * bw + off, Y = r * bh;
    x.fillStyle = `rgb(${rnd(160, 174) | 0},${rnd(170, 182) | 0},${rnd(152, 164) | 0})`; x.fillRect(X + 3, Y + 3, bw - 6, bh - 6);
  }
  x.fillStyle = "rgba(70,74,64,.55)";
  for (let r = 0; r <= 5; r++) x.fillRect(0, r * bh - 2, 1024, 4);
  for (let r = 0; r < 5; r++) for (let k = -1; k < 6; k++) { const off = r % 2 ? bw / 2 : 0; x.fillRect(k * bw + off - 2, r * bh, 4, bh); }
  speckle(x, 1024, 512, 16000, () => `rgba(${rnd(40, 90) | 0},${rnd(40, 90) | 0},${rnd(40, 80) | 0},${rnd(0.05, 0.25)})`, 2.5);
  // grime gradient toward bottom
  const g = x.createLinearGradient(0, 300, 0, 512); g.addColorStop(0, "rgba(40,40,30,0)"); g.addColorStop(1, "rgba(40,40,30,.28)");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 6; i++) { // drips
    const dx = rnd(1024); const dg = x.createLinearGradient(0, 0, 0, 512);
    dg.addColorStop(0, "rgba(60,55,40,.18)"); dg.addColorStop(1, "rgba(60,55,40,0)"); x.fillStyle = dg; x.fillRect(dx, rnd(40), rnd(2, 6), rnd(150, 480));
  }
  return tex(c);
}

export function steel(base = "#4d544c") {
  const [c, x] = cv(256, 512);
  x.fillStyle = base; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(255,255,255,${rnd(0.01, 0.05)})`; x.beginPath(); const y = rnd(512); x.moveTo(0, y); x.lineTo(256, y + rnd(-3, 3)); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(200,200,190,${rnd(0.05, 0.2)})`; x.lineWidth = rnd(0.5, 1.5); const sx = rnd(256), sy = rnd(512); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + rnd(-30, 30), sy + rnd(-8, 8)); x.stroke(); }
  speckle(x, 256, 512, 3000, () => `rgba(20,20,15,${rnd(0.05, 0.25)})`, 2);
  return tex(c);
}

export function paper(kind = 0) {
  const [c, x] = cv(256, 330);
  x.fillStyle = kind === 3 ? "#d9d2bb" : "#e8e4d6"; x.fillRect(0, 0, 256, 330);
  speckle(x, 256, 330, 1200, () => `rgba(120,110,80,${rnd(0.03, 0.12)})`, 2);
  x.fillStyle = "#2a2a26"; x.fillRect(20, 22, 120, 9); x.fillRect(20, 36, 70, 5);
  x.fillStyle = "rgba(40,40,36,.55)";
  for (let y = 60; y < 300; y += 12) { if (Math.random() < 0.15) continue; x.fillRect(20, y, rnd(120, 216), 4); }
  if (kind === 1) { x.strokeStyle = "#2a2a26"; for (let y = 70; y < 280; y += 26) x.strokeRect(150, y, 80, 18); }
  if (kind === 3) { // burned corner
    const g = x.createRadialGradient(256, 330, 10, 256, 330, 150);
    g.addColorStop(0, "rgba(10,6,2,1)"); g.addColorStop(0.45, "rgba(30,15,5,.95)"); g.addColorStop(0.62, "rgba(110,60,20,.6)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 330);
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function clockFace() {
  const [c, x] = cv(256, 256);
  x.fillStyle = "#ece9df"; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.strokeStyle = "#1d1d1a"; x.lineWidth = 8; x.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, l = i % 5 ? 8 : 18;
    x.lineWidth = i % 5 ? 2 : 5; x.beginPath();
    x.moveTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.lineTo(128 + Math.sin(a) * (112 - l), 128 - Math.cos(a) * (112 - l)); x.stroke();
  }
  x.fillStyle = "#1d1d1a"; x.font = "bold 26px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  for (let n = 1; n <= 12; n++) { const a = (n / 12) * Math.PI * 2; x.fillText(String(n), 128 + Math.sin(a) * 78, 128 - Math.cos(a) * 78); }
  speckle(x, 256, 256, 400, () => `rgba(120,100,60,${rnd(0.03, 0.12)})`, 2);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/* The painted symbol. Drawn so that, seen directly, the hands read 6:02.
   In a mirror the same mark reads 5:58. Letters are painted mirror-wise. */
export function symbol() {
  const [c, x] = cv(512, 512);
  x.clearRect(0, 0, 512, 512);
  const paint = (a) => `rgba(92,14,9,${Math.min(1, a * 1.15)})`;
  x.lineCap = "round"; x.lineJoin = "round";
  const wobble = (fn) => { for (let k = 0; k < 3; k++) { x.save(); x.translate(rnd(-2, 2), rnd(-2, 2)); x.strokeStyle = paint(k ? 0.35 : 0.85); fn(); x.restore(); } };
  // circle
  wobble(() => { x.lineWidth = 20; x.beginPath(); x.ellipse(256, 236, 170, 166, 0.05, 0, Math.PI * 2); x.stroke(); });
  // top mark (double tick) so orientation is unambiguous
  wobble(() => { x.lineWidth = 14; x.beginPath(); x.moveTo(244, 84); x.lineTo(244, 124); x.moveTo(270, 84); x.lineTo(270, 124); x.stroke(); });
  // 3/6/9 ticks
  wobble(() => { x.lineWidth = 9; x.beginPath(); x.moveTo(256, 372); x.lineTo(256, 392); x.moveTo(98, 236); x.lineTo(120, 236); x.moveTo(392, 236); x.lineTo(414, 236); x.stroke(); });
  const hand = (deg, len, w) => { const a = (deg * Math.PI) / 180; x.lineWidth = w; x.beginPath(); x.moveTo(256, 236); x.lineTo(256 + Math.sin(a) * len, 236 - Math.cos(a) * len); x.stroke(); };
  wobble(() => hand(12, 140, 18));   // minute hand: :02
  wobble(() => hand(181, 96, 26));   // hour hand: just past 6
  wobble(() => { x.fillStyle = paint(0.9); x.beginPath(); x.arc(256, 236, 12, 0, 7); x.fill(); });
  // letters painted mirror-wise (read correctly only in a reflection)
  x.save(); x.translate(512, 0); x.scale(-1, 1);
  x.font = "bold 58px Arial"; x.textAlign = "center"; x.fillStyle = paint(0.8); x.fillText("OBS-B", 256, 478);
  x.restore();
  // drips
  for (let i = 0; i < 5; i++) { x.fillStyle = paint(0.5); x.fillRect(rnd(120, 400), rnd(240, 400), 4, rnd(20, 80)); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/* Live CRT screen canvas (standby). Call draw(t) to animate. */
export function crtScreen() {
  const [c, x] = cv(320, 256);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.draw = (time) => {
    x.fillStyle = "#120a01"; x.fillRect(0, 0, 320, 256);
    const g = x.createRadialGradient(160, 128, 10, 160, 128, 200); g.addColorStop(0, "rgba(255,150,20,.10)"); g.addColorStop(1, "rgba(0,0,0,.4)");
    x.fillStyle = g; x.fillRect(0, 0, 320, 256);
    x.fillStyle = "#ffae22"; x.shadowColor = "#ff8a00"; x.shadowBlur = 6;
    x.font = "22px VT323, monospace";
    const L = { standby: ["TERM-B", "STANDBY"], ready: ["TERM-B", "READY"], lost: ["SIGNAL LOST", ""] }[t.mode || "standby"];
    if (t.mode === "lost" && Math.random() < 0.3) x.globalAlpha = 0.4;
    x.fillText(L[0], 22, 40); x.fillText(L[1], 22, 64);
    x.globalAlpha = 1;
    if (Math.floor(time * 1.6) % 2 === 0) x.fillRect(22, 80, 12, 18);
    x.shadowBlur = 0; x.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < 256; y += 3) x.fillRect(0, y, 320, 1);
    t.needsUpdate = true;
  };
  t.draw(0);
  return t;
}

export function grille() {
  const [c, x] = cv(256, 256);
  x.fillStyle = "#c9c9bf"; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = "#2b2b27";
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const px = 128 + i * 16, py = 128 + j * 16; if ((px - 128) ** 2 + (py - 128) ** 2 < 100 ** 2) { x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } }
  return tex(c);
}

export function smudges() {
  const [c, x] = cv(512, 168);
  x.clearRect(0, 0, 512, 168);
  for (let i = 0; i < 14; i++) {
    const cx = rnd(512), cy = rnd(168), r = rnd(10, 46), g = x.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, `rgba(200,205,195,${rnd(0.05, 0.18)})`); g.addColorStop(1, "rgba(200,205,195,0)"); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/* Monitor screen for the ending: "static" or text lines. */
export function monitorScreen() {
  const [c, x] = cv(320, 240);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const img = x.createImageData(320, 240);
  t.draw = (mode, lines) => {
    if (mode === "static") {
      const d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(img, 0, 0);
    } else {
      x.fillStyle = "#05070a"; x.fillRect(0, 0, 320, 240);
      x.fillStyle = "#ffae22"; x.shadowColor = "#ff8a00"; x.shadowBlur = 10; x.textAlign = "center"; x.font = "30px VT323, monospace";
      (lines || []).forEach((l, i) => x.fillText(l, 160, 110 + i * 34));
      x.shadowBlur = 0; x.fillStyle = "rgba(0,0,0,.3)"; for (let y = 0; y < 240; y += 3) x.fillRect(0, y, 320, 1);
    }
    t.needsUpdate = true;
  };
  t.draw("static");
  return t;
}
