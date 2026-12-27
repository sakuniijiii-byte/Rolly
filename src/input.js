// Centralised input: keyboard state + pointer-lock mouse look.
export class Input {
  constructor(domElement) {
    this.dom = domElement;
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered this frame
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.locked = false;
    this.enabled = true;

    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      const k = e.code;
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.dom.addEventListener('click', () => {
      if (this.enabled && !this.locked) {
        try {
          const p = this.dom.requestPointerLock();
          if (p && p.catch) p.catch(() => { /* drag-look fallback still works */ });
        } catch (err) { /* pointer lock unavailable (e.g. in an iframe): drag-look works */ }
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.dom;
    });
    // Mouse look works with pointer lock OR by holding and dragging
    // (important fallback: some embedded previews deny pointer lock).
    this._dragging = false;
    this._lastX = 0; this._lastY = 0;
    document.addEventListener('mousemove', (e) => {
      if (this.locked) {
        this.mouseDX += e.movementX; this.mouseDY += e.movementY;
      } else if (this._dragging) {
        this.mouseDX += e.clientX - this._lastX;
        this.mouseDY += e.clientY - this._lastY;
        this._lastX = e.clientX; this._lastY = e.clientY;
      }
    });
    document.addEventListener('mouseup', () => { this._dragging = false; });
    // click-to-attack + start drag look
    this.dom.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.pressed.add('Mouse0');
        this._dragging = true;
        this._lastX = e.clientX; this._lastY = e.clientY;
      }
    });
  }

  down(code) { return this.keys.has(code); }
  justPressed(code) { return this.pressed.has(code); }

  // consume per-frame deltas
  consumeMouse() {
    const d = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0; this.mouseDY = 0;
    return d;
  }
  endFrame() { this.pressed.clear(); }

  // movement vector in camera space (x = strafe, z = forward)
  moveVector() {
    let x = 0, z = 0;
    if (this.down('KeyW') || this.down('ArrowUp')) z -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) z += 1;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  }
}
