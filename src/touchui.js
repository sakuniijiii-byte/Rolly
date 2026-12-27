// On-screen touch controls: virtual joystick (move) + HIT / ROLL / USE buttons.
// Shown automatically on touch devices; the 🎮 button toggles them anywhere.
// Uses Pointer Events, so it works with fingers AND with a mouse (handy for testing).
export class TouchUI {
  constructor(input) {
    this.input = input;
    this.base = document.getElementById('joystick');
    this.knob = document.getElementById('joystick-knob');
    this.btnAttack = document.getElementById('btn-attack');
    this.btnRoll = document.getElementById('btn-roll');
    this.btnInteract = document.getElementById('btn-interact');
    this.toggle = document.getElementById('touch-toggle');

    // auto-enable on touch-capable devices
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints || 0) > 0;
    if (isTouch) document.body.classList.add('touch');

    this.toggle.addEventListener('click', () => {
      const on = document.body.classList.toggle('touch');
      if (!on) this.resetStick();
    });

    this.setupJoystick();
    // HIT repeats while held (attack has its own cooldown); ROLL/USE fire once per tap
    this.bindButton(this.btnAttack, 'Mouse0', 280);
    this.bindButton(this.btnRoll, 'ShiftLeft', 0);
    this.bindButton(this.btnInteract, 'KeyE', 0);
  }

  setupJoystick() {
    let joyId = null;
    const base = this.base, knob = this.knob;

    const apply = (e) => {
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const maxR = r.width / 2 - 4;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > maxR) { dx *= maxR / len; dy *= maxR / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      // screen up = forward (z=-1), screen right = strafe right (x=+1)
      this.input.setVirtualMove(dx / maxR, dy / maxR);
    };

    base.addEventListener('pointerdown', (e) => {
      if (joyId !== null) return;
      e.preventDefault();
      joyId = e.pointerId;
      try { base.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      apply(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyId) apply(e);
    });
    const end = (e) => {
      if (e.pointerId === joyId) { joyId = null; this.resetStick(); }
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    base.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  resetStick() {
    if (this.knob) this.knob.style.transform = '';
    this.input.clearVirtualMove();
  }

  bindButton(el, code, repeatMs) {
    if (!el) return;
    let timer = null;
    const down = (e) => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      el.classList.add('pressed');
      this.input.queuePress(code);
      if (repeatMs > 0) {
        clearInterval(timer);
        timer = setInterval(() => this.input.queuePress(code), repeatMs);
      }
    };
    const up = () => {
      el.classList.remove('pressed');
      if (timer) { clearInterval(timer); timer = null; }
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // pulse the USE button when the cheese can actually be claimed
  setInteractActive(on) {
    if (this.btnInteract) this.btnInteract.classList.toggle('active', !!on);
  }
}
