// ROLLY — a tiny mouse, a dark basement, one wheel of cheese worth fighting for.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import { buildWorld, HALF_W, HALF_D } from './world.js';
import { Mouse } from './mouse.js';
import { Cheese } from './cheese.js';
import { spawnGang } from './cockroach.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { TouchUI } from './touchui.js';

class Game {
  constructor() {
    this.ui = new UI();
    this.input = new Input(document.getElementById('app'));
    // joystick + on-screen buttons (guarded: touch UI must never break the game)
    try {
      this.touchUI = new TouchUI(this.input);
    } catch (err) {
      console.warn('TouchUI unavailable, continuing without it:', err);
      this.touchUI = { setInteractActive() {} };
    }
    this.clock = new THREE.Clock();

    this.setupRenderer();
    this.setupScene();
    this.setupPost();

    // world + actors
    this.world = buildWorld(this.scene);
    this.player = new Mouse(this.scene);
    this.cheese = new Cheese(this.scene, this.world.cheesePos.clone());

    // tame environment reflections everywhere except materials that opted in
    // via userData.envI (puddles, gold, blade, cheese…)
    this.scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.isMeshStandardMaterial) m.envMapIntensity = m.userData.envI ?? 0.22;
      }
    });
    this.gang = [];
    this.gangSpawned = false;

    // camera orbit — start behind the mouse (mouse faces -z, into the room)
    this.camYaw = Math.PI;
    this.camPitch = 0.45;
    this.camDist = 7.5;

    // game state
    this.state = 'loading';
    this.paused = true;
    this.foundCheese = false;
    this.claimed = false;

    window.addEventListener('resize', () => this.onResize());

    // fake progressive load so the loader feels real
    this.boot();
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    document.getElementById('app').appendChild(this.renderer.domElement);
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05060a);
    this.scene.fog = new THREE.FogExp2(0x05060a, 0.045);

    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 5, 12);

    // soft studio reflections (PMREM) — gives the wet roach shells, gold and
    // puddles their glossy sheen; intensities are tamed per-material below
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  }

  setupPost() {
    const size = new THREE.Vector2(window.innerWidth, window.innerHeight);
    // 4× MSAA on the HDR target so edges stay clean through the bloom chain
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(size, 0.7, 0.6, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass()); // correct tone mapping + sRGB out
  }

  async boot() {
    window.__rollyBooted = true; // tells the loader watchdog in index.html we're alive
    this.ui.setLoad(0.2);
    await wait(120);
    this.ui.setLoad(0.5);
    await wait(120);
    this.ui.setLoad(0.9);
    await wait(150);
    this.ui.setLoad(1);
    this.ui.hideLoader();

    // Intro story card
    this.input.enabled = false;
    const gone = await this.ui.showCard(
      'Rolly',
      `You are a little mouse who wakes up alone in a cold, dirty basement — no cheese, no friends, just the drip of rusty pipes.<br><br>` +
      `Somewhere in the dark sits a forgotten <b>wheel of cheese</b>. The cockroach gang that lives here will not give it up without a fight.<br><br>` +
      `Find the cheese. Fight for it. Then <b>roll</b> out of here.`,
      'Wake up',
      '/art/intro_splash.jpg'
    );
    this.ui.hideCard();
    this.input.enabled = true;
    // try to capture the mouse right away (still within the button-click gesture);
    // if the browser/preview denies it, drag-to-look fallback takes over.
    try {
      const p = this.renderer.domElement.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* fallback handles it */ }
    this.startSearch();
    this.paused = false;
    this.last = performance.now();
    requestAnimationFrame(() => this.loop());
  }

  startSearch() {
    this.state = 'search';
    this.ui.setObjective('Search the basement for something to <b>ride</b>…');
    this.ui.showGang(false);
    this.ui.toast('You wake in the dark. Find something to ride.', 3200);
  }

  spawnGang() {
    this.gangSpawned = true;
    this.gang = spawnGang(this.scene, this.world.cheesePos.clone(), 5);
    this.totalGang = this.gang.length;
    this.state = 'combat';
    this.ui.showGang(true, 'ROACH CREW');
    this.ui.setObjective('The cockroach gang wakes! <b>Defeat them</b> to claim the cheese.');
    this.ui.toast('The cockroach gang will not share their cheese!', 3000);
  }

  updateGangBar() {
    const alive = this.gang.filter(g => g.state !== 'dead').length;
    this.ui.setGang(alive / this.totalGang);
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    if (!this.paused) this.step(dt, t);

    // camera always updates (even paused) for nice framing
    this.updateCamera(dt);
    this.world.update(dt, t);
    this.cheese.update(dt, this.player.vel.length());

    this.composer.render();
    this.input.endFrame();
  }

  step(dt, t) {
    // mouse look
    const m = this.input.consumeMouse();
    this.camYaw -= m.x * 0.0026;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + m.y * 0.0022, 0.12, 1.0);

    // player movement
    this.player.update(dt, this.input, this.camYaw, this.world);

    // mount cheese visual: wheel rolls under the mouse, aligned to its facing,
    // mouse balances on top of the rim like a tiny unicyclist
    if (this.cheese.mounted) {
      this.cheese.root.position.set(this.player.root.position.x, this.cheese.radius, this.player.root.position.z);
      this.cheese.root.rotation.y = this.player.facing;
      this.player.root.position.y = this.cheese.radius * 2 - 0.18;
      // lean mouse forward a touch while rolling
      this.player.body.rotation.x = -0.18;
      this.camDist = 9;
    } else {
      this.camDist = 7.5;
    }

    // ---- proximity story beats (horizontal distance only) ----
    const cheeseXZ = new THREE.Vector3(this.world.cheesePos.x, 0, this.world.cheesePos.z);
    const playerXZ = this.player.root.position.clone(); playerXZ.y = 0;
    const dHide = playerXZ.distanceTo(cheeseXZ);

    if (!this.foundCheese && dHide < 11) {
      this.foundCheese = true;
      this.cheese.setVisible(true);
      this.cheese.setGlow(1.4);
      this.world.setNookGlow(2.6);
      this.ui.toast('In the cobwebbed corner… a hidden wheel of cheese!', 3200);
      this.ui.setObjective('That’s a <b>wheel of cheese</b>! Get close to claim it.');
    }

    if (this.foundCheese && !this.gangSpawned && dHide < 6.5) {
      this.spawnGang();
    }

    // ---- combat: player attack vs enemies ----
    const hit = this.player.attackHitbox();
    if (hit) {
      for (const e of this.gang) {
        if (e.state === 'dead') continue;
        const d = e.root.position.distanceTo(hit.center);
        if (d < hit.radius) {
          e.takeDamage(hit.damage);
          if (e.state === 'dead' && !e._killRewarded) {
            e._killRewarded = true;
            this.player.healAmount(18); // a crumb of courage: +18 vitality per kill
            this.ui.toast('Got one! (+18 vitality)', 1400);
          }
        }
      }
    }

    // update enemies
    let aliveCount = 0;
    for (const e of this.gang) {
      e.update(dt, {
        player: this.player,
        camera: this.camera,
        world: this.world,
        onEnemyHit: () => { this.ui.damageFlash(); this.ui.toast('Ouch! The roach bit you.', 1200); }
      });
      if (e.state !== 'dead') aliveCount++;
      if (e.removeMe) {
        this.scene.remove(e.root);
      }
    }
    this.gang = this.gang.filter(e => !e.removeMe);
    if (this.gangSpawned) this.updateGangBar();

    // health display
    this.ui.setHealth(this.player.health / this.player.maxHealth);

    // ---- claim cheese ----
    if (this.gangSpawned && aliveCount === 0 && !this.claimed) {
      this.claimed = true;
      this.state = 'claim';
      this.cheese.claim();
      this.ui.setObjective('The gang is beaten! <b>Press E</b> to claim your cheese wheel.');
      this.ui.toast('Victory! The cheese is yours.', 2600);
    }

    const nearCheese = playerXZ.distanceTo(
      new THREE.Vector3(this.cheese.root.position.x, 0, this.cheese.root.position.z)
    ) < 3.2;

    // pulse the touch USE button only when claiming is actually possible
    this.touchUI?.setInteractActive(this.claimed && !this.cheese.mounted && nearCheese);
    if (this.claimed && !this.cheese.mounted) {
      if (nearCheese) {
        this.ui.showPrompt('Press <b>E</b> to claim the cheese wheel');
        if (this.input.justPressed('KeyE')) this.mountCheese();
      } else {
        this.ui.hidePrompt();
      }
    }

    // ---- win condition (horizontal distance to the glowing exit) ----
    if (this.cheese.mounted) {
      const dExit = playerXZ.distanceTo(this.world.exitPos);
      if (dExit < 3.4) this.win();
    }

    // ---- death ----
    if (this.player.health <= 0 && this.state !== 'dead') {
      this.state = 'dead';
      this.paused = true;
      this.ui.showCard(
        'Caught by the gang',
        `The cockroaches overran you in the dark.<br><br>Even the bravest mouse needs a plan. Try again?`,
        'Try again',
        '/art/fight_hero.jpg'
      ).then(() => location.reload());
    }
  }

  mountCheese() {
    this.cheese.mount();
    this.player.rideSpeed = 10.5; // the wheel is faster than little feet
    this.player.healAmount(25);
    this.ui.hidePrompt();
    this.state = 'ride';
    this.ui.setObjective('You’re riding the cheese! <b>Roll to the exit</b> and escape!');
    this.ui.toast('Rolly! Roll for freedom!', 2600);
  }

  win() {
    if (this.state === 'win') return;
    this.state = 'win';
    this.paused = true;
    this.ui.showGang(false);
    this.ui.setObjective('You escaped!');
    this.ui.showCard(
      'You rolled to freedom!',
      `Sunlight leaks through the basement door as your cheese wheel crests the threshold.<br><br>` +
      `One tiny mouse. One wheel of cheese. Zero cockroaches left standing.<br><br>` +
      `<b>— The end (for now) —</b>`,
      'Play again',
      '/art/ride_hero.jpg'
    ).then(() => location.reload());
  }

  updateCamera(dt) {
    const dir = new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    const height = 2.0 + this.camPitch * 4.2;
    const target = this.player.root.position.clone()
      .addScaledVector(dir, -this.camDist)
      .add(new THREE.Vector3(0, height, 0));
    this.camera.position.lerp(target, 1 - Math.pow(0.001, dt));
    // keep the camera inside the basement so walls never swallow it
    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -HALF_W + 0.6, HALF_W - 0.6);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -HALF_D + 0.6, HALF_D - 0.6);
    this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, 0.6, 8.4);
    const look = this.player.root.position.clone().add(new THREE.Vector3(0, 1.3, 0));
    this.camera.lookAt(look);
  }

  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

new Game();
