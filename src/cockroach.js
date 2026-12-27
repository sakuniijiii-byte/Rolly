// The cockroach gang: procedural mesh + simple AI (idle -> chase -> attack -> dead).
import * as THREE from 'three';

const SHELL = 0x3a2a1c, SHELL_HI = 0x5a3f25, BELLY = 0x6b4a2c, EYE = 0xff5533;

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

    this.build();
    this.makeBar();
  }

  build() {
    const shell = new THREE.MeshStandardMaterial({ color: SHELL, roughness: 0.35, metalness: 0.5 });
    const shellHi = new THREE.MeshStandardMaterial({ color: SHELL_HI, roughness: 0.3, metalness: 0.6 });
    const belly = new THREE.MeshStandardMaterial({ color: BELLY, roughness: 0.7 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: EYE, emissive: EYE, emissiveIntensity: 1.4, roughness: 0.4 });

    const body = new THREE.Group();
    body.rotation.order = 'YXZ';
    body.position.y = 0.55; // carapace rides above the legs, not sunk in the floor
    this.root.add(body);
    this.body = body;
    // remember original emissive values so damage flash can restore them
    this._mats = [shell, shellHi, belly, eyeMat].map(m => ({
      mat: m, hex: m.emissive.getHex(), intensity: m.emissiveIntensity
    }));
    this._scale = 1;

    // abdomen (big ellipsoid)
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 16), shell);
    abdomen.scale.set(1, 0.8, 1.5); abdomen.position.z = -0.3; abdomen.castShadow = true; body.add(abdomen);
    // thorax
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), shellHi);
    thorax.scale.set(1, 0.85, 1.1); thorax.position.z = 0.55; thorax.castShadow = true; body.add(thorax);
    // head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), shellHi);
    head.position.z = 1.0; head.castShadow = true; body.add(head);
    // eyes
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), eyeMat);
      e.position.set(s * 0.18, 0.12, 0.28); head.add(e); // relative to head group
    }
    // antennae
    for (const s of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 1.0, 6), belly);
      a.position.set(s * 0.12, 0.25, 1.3); a.rotation.x = -0.9; a.rotation.z = s * 0.3; body.add(a);
    }
    // wing/carapace seam highlight
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12, 0, Math.PI*2, 0, Math.PI/2), shellHi);
    wing.scale.set(1, 0.5, 1.5); wing.position.set(0, 0.35, -0.3); wing.rotation.x = -0.2; body.add(wing);

    // legs: 3 per side
    this.legs = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group();
        g.position.set(s * 0.4, -0.1, 0.5 - i * 0.5);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 3, 6), belly);
        thigh.rotation.z = s * 1.0; thigh.position.x = s * 0.28; g.add(thigh);
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.4, 3, 6), belly);
        shin.position.set(s * 0.55, -0.35, 0); g.add(shin);
        body.add(g);
        this.legs.push(g);
      }
    }

    // scale comes from constructor opts (boss roach is bigger)
    this.body.scale.setScalar(this._pendingScale ?? 1);
  }

  makeBar() {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x220a0a, transparent: true, opacity: 0.85, depthTest: false })
    );
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xff5a4d, depthTest: false })
    );
    fill.position.z = 0.001;
    g.add(bg); g.add(fill);
    g.position.y = 1.7;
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
    this.barFill.position.x = -(1.16 * (1 - f)) / 2;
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
      // little lunge anim
      this._lunge = 0.25;
    }
    if (this._lunge > 0) this._lunge -= dt;

    // face direction
    this.facing = lerpAngle(this.facing, this.facingTarget, 0.15);
    this.body.rotation.y = this.facing;

    // leg scuttle
    const sp = moving ? 18 : 3;
    this.legs.forEach((leg, i) => {
      const ph = this.t * sp + i * 1.1;
      leg.rotation.x = Math.sin(ph) * (moving ? 0.5 : 0.12);
    });
    // antennae wiggle
    this.body.rotation.z = Math.sin(this.t * 6) * 0.04;

    // lunge squash
    const lunge = this._lunge > 0 ? Math.sin((0.25 - this._lunge) / 0.25 * Math.PI) * 0.25 : 0;
    this.body.position.z = lunge;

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
    // flash
    this._flash = 0.12;
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'dead';
      this.deathT = 1.2;
      this.body.rotation.z = 0; // will spin via root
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
    const a = (i / count) * Math.PI * 2;
    const r = 2.4 + (i % 2) * 1.4;
    const p = new THREE.Vector3(
      center.x + Math.cos(a) * r,
      0,
      center.z + Math.sin(a) * r
    );
    const isBoss = i === 0;
    gang.push(new Cockroach(scene, p, isBoss
      ? { health: 120, speed: 3.0, aggroRange: 20, scale: 1.45 }
      : { health: 65 + (i % 3) * 10, speed: 3.6 + (i % 2) * 0.6, scale: 0.95 + (i % 3) * 0.12 }));
  }
  return gang;
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
