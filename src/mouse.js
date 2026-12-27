// The player mouse: procedural mesh + 3rd-person controller + combat.
import * as THREE from 'three';
import { HALF_W, HALF_D, ROOM } from './world.js';

const FUR = 0x9aa0a8, FUR_DARK = 0x6f757d, BELLY = 0xe9e3d6, PINK = 0xf2a6b4;

export class Mouse {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.pos = new THREE.Vector3(-HALF_W + 6, 0, HALF_D - 6); // starts awake near entrance
    this.vel = new THREE.Vector3();
    this.facing = Math.PI; // looking toward back of room
    this.maxHealth = 100;
    this.health = 100;
    this.radius = 0.7;
    this.state = 'idle';
    this.rideSpeed = 6.2; // raised while mounted on the cheese wheel
    this.t = 0;
    this.attackT = 0;       // counts down during an attack
    this.attackCd = 0;
    this.rollT = 0;
    this.invuln = 0;
    this.hurtFlash = 0;

    this.build();
    this.root.position.copy(this.pos);
  }

  build() {
    const furMat = new THREE.MeshStandardMaterial({ color: FUR, roughness: 0.85, metalness: 0.0 });
    const furDarkMat = new THREE.MeshStandardMaterial({ color: FUR_DARK, roughness: 0.9 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: BELLY, roughness: 0.8 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x101015, roughness: 0.3 });
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    this.furMat = furMat; this.pinkMat = pinkMat;

    const body = new THREE.Group();
    body.rotation.order = 'YXZ'; // yaw first, then local pitch (leans/rolls forward correctly)
    this.root.add(body);
    this.body = body;

    // torso (slightly egg shaped)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), furMat);
    torso.scale.set(1, 0.95, 1.25);
    torso.position.y = 0.62; torso.castShadow = true;
    body.add(torso);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), bellyMat);
    belly.scale.set(0.9, 0.85, 1.15); belly.position.set(0, 0.52, 0.18); body.add(belly);

    // head group
    const head = new THREE.Group();
    head.position.set(0, 0.95, 0.5);
    body.add(head);
    this.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.4, 22, 18), furMat);
    skull.castShadow = true; head.add(skull);
    // snout
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), furMat);
    snout.scale.set(1, 0.8, 1.3); snout.position.set(0, -0.05, 0.32); head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), pinkMat);
    nose.position.set(0, -0.02, 0.56); head.add(nose);
    // eyes
    for (const s of [-1, 1]) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), eyeWhite);
      white.position.set(s * 0.17, 0.08, 0.26); head.add(white);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), eyeMat);
      iris.position.set(s * 0.17, 0.08, 0.345); head.add(iris);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(s * 0.17 + 0.02, 0.12, 0.41); head.add(shine);
    }
    // ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(s * 0.32, 0.34, -0.02);
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), furMat);
      outer.scale.set(1, 1.1, 0.4); outer.castShadow = true; ear.add(outer);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), pinkMat);
      inner.scale.set(1, 1.05, 0.3); inner.position.z = 0.06; ear.add(inner);
      ear.rotation.z = s * 0.15;
      head.add(ear);
    }
    // whiskers
    const wMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), wMat);
      w.rotation.z = Math.PI / 2; w.rotation.y = s * 0.3;
      w.position.set(s * 0.18, -0.02 + i * 0.05, 0.5);
      w.rotation.x = (i - 1) * 0.18;
      head.add(w);
    }

    // arms (with little fists) — animated
    this.armL = this.makeArm(furMat, pinkMat, -1, body, 0.45);
    this.armR = this.makeArm(furMat, pinkMat, 1, body, 0.45);

    // legs
    this.legL = this.makeLeg(furMat, -1, body, 0.5);
    this.legR = this.makeLeg(furMat, 1, body, 0.5);

    // tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, -0.7),
      new THREE.Vector3(0.1, 0.3, -1.1),
      new THREE.Vector3(-0.15, 0.55, -1.5),
      new THREE.Vector3(0.2, 0.9, -1.8),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.09, 8, false), furMat);
    tail.castShadow = true; body.add(tail);
    this.tail = tail;
  }

  makeArm(mat, pink, side, parent, y) {
    const g = new THREE.Group();
    g.position.set(side * 0.5, y, 0.05);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), mat);
    upper.position.y = -0.18; g.add(upper);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), pink);
    fist.position.y = -0.42; g.add(fist);
    g.rotation.x = side > 0 ? 0.5 : 0.5;
    parent.add(g);
    return g;
  }
  makeLeg(mat, side, parent, y) {
    const g = new THREE.Group();
    g.position.set(side * 0.28, y, -0.1);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 4, 8), mat);
    thigh.position.y = -0.18; g.add(thigh);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat);
    foot.scale.set(1, 0.5, 1.3); foot.position.set(0, -0.36, 0.08); g.add(foot);
    parent.add(g);
    return g;
  }

  get position() { return this.root.position; }

  update(dt, input, cameraYaw, world) {
    this.t += dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;

    // ----- desired movement from input in camera space -----
    // Camera sits behind the player opposite the yaw direction, so:
    //   screen-forward (W) = ( sin(yaw), 0, cos(yaw) )
    //   screen-right  (D)  = forward x up = (-cos(yaw), 0, sin(yaw))
    // moveVector: W gives z=-1, D gives x=+1.
    const mv = input.moveVector();
    const speed = (this.state === 'roll') ? 14 : this.rideSpeed;
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    let wx = -mv.z * sin - mv.x * cos;
    let wz = -mv.z * cos + mv.x * sin;
    const len = Math.hypot(wx, wz);
    if (len > 0.001) { wx /= len; wz /= len; }

    let moving = len > 0.05 && this.state !== 'attack' && this.state !== 'roll' && this.state !== 'hurt';

    // roll dash overrides
    if (this.state === 'roll') {
      this.rollT -= dt;
      wx = Math.sin(this.facing); wz = Math.cos(this.facing);
      if (this.rollT <= 0) this.state = 'idle';
    }

    const target = new THREE.Vector3(wx * speed, 0, wz * speed);
    this.vel.lerp(target, moving || this.state === 'roll' ? 0.25 : 0.2);
    if (!moving && this.state !== 'roll') this.vel.multiplyScalar(0.8);

    // integrate + collide (logical ground plane y=0 always; the riding lift
    // applied by main.js afterwards is purely visual and must not let the
    // player ghost through crates)
    const next = this.root.position.clone().addScaledVector(this.vel, dt);
    next.y = 0;
    this.resolveCollision(next, world);
    this.root.position.copy(next);
    this.root.position.y = 0;

    // face movement direction smoothly
    if ((moving || this.state === 'roll') && len > 0.05) {
      const want = Math.atan2(wx, wz);
      this.facing = lerpAngle(this.facing, want, 0.2);
    }
    this.body.rotation.y = this.facing; // facing toward +z when facing=0? we set rotation accordingly

    // ----- state transitions from input -----
    if (input.justPressed('Space') || input.justPressed('Mouse0')) this.tryAttack();
    if (input.justPressed('ShiftLeft') || input.justPressed('ShiftRight')) this.tryRoll();
    if (this.state === 'attack') {
      this.attackT -= dt;
      if (this.attackT <= 0) this.state = 'idle';
    }
    if (this.state === 'hurt') {
      this.hurtFlash -= dt;
      if (this.hurtFlash <= 0) this.state = 'idle';
    }

    this.animate(dt, moving);
    this.applyHurtFlash();
  }

  resolveCollision(next, world) {
    const r = this.radius;
    next.x = Math.max(-HALF_W + r + 0.4, Math.min(HALF_W - r - 0.4, next.x));
    next.z = Math.max(-HALF_D + r + 0.4, Math.min(HALF_D - r - 0.4, next.z));
    for (const c of world.colliders) {
      if (next.x > c.min.x - r && next.x < c.max.x + r &&
          next.z > c.min.z - r && next.z < c.max.z + r && next.y < c.max.y) {
        // push out along the smaller penetration axis
        const dxL = (next.x) - (c.min.x - r);
        const dxR = (c.max.x + r) - (next.x);
        const dzL = (next.z) - (c.min.z - r);
        const dzR = (c.max.z + r) - (next.z);
        const m = Math.min(dxL, dxR, dzL, dzR);
        if (m === dxL) next.x = c.min.x - r;
        else if (m === dxR) next.x = c.max.x + r;
        else if (m === dzL) next.z = c.min.z - r;
        else next.z = c.max.z + r;
      }
    }
  }

  tryAttack() {
    if (this.attackCd > 0 || this.state === 'roll') return;
    this.state = 'attack'; this.attackT = 0.32; this.attackCd = 0.5;
    this._hitActive = true; this._hitDone = false;
  }
  // returns true during the active hit window (call once per frame)
  attackHitbox() {
    if (this.state === 'attack' && !this._hitDone && this.attackT < 0.22) {
      this._hitDone = true;
      const dir = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
      const center = this.root.position.clone().addScaledVector(dir, 1.1);
      center.y = 0.6;
      return { center, radius: 1.3, dir, damage: 34 };
    }
    return null;
  }

  tryRoll() {
    if (this.state === 'roll' || this.state === 'hurt') return;
    this.state = 'roll'; this.rollT = 0.45; this.invuln = Math.max(this.invuln, 0.4);
  }

  takeDamage(amount, fromPos) {
    if (this.invuln > 0 || this.state === 'roll') return false;
    this.health = Math.max(0, this.health - amount);
    this.invuln = 0.6; this.state = 'hurt'; this.hurtFlash = 0.3;
    if (fromPos) {
      const dir = this.root.position.clone().sub(fromPos).setY(0).normalize();
      this.vel.addScaledVector(dir, 4);
    }
    return true;
  }

  animate(dt, moving) {
    const t = this.t;
    const sp = (moving ? 9 : 2.5);
    const swing = Math.sin(t * sp) * (moving ? 0.6 : 0.06);
    if (this.armL) this.armL.rotation.x = 0.5 + swing;
    if (this.armR) this.armR.rotation.x = 0.5 - swing;

    if (this.state === 'attack') {
      const k = 1 - (this.attackT / 0.32);
      this.armR.rotation.x = 0.5 - Math.sin(k * Math.PI) * 1.7;
      this.body.rotation.x = -Math.sin(k * Math.PI) * 0.12;
    } else {
      this.body.rotation.x = 0;
    }
    if (this.legL) this.legL.rotation.x = swing;
    if (this.legR) this.legR.rotation.x = -swing;

    // breathing / idle bob
    const bob = moving ? Math.abs(Math.sin(t * sp)) * 0.05 : Math.sin(t * 2) * 0.02;
    this.body.position.y = bob;

    // tail wiggle
    if (this.tail) this.tail.rotation.z = Math.sin(t * 4) * 0.08;

    // roll spin
    if (this.state === 'roll') {
      this.body.rotation.x += dt * 22;
    } else {
      this.body.rotation.x *= 0.85;
    }
  }

  applyHurtFlash() {
    const on = this.hurtFlash > 0 && Math.floor(this.hurtFlash * 20) % 2 === 0;
    this.furMat.emissive.setHex(on ? 0xff3322 : 0x000000);
    this.furMat.emissiveIntensity = on ? 0.6 : 0;
  }

  heal() { this.health = this.maxHealth; }
  healAmount(n) { this.health = Math.min(this.maxHealth, this.health + n); }
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
