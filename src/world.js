// The dark, dirty basement: geometry + lighting + dust. Self-contained procedural build.
import * as THREE from 'three';
import { concreteTexture, floorTexture, rustTexture, woodTexture, softCircleTexture, plasterTexture, stencilTexture, drainTexture, webTexture } from './textures.js';

export const ROOM = { w: 36, d: 36, h: 9 };
export const HALF_W = ROOM.w / 2;
export const HALF_D = ROOM.d / 2;

export function buildWorld(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const wallTex = plasterTexture(); // peeling plaster + exposed brick, like the hero photo
  wallTex.repeat.set(3, 1.6);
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
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, metalness: 0.0, color: 0xcac2b2 });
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
  const webMat = new THREE.MeshBasicMaterial({ map: webTexture(), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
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

  // ---------- Image-matched dressing (basement_hero.jpg) ----------
  const animatedProps = {};

  const decal = (tex, w, h, x, y, z, ry) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true;
    group.add(m); return m;
  };

  // concrete pillar with B-12 stencil (left side of the hero image)
  {
    const pm = new THREE.MeshStandardMaterial({ color: 0xa89f8d, roughness: 0.95 });
    // real photo-concrete texture cropped from the basement reference image;
    // falls back to the painted plaster texture if it ever fails to load
    try {
      new THREE.TextureLoader().load('/refs/concrete_wall.jpg', (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        pm.map = t; pm.color.set(0xffffff); pm.needsUpdate = true;
      });
    } catch (e) { pm.map = wallTex; pm.needsUpdate = true; }
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, ROOM.h, 2.2), pm);
    pillar.position.set(-11, ROOM.h / 2, 7); pillar.castShadow = true; pillar.receiveShadow = true;
    group.add(pillar);
    colliders.push({ min: new THREE.Vector3(-12.1, 0, 5.9), max: new THREE.Vector3(-9.9, ROOM.h, 8.1) });
    decal(stencilTexture('B-12', { color: '#ddd5c2', fontSize: 150 }), 1.9, 1.1, -9.86, 3.6, 7, Math.PI / 2);
  }

  // wall stencils
  decal(stencilTexture('LEVEL B', { sub: 'KEEP OUT', color: '#cfc4ae', subColor: '#a83a30', fontSize: 104 }),
    9, 3.4, 17.66, 3.8, -6, -Math.PI / 2);
  decal(stencilTexture('STORAGE', { color: '#bfb49c', fontSize: 82 }),
    4.6, 1.3, 0, 7.35, HALF_D - 0.34, Math.PI);
  decal(stencilTexture('ROACH CREW', { sub: 'WE OWN THE NIGHT', color: '#c96a34', subColor: '#b05828', fontSize: 92 }),
    8.5, 3.0, -5, 3.6, -HALF_D + 0.34, 0);

  // metal shelving with boxes & cans against the west wall
  {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a4238, roughness: 0.7, metalness: 0.6 });
    const boxMats = [0x8a6f4d, 0x77603f, 0x97805c, 0x6e5a44].map(c =>
      new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
    const canMat = new THREE.MeshStandardMaterial({ color: 0x7d7466, roughness: 0.45, metalness: 0.8 });
    const rustCan = new THREE.MeshStandardMaterial({ color: 0x6e4a33, roughness: 0.8, metalness: 0.4 });
    for (const sz of [-3.75, -0.25]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.6, 0.1), frameMat);
      side.position.set(-17.3, 2.3, sz); side.castShadow = true; side.receiveShadow = true; group.add(side);
    }
    for (const sy of [0.45, 1.65, 2.85, 4.05]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 3.6), frameMat);
      board.position.set(-17.3, sy, -2); board.castShadow = true; board.receiveShadow = true; group.add(board);
      // clutter on each shelf
      let z = -3.5;
      while (z < -0.6) {
        const kind = Math.random();
        if (kind < 0.55) {
          const s = rnd(0.5, 0.85);
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.65, s, s * 0.9), boxMats[(Math.random() * boxMats.length) | 0]);
          b.position.set(-17.3 + rnd(-0.06, 0.06), sy + 0.05 + s / 2, z + s / 2);
          b.rotation.y = rnd(-0.15, 0.15); b.castShadow = true; group.add(b);
          z += s + rnd(0.05, 0.4);
        } else if (kind < 0.85) {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 12), Math.random() < 0.5 ? canMat : rustCan);
          can.position.set(-17.3 + rnd(-0.15, 0.15), sy + 0.26, z + 0.2);
          can.castShadow = true; group.add(can);
          z += rnd(0.35, 0.7);
        } else {
          const bot = new THREE.Group();
          const bodyB = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 10),
            new THREE.MeshStandardMaterial({ color: 0x2e4a38, roughness: 0.25, metalness: 0.1 }));
          bodyB.position.y = 0.25; bot.add(bodyB);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.25, 10), bodyB.material);
          neck.position.y = 0.6; bot.add(neck);
          bot.position.set(-17.3 + rnd(-0.15, 0.15), sy + 0.05, z + 0.2);
          group.add(bot);
          z += rnd(0.4, 0.8);
        }
      }
    }
    colliders.push({ min: new THREE.Vector3(-17.8, 0, -3.9), max: new THREE.Vector3(-16.9, 4.6, -0.1) });
  }

  // electrical panel + cables on the front wall (left of the exit, like the photo)
  {
    const panelMat = new THREE.MeshStandardMaterial({ map: rustTex, color: 0x8a7a63, roughness: 0.65, metalness: 0.55 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.4), panelMat);
    panel.position.set(-7.5, 3.1, HALF_D - 0.55); panel.castShadow = true; panel.receiveShadow = true;
    group.add(panel);
    decal(stencilTexture('DANGER', { sub: 'HIGH VOLTAGE', color: '#c8a13b', subColor: '#b04a3a', fontSize: 120 }),
      1.25, 1.25, -7.5, 3.3, HALF_D - 0.76, Math.PI);
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.8 });
    for (const off of [-0.35, 0.1, 0.45]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.5 + off, 4.15, HALF_D - 0.55),
        new THREE.Vector3(-7.5 + off * 1.4, 6.2, HALF_D - 0.45),
        new THREE.Vector3(-7.5 + off * 2.2, 8.2, HALF_D - 0.6),
        new THREE.Vector3(-7.5 + off * 3.2, ROOM.h, HALF_D - 0.9),
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.045, 6), cableMat);
      group.add(cable);
    }
  }

  // vertical pipe + red valve wheel on the east wall
  {
    const vpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, ROOM.h, 14), pipeMat);
    vpipe.position.set(HALF_W - 0.7, ROOM.h / 2, 2); vpipe.castShadow = true; group.add(vpipe);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x8a3b26, roughness: 0.55, metalness: 0.55 });
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 10, 28), wheelMat);
    rim.rotation.y = Math.PI / 2; wheel.add(rim);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.04, 8), wheelMat);
      spoke.rotation.x = (i / 3) * Math.PI; wheel.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), wheelMat);
    hub.rotation.z = Math.PI / 2; wheel.add(hub);
    wheel.position.set(HALF_W - 1.35, 2.35, 2);
    group.add(wheel);
    animatedProps.valve = wheel;
  }

  // wet floor: reflective puddles + drain grate (hero image foreground)
  {
    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x14181f, roughness: 0.06, metalness: 0.85, transparent: true, opacity: 0.95
    });
    puddleMat.userData.envI = 1.6;
    const puddleGeo = new THREE.CircleGeometry(1, 40);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddles = [
      [3.5, 5, 2.8, 2.0], [-6, 9.5, 2.0, 1.4], [8.5, -6.5, 3.2, 2.2],
      [-2, -12, 1.9, 1.4], [11, 3, 1.7, 1.2], [-9, -3, 1.6, 1.1],
    ];
    for (const [x, z, rx, rz] of puddles) {
      const p = new THREE.Mesh(puddleGeo, puddleMat);
      p.position.set(x, 0.012, z); p.scale.set(rx, 1, rz);
      p.rotation.y = rnd(0, Math.PI);
      p.receiveShadow = true;
      group.add(p);
    }
    const drainGeo = new THREE.PlaneGeometry(6.5, 1.5);
    drainGeo.rotateX(-Math.PI / 2);
    const drainMat = new THREE.MeshStandardMaterial({ map: drainTexture(), roughness: 0.55, metalness: 0.7 });
    drainMat.userData.envI = 0.8;
    const drain = new THREE.Mesh(drainGeo, drainMat);
    drain.position.set(1.5, 0.014, 10.5); drain.rotation.y = 0.22;
    drain.receiveShadow = true;
    group.add(drain);
  }

  // scattered papers, rubble, trash bags, broken chair
  {
    const paperGeo = new THREE.PlaneGeometry(0.75, 0.95);
    paperGeo.rotateX(-Math.PI / 2);
    const paperMats = [0xcfc6b0, 0xa89a7d, 0x8f8a7c].map(c =>
      new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
    let placed = 0;
    while (placed < 24) {
      const x = rnd(-16, 16), z = rnd(-16, 16);
      if (Math.hypot(x - cheesePos.x, z - cheesePos.z) < 4) continue;
      if (Math.hypot(x + 12, z - 12) < 3) continue;
      const p = new THREE.Mesh(paperGeo, paperMats[(Math.random() * 3) | 0]);
      p.position.set(x, 0.016 + (placed % 5) * 0.0012, z);
      p.rotation.set(rnd(-0.1, 0.1), rnd(0, Math.PI * 2), rnd(-0.1, 0.1));
      p.receiveShadow = true;
      group.add(p);
      placed++;
    }
    const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x6a655c, roughness: 1 });
    const rubbleGeo = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 9; i++) {
      const r = new THREE.Mesh(rubbleGeo, rubbleMat);
      const s = rnd(0.12, 0.4);
      r.scale.setScalar(s);
      const edge = Math.random() < 0.5 ? -1 : 1;
      r.position.set(rnd(-16, 16), s * 0.55, edge > 0 ? rnd(12, 16.5) : rnd(-16.5, -12));
      r.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
      r.castShadow = true; r.receiveShadow = true;
      group.add(r);
    }
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: 0.32, metalness: 0.15 });
    bagMat.userData.envI = 0.9;
    for (const [x, z, s] of [[15.5, -11, 1.15], [-16.2, 13.5, 0.95], [6, -16.4, 1.05]]) {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bagMat);
      bag.scale.set(0.85 * s, 0.64 * s, 0.85 * s);
      bag.position.set(x, 0.6 * s, z);
      bag.castShadow = true; bag.receiveShadow = true;
      group.add(bag);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.3 * s, 8), bagMat);
      knot.position.set(x, 1.22 * s, z); knot.rotation.z = 0.4;
      group.add(knot);
    }
    // broken wooden chair, leaning by the south-east wall
    const chair = new THREE.Group();
    const chairMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8a6f4d, roughness: 0.9 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.09, 1), chairMat);
    seat.position.y = 0.9; seat.castShadow = true; chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1, 1.05, 0.07), chairMat);
    back.position.set(0, 1.62, -0.48); back.rotation.x = -0.18; back.castShadow = true; chair.add(back);
    for (const [lx, lz, lh] of [[-0.42, 0.42, 0.9], [0.42, 0.42, 0.9], [-0.42, -0.42, 0.9]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, lh, 8), chairMat);
      leg.position.set(lx, lh / 2, lz); chair.add(leg);
    }
    const brokenLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), chairMat);
    brokenLeg.position.set(0.42, 0.25, -0.42); brokenLeg.rotation.z = 0.2; chair.add(brokenLeg);
    chair.position.set(12.5, 0, 11); chair.rotation.set(0, -0.7, 0.09);
    group.add(chair);
    colliders.push({ min: new THREE.Vector3(11.7, 0, 10.2), max: new THREE.Vector3(13.3, 2.2, 11.8) });
  }

  // threshold steps up to the exit doorway + extra ceiling pipe runs
  {
    const stepMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x6e675c, roughness: 1 });
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 1.0), stepMat);
    s1.position.set(0, 0.17, HALF_D - 1.5); s1.receiveShadow = true; group.add(s1);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 0.7), stepMat);
    s2.position.set(0, 0.52, HALF_D - 0.95); s2.receiveShadow = true; group.add(s2);
    for (const sz of [-1, 1]) {
      const run = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, ROOM.w, 14), pipeMat);
      run.rotation.z = Math.PI / 2;
      run.position.set(0, ROOM.h - 0.5, sz * (HALF_D - 1.1));
      run.castShadow = true;
      group.add(run);
    }
  }

  // bulb halo sprite + soft volumetric cone (photo's hazy glow)
  {
    const haloMat = new THREE.SpriteMaterial({
      map: softCircleTexture('rgba(255,216,150,0.9)'),
      transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(4.4);
    halo.position.copy(bulbGroup.position).add(new THREE.Vector3(0, ROOM.h - 1.7, 0));
    group.add(halo);
    animatedProps.haloMat = haloMat;

    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffd9a0, transparent: true, opacity: 0.045,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4, ROOM.h - 1.7, 24, 1, true), coneMat);
    cone.position.copy(bulbGroup.position).add(new THREE.Vector3(0, (ROOM.h - 1.7) / 2, 0));
    group.add(cone);
    animatedProps.coneMat = coneMat;
  }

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
    if (animatedProps.haloMat) animatedProps.haloMat.opacity = 0.5 * f;
    if (animatedProps.coneMat) animatedProps.coneMat.opacity = 0.045 * f;
    if (animatedProps.valve) animatedProps.valve.rotation.x += dt * 0.3;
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
