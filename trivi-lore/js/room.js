// Observation Room B + the observation gallery behind the glass. Units: metres.
// x: west(-2.5) → east(+2.5) · z: north(-2, observation window) → south(+2, exit door) · y: floor 0 → ceiling 2.7
// Gallery: z -3.2 → -2.06 behind the window, reached through a hidden service door (west end).
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "./vendor/addons/RectAreaLightUniformsLib.js";
import { Reflector } from "./vendor/addons/Reflector.js";
import * as TX from "./textures.js";

export const ROOM = { w: 5, d: 4, h: 2.7, x0: -2.5, x1: 2.5, z0: -2, z1: 2 };
export const GAL = { z0: -3.2, z1: -2.06, h: 2.4 };
export const SPAWN = { x: -0.54, z: 0.67 };
export const WIN = { x0: -1.78, x1: 1.98, y0: 0.9, y1: 2.1 };
export const SDOOR = { x0: -2.44, x1: -1.88, h: 1.95 };
export const LAYER_REC = 1; // things that only exist in recordings
export const POS = {
  clock: new THREE.Vector3(-2.47, 2.08, -0.5),
  symbol: new THREE.Vector3(-2.49, 1.2, 0.33),
  crt: new THREE.Vector3(1.86, 0.98, -0.32),
  tubeA: new THREE.Vector3(-0.83, 2.63, -0.7),
  tubeB: new THREE.Vector3(0.71, 2.63, -0.7),
  pa: new THREE.Vector3(-2.1, 2.68, 1.6),
  camcorder: new THREE.Vector3(2.3, 2.42, -1.82),
  window: new THREE.Vector3(0.1, 1.5, -2.0),
  monitor: new THREE.Vector3(1.25, 1.02, -2.98),
};

export function buildRoom(scene) {
  RectAreaLightUniformsLib.init();
  const R = { colliders: [], anim: [], objects: {}, lights: {}, interact: [], master: 1 };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const add = (mesh, name, cast = false, receive = true) => { mesh.castShadow = cast; mesh.receiveShadow = receive; if (name) { mesh.name = name; R.objects[name] = mesh; } scene.add(mesh); return mesh; };
  const box = (w, h, d, mat, x, y, z, name, cast) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return add(m, name, cast); };
  // register something the player can examine
  const tag = (id, ...meshes) => { meshes.forEach((m) => { m.userData.id = id; m.traverse && m.traverse((o) => (o.userData.id = id)); }); R.interact.push(...meshes); };
  const wall = (x0, x1, z0, z1, id) => { const c = { x0, x1, z0, z1, id }; R.colliders.push(c); return c; };

  // ---------- shell ----------
  const wallTex = TX.blockWall();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), std({ map: TX.linoleum(), roughness: 0.55, metalness: 0.02 }));
  floor.rotation.x = -Math.PI / 2; add(floor, "floor");
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), std({ map: TX.ceilingTiles(), roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM.h; add(ceil, "ceiling");

  // wall panel: a plane facing into the room covering [a,b] along the wall and [y0,y1]
  function panel(side, a, b, y0, y1, tint) {
    const len = b - a, hgt = y1 - y0, t = wallTex.clone(); t.needsUpdate = true;
    t.repeat.set(len / 2, hgt); t.offset.set(a / 2, y0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, hgt), std({ map: t, roughness: 0.92, color: tint || 0xffffff }));
    const mid = (a + b) / 2, my = (y0 + y1) / 2;
    if (side === "N") { m.position.set(mid, my, ROOM.z0); }
    if (side === "S") { m.position.set(-mid, my, ROOM.z1); m.rotation.y = Math.PI; }
    if (side === "W") { m.position.set(ROOM.x0, my, mid); m.rotation.y = Math.PI / 2; }
    if (side === "E") { m.position.set(ROOM.x1, my, -mid); m.rotation.y = -Math.PI / 2; }
    if (side === "G") { m.position.set(mid, my, GAL.z1); m.rotation.y = Math.PI; }           // gallery side of the window wall
    if (side === "GB") { m.position.set(mid, my, GAL.z0); }                                    // gallery back wall
    if (side === "GW") { m.position.set(ROOM.x0, my, -mid); m.rotation.y = Math.PI / 2; }     // a,b given as -z
    if (side === "GE") { m.position.set(ROOM.x1, my, -mid); m.rotation.y = -Math.PI / 2; }
    return add(m);
  }
  // North wall: service door (west), window (centre)
  panel("N", -2.5, SDOOR.x0, 0, 2.7); panel("N", SDOOR.x0, SDOOR.x1, SDOOR.h, 2.7); panel("N", SDOOR.x1, WIN.x0, 0, 2.7);
  panel("N", WIN.x0, WIN.x1, 0, WIN.y0); panel("N", WIN.x0, WIN.x1, WIN.y1, 2.7); panel("N", WIN.x1, 2.5, 0, 2.7);
  // South wall with exit door opening (world x -0.35..0.55; panel coords are mirrored)
  panel("S", -2.5, -0.55, 0, 2.7); panel("S", 0.35, 2.5, 0, 2.7); panel("S", -0.55, 0.35, 2.05, 2.7);
  panel("W", -2, 2, 0, 2.7); panel("E", -2, 2, 0, 2.7);
  // walls as colliders (room + gallery)
  wall(-3, ROOM.x0, -4, 3); wall(ROOM.x1, 3, -4, 3); wall(-3, 3, ROOM.z1, 3); wall(-3, 3, -4, GAL.z0);
  wall(-3, SDOOR.x0, GAL.z1 - 0.02, ROOM.z0); wall(SDOOR.x1, 3, GAL.z1 - 0.02, ROOM.z0);
  R.serviceDoorCollider = wall(SDOOR.x0, SDOOR.x1, GAL.z1 - 0.02, ROOM.z0, "sdoor");

  // skirting + conduit
  const skirt = std({ color: 0x2d2f2a, roughness: 0.7 });
  box(0.02, 0.1, 4, skirt, ROOM.x0 + 0.01, 0.05, 0); box(0.02, 0.1, 4, skirt, ROOM.x1 - 0.01, 0.05, 0);
  box(1.95, 0.1, 0.02, skirt, -1.52, 0.05, ROOM.z1 - 0.01); box(1.95, 0.1, 0.02, skirt, 1.52, 0.05, ROOM.z1 - 0.01);
  box(4.38, 0.1, 0.02, skirt, 0.31, 0.05, ROOM.z0 + 0.01);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 8), std({ color: 0x8a8d84, roughness: 0.5, metalness: 0.6 }));
  pipe.rotation.x = Math.PI / 2; pipe.position.set(-2.42, 2.6, 0); add(pipe, null, false, false);

  // ---------- observation window: a real mirror from the room side, clear glass from the gallery ----------
  const frame = std({ color: 0x3b3f39, roughness: 0.6, metalness: 0.4 });
  const wcx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0;
  box(ww + 0.12, 0.08, 0.16, frame, wcx, WIN.y0 - 0.02, ROOM.z0 - 0.03); box(ww + 0.12, 0.08, 0.16, frame, wcx, WIN.y1 + 0.02, ROOM.z0 - 0.03);
  box(0.08, WIN.y1 - WIN.y0 + 0.12, 0.16, frame, WIN.x0 - 0.02, 1.5, ROOM.z0 - 0.03); box(0.08, WIN.y1 - WIN.y0 + 0.12, 0.16, frame, WIN.x1 + 0.02, 1.5, ROOM.z0 - 0.03);
  box(ww, 0.04, 0.26, frame, wcx, WIN.y0 - 0.04, ROOM.z0 + 0.1); // sill
  const mirror = new Reflector(new THREE.PlaneGeometry(ww - 0.04, WIN.y1 - WIN.y0 - 0.04), {
    textureWidth: 1024, textureHeight: 330, color: 0x959c98, multisample: 2, clipBias: 0.003,
  });
  mirror.position.set(wcx, 1.5, ROOM.z0 - 0.03); scene.add(mirror); R.objects.mirror = mirror;
  // faint smudges on the glass (room side)
  const smudge = new THREE.Mesh(new THREE.PlaneGeometry(ww - 0.04, WIN.y1 - WIN.y0 - 0.04), new THREE.MeshBasicMaterial({ map: TX.smudges(), transparent: true, opacity: 0.18, depthWrite: false }));
  smudge.position.set(wcx, 1.5, ROOM.z0 - 0.025); scene.add(smudge);
  // invisible hit target for examining the window
  const winHit = new THREE.Mesh(new THREE.PlaneGeometry(ww, WIN.y1 - WIN.y0), new THREE.MeshBasicMaterial({ visible: false }));
  winHit.position.set(wcx, 1.5, ROOM.z0 - 0.02); scene.add(winHit); tag("window", winHit);

  // ---------- hidden service door (flush, painted like the wall) ----------
  const sdW = SDOOR.x1 - SDOOR.x0, sdTex = wallTex.clone(); sdTex.needsUpdate = true; sdTex.repeat.set(sdW / 2, SDOOR.h); sdTex.offset.set(SDOOR.x0 / 2, 0);
  const sdPivot = new THREE.Group(); sdPivot.position.set(SDOOR.x0, 0, ROOM.z0 - 0.03); scene.add(sdPivot);
  const sdMesh = new THREE.Mesh(new THREE.BoxGeometry(sdW - 0.01, SDOOR.h - 0.01, 0.05), [
    std({ color: 0x7c8576, roughness: 0.9 }), std({ color: 0x7c8576, roughness: 0.9 }), std({ color: 0x7c8576 }), std({ color: 0x7c8576 }),
    std({ map: sdTex, roughness: 0.92 }), std({ color: 0x5f665b, roughness: 0.9 }),
  ]);
  sdMesh.position.set(sdW / 2, SDOOR.h / 2, 0); sdPivot.add(sdMesh); tag("serviceDoor", sdMesh);
  // thin shadow seam around it (barely visible until it opens)
  const seamMat = new THREE.MeshBasicMaterial({ color: 0x1a1c18 });
  [[SDOOR.x0, SDOOR.h / 2, 0.006, SDOOR.h], [SDOOR.x1, SDOOR.h / 2, 0.006, SDOOR.h], [(SDOOR.x0 + SDOOR.x1) / 2, SDOOR.h, sdW, 0.006]].forEach(([x, y, w, h]) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), seamMat); s.position.set(x, y, ROOM.z0 + 0.002); scene.add(s);
  });
  R.openServiceDoor = (k) => { sdPivot.rotation.y = -1.45 * k; }; // swings into the gallery
  R.serviceDoorOpen = false;

  // ---------- the observation gallery (behind the glass) ----------
  const galTint = 0x8c8f88;
  const gf = new THREE.Mesh(new THREE.PlaneGeometry(5, GAL.z1 - GAL.z0), std({ map: TX.linoleum(), color: 0x8a8a86, roughness: 0.6 }));
  gf.rotation.x = -Math.PI / 2; gf.position.set(0, 0.001, (GAL.z0 + GAL.z1) / 2); add(gf);
  const gc = new THREE.Mesh(new THREE.PlaneGeometry(5, GAL.z1 - GAL.z0), std({ color: 0x2a2b28, roughness: 1 }));
  gc.rotation.x = Math.PI / 2; gc.position.set(0, GAL.h, (GAL.z0 + GAL.z1) / 2); add(gc);
  panel("GB", -2.5, 2.5, 0, GAL.h, galTint); panel("GW", 2.06, 3.2, 0, GAL.h, galTint); panel("GE", 2.06, 3.2, 0, GAL.h, galTint);
  // gallery side of the window wall (faces -z), with the same openings
  const G = (a, b, y0, y1) => panel("G", a, b, y0, y1, galTint);
  G(-2.5, SDOOR.x0, 0, GAL.h); G(SDOOR.x0, SDOOR.x1, SDOOR.h, GAL.h); G(SDOOR.x1, WIN.x0, 0, GAL.h);
  G(WIN.x0, WIN.x1, 0, WIN.y0); G(WIN.x0, WIN.x1, WIN.y1, GAL.h); G(WIN.x1, 2.5, 0, GAL.h);
  box(0.05, GAL.h, ROOM.z0 - GAL.z1 + 0.01, frame, SDOOR.x0 - 0.02, GAL.h / 2, (ROOM.z0 + GAL.z1) / 2); // jambs
  box(0.05, GAL.h, ROOM.z0 - GAL.z1 + 0.01, frame, SDOOR.x1 + 0.02, GAL.h / 2, (ROOM.z0 + GAL.z1) / 2);
  // chair facing the glass
  const gchair = makeChair(std({ color: 0x2f2d29, roughness: 0.85 }), std({ color: 0x3a3c37, roughness: 0.5, metalness: 0.5 }));
  gchair.position.set(0.15, 0, -2.55); gchair.rotation.y = Math.PI; scene.add(gchair); tag("galleryChair", gchair);
  wall(-0.12, 0.42, -2.82, -2.28);
  // desk with monitor + clipboard against the back wall
  const gdesk = std({ map: TX.steel("#6e6b61"), roughness: 0.55, metalness: 0.35 });
  box(1.2, 0.04, 0.5, gdesk, 1.25, 0.74, -2.94, null, true);
  box(0.03, 0.72, 0.03, gdesk, 0.7, 0.36, -2.75); box(0.03, 0.72, 0.03, gdesk, 1.8, 0.36, -2.75);
  wall(0.62, 1.88, GAL.z0, -2.66);
  const mon = box(0.4, 0.34, 0.36, std({ color: 0x55534b, roughness: 0.7 }), 1.25, 0.95, -3.0, "monitorBody", true);
  R.feedRT = new THREE.WebGLRenderTarget(320, 240, { type: THREE.HalfFloatType });
  R.monitorMat = new THREE.MeshBasicMaterial({ map: R.feedRT.texture, toneMapped: false });
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.24), R.monitorMat);
  monScreen.position.set(1.25, 0.97, -2.815); scene.add(monScreen); R.objects.monitorScreen = monScreen;
  tag("monitor", mon, monScreen);
  const clip = box(0.23, 0.012, 0.32, std({ color: 0x6b4a2a, roughness: 0.8 }), 0.85, 0.765, -2.9, "clipboard");
  const clipPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), std({ map: TX.paper(1), roughness: 0.9 }));
  clipPaper.rotation.x = -Math.PI / 2; clipPaper.position.set(0.85, 0.772, -2.89); scene.add(clipPaper);
  tag("clipboard", clip, clipPaper);
  const monLight = new THREE.PointLight(0x9fb4c8, 0, 2, 2); monLight.position.set(1.25, 1.0, -2.6); scene.add(monLight); R.lights.monitor = monLight;
  const gwin = new THREE.Mesh(new THREE.PlaneGeometry(ww, WIN.y1 - WIN.y0), new THREE.MeshBasicMaterial({ visible: false }));
  gwin.position.set(wcx, 1.5, GAL.z1 - 0.02); gwin.rotation.y = Math.PI; scene.add(gwin); tag("galleryWindow", gwin);
  // tinted glass seen from the gallery side
  const gglass = new THREE.Mesh(new THREE.PlaneGeometry(ww, WIN.y1 - WIN.y0), new THREE.MeshBasicMaterial({ color: 0x0b1013, transparent: true, opacity: 0.38, depthWrite: false }));
  gglass.position.set(wcx, 1.5, ROOM.z0 - 0.05); gglass.rotation.y = Math.PI; scene.add(gglass);

  // ---------- desk (east wall) ----------
  const deskMat = std({ map: TX.steel("#8d8a7d"), roughness: 0.55, metalness: 0.35 });
  const topMat = std({ color: 0x6e6a5e, roughness: 0.4, metalness: 0.1 });
  box(0.86, 0.04, 1.75, topMat, 1.99, 0.74, 0.12, "desk", true);
  box(0.8, 0.55, 0.02, deskMat, 1.99, 0.45, -0.74, null, true);
  box(0.03, 0.72, 0.03, deskMat, 1.59, 0.36, -0.7, null, true); box(0.03, 0.72, 0.03, deskMat, 2.38, 0.36, -0.7, null, true);
  const ped = box(0.6, 0.68, 0.56, deskMat, 1.93, 0.36, 0.58, "drawer", true);
  // the locked top drawer slides out along -x when opened
  const drawer = new THREE.Group(); drawer.position.set(1.62, 0.55, 0.58); scene.add(drawer);
  const dFront = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.5), std({ color: 0x77746a, roughness: 0.5, metalness: 0.4 })); drawer.add(dFront);
  const dMat = std({ color: 0x5c5a52, roughness: 0.8 });
  const dBox = new THREE.Group(); drawer.add(dBox);
  [[0.26, -0.09, 0, 0.5, 0.02, 0.46], [0.26, 0, 0.23, 0.5, 0.18, 0.01], [0.26, 0, -0.23, 0.5, 0.18, 0.01], [0.51, 0, 0, 0.01, 0.18, 0.46]].forEach(([x, y, z, w, h, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dMat); m.position.set(x, y, z); dBox.add(m);
  });
  const dInside = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.42), std({ color: 0x24231f })); dInside.rotation.x = -Math.PI / 2; dInside.position.set(0.26, -0.08, 0); drawer.add(dInside);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 24), std({ color: 0xb8a36a, roughness: 0.3, metalness: 0.8 }));
  dial.rotation.z = Math.PI / 2; dial.position.set(-0.015, 0.03, 0); drawer.add(dial);
  // items in the drawer (hidden by the closed drawer, removed when collected)
  const keyMesh = new THREE.Group();
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.02), std({ color: 0xb9b9b0, metalness: 0.9, roughness: 0.3 })); keyMesh.add(kb);
  const kt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.002, 0.03), std({ color: 0xd9cfae })); kt.position.set(-0.05, 0, 0.01); keyMesh.add(kt);
  keyMesh.position.set(0.2, -0.075, -0.1); drawer.add(keyMesh); R.objects.key = keyMesh;
  const pola = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), std({ color: 0xece9df, roughness: 0.7 }));
  pola.rotation.x = -Math.PI / 2; pola.rotation.z = 0.3; pola.position.set(0.32, -0.077, 0.08); drawer.add(pola); R.objects.polaroid = pola;
  R.drawer = drawer; R.drawerOpen = (k) => { drawer.position.x = 1.62 - 0.36 * k; };
  tag("drawer", ped, dFront, dial, dBox); tag("drawerItems", keyMesh, pola);
  R.colliders.push({ x0: 1.5, x1: 2.5, z0: -0.85, z1: 1.0 });

  // ---------- CRT computer ----------
  const beige = std({ color: 0x9c9583, roughness: 0.7 });
  const crtBody = box(0.44, 0.38, 0.42, beige, 2.08, 0.95, -0.32, "crt", true);
  box(0.3, 0.3, 0.3, beige, 2.22, 0.94, -0.32, null, true);
  const scr = TX.crtScreen(); R.crtTex = scr;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.27), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }));
  screen.position.set(1.855, 0.98, -0.32); screen.rotation.y = -Math.PI / 2; add(screen, "screen");
  const ks = box(0.08, 0.06, 0.04, std({ color: 0x2b2a26 }), 1.86, 0.81, -0.2, "keyswitch");
  const inKey = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), std({ color: 0xb9b9b0, metalness: 0.9, roughness: 0.3 }));
  inKey.position.set(1.83, 0.81, -0.2); inKey.visible = false; scene.add(inKey); R.objects.insertedKey = inKey;
  const kbd = box(0.2, 0.03, 0.46, std({ color: 0xa8a290, roughness: 0.8 }), 1.74, 0.775, -0.32, "keyboard");
  box(0.28, 0.06, 0.3, beige, 2.1, 0.79, -0.32);
  tag("crt", crtBody, screen, ks, kbd, inKey);
  const crtLight = new THREE.PointLight(0xff9a2a, 1.4, 3.2, 1.6); crtLight.position.set(1.6, 1.0, -0.32); scene.add(crtLight); R.lights.crt = crtLight;

  // desk lamp (off) + chair
  const lampMat = std({ color: 0x3a3c37, roughness: 0.5, metalness: 0.5 });
  const lb = box(0.14, 0.02, 0.14, lampMat, 2.25, 0.77, 0.85); const la = box(0.02, 0.35, 0.02, lampMat, 2.25, 0.94, 0.85);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 16, 1, true), lampMat); shade.position.set(2.2, 1.1, 0.8); shade.rotation.z = 0.6; add(shade, null, true);
  tag("lamp", lb, la, shade);
  const chair = makeChair(std({ color: 0x3e3a33, roughness: 0.85 }), lampMat);
  chair.position.set(1.28, 0, 0.18); chair.rotation.y = -1.9; scene.add(chair); R.objects.chair = chair; tag("chair", chair);
  R.colliders.push({ x0: 1.06, x1: 1.5, z0: -0.04, z1: 0.4 });

  // ---------- wall clock (west wall), second hand runs backwards ----------
  const clock = new THREE.Group(); clock.position.copy(POS.clock); clock.rotation.y = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32), std({ color: 0x1f1f1c, roughness: 0.4, metalness: 0.3 })); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.155, 32), std({ map: TX.clockFace(), roughness: 0.6 })); face.position.z = 0.026; clock.add(face);
  const hmat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const mkHand = (len, w, z, col) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.004), col || hmat); m.position.y = len / 2 - 0.015; g.add(m); g.position.z = z; clock.add(g); return g; };
  const hH = mkHand(0.08, 0.012, 0.03), hM = mkHand(0.12, 0.008, 0.033), hS = mkHand(0.13, 0.003, 0.036, new THREE.MeshStandardMaterial({ color: 0x8a1b12 }));
  scene.add(clock); R.objects.clock = clock; tag("clock", clock);
  const clockStart = 4 * 3600 + 31 * 60 + 8;
  R.clockStopped = false;
  const setHands = (s) => {
    const sec = ((s % 60) + 60) % 60, min = ((s / 60) % 60 + 60) % 60, hr = ((s / 3600) % 12 + 12) % 12;
    hS.rotation.z = -(Math.floor(sec) / 60) * Math.PI * 2; hM.rotation.z = -(min / 60) * Math.PI * 2; hH.rotation.z = -(hr / 12) * Math.PI * 2;
  };
  R.stopClock = () => { R.clockStopped = true; setHands(5 * 3600 + 58 * 60); };
  R.anim.push((t) => { if (!R.clockStopped) setHands(clockStart - t); });

  // ---------- painted symbol (west wall) ----------
  const sym = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.82), std({ map: TX.symbol(), transparent: true, roughness: 0.8, depthWrite: false }));
  sym.position.copy(POS.symbol); sym.rotation.y = Math.PI / 2; add(sym, "symbol");
  const symHit = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.82), new THREE.MeshBasicMaterial({ visible: false }));
  symHit.position.copy(POS.symbol).x += 0.005; symHit.rotation.y = Math.PI / 2; scene.add(symHit); tag("symbol", symHit);

  // ---------- exit door (south wall) ----------
  const doorMat = std({ map: TX.steel("#3c443d"), roughness: 0.6, metalness: 0.5 });
  const door = box(0.9, 2.05, 0.06, doorMat, 0.1, 1.025, ROOM.z1 + 0.03, "door", false);
  box(0.06, 2.1, 0.12, frame, -0.38, 1.05, ROOM.z1 - 0.01); box(0.06, 2.1, 0.12, frame, 0.58, 1.05, ROOM.z1 - 0.01); box(1.02, 0.06, 0.12, frame, 0.1, 2.08, ROOM.z1 - 0.01);
  box(0.22, 0.3, 0.01, std({ color: 0x050505, roughness: 0.1 }), 0.1, 1.6, ROOM.z1 - 0.005);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), std({ color: 0x9a9a90, metalness: 0.8, roughness: 0.3 })); handle.position.set(-0.22, 1.02, ROOM.z1 - 0.03); add(handle, null, true);
  const reader = box(0.08, 0.12, 0.03, std({ color: 0x222222 }), 0.78, 1.22, ROOM.z1 - 0.015, "reader");
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); led.position.set(0.78, 1.25, ROOM.z1 - 0.032); scene.add(led);
  const ledL = new THREE.PointLight(0xff2010, 0.25, 0.6); ledL.position.set(0.78, 1.25, ROOM.z1 - 0.1); scene.add(ledL);
  tag("door", door, handle); tag("reader", reader, led);
  R.colliders.push({ x0: -0.45, x1: 0.65, z0: 1.95, z1: 2.2 });

  // ---------- corner camcorder (NE), REC light + the camera that "sees" recordings ----------
  const cam = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), std({ color: 0x1b1b1a, roughness: 0.5 })); cam.add(body);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 16), std({ color: 0x0b0b0b, roughness: 0.2, metalness: 0.5 })); lens.rotation.x = Math.PI / 2; lens.position.z = 0.14; cam.add(lens);
  const rec = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff1a0a })); rec.position.set(0.03, 0.04, 0.1); cam.add(rec);
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), std({ color: 0x2a2a28 })); bracket.position.set(0, 0.13, -0.05); cam.add(bracket);
  cam.position.copy(POS.camcorder); cam.lookAt(SPAWN.x, 0.3, SPAWN.z); scene.add(cam); R.objects.camcorder = cam; tag("camcorder", cam);
  R.anim.push((t) => { rec.visible = Math.floor(t * 1.2) % 2 === 0; });
  const recCam = new THREE.PerspectiveCamera(64, 4 / 3, 0.05, 20);
  recCam.position.copy(POS.camcorder).add(new THREE.Vector3(-0.08, -0.05, 0.08));
  recCam.lookAt(SPAWN.x + 0.1, 0.25, SPAWN.z - 0.1);
  recCam.layers.enable(LAYER_REC); R.recCam = recCam;
  const feedCam = recCam.clone(); feedCam.fov = 40; feedCam.lookAt(SPAWN.x + 0.05, 0.05, SPAWN.z - 0.05); feedCam.updateProjectionMatrix();
  feedCam.layers.enable(LAYER_REC); R.feedCam = feedCam;

  // ---------- PA speaker ----------
  const pa = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), std({ map: TX.grille(), roughness: 0.7 }));
  pa.rotation.x = Math.PI / 2; pa.position.copy(POS.pa); add(pa, "pa"); tag("pa", pa);

  // ---------- scattered papers around the spawn ----------
  const paperIds = ["blank", "checklist", "maintenance", "notice", "visitors"];
  [[-0.5, -0.17, 0.3, 0], [-0.25, -0.46, -0.4, 1], [0.375, -0.29, 0.7, 2], [0.54, 0.125, -0.2, 3], [-0.15, 0.3, 1.2, 0]].forEach(([dx, dz, rot, k], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), std({ map: TX.paper(k), roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(SPAWN.x + dx, 0.002 + i * 0.0006, SPAWN.z + dz); add(m, "paper" + i);
    tag("paper:" + paperIds[i], m);
  });

  // ---------- the figure (exists only in recordings: layer LAYER_REC) ----------
  const fig = makeFigure(); fig.position.set(SPAWN.x + 0.05, 0, SPAWN.z - 0.05); fig.rotation.y = 2.2;
  fig.traverse((o) => { o.layers.set(LAYER_REC); }); scene.add(fig); R.objects.figure = fig;

  // ---------- fluorescent fixtures ----------
  function fixture(p, name) {
    const g = new THREE.Group(); g.position.copy(p);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.3), std({ color: 0xbfc2b8, roughness: 0.6, metalness: 0.3 })); g.add(housing);
    const diff = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.01, 0.24), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xe6f0dc, emissiveIntensity: 1.6 })); diff.position.y = -0.04; g.add(diff);
    scene.add(g);
    const rl = new THREE.RectAreaLight(0xdfeadb, 4.2, 1.16, 0.24); rl.position.set(p.x, p.y - 0.05, p.z); rl.lookAt(p.x, 0, p.z); scene.add(rl);
    const pl = new THREE.PointLight(0xd8e6d2, 2.2, 7, 1.7); pl.position.set(p.x, p.y - 0.25, p.z); scene.add(pl);
    pl.castShadow = true; pl.shadow.mapSize.set(512, 512); pl.shadow.bias = -0.004; pl.shadow.radius = 3;
    R.lights[name] = { rect: rl, point: pl, diff, base: { rect: 4.2, point: 2.2, em: 1.6 }, level: 1 };
    return R.lights[name];
  }
  const A = fixture(POS.tubeA, "tubeA"), B = fixture(POS.tubeB, "tubeB");
  let fl = { until: 0, mode: "on", next: 2 };
  R.flicker = { buzz: 0, steady: false };
  R.lightsB = 1; // tube B level (Scene 5 kills it)
  R.anim.push((t) => {
    let lvl = 1;
    if (!R.flicker.steady) {
      if (t > fl.next) {
        fl.mode = Math.random() < 0.25 ? "drop" : "stutter"; fl.until = t + (fl.mode === "drop" ? 0.5 + Math.random() * 1.2 : 0.25 + Math.random() * 0.6);
        fl.next = fl.until + 1.5 + Math.random() * 6;
      }
      if (t < fl.until) lvl = fl.mode === "drop" ? (Math.random() < 0.12 ? 0.8 : 0.05) : (Math.random() < 0.5 ? 0.15 : 1);
      lvl *= 0.96 + Math.sin(t * 120) * 0.02;
    }
    A.level = lvl; R.flicker.buzz = R.master > 0.05 ? 1 - lvl : 0;
    const kA = lvl * R.master, kB = R.lightsB * R.master;
    [[A, kA], [B, kB]].forEach(([L, k]) => { L.rect.intensity = L.base.rect * k; L.point.intensity = L.base.point * k; L.diff.material.emissiveIntensity = L.base.em * Math.max(0.02, k); });
  });

  // ---------- emergency lighting (Scene 5) ----------
  const emRoom = new THREE.PointLight(0xff2a14, 0, 8, 1.6); emRoom.position.set(-1.8, 2.3, -1.6); scene.add(emRoom);
  const emGal = new THREE.PointLight(0xff2a14, 0, 6, 1.4); emGal.position.set(-0.6, 2.1, -2.7); scene.add(emGal);
  const emBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x3a0a05 }));
  emBox.position.set(-1.8, 2.55, -1.95); scene.add(emBox);
  R.emergency = (k) => { emRoom.intensity = 1.6 * k; emGal.intensity = 2.2 * k; emBox.material.color.setRGB(0.25 + 0.75 * k, 0.04 + 0.1 * k, 0.02); };

  scene.add(new THREE.HemisphereLight(0x8fa08a, 0x1a1712, 0.18)); R.hemi = scene.children[scene.children.length - 1];
  scene.fog = new THREE.FogExp2(0x050605, 0.07);
  scene.background = new THREE.Color(0x000000);

  // Render something "as recorded": tubes on, no emergency light, then restore.
  R.asRecorded = (fn) => {
    const keep = [A.rect.intensity, A.point.intensity, B.rect.intensity, B.point.intensity, emRoom.intensity, emGal.intensity, R.hemi.intensity];
    A.rect.intensity = A.base.rect; A.point.intensity = A.base.point; B.rect.intensity = B.base.rect; B.point.intensity = B.base.point;
    emRoom.intensity = 0; emGal.intensity = 0; R.hemi.intensity = 0.18;
    fn();
    [A.rect.intensity, A.point.intensity, B.rect.intensity, B.point.intensity, emRoom.intensity, emGal.intensity, R.hemi.intensity] = keep;
  };
  R.update = (t, dt) => { R.anim.forEach((f) => f(t, dt)); scr.draw(t); };
  return R;
}

function makeChair(cm, metal) {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), cm); seat.position.y = 0.46; chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), cm); back.position.set(0, 0.72, 0.21); chair.add(back);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), metal); post.position.y = 0.23; chair.add(post);
  for (let i = 0; i < 5; i++) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.28), metal); leg.position.set(Math.sin(i * 1.2566) * 0.12, 0.03, Math.cos(i * 1.2566) * 0.12); leg.rotation.y = i * 1.2566; chair.add(leg); }
  chair.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return chair;
}

// A person lying on their side among the papers. Deliberately faceless and low-detail.
function makeFigure() {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: 0x55606b, roughness: 0.9 });
  const cloth2 = new THREE.MeshStandardMaterial({ color: 0x3d3a35, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x9a8070, roughness: 0.8 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1c1915, roughness: 1 });
  const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m);
  const torso = cap(0.15, 0.42, cloth); torso.rotation.z = Math.PI / 2; torso.position.set(0, 0.15, 0); torso.scale.set(1, 1, 0.75); g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), hair); head.position.set(-0.43, 0.12, 0.03); g.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skin); face.position.set(-0.46, 0.1, 0.07); g.add(face);
  const legA = cap(0.075, 0.62, cloth2); legA.rotation.z = Math.PI / 2 + 0.05; legA.position.set(0.58, 0.09, 0.07); g.add(legA);
  const legB = cap(0.075, 0.6, cloth2); legB.rotation.z = Math.PI / 2 - 0.1; legB.rotation.y = 0.35; legB.position.set(0.55, 0.16, -0.08); g.add(legB);
  const armA = cap(0.05, 0.42, cloth); armA.rotation.z = Math.PI / 2; armA.rotation.y = -0.6; armA.position.set(-0.2, 0.06, 0.2); g.add(armA);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skin); hand.position.set(-0.38, 0.05, 0.33); g.add(hand);
  const armB = cap(0.05, 0.38, cloth); armB.rotation.z = Math.PI / 2 + 0.3; armB.position.set(0.0, 0.26, -0.05); g.add(armB);
  return g;
}
