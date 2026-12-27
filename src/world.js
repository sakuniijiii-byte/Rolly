// The dark, dirty basement: geometry + lighting + dust. Self-contained procedural build.
import * as THREE from 'three';
import { concreteTexture, floorTexture, rustTexture, woodTexture, softCircleTexture } from './textures.js';

export const ROOM = { w: 36, d: 36, h: 9 };
export const HALF_W = ROOM.w / 2;
export const HALF_D = ROOM.d / 2;

export function buildWorld(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const wallTex = concreteTexture({ base: '#3a352c' });
  wallTex.repeat.set(4, 2);
  const floorTex = floorTexture();
  floorTex.repeat.set(6, 6);
  const rustTex = rustTexture();
  const woodTex = woodTexture();

  const colliders = []; // {min:Vector3, max:Vector3} AABB for player

  // ---------- Floor ----------
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95, metalness: 0.0, color: 0x9a9488 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // ---------- Ceiling ----------
  const ceilTex = concreteTexture({ base: '#2a2620' });
  ceilTex.repeat.set(4, 4);
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.w, ROOM.d),
    new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 1.0, color: 0x6a6358 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM.h;
  ceiling.receiveShadow = true;
  group.add(ceiling);

  // ---------- Walls ----------
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.02, color: 0x8f887a });
  function wall(w, h, x, y, z, ry) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), wallMat);
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; m.castShadow = true;
    group.add(m); return m;
  }
  // back (z = -HALF_D), front (z = +HALF_D), left, right
  wall(ROOM.w, ROOM.h, 0, ROOM.h / 2, -HALF_D, 0);
  wall(ROOM.w, ROOM.h, 0, ROOM.h / 2, HALF_D, 0);
  wall(ROOM.d, ROOM.h, -HALF_W, ROOM.h / 2, 0, Math.PI / 2);
  wall(ROOM.d, ROOM.h, HALF_W, ROOM.h / 2, 0, Math.PI / 2);

  // Exit doorway on the FRONT wall (z = +HALF_D): a darker recessed opening with a faint glow beyond
  const exitW = 5, exitH = 6;
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(exitW + 1.2, exitH + 1.2, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x111014, roughness: 1 })
  );
  doorFrame.position.set(0, exitH / 2 + 0.6, HALF_D - 0.2);
  group.add(doorFrame);
  const exitGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(exitW, exitH),
    new THREE.MeshBasicMaterial({ color: 0x39517a })
  );
  // in FRONT of the dark frame box so the doorway glow is actually visible
  exitGlow.position.set(0, exitH / 2 + 0.6, HALF_D - 0.68);
  group.add(exitGlow);
  const exitLight = new THREE.PointLight(0x6f86ff, 6, 18, 2);
  exitLight.position.set(0, exitH / 2 + 1, HALF_D - 1.5);
  group.add(exitLight);
  const exitPos = new THREE.Vector3(0, 0, HALF_D - 1.5);

  // ---------- Ceiling pipes ----------
  const pipeMat = new THREE.MeshStandardMaterial({ map: rustTex, color: 0x7a6a55, roughness: 0.7, metalness: 0.6 });
  for (let i = -1; i <= 1; i++) {
    const px = i * 9;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, ROOM.w, 16), pipeMat);
    pipe.rotation.z = Math.PI / 2; pipe.position.set(0, ROOM.h - 0.9, px); pipe.castShadow = true;
    group.add(pipe);
    // joints
    for (let j = -1; j <= 1; j += 2) {
      const jt = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), pipeMat);
      jt.position.set(j * 12, ROOM.h - 0.9, px); group.add(jt);
    }
  }
  // a couple of vertical pipes down the walls
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, ROOM.h, 12), pipeMat);
    vp.position.set(sx * (HALF_W - 1.2), ROOM.h / 2, sz * (HALF_D - 1.2)); vp.castShadow = true; group.add(vp);
  }

  // ---------- Hanging bulb (the only warm light) ----------
  const bulbGroup = new THREE.Group();
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x111111 })
  );
  wire.position.y = ROOM.h - 0.8; bulbGroup.add(wire);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd27a, emissiveIntensity: 2.2 })
  );
  bulb.position.y = ROOM.h - 1.7; bulbGroup.add(bulb);
  bulbGroup.position.set(-3, 0, -3);
  group.add(bulbGroup);

  const bulbLight = new THREE.PointLight(0xffcf8a, 14, 26, 2);
  bulbLight.position.copy(bulbGroup.position).add(new THREE.Vector3(0, ROOM.h - 1.7, 0));
  bulbLight.castShadow = true;
  bulbLight.shadow.mapSize.set(1024, 1024);
  bulbLight.shadow.bias = -0.0008;
  group.add(bulbLight);

  // faint fill so it isn't pitch black at edges
  const fill = new THREE.AmbientLight(0x223047, 0.18);
  scene.add(fill);
  const moon = new THREE.DirectionalLight(0x3a4a6a, 0.12);
  moon.position.set(8, 14, 6); scene.add(moon);

  // ---------- Crates & barrels ----------
  const crateMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9c8050, roughness: 0.85 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x4a4036, roughness: 0.8, metalness: 0.1 });
  function crate(x, z, s = 2.2, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
    m.position.set(x, s / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    colliders.push({ min: new THREE.Vector3(x - s/2, 0, z - s/2), max: new THREE.Vector3(x + s/2, s, z + s/2) });
    return m;
  }
  function barrel(x, z, r = 1.1, h = 2.4) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), barrelMat);
    m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; group.add(m);
    colliders.push({ min: new THREE.Vector3(x - r, 0, z - r), max: new THREE.Vector3(x + r, h, z + r) });
    return m;
  }

  // Scatter clutter around edges (kept well clear of the cheese nook in the NW corner)
  crate(-5, -HALF_D + 3, 2.2, 0.4);
  crate(-HALF_W + 3, -5, 2.0, -0.2);
  crate(HALF_W - 4, -HALF_D + 5, 2.2, 0.5);
  crate(HALF_W - 5, HALF_D - 5, 2.0, 0.1);
  crate(-HALF_W + 5, HALF_D - 4.5, 2.3, -0.4);
  crate(6, -HALF_D + 4, 2.0, 0.3);
  barrel(-HALF_W + 4.5, 2, 1.0, 2.2);
  barrel(HALF_W - 3.5, -2, 1.2, 2.6);
  barrel(4, HALF_D - 3.5, 1.0, 2.0);

  // ---------- Hidden nook where the cheese wheel is stashed ----------
  // Tucked in the back-left (NW) corner. Two crates form an L-shaped screen to the
  // south and east, but leave a diagonal gap at the corner so the player can
  // squeeze through, discover the wheel, and be ambushed there by the gang.
  // IMPORTANT: no collider may overlap cheesePos itself.
  const hideout = new THREE.Vector3(-HALF_W + 3.2, 0, -HALF_D + 3.2); // (-14.8, 0, -14.8)
  const cheesePos = hideout.clone();
  crate(-16.2, -11.6, 2.2, 0.1); // south screen
  crate(-11.6, -16.2, 2.2, -0.1); // east screen
  // one decorative stack outside the pocket, NE of the entrance gap
  crate(-8.5, -11, 2.0, 0.35);
  const nookGlow = new THREE.PointLight(0xffcf4d, 0.6, 9, 2);
  nookGlow.position.set(hideout.x + 0.5, 1.4, hideout.z + 0.5);
  group.add(nookGlow);

  // ---------- Cobwebs (corner planes) ----------
  const webMat = new THREE.MeshBasicMaterial({ color: 0xcdbfa6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  function web(cx, cz, ry) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), webMat);
    m.position.set(cx, ROOM.h - 3, cz); m.rotation.y = ry; m.rotation.x = -0.2; group.add(m);
  }
  web(-HALF_W + 0.4, -HALF_D + 0.4, Math.PI / 4);
  web(HALF_W - 0.4, -HALF_D + 0.4, -Math.PI / 4);
  web(-HALF_W + 0.4, HALF_D - 0.4, -Math.PI / 4);
  web(HALF_W - 0.4, HALF_D - 0.4, Math.PI / 4);

  // ---------- Dust motes ----------
  const dustCount = 600;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i*3] = rnd(-HALF_W+1, HALF_W-1);
    dustPos[i*3+1] = rnd(0.3, ROOM.h-0.5);
    dustPos[i*3+2] = rnd(-HALF_D+1, HALF_D-1);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.09, map: softCircleTexture('rgba(255,240,200,0.9)'),
    transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  group.add(dust);

  // flicker + dust drift state
  let flickerT = 0;
  function update(dt, t) {
    flickerT += dt;
    // occasional flicker
    let f = 1;
    if (Math.sin(flickerT * 13.0) > 0.985) f = 0.4 + Math.random() * 0.5;
    if (Math.random() < 0.004) f *= 0.3;
    bulbLight.intensity = 14 * f;
    bulb.material.emissiveIntensity = 2.2 * f;
    // dust slow drift
    const p = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      p[i*3+1] += Math.sin(t * 0.3 + i) * 0.002 + 0.0015;
      p[i*3] += Math.cos(t * 0.2 + i * 1.3) * 0.0015;
      if (p[i*3+1] > ROOM.h - 0.3) p[i*3+1] = 0.3;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }

  return {
    group, colliders, exitPos, hideout, cheesePos, nookGlow, bulbLight, bulb,
    update,
    setNookGlow(v) { nookGlow.intensity = v; }
  };
}

function rnd(a, b) { return a + Math.random() * (b - a); }
