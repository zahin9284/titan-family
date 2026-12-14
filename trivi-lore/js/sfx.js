// Room sound design on top of the shared TriviAudio engine (window.TriviAudio).
// Everything is synthesized; positional sounds use Web Audio panners that follow the camera.
const AU = window.TriviAudio;

let panners = [];
function panner(pos, ref = 1, roll = 1.4) {
  const p = AU.ctx.createPanner();
  p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = ref; p.rolloffFactor = roll;
  if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
  p.connect(AU.master); panners.push(p); return p;
}
function noiseSrc() { const s = AU.ctx.createBufferSource(); s.buffer = AU.noiseBuf; s.loop = true; s.loopStart = Math.random(); s.loopEnd = 2; return s; }

export const SFX = {
  ready: () => AU.ready,

  updateListener(cam) {
    if (!AU.ready) return;
    const L = AU.ctx.listener, p = cam.position, t = AU.ctx.currentTime;
    const f = cam.getWorldDirection(SFX._v || (SFX._v = new cam.position.constructor()));
    const u = cam.up;
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(f.x, t, 0.02); L.forwardY.setTargetAtTime(f.y, t, 0.02); L.forwardZ.setTargetAtTime(f.z, t, 0.02);
      L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  },

  /* Clock: tick-tock from the west wall, once a second. */
  startClock(pos) {
    if (!AU.ready || SFX._clock) return;
    const out = panner(pos, 0.6, 1.6); let k = 0;
    const tick = () => {
      const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), bp = AU.ctx.createBiquadFilter();
      o.type = "square"; o.frequency.value = k++ % 2 ? 1900 : 2300;
      bp.type = "bandpass"; bp.frequency.value = o.frequency.value; bp.Q.value = 6;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.04);
    };
    SFX._clock = setInterval(() => !SFX.clockStopped && AU.ctx.state === "running" && tick(), 1000);
  },

  /* Fluorescent buzz at the failing tube; level follows the flicker. */
  startTubeBuzz(pos) {
    if (!AU.ready || SFX._buzz) return;
    const out = panner(pos, 0.8, 1.2);
    const o = AU.ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 100;
    const bp = AU.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 1.5;
    const g = AU.ctx.createGain(); g.gain.value = 0.02;
    const n = noiseSrc(); const hp = AU.ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3000; const ng = AU.ctx.createGain(); ng.gain.value = 0;
    o.connect(bp); bp.connect(g); g.connect(out); n.connect(hp); hp.connect(ng); ng.connect(out); o.start(); n.start();
    SFX._buzz = { g, ng };
  },
  tubeLevel(buzz) {
    if (!SFX._buzz || SFX._buzzDead) return; const t = AU.ctx.currentTime;
    SFX._buzz.g.gain.setTargetAtTime(0.018 + buzz * 0.05, t, 0.02);
    SFX._buzz.ng.gain.setTargetAtTime(buzz > 0.5 && Math.random() < 0.4 ? 0.08 * Math.random() : 0, t, 0.005);
  },

  /* Faint CRT line whine + hum at the terminal. */
  startCRT(pos) {
    if (!AU.ready || SFX._crt) return;
    const out = panner(pos, 0.5, 2.2);
    const o = AU.ctx.createOscillator(); o.frequency.value = 15600; const g = AU.ctx.createGain(); g.gain.value = 0.004;
    const o2 = AU.ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 120; const g2 = AU.ctx.createGain(); g2.gain.value = 0.02;
    o.connect(g); g.connect(out); o2.connect(g2); g2.connect(out); o.start(); o2.start(); SFX._crt = true;
  },

  /* Soft rubber sole on linoleum: a muffled heel, then a lighter toe roll.
     Quiet, slightly different every step, alternating left/right. */
  footstep(speed = 1) {
    if (!AU.ready) return;
    const ctx = AU.ctx, t = ctx.currentTime, v = 0.55 + Math.random() * 0.25;
    SFX._foot = (SFX._foot || 0) + 1;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (pan.pan) pan.pan.value = SFX._foot % 2 ? -0.12 : 0.12;
    pan.connect(AU.master);
    const layer = (at, freq, q, peak, attack, decay) => {
      const n = noiseSrc(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = q;
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
      n.connect(bp); bp.connect(g); g.connect(pan); n.start(at); n.stop(at + attack + decay + 0.05);
    };
    const k = 0.9 + Math.random() * 0.2, lvl = 1.9 * speed * v;
    layer(t, 160 * k, 0.9, lvl, 0.012, 0.09);                         // heel: soft low thump
    layer(t + 0.075 + Math.random() * 0.02, 650 * k, 0.8, lvl * 0.3, 0.02, 0.11); // toe roll: muted brush
    // faint body of the step, felt more than heard
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(70 * k, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.08);
    og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.09 * speed * v, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(og); og.connect(pan); o.start(t); o.stop(t + 0.14);
  },

  rustle(vol = 0.12, dur = 0.5) {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, n = noiseSrc(), hp = AU.ctx.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.value = 3200; hp.Q.value = 0.6;
    const g = AU.ctx.createGain(); g.gain.value = 0;
    for (let i = 0; i < 8; i++) { const ti = t + (i / 8) * dur; g.gain.setValueAtTime(vol * (0.3 + Math.random() * 0.7), ti); g.gain.setTargetAtTime(0.0001, ti + 0.01, 0.02); }
    n.connect(hp); hp.connect(g); g.connect(AU.master); n.start(t); n.stop(t + dur + 0.2);
  },

  breath(vol = 0.08, dur = 1.6) {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, n = noiseSrc(), bp = AU.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.9;
    const g = AU.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1300, t + dur);
    n.connect(bp); bp.connect(g); g.connect(AU.master); n.start(t); n.stop(t + dur + 0.1);
  },

  ringing(dur = 7) {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.frequency.value = 5600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.1);
  },

  tapeStop() {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), lp = AU.ctx.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.7);
    lp.type = "lowpass"; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.7);
    g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(lp); lp.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 0.8);
    AU.glitch(0.25, 0.12);
  },

  knock(pos, glass = true) {
    if (!AU.ready) return;
    const out = pos ? panner(pos, 1, 1) : AU.master, t = AU.ctx.currentTime;
    const o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.frequency.setValueAtTime(glass ? 120 : 95, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(glass ? 0.9 : 0.6, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
    const n = noiseSrc(), bp = AU.ctx.createBiquadFilter(), ng = AU.ctx.createGain();
    bp.type = "bandpass"; bp.frequency.value = glass ? 2600 : 900; bp.Q.value = glass ? 3 : 1.2;
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(glass ? 0.5 : 0.25, t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t + (glass ? 0.35 : 0.1));
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t); n.stop(t + 0.4);
  },

  slide(dur = 0.6) { // drawer runners
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, n = noiseSrc(), bp = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain();
    bp.type = "bandpass"; bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1300, t + dur); bp.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.05); g.gain.linearRampToValueAtTime(0.12, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(g); g.connect(AU.master); n.start(t); n.stop(t + dur + 0.05);
    setTimeout(() => SFX.clunk(0.4), dur * 1000);
  },

  clunk(vol = 0.6) {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.08);
    g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 0.18);
    AU.click(2400, 0.05 * vol);
  },

  keyTurn() { if (!AU.ready) return; AU.click(3200, 0.05); setTimeout(() => SFX.clunk(0.35), 140); },

  crtBoot() {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(15600, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 1.3);
    SFX.clunk(0.5); AU.glitch(0.3, 0.12);
  },

  creak(pos, dur = 2.2) {
    if (!AU.ready) return;
    const out = pos ? panner(pos, 1, 1) : AU.master, t = AU.ctx.currentTime;
    const o = AU.ctx.createOscillator(), bp = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(70, t);
    for (let i = 0; i < 10; i++) o.frequency.linearRampToValueAtTime(55 + Math.random() * 70, t + (i / 10) * dur);
    bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1);
  },

  powerDown() {
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(20, t + 1.4);
    const lp = AU.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(lp); lp.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 1.6);
    SFX.clunk(0.8);
    if (SFX._buzz) { SFX._buzz.g.gain.setTargetAtTime(0, t, 0.05); SFX._buzz.ng.gain.setTargetAtTime(0, t, 0.05); SFX._buzzDead = true; }
  },

  thud() { // body shifting on the floor
    if (!AU.ready) return;
    const t = AU.ctx.currentTime, o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 0.35);
    SFX.rustle(0.08, 0.4);
  },
};
