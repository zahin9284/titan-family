/* TRIVI LORE — synthesized sound design (Web Audio, no audio files). */
(function () {
  const A = {
    ctx: null, master: null, muted: false, ready: false,
    _hiss: null, _hum: null, radio: null,
  };

  A.init = function () {
    if (A.ready) { if (A.ctx.state === "suspended") A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = A.muted ? 0 : 0.9;
      const comp = A.ctx.createDynamicsCompressor();
      A.master.connect(comp); comp.connect(A.ctx.destination);
      // shared white noise buffer
      const len = A.ctx.sampleRate * 2;
      A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = A.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A.ready = true;
    } catch (e) { A.ready = false; }
  };

  A.setMuted = function (m) {
    A.muted = m;
    if (A.ready) A.master.gain.setTargetAtTime(m ? 0 : 0.9, A.ctx.currentTime, 0.05);
  };

  function noiseSrc() {
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
    s.loopStart = Math.random(); s.loopEnd = 2; return s;
  }

  /* Room tone: mains hum + fluorescent buzz. */
  A.startHum = function () {
    if (!A.ready || A._hum) return;
    const g = A.ctx.createGain(); g.gain.value = 0; g.connect(A.master);
    const o1 = A.ctx.createOscillator(); o1.frequency.value = 50; o1.type = "sine";
    const o2 = A.ctx.createOscillator(); o2.frequency.value = 100; o2.type = "sawtooth";
    const bp = A.ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 4;
    const g2 = A.ctx.createGain(); g2.gain.value = 0.18;
    o1.connect(g); o2.connect(bp); bp.connect(g2); g2.connect(g);
    const n = noiseSrc(); const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 400;
    const gn = A.ctx.createGain(); gn.gain.value = 0.25; n.connect(lp); lp.connect(gn); gn.connect(g);
    o1.start(); o2.start(); n.start();
    g.gain.setTargetAtTime(0.035, A.ctx.currentTime, 1.2);
    A._hum = g;
  };
  A.humLevel = function (v) { if (A._hum) A._hum.gain.setTargetAtTime(v, A.ctx.currentTime, 0.4); };

  /* Tape hiss + motor wow while the tape plays. */
  A.tapeHiss = function (on) {
    if (!A.ready) return;
    if (!A._hiss) {
      const n = noiseSrc(); const hp = A.ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3000;
      const g = A.ctx.createGain(); g.gain.value = 0;
      const o = A.ctx.createOscillator(); o.type = "sine"; o.frequency.value = 58;
      const og = A.ctx.createGain(); og.gain.value = 0.12; o.connect(og); og.connect(g);
      n.connect(hp); hp.connect(g); g.connect(A.master); n.start(); o.start();
      A._hiss = g;
    }
    A._hiss.gain.setTargetAtTime(on ? 0.05 : 0.0, A.ctx.currentTime, 0.08);
  };

  /* Short noise burst for glitches / tape cuts. */
  A.glitch = function (dur = 0.25, vol = 0.22) {
    if (!A.ready) return;
    const t = A.ctx.currentTime, n = noiseSrc();
    const f = A.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 2500; f.Q.value = 0.8;
    const g = A.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f); f.connect(g); g.connect(A.master); n.start(t); n.stop(t + dur + 0.05);
    const o = A.ctx.createOscillator(); o.type = "square"; o.frequency.setValueAtTime(60 + Math.random() * 120, t);
    const og = A.ctx.createGain(); og.gain.setValueAtTime(vol * 0.25, t); og.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.7);
    o.connect(og); og.connect(A.master); o.start(t); o.stop(t + dur);
  };

  /* UI blip. */
  A.click = function (freq = 1400, vol = 0.05) {
    if (!A.ready) return;
    const t = A.ctx.currentTime, o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.06);
  };
  A.key = function () { A.click(900 + Math.random() * 500, 0.025); };

  /* Facility PA chime (three descending tones). */
  A.chime = function (dest, vol = 0.16, when = 0) {
    if (!A.ready) return;
    const out = dest || A.master, t0 = A.ctx.currentTime + when;
    [784, 659, 523].forEach((fr, i) => {
      const t = t0 + i * 0.42, o = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(), g = A.ctx.createGain();
      o.type = "sine"; o.frequency.value = fr; o2.type = "triangle"; o2.frequency.value = fr * 2.005;
      const g2 = A.ctx.createGain(); g2.gain.value = 0.18;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
      o.start(t); o2.start(t); o.stop(t + 1.4); o2.stop(t + 1.4);
    });
  };

  /* Discovery sting. */
  A.sting = function () {
    if (!A.ready) return;
    const t = A.ctx.currentTime;
    [220, 233.1, 329.6].forEach((fr, i) => {
      const o = A.ctx.createOscillator(), g = A.ctx.createGain();
      o.type = i === 1 ? "sawtooth" : "sine"; o.frequency.value = fr;
      const lp = A.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1200;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      o.connect(lp); lp.connect(g); g.connect(A.master); o.start(t); o.stop(t + 2.5);
    });
    A.glitch(0.12, 0.15);
  };

  /* ---------------- PA voice ---------------- */
  A.voice = {};
  A.loadVoices = function (files) {
    if (!A.ready || A._voicesLoading) return;
    A._voicesLoading = true;
    Object.entries(files).forEach(([key, url]) => {
      fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
        .then((buf) => new Promise((res, rej) => A.ctx.decodeAudioData(buf, res, rej)))
        .then((decoded) => { A.voice[key] = decoded; })
        .catch(() => {});
    });
  };
  A.voiceDur = (key) => (A.voice[key] ? A.voice[key].duration : 0);

  function impulse(sec, decay) {
    const len = Math.floor(A.ctx.sampleRate * sec), b = A.ctx.createBuffer(2, len, A.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  function shaper(amount) {
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / n) * 2 - 1; curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); }
    const w = A.ctx.createWaveShaper(); w.curve = curve; w.oversample = "2x"; return w;
  }
  /* Facility loudspeaker: thin band-limited horn, slight overdrive, hallway slapback + room reverb.
     radio=true gives a narrower, dirtier broadcast version. */
  function paChain(dest, radio) {
    const c = A.ctx, input = c.createGain();
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = radio ? 500 : 380;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = radio ? 2600 : 3600;
    const pk = c.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = 1700; pk.Q.value = 1.1; pk.gain.value = radio ? 9 : 6;
    const ws = shaper(radio ? 18 : 6);
    const out = c.createGain(); out.gain.value = radio ? 0.38 : 0.3;
    input.connect(hp); hp.connect(pk); pk.connect(ws); ws.connect(lp); lp.connect(out);
    // slapback echo down the corridor
    const dl = c.createDelay(1); dl.delayTime.value = radio ? 0.09 : 0.14;
    const fb = c.createGain(); fb.gain.value = radio ? 0.18 : 0.3;
    const dlf = c.createBiquadFilter(); dlf.type = "lowpass"; dlf.frequency.value = 2200;
    lp.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(out);
    // room
    const cv = c.createConvolver(); cv.buffer = impulse(radio ? 0.8 : 1.9, radio ? 3 : 2.2);
    const wet = c.createGain(); wet.gain.value = radio ? 0.12 : 0.32;
    lp.connect(cv); cv.connect(wet); wet.connect(out);
    out.connect(dest);
    return input;
  }

  /* Play a PA line. Returns a handle for stopVoice. offset lets the tape resume mid-sentence. */
  A.say = function (key, o = {}) {
    if (!A.ready || !A.voice[key]) return null;
    if (o.radio) { if (!A.radio) return null; A._paRadio = A._paRadio || paChain(A.radio.decoyG, true); }
    else A._paRoom = A._paRoom || paChain(A.master, false);
    const off = Math.max(0, o.offset || 0);
    if (off >= A.voice[key].duration) return null;
    const src = A.ctx.createBufferSource(); src.buffer = A.voice[key];
    src.playbackRate.value = o.rate || 0.97;           // a touch slow and low
    const g = A.ctx.createGain(); g.gain.value = o.vol == null ? 1 : o.vol;
    src.connect(g); g.connect(o.radio ? A._paRadio : A._paRoom);
    src.start(A.ctx.currentTime + (o.delay || 0), off);
    const h = { src, g }; (A._voices = A._voices || []).push(h); src.onended = () => { A._voices = A._voices.filter((v) => v !== h); };
    return h;
  };
  A.stopVoice = function (h) {
    if (!h || !A.ready) return;
    try { h.g.gain.setTargetAtTime(0, A.ctx.currentTime, 0.03); h.src.stop(A.ctx.currentTime + 0.15); } catch (e) {}
  };

  A.stopVoices = function () { (A._voices || []).forEach((h) => A.stopVoice(h)); A._voices = []; };

  /* ---------------- Radio ---------------- */
  A.radioStart = function () {
    if (!A.ready || A.radio) return A.radio;
    const ctx = A.ctx, r = {};
    r.bus = ctx.createGain(); r.bus.gain.value = 0;
    r.analyser = ctx.createAnalyser(); r.analyser.fftSize = 2048;
    r.bus.connect(r.analyser); r.analyser.connect(A.master);
    // static
    const n = noiseSrc(); r.staticF = ctx.createBiquadFilter(); r.staticF.type = "bandpass"; r.staticF.frequency.value = 1700; r.staticF.Q.value = 0.4;
    r.staticG = ctx.createGain(); r.staticG.gain.value = 0.32; n.connect(r.staticF); r.staticF.connect(r.staticG); r.staticG.connect(r.bus); n.start();
    // crackle: amplitude-modulated noise
    const n2 = noiseSrc(); const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 5000;
    r.crackleG = ctx.createGain(); r.crackleG.gain.value = 0.0; n2.connect(hp); hp.connect(r.crackleG); r.crackleG.connect(r.bus); n2.start();
    // transmission carrier (warbles when encrypted, steadies when decoded)
    r.txG = ctx.createGain(); r.txG.gain.value = 0; r.txG.connect(r.bus);
    r.tx = ctx.createOscillator(); r.tx.type = "triangle"; r.tx.frequency.value = 440;
    r.txLfo = ctx.createOscillator(); r.txLfo.frequency.value = 7; r.txLfoG = ctx.createGain(); r.txLfoG.gain.value = 180;
    r.txLfo.connect(r.txLfoG); r.txLfoG.connect(r.tx.frequency);
    r.txAm = ctx.createGain(); r.txAm.gain.value = 0.5; r.tx.connect(r.txAm); r.txAm.connect(r.txG);
    r.drone = ctx.createOscillator(); r.drone.type = "sawtooth"; r.drone.frequency.value = 55;
    const dl = ctx.createBiquadFilter(); dl.type = "lowpass"; dl.frequency.value = 300; r.droneG = ctx.createGain(); r.droneG.gain.value = 0.25;
    r.drone.connect(dl); dl.connect(r.droneG); r.droneG.connect(r.txG);
    r.tx.start(); r.txLfo.start(); r.drone.start();
    // decoy (PA chimes loop)
    r.decoyG = ctx.createGain(); r.decoyG.gain.value = 0; r.decoyG.connect(r.bus);
    r.mode = "encrypted";
    r._beat = setInterval(() => radioTick(r), 150);
    A.radio = r;
    // decoy station: chime, then the PA line, on a loop
    const relay = () => { A.chime(r.decoyG, 0.5); A.say("attention", { radio: true, delay: 1.35, vol: 1.1 }); };
    r._chime = setInterval(relay, 5600); relay();
    return r;
  };

  let beatI = 0;
  function radioTick(r) {
    if (!A.ready) return;
    const t = A.ctx.currentTime; beatI++;
    // crackle bursts
    r.crackleG.gain.setValueAtTime(Math.random() < 0.25 ? 0.12 * Math.random() : 0, t);
    if (r.mode === "encrypted") {
      r.tx.frequency.setValueAtTime(300 + Math.random() * 900, t);
      r.txAm.gain.setValueAtTime(Math.random() < 0.5 ? 0.6 : 0.05, t);
    } else {
      // decoded: slow numbers-station style pulse pattern
      const pat = [1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0];
      r.txAm.gain.setTargetAtTime(pat[beatI % pat.length] ? 0.55 : 0.04, t, 0.01);
      r.tx.frequency.setValueAtTime([523, 523, 392, 440][Math.floor(beatI / 3) % 4], t);
    }
  }

  A.radioMix = function (o) {
    const r = A.radio; if (!r) return;
    const t = A.ctx.currentTime, k = 0.06;
    r.bus.gain.setTargetAtTime(o.on ? 1 : 0, t, 0.1);
    r.staticG.gain.setTargetAtTime(0.05 + 0.32 * (1 - Math.max(o.tx, o.decoy)), t, k);
    r.txG.gain.setTargetAtTime(0.22 * o.tx * o.tx, t, k);
    r.decoyG.gain.setTargetAtTime(0.5 * o.decoy * o.decoy, t, k);
    r.staticF.frequency.setTargetAtTime(1200 + o.pos * 1600, t, k);
  };
  A.radioMode = function (mode) {
    const r = A.radio; if (!r) return; r.mode = mode;
    r.txLfoG.gain.setTargetAtTime(mode === "encrypted" ? 180 : 4, A.ctx.currentTime, 0.2);
    r.tx.type = mode === "encrypted" ? "triangle" : "sine";
  };

  window.TriviAudio = A;
})();
