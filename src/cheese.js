// The wheel of cheese: hidden prize + rideable vehicle once claimed.
import * as THREE from 'three';
import { cheeseTexture } from './textures.js';

export class Cheese {
  constructor(scene, position) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.copy(position);
    this.root.position.y = 1.5; // resting radius above floor
    this.root.rotation.y = -0.7; // face toward the SE entrance of the nook
    this.root.rotation.order = 'YXZ';
    scene.add(this.root);

    this.radius = 1.5;
    this.thickness = 0.85;
    this.claimed = false;
    this.mounted = false;
    this.glow = 0;
    this.glowTarget = 0;
    this.t = 0;
    this.spin = 0;

    this.build();
    this.setVisible(false);
  }

  build() {
    const tex = cheeseTexture();
    tex.repeat.set(2, 1);
    const sideMat = new THREE.MeshStandardMaterial({ map: tex, color: 0xfff0b0, roughness: 0.7, metalness: 0.0 });
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, color: 0xfff4c4, roughness: 0.6 });
    const rindMat = new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: 0.8 });

    // wheel: cylinder oriented so circular faces point along X (stands on edge like a wheel)
    const wheel = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(this.radius, this.radius, this.thickness, 40), sideMat);
    body.rotation.z = Math.PI / 2; // axis now along X
    body.castShadow = true; body.receiveShadow = true;
    wheel.add(body);
    // outer rind ring on both faces
    for (const sx of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(this.radius, 40), faceMat);
      face.position.x = sx * this.thickness / 2;
      face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      wheel.add(face);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(this.radius, 0.12, 12, 40), rindMat);
      ring.position.x = sx * this.thickness / 2;
      ring.rotation.y = Math.PI / 2;
      wheel.add(ring);
    }
    // cute wedge already "bitten" hint on top
    this.wheel = wheel;
    this.root.add(wheel);

    // soft glow halo (shown when found/claimed)
    this.halo = new THREE.PointLight(0xffcf4d, 0, 10, 2);
    this.halo.position.set(0, 0, 0);
    this.root.add(this.halo);

    // floating arrow hint (a small cone bobbing above)
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffcf4d })
    );
    arrow.position.y = this.radius + 1.2;
    arrow.rotation.x = Math.PI; // point down at the cheese
    this.root.add(arrow);
    this.arrow = arrow;
  }

  setVisible(v) {
    this.root.visible = v;
    this._visible = v;
  }

  setGlow(v) { this.glowTarget = v; }

  claim() {
    this.claimed = true;
    this.glowTarget = 2.2;
  }

  mount() {
    this.mounted = true;
    this.glowTarget = 1.2;
    this.arrow.visible = false;
  }

  update(dt, mountSpeed = 0) {
    this.t += dt;
    this.glow += (this.glowTarget - this.glow) * 0.08;
    this.halo.intensity = this.glow;
    if (this.arrow && this.arrow.visible) {
      this.arrow.position.y = this.radius + 1.2 + Math.sin(this.t * 3) * 0.15;
      this.arrow.rotation.y += dt;
    }
    if (this.mounted) {
      // roll forward: bottom of the wheel moves backward relative to centre,
      // which is a positive rotation about the local X (axle) axis
      this.spin += (mountSpeed / this.radius) * dt;
      this.wheel.rotation.x = this.spin;
    } else if (this._visible) {
      this.wheel.rotation.x = Math.sin(this.t * 0.4) * 0.05;
    }
  }
}
