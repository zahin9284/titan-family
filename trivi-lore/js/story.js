// Chapter 1 logic: interactions, puzzle, terminal, Scene 5 event, ending, save/restore.
import * as THREE from "three";
import { C } from "./content.js";
import { UI } from "./ui.js";
import { SFX } from "./sfx.js";
import { Tape } from "./tape.js";
import { POS, SPAWN, LAYER_REC } from "./room.js";
import * as TX from "./textures.js";

const AU = window.TriviAudio;
const $ = (id) => document.getElementById(id);

const LABEL = {
  clock: "WALL CLOCK", symbol: "PAINTED MARK", door: "EXIT DOOR", reader: "KEYCARD READER", camcorder: "CAMERA", pa: "SPEAKER",
  window: "OBSERVATION WINDOW", chair: "CHAIR", lamp: "DESK LAMP", drawer: "DRAWER", drawerItems: "DRAWER", crt: "TERMINAL",
  serviceDoor: "DOOR", galleryChair: "CHAIR", clipboard: "CLIPBOARD", monitor: "MONITOR", galleryWindow: "GLASS",
};
const RANGE = { window: 4.2, camcorder: 3.6, pa: 3.2, clock: 3.0, symbol: 3.2, galleryWindow: 3.5, serviceDoor: 3.5 };
const DOC_ORDER = ["notice", "maintenance", "checklist", "visitors", "blank", "polaroid", "key", "clipboard"];

export function createStory(G) {
  // G: { scene, camera, renderer, post, room, player, save, persist, tween, hint }
  const { room: R, player: P, camera, renderer, save } = G;
  const S = { cine: false, zoom: false, hintT: 0, nudges: 0, monitorTex: null, endScene: false };
  const ray = new THREE.Raycaster(), center = new THREE.Vector2(0, 0);
  let target = null, doorTries = 0;
  save.docs = save.docs || {}; save.items = save.items || {};

  // ---------- targeting ----------
  function pick(ndc) {
    ray.setFromCamera(ndc || center, camera); ray.far = 4.5;
    const hits = ray.intersectObjects(R.interact, true);
    for (const h of hits) {
      const id = h.object.userData.id; if (!id) continue;
      if (id === "serviceDoor" && !save.event) return null;     // part of the wall until Scene 5
      if (id === "drawerItems" && !save.drawer) return null;
      const max = RANGE[id] || 2.3;
      return { id, dist: h.distance, ok: h.distance <= max };
    }
    return null;
  }
  S.updatePrompt = () => {
    const el = $("prompt");
    if (!P.enabled || UI.open || S.cine || S.zoom || P.touch) { el.hidden = true; target = null; return; }
    target = pick();
    if (target && target.ok) {
      const lbl = target.id.startsWith("paper:") ? "PAPER" : LABEL[target.id] || "";
      el.innerHTML = `<b>E</b>EXAMINE ${lbl}`; el.hidden = false;
    } else el.hidden = true;
  };
  S.useTarget = () => { if (S.zoom) return endZoom(); if (target && target.ok && !UI.open && !S.cine) interact(target.id); };
  S.tap = (cx, cy) => {
    if (UI.open || S.cine) return; if (S.zoom) return endZoom();
    const t = pick(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1));
    if (t && t.ok) interact(t.id); else if (t) UI.caption(C.examine.farAway, 1600);
  };

  // ---------- interactions ----------
  function interact(id) {
    AU.click(1100, 0.025);
    if (id.startsWith("paper:")) return readDoc(id.slice(6));
    switch (id) {
      case "clock": return UI.caption(R.clockStopped ? C.examine.clockStopped : C.examine.clock);
      case "symbol": return UI.caption(C.examine.symbol);
      case "door": doorTries++; if (doorTries % 2 === 0) { SFX.knock(null, false); setTimeout(() => SFX.knock(null, false), 260); return UI.caption(C.examine.doorKnock); } SFX.clunk(0.3); return UI.caption(C.examine.door);
      case "reader": return UI.caption(C.examine.reader);
      case "camcorder": return UI.caption(C.examine.camcorder);
      case "pa": return UI.caption(C.examine.pa);
      case "chair": return UI.caption(C.examine.chair);
      case "lamp": return UI.caption(C.examine.lamp);
      case "window": return save.event ? UI.caption(C.examine.windowAfter) : startZoom();
      case "drawer": case "drawerItems": return drawerUse();
      case "crt": return crtUse();
      case "serviceDoor": return UI.caption(C.examine.serviceDoor);
      case "galleryChair": return UI.caption(C.examine.galleryChair);
      case "clipboard": return readDoc("clipboard");
      case "galleryWindow": return UI.caption(C.examine.galleryWindow);
      case "monitor": return ending();
    }
  }

  function readDoc(key) {
    const first = !save.docs[key];
    save.docs[key] = true; G.persist(); updateEvidenceCount();
    if (key === "notice" && first) S.hintT = 0;
    return UI.showDoc(key);
  }

  // ---------- the window: look into the reflection ----------
  function startZoom() {
    S.zoom = true; P.lookOnly = true; UI.caption(C.examine.window, 3000);
    const f0 = camera.fov; G.tween(0.6, (k) => { camera.fov = f0 + (22 - f0) * k; camera.updateProjectionMatrix(); });
    R.objects.mirror.getRenderTarget().setSize(2048, 660);
  }
  function endZoom() {
    if (!S.zoom) return; S.zoom = false; P.lookOnly = false;
    const f0 = camera.fov, f1 = G.baseFov(); G.tween(0.45, (k) => { camera.fov = f0 + (f1 - f0) * k; camera.updateProjectionMatrix(); });
    R.objects.mirror.getRenderTarget().setSize(1024, 330);
  }
  P.onMoveAttempt = endZoom;

  // ---------- drawer + time lock ----------
  function drawerUse() {
    if (!save.drawer) {
      UI.caption(C.examine.drawer, 1800);
      return UI.showLock((ok) => { if (ok) openDrawer(); });
    }
    if (!save.items.key || !save.items.polaroid) return takeItems();
    return UI.caption(C.examine.drawerOpen);
  }
  function openDrawer() {
    save.drawer = true; G.persist();
    SFX.slide(0.7); G.tween(0.8, (k) => R.drawerOpen(k), () => { renderer.shadowMap.needsUpdate = true; });
    R.stopClock(); SFX.clockStopped = true;
    makePolaroid(); // snapshot taken now, while the room is lit
    setTimeout(() => takeItems(), 1100);
  }
  async function takeItems() {
    if (!save.items.polaroid) {
      save.items.polaroid = true; save.docs.polaroid = true; G.persist(); R.objects.polaroid.visible = false; updateEvidenceCount();
      await UI.showDoc("polaroid", { image: S.polaroidURL || makePolaroid() });
    }
    if (!save.items.key) {
      save.items.key = true; save.docs.key = true; G.persist(); R.objects.key.visible = false; updateEvidenceCount();
      SFX.clunk(0.2); await UI.showDoc("key");
    }
  }

  // Polaroid: the corner camera's view, rendered with the figure (recording layer) present.
  function makePolaroid() {
    if (S.polaroidURL) return S.polaroidURL;
    const w = 400, h = 300, rt = new THREE.WebGLRenderTarget(w, h);
    const cam = R.recCam.clone(); cam.layers.enable(LAYER_REC);
    R.asRecorded(() => { renderer.setRenderTarget(rt); renderer.render(G.scene, cam); renderer.setRenderTarget(null); });
    const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose();
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), img = x.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
      const s = ((h - 1 - y) * w + i) * 4, d = (y * w + i) * 4;
      for (let k = 0; k < 3; k++) { let v = px[s + k] / 255; v = v * 1.6 / (1 + v * 1.6); v = Math.pow(v, 1 / 2.2); img.data[d + k] = Math.min(255, v * 255 + (Math.random() - 0.5) * 18); }
      img.data[d + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const g = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    S.polaroidURL = c.toDataURL("image/jpeg", 0.85);
    return S.polaroidURL;
  }

  // ---------- terminal ----------
  function crtUse() {
    if (!save.items.key) return UI.caption(C.examine.crtNoKey);
    const first = !save.keyIn;
    if (first) {
      save.keyIn = true; G.persist(); R.objects.insertedKey.visible = true; R.crtTex.mode = "ready";
      SFX.keyTurn(); setTimeout(() => SFX.crtBoot(), 250); UI.caption(C.examine.crtKey, 1500);
      return setTimeout(() => openTerminal(true), 1100);
    }
    openTerminal(false);
  }
  function camlogLine() {
    const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
    return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}  ${C.terminal.camlogLive}`;
  }
  function openTerminal(boot) {
    UI.showTerminal({ boot, camlog: camlogLine, onPlayTape: playTape });
  }
  function playTape() {
    UI.close(); S.cine = true; P.enabled = false; if (document.pointerLockElement) document.exitPointerLock();
    $("reticle").hidden = true; $("btn-evidence").hidden = true;
    Tape.start(R, G.post, {
      onStop: () => { S.cine = false; $("reticle").hidden = false; $("btn-evidence").hidden = false; openTerminal(false); },
      onEnd: () => { if (!save.event) runEvent(); else { S.cine = false; P.enabled = true; $("reticle").hidden = false; $("btn-evidence").hidden = false; } },
    });
  }

  // ---------- Scene 5: something is wrong ----------
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  async function runEvent() {
    S.cine = true; P.enabled = false; $("reticle").hidden = true;
    // back in the room, facing the terminal
    const toCRT = Math.atan2(-(POS.crt.x - P.pos.x), -(POS.crt.z - P.pos.z));
    P.yaw = toCRT; P.pitch = -0.25; P.apply();
    R.crtTex.mode = "lost";
    AU.glitch(0.4, 0.25);
    await wait(0.6);
    // lights sputter and die
    let k = 0; const fl = setInterval(() => { R.master = Math.random() < 0.5 ? 0.1 : 1; if (++k > 14) { clearInterval(fl); R.master = 0; } }, 80);
    await wait(1.3); SFX.powerDown(); AU.humLevel(0.0); R.lightsB = 0; R.master = 0; R.hemi.intensity = 0.05;
    await wait(1.4);
    AU.chime(null, 0.14); await wait(0.7); AU.say("attention", { vol: 1 });
    await wait(2.6);
    // turn toward the glass
    const toWin = Math.atan2(-(POS.window.x - P.pos.x), -(POS.window.z - P.pos.z));
    const y0 = P.yaw, p0 = P.pitch; let dy = toWin - y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    G.tween(1.4, (q) => { const e = q * q * (3 - 2 * q); P.yaw = y0 + dy * e; P.pitch = p0 + (0.02 - p0) * e; P.apply(); });
    await wait(1.6);
    for (let i = 0; i < 3; i++) { SFX.knock(POS.window, true); G.shake(0.012); await wait(0.8); }
    await wait(0.6);
    // emergency light, the service door opens
    G.tween(2.0, (q) => R.emergency(q));
    await wait(0.8);
    SFX.clunk(0.9); SFX.creak(new THREE.Vector3(-2.2, 1, -2), 2.4);
    G.tween(2.4, (q) => R.openServiceDoor(q * q * (3 - 2 * q)));
    R.serviceDoorCollider.off = true; save.event = true; G.persist();
    await wait(2.6);
    S.cine = false; P.enabled = true; $("reticle").hidden = false; $("btn-evidence").hidden = false;
    renderer.shadowMap.needsUpdate = true;
    if (!P.touch) G.hint("CLICK TO LOOK AROUND", 4000);
  }

  // ---------- the ending ----------
  async function ending() {
    if (S.endScene) return; S.endScene = true;
    S.cine = true; P.enabled = false; $("reticle").hidden = true; $("btn-evidence").hidden = true;
    // step in front of the monitor
    const from = P.pos.clone(), to = new THREE.Vector3(1.25, 0, -2.3), y0 = P.yaw, p0 = P.pitch, h0 = P.height;
    let dy = 0 - y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    G.tween(1.8, (q) => { const e = q * q * (3 - 2 * q); P.pos.lerpVectors(from, to, e); P.height = h0 + (1.22 - h0) * e; P.yaw = y0 + dy * e; P.pitch = p0 + (-0.45 - p0) * e; P.apply(); });
    const f0 = camera.fov; G.tween(2.4, (q) => { camera.fov = f0 + (34 - f0) * q; camera.updateProjectionMatrix(); });
    await wait(4.2);   // the live feed: the figure is still on the floor
    S.monitorTex = S.monitorTex || TX.monitorScreen();
    R.monitorMat.map = S.monitorTex; R.monitorMat.needsUpdate = true;
    const st = setInterval(() => S.monitorTex.draw("static"), 50); AU.glitch(0.9, 0.3);
    await wait(1.1); clearInterval(st);
    S.monitorTex.draw("text", C.ending.monitor); AU.chime(null, 0.1);
    await wait(3.2);
    $("black").style.transition = "opacity 1.6s ease"; $("black").style.opacity = 1;
    await wait(1.8);
    save.completed = save.completed || Date.now(); G.persist();
    G.showComplete();
  }

  // ---------- evidence ----------
  function entries() {
    return DOC_ORDER.filter((k) => save.docs[k]).map((k) => ({ key: k, title: C.docs[k].title, sub: k === "polaroid" ? "Found in the drawer" : k === "key" ? "Found in the drawer" : k === "clipboard" ? "Observation gallery" : "Room B floor" }));
  }
  function updateEvidenceCount() { $("ev-n").textContent = entries().length; }
  S.openEvidence = () => {
    if (S.cine) return;
    UI.showEvidence(entries(), (en) => UI.showDoc(en.key, en.key === "polaroid" ? { image: S.polaroidURL || makePolaroid() } : {}));
  };

  // ---------- restore from a save ----------
  S.restore = () => {
    if (save.drawer) { R.drawerOpen(1); R.stopClock(); SFX.clockStopped = true; }
    if (save.items.key) R.objects.key.visible = false;
    if (save.items.polaroid) R.objects.polaroid.visible = false;
    if (save.keyIn) { R.objects.insertedKey.visible = true; R.crtTex.mode = "ready"; }
    if (save.event) {
      R.master = 0; R.lightsB = 0; R.hemi.intensity = 0.05; R.emergency(1); R.openServiceDoor(1); R.serviceDoorCollider.off = true;
      R.crtTex.mode = "lost"; AU.humLevel(0); SFX.powerDown && (SFX._buzzDead = true);
    }
    updateEvidenceCount();
    renderer.shadowMap.needsUpdate = true;
  };

  // ---------- per-frame ----------
  S.update = (dt) => {
    // gentle nudge if stuck on the puzzle: the flicker steadies for a while
    if (save.docs.notice && !save.drawer && !S.cine) {
      S.hintT += dt;
      if (S.hintT > 180) { S.hintT = 60; R.flicker.steady = true; S.nudges++; setTimeout(() => (R.flicker.steady = false), 15000); }
    }
    // live feed on the gallery monitor once the gallery is open
    const inGallery = save.event && P.pos.z < -1.2;
    R.lights.monitor.intensity = save.event ? 0.5 : 0;
    if (inGallery && !S.monitorTex && (G.frame % 2 === 0)) {
      R.asRecorded(() => { renderer.setRenderTarget(R.feedRT); renderer.render(G.scene, R.feedCam); renderer.setRenderTarget(null); });
    }
  };
  S.isZoom = () => S.zoom;
  S.cineFlag = () => S.cine;
  S.endZoom = endZoom;
  return S;
}
