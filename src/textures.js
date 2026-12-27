// Procedural canvas textures — keep the game self-contained (no external image fetches).
import * as THREE from 'three';

function canvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function rnd(a, b) { return a + Math.random() * (b - a); }

// Value-noise-ish mottling helper
function speckle(ctx, size, count, colors, rMin, rMax, alpha = 1) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * Math.random();
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0];
    const r = rnd(rMin, rMax);
    ctx.beginPath();
    ctx.arc(rnd(0, size), rnd(0, size), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function concreteTexture(opts = {}) {
  const { base = '#3a352c', grime = ['#26221b', '#4a4336', '#1d1a14'], size = 512, stain = 0.35 } = opts;
  const c = canvas(size), ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  // large blotches
  speckle(ctx, size, 90, grime, 20, 90, 0.5);
  // fine grain
  speckle(ctx, size, 2600, ['#000000', '#ffffff', '#2b271f'], 1, 3, 0.10);
  // cracks
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    let x = rnd(0, size), y = rnd(0, size);
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += rnd(-40, 40); y += rnd(-40, 40); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // damp stains
  for (let i = 0; i < 10; i++) {
    const g = ctx.createRadialGradient(rnd(0,size), rnd(0,size), 4, rnd(0,size), rnd(0,size), rnd(40,120));
    g.addColorStop(0, `rgba(20,30,15,${stain})`); g.addColorStop(1, 'rgba(20,30,15,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function floorTexture() {
  const c = canvas(512), ctx = c.getContext('2d');
  ctx.fillStyle = '#2c2820'; ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 140, ['#211e18', '#39342a', '#1a1812'], 18, 80, 0.5);
  speckle(ctx, 512, 3000, ['#000', '#fff', '#2b271f'], 1, 3, 0.08);
  // cracks / expansion lines
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  for (let i = 0; i < 18; i++) {
    ctx.lineWidth = rnd(0.6, 2.2);
    ctx.beginPath(); let x = rnd(0,512), y = rnd(0,512); ctx.moveTo(x,y);
    for (let s=0;s<5;s++){x+=rnd(-60,60);y+=rnd(-60,60);ctx.lineTo(x,y);}
    ctx.stroke();
  }
  // a few puddles
  for (let i=0;i<4;i++){
    const g=ctx.createRadialGradient(rnd(0,512),rnd(0,512),2,rnd(0,512),rnd(0,512),rnd(30,80));
    g.addColorStop(0,'rgba(40,55,60,0.5)'); g.addColorStop(1,'rgba(40,55,60,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,512,512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function rustTexture() {
  const c = canvas(512), ctx = c.getContext('2d');
  ctx.fillStyle = '#5a4632'; ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 200, ['#7a4a22', '#3a2412', '#9c5e2a', '#241308'], 12, 70, 0.55);
  // rust streaks downward
  for (let i = 0; i < 60; i++) {
    ctx.globalAlpha = rnd(0.1, 0.4);
    ctx.fillStyle = ['#6e3c18', '#8a4a1e', '#3a200c'][(Math.random()*3)|0];
    const x = rnd(0, 512); const w = rnd(2, 8); const h = rnd(30, 160);
    ctx.fillRect(x, rnd(0, 200), w, h);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function woodTexture() {
  const c = canvas(512), ctx = c.getContext('2d');
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(${40+Math.random()*40|0},${26+Math.random()*20|0},10,0.5)`;
    ctx.lineWidth = rnd(1, 4);
    const y = (i / 26) * 512 + rnd(-8, 8);
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 6 + rnd(-3,3));
    ctx.stroke();
  }
  // nails
  ctx.fillStyle = '#2b2b2b';
  [[40,40],[472,40],[40,472],[472,472]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fill();});
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function cheeseTexture() {
  const c = canvas(512), ctx = c.getContext('2d');
  ctx.fillStyle = '#f6d267'; ctx.fillRect(0, 0, 512, 512);
  // base shading variation (pale glossy gold, like the reference wheel)
  speckle(ctx, 512, 120, ['#f0cd5e', '#fae08a', '#eec25a', '#f8dc96'], 30, 120, 0.5);
  // holes
  const holes = [];
  for (let i = 0; i < 26; i++) {
    const x = rnd(40, 472), y = rnd(40, 472), r = rnd(8, 38);
    holes.push({ x, y, r });
  }
  holes.forEach(h => {
    const g = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(198,146,46,0.9)');
    g.addColorStop(0.7, 'rgba(220,172,70,0.5)');
    g.addColorStop(1, 'rgba(246,210,103,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill();
    // rim highlight
    ctx.strokeStyle = 'rgba(255,242,190,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.stroke();
  });
  // faint wedge-cut lines from the centre, like a wheel with slices taken
  ctx.strokeStyle = 'rgba(190,140,40,0.22)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(256, 256);
    ctx.lineTo(256 + Math.cos(a) * 370, 256 + Math.sin(a) * 370); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Soft round sprite for dust / glow particles
export function softCircleTexture(color = '#ffffff') {
  const c = canvas(128), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color);
  g.addColorStop(0.4, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

// Soft fur: thousands of short strokes — multiplied by the material colour.
export function furTexture() {
  const c = canvas(256), ctx = c.getContext('2d');
  ctx.fillStyle = '#ccd1d7'; ctx.fillRect(0, 0, 256, 256);
  const shades = ['#aab2bb', '#e2e7ec', '#98a1aa', '#f0f3f6', '#b7bfc7'];
  for (let i = 0; i < 4200; i++) {
    const x = rnd(0, 256), y = rnd(0, 256), l = rnd(6, 17);
    ctx.strokeStyle = shades[(Math.random() * shades.length) | 0];
    ctx.globalAlpha = rnd(0.15, 0.55);
    ctx.lineWidth = rnd(0.6, 1.7);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rnd(-2, 2), y + l); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Peeling plaster over brick — matches the hero basement photo.
export function plasterTexture() {
  const size = 512;
  const c = canvas(size), ctx = c.getContext('2d');
  ctx.fillStyle = '#7e7668'; ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, 120, ['#6e675c', '#8d8474', '#5d574c', '#948a78'], 20, 90, 0.5);
  speckle(ctx, size, 2600, ['#000000', '#ffffff', '#574f43'], 1, 3, 0.10);
  // damp streaks running down
  for (let i = 0; i < 26; i++) {
    const x = rnd(0, size), w = rnd(3, 16), h = rnd(60, 300);
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, 'rgba(38,34,26,0.35)');
    g.addColorStop(1, 'rgba(38,34,26,0)');
    ctx.fillStyle = g; ctx.fillRect(x, rnd(0, 60), w, h);
  }
  // peeling flakes: light patches with a shadowed lip
  for (let i = 0; i < 26; i++) {
    const x = rnd(0, size), y = rnd(0, size), r = rnd(14, 52);
    ctx.fillStyle = '#9c9482';
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.7) {
      const rr = r * rnd(0.6, 1.15);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,17,12,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // exposed brick patches with jagged plaster edges
  for (let i = 0; i < 3; i++) {
    const bx = rnd(30, size - 200), by = rnd(30, size - 140), bw = rnd(120, 210), bh = rnd(70, 130);
    ctx.save();
    ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    ctx.fillStyle = '#665c4f'; ctx.fillRect(bx, by, bw, bh); // mortar
    const bhgt = 22, bwdt = 58;
    for (let row = 0; row * bhgt < bh + bhgt; row++) {
      const off = (row % 2) * bwdt / 2;
      for (let col = -1; col * bwdt < bw + bwdt; col++) {
        const shade = ['#7a4a38', '#83523c', '#6f4230', '#7d5038'][(Math.random() * 4) | 0];
        ctx.fillStyle = shade;
        const x = bx + col * bwdt + off + 2, y = by + row * bhgt + 2;
        ctx.beginPath(); ctx.roundRect(x, y, bwdt - 4, bhgt - 4, 3); ctx.fill();
      }
    }
    ctx.restore();
    // jagged edge where plaster broke away
    ctx.strokeStyle = '#8d8474'; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = bx; x <= bx + bw; x += 14) ctx.lineTo(x, by + rnd(-3, 4));
    for (let y = by; y <= by + bh; y += 14) ctx.lineTo(bx + bw + rnd(-3, 4), y);
    for (let x = bx + bw; x >= bx; x -= 14) ctx.lineTo(x, by + bh + rnd(-3, 4));
    for (let y = by + bh; y >= by; y -= 14) ctx.lineTo(bx + rnd(-3, 4), y);
    ctx.closePath(); ctx.stroke();
  }
  // cracks
  ctx.strokeStyle = 'rgba(15,13,10,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    let x = rnd(0, size), y = rnd(0, size);
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += rnd(-42, 42); y += rnd(-30, 46); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // grime rising from the bottom
  const gr = ctx.createLinearGradient(0, size * 0.68, 0, size);
  gr.addColorStop(0, 'rgba(18,16,11,0)');
  gr.addColorStop(1, 'rgba(18,16,11,0.5)');
  ctx.fillStyle = gr; ctx.fillRect(0, size * 0.68, size, size * 0.32);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Distressed stencil lettering on a transparent background (wall decals).
export function stencilTexture(text, opts = {}) {
  const { sub = '', color = '#d8d0bd', subColor = null, w = 512, h = 256, fontSize = 92 } = opts;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `900 ${fontSize}px Arial, Helvetica, sans-serif`;
  const mainY = sub ? h * 0.38 : h * 0.52;
  ctx.fillText(text, w / 2, mainY);
  if (sub) {
    // rule line under the main text
    const tw = Math.min(w * 0.8, ctx.measureText(text).width * 0.85);
    ctx.fillRect(w / 2 - tw / 2, mainY + fontSize * 0.62, tw, Math.max(4, fontSize * 0.07));
    ctx.fillStyle = subColor || color;
    ctx.font = `900 ${Math.round(fontSize * 0.52)}px Arial, Helvetica, sans-serif`;
    ctx.fillText(sub, w / 2, h * 0.78);
  }
  // distress: knock out speckles so paint looks worn
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 1100; i++) {
    ctx.globalAlpha = rnd(0.2, 0.9);
    ctx.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 3));
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Metal drain grating.
export function drainTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#333336'; ctx.fillRect(0, 0, 512, 128);
  speckle(ctx, 0, 0, [], 0, 0); // noop keeps helper referenced pattern simple
  for (let x = 14; x < 512; x += 42) {
    ctx.fillStyle = '#0b0b0c';
    ctx.beginPath(); ctx.roundRect(x, 14, 26, 100, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, 14, 26, 3);
  }
  for (let i = 0; i < 260; i++) { // rust freckles
    ctx.globalAlpha = rnd(0.1, 0.5);
    ctx.fillStyle = ['#6e3c18', '#8a4a1e', '#3a200c'][(Math.random() * 3) | 0];
    ctx.beginPath(); ctx.arc(rnd(0, 512), rnd(0, 128), rnd(1, 4), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Radial cobweb on transparent background.
export function webTexture(size = 256) {
  const c = canvas(size), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2, cy = size / 2, R = size * 0.48;
  ctx.strokeStyle = 'rgba(232,226,212,0.9)';
  ctx.lineWidth = 1.3;
  const spokes = 9;
  const pts = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (let ring = 1; ring <= 5; ring++) {
    const rr = (ring / 5) * R;
    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const a1 = (i / spokes) * Math.PI * 2, a2 = ((i + 1) / spokes) * Math.PI * 2;
      const am = (a1 + a2) / 2;
      const sag = rr * 0.82;
      const x1 = cx + Math.cos(a1) * rr, y1 = cy + Math.sin(a1) * rr;
      const x2 = cx + Math.cos(a2) * rr, y2 = cy + Math.sin(a2) * rr;
      const mx = cx + Math.cos(am) * sag, my = cy + Math.sin(am) * sag;
      if (i === 0) ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
