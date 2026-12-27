// The wheel of cheese: hidden prize + rideable vehicle once claimed.
// Modeled on the reference image: bright pale-gold glossy wheel with a wedge
// cut out revealing the deeper orange interior.
import * as THREE from 'three';
import { cheeseTexture } from './textures.js';

const WEDGE = 0.45; // half-angle of the cut-out wedge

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
    const sideMat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffe9a8, roughness: 0.42, metalness: 0.0 });
    sideMat.userData.envI = 0.5;
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex, color: 0xfff3c0, roughness: 0.38, bumpMap: tex, bumpScale: 0.6
    });
    faceMat.userData.envI = 0.5;
    const innerMat = new THREE.MeshStandardMaterial({
      map: tex, color: 0xf2b65a, roughness: 0.5, bumpMap: tex, bumpScale: 0.4
    });

    const wheel = new THREE.Group();
    // main wheel with a wedge gap cut out (thetaLength < 2π)
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(this.radius, this.radius, this.thickness, 48, 1, false, WEDGE, Math.PI * 2 - WEDGE * 2),
      [sideMat, faceMat, faceMat]
    );
    body.rotation.z = Math.PI / 2; // axis now along X
    body.castShadow = true; body.receiveShadow = true;
    wheel.add(body);

    // orange cut faces closing the wedge gap
    for (const sgn of [1, -1]) {
      const th = sgn * WEDGE;
      const radial = new THREE.Vector3(0, Math.sin(th), Math.cos(th));
      const axis = new THREE.Vector3(1, 0, 0);
      const tangent = new THREE.Vector3(0, Math.cos(th), -Math.sin(th));
      const m = new THREE.Matrix4().makeBasis(radial, axis, tangent);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(this.radius, this.thickness), innerMat);
      face.quaternion.setFromRotationMatrix(m);
      face.position.copy(radial).multiplyScalar(this.radius / 2);
      face.castShadow = true; face.receiveShadow = true;
      wheel.add(face);
    }
    this.wheel = wheel;
    this.root.add(wheel);

    // soft glow halo (shown when found/claimed)
    this.halo = new THREE.PointLight(0xffcf4d, 0, 10, 2);
    this.halo.position.set(0, 0, 0);
    this.root.add(this.halo);

    // floating arrow hint (a small cone bobbing above, pointing down)
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffcf4d })
    );
    arrow.position.y = this.radius + 1.2;
    arrow.rotation.x = Math.PI;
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
