// The cockroach gang — rebuilt to match roach_gang.jpg ("Roach Crew"):
// upright glossy-brown gangster roaches with glowing eyes, toothy grins and
// long curling antennae. Boss wears a black jacket + gold chain; crew variants
// sport green goggles, a purple hood, a bandana + spiked bat, or bruiser armor.
import * as THREE from 'three';

const VARIANTS = [
  { variant: 'boss', eye: 0xff5a26 },
  { variant: 'goggles', eye: 0x9dff57 },
  { variant: 'hood', eye: 0xffd24d },
  { variant: 'bandana', eye: 0xff7a2a },
  { variant: 'bruiser', eye: 0xff4530 },
];

export class Cockroach {
  constructor(scene, position, opts = {}) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.copy(position);
    scene.add(this.root);

    this.facing = Math.random() * Math.PI * 2;
    this.health = opts.health ?? 70;
    this.maxHealth = this.health;
    this.speed = opts.speed ?? 3.6;
    this.aggroRange = opts.aggroRange ?? 16;
    this.attackRange = opts.attackRange ?? 1.7;
    this.attackCd = 0;
    this.state = 'idle';
    this.t = Math.random() * 10;
    this.dead = false;
    this.removeMe = false;
    this.facingTarget = this.facing;
    this._pendingScale = opts.scale ?? 1;
    this.variant = opts.variant ?? 'plain';
    this.eyeColor = opts.eyeColor ?? 0xff5a26;
    this._moveAmp = 0;
    this._armLBase = -0.25;
    this._armRBase = this.variant === 'boss' ? -1.15 : -0.45; // boss points at you!
    this._leanBase = this.variant === 'hood' ? 0.22 : 0.05;   // hoodie roach crouches

    this.build();
    this.makeBar();
  }

  build() {
    const s = this._pendingScale;
    const std = (color, roughness, metalness = 0.2, envI = 0.4) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      m.envMapIntensity = envI;
      return m;
    };
    const shell = std(0x6e3f1c, 0.35, 0.45, 0.7);       // glossy wet brown
    const shellDark = std(0x3d2412, 0.28, 0.5, 0.9);    // dark carapace
    const shellHi = std(0x7d4a22, 0.38, 0.4, 0.6);
    const bellyTan = std(0xb57e46, 0.55, 0.15, 0.4);    // tan belly/throat
    const tanDark = std(0x8a5a30, 0.6, 0.15, 0.35);
    const jacketMat = std(0x211d1b, 0.5, 0.3, 0.5);
    const goldMat = std(0xd8ab3e, 0.3, 0.95, 1.1);
    const steelMat = std(0x5a5f63, 0.45, 0.85, 0.9);
    const purpleMat = std(0x4a3450, 0.8, 0.05, 0.3);
    const bandanaMat = std(0x26263a, 0.8, 0.05, 0.3);
    const teethMat = std(0xe8e2d2, 0.5, 0, 0.3);
    const weaponMat = std(0x5f4a38, 0.55, 0.7, 0.6);
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x1a0d06, emissive: this.eyeColor, emissiveIntensity: 1.9, roughness: 0.4
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x0d2b12, emissive: 0x7dff5a, emissiveIntensity: 1.6, roughness: 0.3
    });
    const antMat = std(0x7a4a26, 0.5, 0.3, 0.5);

    const body = new THREE.Group();
    body.rotation.order = 'YXZ';
    body.position.y = 0.92 * s; // hip height, above the digitigrade legs
    this._baseY = body.position.y;
    this._scaleVal = s;
    this.root.add(body);
    this.body = body;

    const add = (parent, mesh, x = 0, y = 0, z = 0) => {
      mesh.position.set(x, y, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const ball = (r, mat, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat);
      m.scale.set(sx, sy, sz);
      return m;
    };

    // ---- torso: tan belly in front, dark glossy carapace behind ----
    add(body, ball(0.44, shellDark, 1.05, 0.82, 0.95), 0, 0.02, -0.02);          // pelvis
    add(body, ball(0.5, bellyTan, 0.95, 1.12, 0.88), 0, 0.5, 0.13);               // belly
    add(body, ball(0.53, shellDark, 1.04, 1.18, 0.82), 0, 0.58, -0.17);           // back shell
    const chestMat = (this.variant === 'boss') ? jacketMat : shellHi;
    add(body, ball(0.52, chestMat, 1.06, 0.98, 0.94), 0, 0.82, -0.08);            // chest / jacket
    add(body, ball(0.21, shellHi), -0.5, 0.9, 0);                                 // shoulders
    add(body, ball(0.21, shellHi), 0.5, 0.9, 0);
    const neck = add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 12), tanDark), 0, 1.12, 0.04);

    // ---- head ----
    const head = new THREE.Group();
    head.position.set(0, 1.32, 0.08);
    body.add(head);
    this.head = head;
    add(head, ball(0.4, shellHi, 1.08, 0.9, 1.02), 0, 0, 0);                      // skull
    add(head, ball(0.3, tanDark, 1, 0.72, 0.85), 0, -0.12, 0.2);                  // muzzle
    // glowing eyes under angry brows
    for (const sd of [-1, 1]) {
      const e = add(head, ball(0.105, eyeMat), sd * 0.17, 0.1, 0.31);
      e.castShadow = false;
      const brow = add(head, new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.09), shellDark), sd * 0.18, 0.26, 0.3);
      brow.rotation.z = sd * 0.55;
    }
    // toothy grin + fangs
    const grin = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 18, Math.PI), shellDark);
    grin.position.set(0, -0.13, 0.34);
    grin.rotation.z = Math.PI;
    grin.rotation.x = -0.25;
    head.add(grin);
    for (const tx of [-0.11, 0, 0.11]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 6), teethMat);
      fang.position.set(tx, -0.27, 0.37);
      fang.rotation.x = Math.PI;
      head.add(fang);
    }
    // long curling antennae sweeping up and back
    this.antennae = [];
    for (const sd of [-1, 1]) {
      const ag = new THREE.Group();
      ag.position.set(sd * 0.15, 0.3, -0.02);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sd * 0.08, 0.4, -0.08),
        new THREE.Vector3(sd * 0.3, 0.72, -0.3),
        new THREE.Vector3(sd * 0.62, 0.88, -0.62),
        new THREE.Vector3(sd * 0.95, 0.8, -0.95),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.032, 6), antMat);
      tube.castShadow = true;
      ag.add(tube);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), antMat);
      tip.position.copy(curve.getPoint(1));
      ag.add(tip);
      head.add(ag);
      this.antennae.push(ag);
    }

    // ---- variant dressing ----
    if (this.variant === 'boss') {
      // spiked shoulder pads
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 8), steelMat);
        spike.position.set(sd * (0.5 + (i - 1) * 0.04), 1.06, (i - 1) * 0.16);
        spike.rotation.z = -sd * 0.5;
        spike.castShadow = true;
        body.add(spike);
      }
      // gold chain + pendant
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 24), goldMat);
      chain.position.set(0, 0.98, 0.36); chain.rotation.x = 1.15; chain.castShadow = true;
      body.add(chain);
      const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), goldMat);
      pendant.position.set(0, 0.8, 0.5); pendant.rotation.x = 1.3;
      body.add(pendant);
    } else if (this.variant === 'bruiser') {
      for (const sd of [-1, 1]) {
        const pad = add(body, ball(0.3, steelMat, 1, 0.55, 1), sd * 0.52, 1.0, 0);
        pad.rotation.z = -sd * 0.25;
      }
      add(body, ball(0.54, steelMat, 1.02, 0.8, 0.52), 0, 0.85, 0.16); // chest plate
    } else if (this.variant === 'goggles') {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 24), bandanaMat);
      strap.position.set(0, 0.1, 0.02); strap.rotation.x = 1.45;
      head.add(strap);
      for (const sd of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.032, 8, 18), steelMat);
        frame.position.set(sd * 0.17, 0.1, 0.34);
        head.add(frame);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 18), lensMat);
        lens.position.set(sd * 0.17, 0.1, 0.335);
        lens.rotation.x = Math.PI / 2;
        head.add(lens);
      }
    } else if (this.variant === 'hood') {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.78, 18, 1, true), purpleMat);
      hood.position.set(0, 0.16, -0.08); hood.rotation.x = -0.3; hood.castShadow = true;
      hood.material = purpleMat;
      head.add(hood);
      const capelet = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.45, 18, 1, true), purpleMat);
      capelet.position.set(0, 1.08, -0.02); capelet.rotation.x = -0.15;
      body.add(capelet);
    } else if (this.variant === 'bandana') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.1, 10, 24), bandanaMat);
      band.position.set(0, 0.2, -0.02); band.rotation.x = 1.3; band.rotation.z = 0.12;
      band.castShadow = true;
      head.add(band);
      for (const rz of [0.5, -0.5]) {
        const knot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), bandanaMat);
        knot.position.set(0.4, 0.08, -0.2);
        knot.rotation.set(2.4, 0, rz);
        head.add(knot);
      }
    }

    // ---- arms with claws ----
    const makeArm = (sd) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(sd * 0.52, 0.88, 0.02);
      shoulder.rotation.z = -sd * 0.18;
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 10), shell);
      upper.position.y = -0.24; upper.castShadow = true; shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.46;
      shoulder.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 4, 10), shellHi);
      fore.position.y = -0.2; fore.castShadow = true; elbow.add(fore);
      const hand = new THREE.Group();
      hand.position.set(0, -0.42, 0.03);
      elbow.add(hand);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), shell);
      palm.scale.set(1, 0.8, 1.15); palm.castShadow = true; hand.add(palm);
      for (const cx of [-0.09, 0, 0.09]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 6), shellDark);
        claw.position.set(cx, -0.08, 0.13);
        claw.rotation.x = 1.9;
        claw.rotation.y = -cx * 2.2;
        hand.add(claw);
      }
      body.add(shoulder);
      return { shoulder, elbow, hand };
    };
    const armL = makeArm(-1), armR = makeArm(1);
    this.armL = armL.shoulder; this.armR = armR.shoulder;
    this.arms = [this.armL, this.armR];
    // base poses
    this.armL.rotation.x = this._armLBase;
    this.armR.rotation.x = this._armRBase;
    armL.elbow.rotation.x = -0.3;
    armR.elbow.rotation.x = this.variant === 'boss' ? -0.15 : -0.45;

    // hand weapons for two crew members (like the sheet)
    if (this.variant === 'goggles') {
      const pipe = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 10), weaponMat);
      pipe.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 10), steelMat);
      cap.position.y = 0.45; pipe.add(cap);
      pipe.position.set(0, -0.15, 0.12);
      pipe.rotation.set(0.7, 0, 0.5);
      armR.hand.add(pipe);
    } else if (this.variant === 'bandana') {
      const bat = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.8, 12), std(0x4c3420, 0.6, 0.1));
      bat.add(shaft);
      for (let i = 0; i < 5; i++) {
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), steelMat);
        const a = (i / 5) * Math.PI * 2;
        stud.position.set(Math.cos(a) * 0.09, 0.32, Math.sin(a) * 0.09);
        stud.rotation.z = -Math.cos(a) * 1.2;
        stud.rotation.x = Math.sin(a) * 1.2;
        bat.add(stud);
      }
      bat.position.set(0, -0.15, 0.12);
      bat.rotation.set(0.7, 0, 0.4);
      armR.hand.add(bat);
    }

    // ---- digitigrade legs with talon feet ----
    const makeLeg = (sd) => {
      const hip = new THREE.Group();
      hip.position.set(sd * 0.27, -0.02, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 4, 10), shell);
      thigh.position.set(0, -0.2, 0.07); thigh.rotation.x = 0.38; thigh.castShadow = true;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.set(0, -0.4, 0.16);
      hip.add(knee);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 10), shellHi);
      shin.position.set(0, -0.18, -0.05); shin.rotation.x = -0.55; shin.castShadow = true;
      knee.add(shin);
      const foot = new THREE.Group();
      foot.position.set(0, -0.4, -0.1);
      knee.add(foot);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.36), shellDark);
      sole.position.set(0, -0.02, 0.08); sole.castShadow = true; foot.add(sole);
      for (const cx of [-0.09, 0, 0.09]) {
        const talon = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), shellDark);
        talon.position.set(cx, -0.03, 0.3);
        talon.rotation.x = 1.85;
        talon.rotation.y = -cx * 2.4;
        foot.add(talon);
      }
      body.add(hip);
      return { hip, knee };
    };
    const legL = makeLeg(-1), legR = makeLeg(1);
    this.legs = [legL.hip, legR.hip];
    this.knees = [legL.knee, legR.knee];

    body.scale.setScalar(s);

    // remember original emissive values so damage flash can restore them
    this._mats = [...new Set([
      shell, shellDark, shellHi, bellyTan, tanDark, jacketMat, eyeMat,
      goldMat, steelMat, purpleMat, bandanaMat, teethMat, weaponMat, antMat, lensMat,
    ])].map(m => ({ mat: m, hex: m.emissive.getHex(), intensity: m.emissiveIntensity }));
  }

  makeBar() {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.19),
      new THREE.MeshBasicMaterial({ color: 0x220a0a, transparent: true, opacity: 0.85, depthTest: false })
    );
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xff5a4d, depthTest: false })
    );
    fill.position.z = 0.001;
    g.add(bg); g.add(fill);
    g.position.y = 2.6 * (this._pendingScale ?? 1);
    g.renderOrder = 999;
    this.root.add(g);
    this.bar = g; this.barFill = fill;
  }

  updateBar(camera) {
    if (!this.bar) return;
    this.bar.visible = this.state !== 'dead' && this.health < this.maxHealth;
    this.bar.quaternion.copy(camera.quaternion);
    const f = Math.max(0, this.health / this.maxHealth);
    this.barFill.scale.x = f;
    this.barFill.position.x = -(1.36 * (1 - f)) / 2;
  }

  update(dt, ctx) {
    this.t += dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    const player = ctx.player;

    if (this.state === 'dead') {
      this.root.rotation.z += dt * 3;
      this.body.position.y = Math.max(0.08, this.body.position.y - dt * 0.6);
      this.deathT -= dt;
      if (this.deathT <= 0) this.removeMe = true;
      this.applyFlash(dt);
      this.updateBar(ctx.camera);
      return;
    }

    const toPlayer = player.position.clone().sub(this.root.position);
    toPlayer.y = 0;
    const dist = toPlayer.length();

    if (dist < this.aggroRange) {
      this.state = (dist < this.attackRange + 0.3) ? 'attack' : 'chase';
    } else {
      this.state = 'idle';
    }

    // movement
    let moving = false;
    if (this.state === 'chase') {
      const dir = toPlayer.normalize();
      this.root.position.addScaledVector(dir, this.speed * dt);
      this.facingTarget = Math.atan2(dir.x, dir.z);
      moving = true;
    }
    if (ctx.world) this.resolveCollision(ctx.world);

    // attack
    if (this.state === 'attack' && this.attackCd <= 0 && dist < this.attackRange + 0.4) {
      this.attackCd = 1.4;
      const hit = player.takeDamage(12, this.root.position);
      if (hit && ctx.onEnemyHit) ctx.onEnemyHit(this);
      this._lunge = 0.25;
    }
    if (this._lunge > 0) this._lunge -= dt;
    const lungeCurve = this._lunge > 0 ? Math.sin((0.25 - this._lunge) / 0.25 * Math.PI) : 0;

    // face direction
    this.facing = lerpAngle(this.facing, this.facingTarget, 0.15);
    this.body.rotation.y = this.facing;

    // ---- bipedal walk cycle ----
    this._moveAmp = THREE.MathUtils.lerp(this._moveAmp, moving ? 1 : 0, Math.min(1, dt * 8));
    const amp = this._moveAmp;
    const ph = this.t * 11;
    if (this.legs[0]) this.legs[0].rotation.x = Math.sin(ph) * 0.55 * amp + Math.sin(this.t * 1.7) * 0.03;
    if (this.legs[1]) this.legs[1].rotation.x = Math.sin(ph + Math.PI) * 0.55 * amp + Math.sin(this.t * 1.9 + 1) * 0.03;
    if (this.knees) {
      this.knees[0].rotation.x = Math.max(0, Math.sin(ph + 0.7)) * 0.55 * amp;
      this.knees[1].rotation.x = Math.max(0, Math.sin(ph + Math.PI + 0.7)) * 0.55 * amp;
    }
    if (this.armL) this.armL.rotation.x = this._armLBase + Math.sin(ph + Math.PI) * 0.45 * amp - lungeCurve * 1.1;
    if (this.armR) this.armR.rotation.x = this._armRBase + Math.sin(ph) * 0.45 * amp - lungeCurve * 1.1;
    // antennae sway in the damp air
    if (this.antennae) this.antennae.forEach((a, i) => {
      a.rotation.z = Math.sin(this.t * 3.1 + i * 1.7) * 0.09;
      a.rotation.x = Math.sin(this.t * 2.4 + i) * 0.06;
    });
    // body bob + lean (more when lunging)
    const bob = moving ? Math.abs(Math.sin(ph)) * 0.07 : Math.sin(this.t * 2) * 0.02;
    this.body.position.y = this._baseY + bob * this._scaleVal;
    this.body.rotation.x = this._leanBase + amp * 0.1 + lungeCurve * 0.3;
    this.body.rotation.z = Math.sin(this.t * 6) * 0.03;

    this.applyFlash(dt);
    this.updateBar(ctx.camera);
  }

  // keep roaches inside the room and out of crates/barrels (push-out + slide)
  resolveCollision(world) {
    const p = this.root.position;
    const r = 0.82 * (this._pendingScale ?? 1);
    p.x = Math.max(-17.1, Math.min(17.1, p.x));
    p.z = Math.max(-17.1, Math.min(17.1, p.z));
    for (const c of world.colliders) {
      if (p.x > c.min.x - r && p.x < c.max.x + r && p.z > c.min.z - r && p.z < c.max.z + r) {
        const dxL = p.x - (c.min.x - r), dxR = (c.max.x + r) - p.x;
        const dzL = p.z - (c.min.z - r), dzR = (c.max.z + r) - p.z;
        const m = Math.min(dxL, dxR, dzL, dzR);
        if (m === dxL) p.x = c.min.x - r;
        else if (m === dxR) p.x = c.max.x + r;
        else if (m === dzL) p.z = c.min.z - r;
        else p.z = c.max.z + r;
      }
    }
  }

  takeDamage(amount) {
    if (this.state === 'dead') return;
    this.health -= amount;
    this._flash = 0.12;
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'dead';
      this.deathT = 1.2;
    }
  }

  applyFlash(dt = 0.016) {
    if (this._flash > 0) {
      this._flash -= dt;
      const on = Math.floor(this._flash * 40) % 2 === 0;
      for (const rec of this._mats) {
        if (on) { rec.mat.emissive.setHex(0xffffff); rec.mat.emissiveIntensity = 0.7; }
        else { rec.mat.emissive.setHex(rec.hex); rec.mat.emissiveIntensity = rec.intensity; }
      }
      if (this._flash <= 0) {
        for (const rec of this._mats) {
          rec.mat.emissive.setHex(rec.hex); rec.mat.emissiveIntensity = rec.intensity;
        }
      }
    }
  }
}

export function spawnGang(scene, center, count = 5) {
  const gang = [];
  for (let i = 0; i < count; i++) {
    const v = VARIANTS[i % VARIANTS.length];
    const a = (i / count) * Math.PI * 2;
    const r = 3.0 + (i % 2) * 1.6;
    const p = new THREE.Vector3(
      center.x + Math.cos(a) * r,
      0,
      center.z + Math.sin(a) * r
    );
    const isBoss = v.variant === 'boss';
    gang.push(new Cockroach(scene, p, {
      variant: v.variant,
      eyeColor: v.eye,
      health: isBoss ? 120 : 65 + (i % 3) * 10,
      speed: isBoss ? 3.0 : 3.6 + (i % 2) * 0.6,
      aggroRange: isBoss ? 20 : 16,
      scale: isBoss ? 1.5 : 1.02 + (i % 3) * 0.1,
    }));
  }
  return gang;
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
