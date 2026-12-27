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
  ctx.fillStyle = '#f2c64b'; ctx.fillRect(0, 0, 512, 512);
  // base shading variation
  speckle(ctx, 512, 120, ['#e9b73a', '#f7d468', '#dca82e'], 30, 120, 0.5);
  // holes
  const holes = [];
  for (let i = 0; i < 26; i++) {
    const x = rnd(40, 472), y = rnd(40, 472), r = rnd(8, 38);
    holes.push({ x, y, r });
  }
  holes.forEach(h => {
    const g = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(120,80,10,0.95)');
    g.addColorStop(0.7, 'rgba(170,120,20,0.6)');
    g.addColorStop(1, 'rgba(242,198,75,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.fill();
    // rim highlight
    ctx.strokeStyle = 'rgba(255,235,160,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, 7); ctx.stroke();
  });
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
