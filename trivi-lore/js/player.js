// First-person controls: pointer-lock mouse look + WASD on desktop; joystick + drag-look on touch.
import * as THREE from "three";
import { SFX } from "./sfx.js";

export function createPlayer(camera, canvas, colliders) {
  const P = {
    enabled: false, yaw: 0, pitch: 0, height: 1.6, radius: 0.22, speed: 1.35,
    pos: new THREE.Vector3(), keys: {}, touch: matchMedia("(pointer: coarse)").matches || "ontouchstart" in window,
    stick: { x: 0, y: 0 }, bob: 0, stepAcc: 0, onUnlock: null, onLock: null,
  };
  camera.rotation.order = "YXZ";

  // ---------- mouse ----------
  P.lock = () => { if (!P.touch && document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } };
  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && P.enabled && P.onUnlock) P.onUnlock();
    if (locked && P.onLock) P.onLock();
  });
  document.addEventListener("mousemove", (e) => {
    if (!P.enabled || document.pointerLockElement !== canvas) return;
    const k = 0.0022 * (camera.fov / 72);
    P.yaw -= e.movementX * k; P.pitch -= e.movementY * k; clampPitch();
  });
  const clampPitch = () => { P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch)); };

  // ---------- keys ----------
  const map = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", ShiftLeft: "run", ShiftRight: "run" };
  addEventListener("keydown", (e) => { if (map[e.code]) { P.keys[map[e.code]] = true; if (P.enabled) e.preventDefault(); } });
  addEventListener("keyup", (e) => { if (map[e.code]) P.keys[map[e.code]] = false; });
  addEventListener("blur", () => { P.keys = {}; });

  // ---------- touch ----------
  const stickEl = document.getElementById("stick"), nub = document.getElementById("nub");
  let stickId = null, lookId = null, lx = 0, ly = 0;
  stickEl.addEventListener("pointerdown", (e) => { stickId = e.pointerId; stickEl.setPointerCapture(e.pointerId); moveStick(e); });
  stickEl.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) moveStick(e); });
  const endStick = (e) => { if (e.pointerId !== stickId) return; stickId = null; P.stick.x = P.stick.y = 0; nub.style.transform = ""; };
  stickEl.addEventListener("pointerup", endStick); stickEl.addEventListener("pointercancel", endStick);
  function moveStick(e) {
    const r = stickEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    P.stick.x = dx; P.stick.y = dy; nub.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  }
  canvas.addEventListener("pointerdown", (e) => { if (!P.touch || e.pointerType === "mouse") return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookId || !P.enabled) return;
    const k = 0.005 * (camera.fov / 72); P.yaw -= (e.clientX - lx) * k; P.pitch -= (e.clientY - ly) * k; clampPitch(); lx = e.clientX; ly = e.clientY;
  });
  let downAt = null;
  canvas.addEventListener("pointerdown", (e) => { if (P.touch && e.pointerType !== "mouse") downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt) return; const d = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), dt = performance.now() - downAt.t; downAt = null;
    if (d < 10 && dt < 350 && P.onTap) P.onTap(e.clientX, e.clientY);
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  canvas.addEventListener("pointerup", endLook); canvas.addEventListener("pointercancel", endLook);

  // ---------- movement + collision ----------
  function collide(p) {
    const r = P.radius;
    for (const c of colliders) {
      if (c.off) continue;
      const nx = Math.max(c.x0, Math.min(c.x1, p.x)), nz = Math.max(c.z0, Math.min(c.z1, p.z));
      const dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { p.x = nx + (dx / d) * r; p.z = nz + (dz / d) * r; }
        else { // centre inside the box: push out along the shortest axis
          const opts = [[c.x0 - r - p.x, 0], [c.x1 + r - p.x, 0], [0, c.z0 - r - p.z], [0, c.z1 + r - p.z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          p.x += opts[0][0]; p.z += opts[0][1];
        }
      }
    }
  }
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3();

  P.place = (x, z, yaw = 0, pitch = 0) => { P.pos.set(x, 0, z); P.yaw = yaw; P.pitch = pitch; };
  P.apply = () => { camera.position.set(P.pos.x, P.height, P.pos.z); camera.rotation.set(P.pitch, P.yaw, 0); };
  P.lookOnly = false; P.onMoveAttempt = null;
  P.update = (dt) => {
    if (!P.enabled) return;
    let ix = (P.keys.r ? 1 : 0) - (P.keys.l ? 1 : 0) + P.stick.x;
    let iz = (P.keys.f ? 1 : 0) - (P.keys.b ? 1 : 0) - P.stick.y;
    const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
    if (P.lookOnly) { if (m > 0.2 && P.onMoveAttempt) P.onMoveAttempt(); ix = iz = 0; }
    fwd.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); right.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    const sp = P.speed * (P.keys.run ? 1.55 : 1);
    mv.copy(fwd).multiplyScalar(iz).addScaledVector(right, ix).multiplyScalar(sp * dt);
    const before = P.pos.clone();
    const n = Math.max(1, Math.ceil(mv.length() / 0.04)); mv.divideScalar(n);
    for (let i = 0; i < n; i++) { P.pos.add(mv); collide(P.pos); }
    const moved = before.distanceTo(P.pos);
    if (moved > 0.0005) {
      P.bob += moved * 9.5; P.stepAcc += moved;
      if (P.stepAcc > 0.7) { P.stepAcc = 0; SFX.footstep(P.keys.run ? 1.2 : 0.9); }
    } else P.bob *= 0.9;
    camera.position.set(P.pos.x, P.height + Math.sin(P.bob) * 0.022, P.pos.z);
    camera.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.004);
  };
  return P;
}
