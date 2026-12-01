import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawAsphalt(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3035';
  ctx.fillRect(0, 0, w, h);

  const count = Math.floor(w * h * 0.14);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * w);
    const y = Math.floor(rng() * h);
    const v = 34 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(18, 20, 23, 0.72)';
  ctx.lineWidth = Math.max(1, w / 256);
  for (let i = 0; i < 6; i++) {
    let x = rng() * w;
    let y = rng() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 6 + Math.floor(rng() * 6);
    for (let s = 0; s < segs; s++) {
      x += (rng() - 0.5) * (w * 0.14);
      y += (rng() - 0.5) * (h * 0.14);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return toTexture(c, true);
}

function drawRoadLine(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const edgePad = Math.max(2, Math.round(h * 0.08));
  const lineH = Math.max(2, Math.round(h * 0.09));

  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(0, edgePad, w, lineH);
  ctx.fillRect(0, h - edgePad - lineH, w, lineH);

  ctx.fillStyle = '#f5b82e';
  const dashW = w * 0.28;
  const centerY = Math.round((h - lineH) * 0.5);
  ctx.fillRect(w * 0.06, centerY, dashW, lineH);
  ctx.fillRect(w * 0.56, centerY, dashW, lineH);

  return toTexture(c, true);
}

function drawCrossing(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const stripes = 6;
  const step = w / stripes;
  const barW = step * 0.55;
  ctx.fillStyle = '#f0f2f5';
  for (let i = 0; i < stripes; i++) {
    ctx.fillRect(i * step + (step - barW) * 0.5, h * 0.08, barW, h * 0.84);
  }
  return toTexture(c, true);
}

function drawSidewalk(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const grid = 4;
  const tileW = w / grid;
  const tileH = h / grid;

  ctx.fillStyle = '#7c8187';
  ctx.fillRect(0, 0, w, h);

  const gap = Math.max(2, Math.round(w / 128));
  for (let r = 0; r < grid; r++) {
    for (let col = 0; col < grid; col++) {
      const base = 182 + Math.floor((rng() - 0.5) * 18);
      ctx.fillStyle = `rgb(${base},${base + 2},${base + 4})`;
      const x = col * tileW + gap;
      const y = r * tileH + gap;
      const tw = tileW - gap * 2;
      const th = tileH - gap * 2;
      ctx.fillRect(x, y, tw, th);

      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y, tw, gap);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y + th - gap, tw, gap);
    }
  }
  return toTexture(c, true);
}

function drawGrass(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e8a3e';
  ctx.fillRect(0, 0, w, h);

  const palette = ['#3f7832', '#5b9946', '#68a64e', '#457e36', '#74b054'];
  const patches = Math.floor((w * h) / 48);
  for (let i = 0; i < patches; i++) {
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    const px = rng() * w;
    const py = rng() * h;
    const pw = (4 + rng() * 14) * (w / 256);
    const ph = (3 + rng() * 10) * (h / 256);
    ctx.beginPath();
    ctx.ellipse(px, py, pw, ph, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(c, true);
}

function paintLitWindow(eCtx, x, y, w, h, rng) {
  if (rng() < 0.4) {
    eCtx.fillStyle = rng() < 0.65 ? '#ffdf8e' : '#cfe8ff';
    eCtx.fillRect(x, y, w, h);
  }
}

function drawFacadeOffice(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ec = makeCanvas(w, h);
  const eCtx = ec.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#2b3847';
  ctx.fillRect(0, 0, w, h);

  const cols = 4;
  const rows = 4;
  const cw = w / cols;
  const rh = h / rows;
  const mullion = Math.max(2, Math.round(w / 64));
  const spandrel = Math.round(rh * 0.24);

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const gx = col * cw + mullion;
      const gy = r * rh + spandrel;
      const gw = cw - mullion * 2;
      const gh = rh - spandrel - mullion;

      const shade = 82 + Math.floor(rng() * 24);
      ctx.fillStyle = `rgb(${shade - 22},${shade + 8},${shade + 32})`;
      ctx.fillRect(gx, gy, gw, gh);

      ctx.fillStyle = 'rgba(200, 230, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + gw * 0.65, gy);
      ctx.lineTo(gx, gy + gh * 0.75);
      ctx.closePath();
      ctx.fill();

      paintLitWindow(eCtx, gx + 1, gy + 1, gw - 2, gh - 2, rng);
    }
  }

  ctx.fillStyle = '#6c7c8c';
  for (let col = 0; col <= cols; col++) {
    const mx = col === cols ? w - mullion : col * cw;
    ctx.fillRect(mx, 0, mullion, h);
  }

  const tex = toTexture(c, true);
  tex.userData.emissive = toTexture(ec, true);
  return tex;
}

function drawFacadeBrick(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ec = makeCanvas(w, h);
  const eCtx = ec.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#8f3b2e';
  ctx.fillRect(0, 0, w, h);

  const brickRows = 16;
  const brickCols = 8;
  const bh = h / brickRows;
  const bw = w / brickCols;
  const mortar = Math.max(1, Math.round(w / 128));

  for (let r = 0; r < brickRows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= brickCols; col++) {
      const tone = Math.floor((rng() - 0.5) * 26);
      ctx.fillStyle = `rgb(${152 + tone},${62 + Math.floor(tone * 0.5)},${48 + Math.floor(tone * 0.4)})`;
      ctx.fillRect(col * bw + offset + mortar, r * bh + mortar, bw - mortar * 2, bh - mortar * 2);
    }
  }

  const winCols = 2;
  const winRows = 2;
  const cellW = w / winCols;
  const cellH = h / winRows;
  const frame = Math.max(2, Math.round(w / 48));

  for (let r = 0; r < winRows; r++) {
    for (let col = 0; col < winCols; col++) {
      const wx = col * cellW + cellW * 0.24;
      const wy = r * cellH + cellH * 0.2;
      const ww = cellW * 0.52;
      const wh = cellH * 0.58;

      ctx.fillStyle = '#e8ecee';
      ctx.fillRect(wx - frame, wy - frame, ww + frame * 2, wh + frame * 2);
      ctx.fillStyle = '#2a3d4f';
      ctx.fillRect(wx, wy, ww, wh);

      ctx.fillStyle = '#e8ecee';
      ctx.fillRect(wx + ww * 0.5 - frame * 0.5, wy, frame, wh);
      ctx.fillRect(wx, wy + wh * 0.45 - frame * 0.5, ww, frame);

      paintLitWindow(eCtx, wx, wy, ww, wh, rng);
    }
  }

  const tex = toTexture(c, true);
  tex.userData.emissive = toTexture(ec, true);
  return tex;
}

function drawFacadeApartment(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ec = makeCanvas(w, h);
  const eCtx = ec.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#dfd3be';
  ctx.fillRect(0, 0, w, h);

  const floors = 2;
  const units = 2;
  const uw = w / units;
  const fh = h / floors;
  const slabH = Math.max(3, Math.round(fh * 0.08));

  for (let f = 0; f < floors; f++) {
    const fy = f * fh;
    ctx.fillStyle = '#c4b69e';
    ctx.fillRect(0, fy + fh - slabH, w, slabH);

    for (let u = 0; u < units; u++) {
      const ux = u * uw;
      const wx = ux + uw * 0.16;
      const wy = fy + fh * 0.16;
      const ww = uw * 0.68;
      const wh = fh * 0.56;

      ctx.fillStyle = '#f5f2eb';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ctx.fillStyle = '#33485c';
      ctx.fillRect(wx, wy, ww, wh);
      paintLitWindow(eCtx, wx, wy, ww, wh, rng);

      const balcY = fy + fh * 0.56;
      const balcH = fh * 0.36;
      ctx.fillStyle = '#9aa3ab';
      ctx.fillRect(ux + uw * 0.1, balcY, uw * 0.8, slabH);
      const bars = 6;
      for (let b = 0; b <= bars; b++) {
        const bx = ux + uw * 0.1 + (uw * 0.8 * b) / bars;
        ctx.fillRect(bx, balcY, Math.max(1, w / 128), balcH);
      }
    }
  }

  const tex = toTexture(c, true);
  tex.userData.emissive = toTexture(ec, true);
  return tex;
}

function drawFacadeShop(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ec = makeCanvas(w, h);
  const eCtx = ec.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, 0, w, h);

  const shops = 2;
  const sw = w / shops;
  const awningColors = ['#d94e41', '#2f7fb8', '#3c9663', '#d98a2b'];

  for (let s = 0; s < shops; s++) {
    const sx = s * sw;
    const pad = sw * 0.08;
    const gx = sx + pad;
    const gy = h * 0.34;
    const gw = sw - pad * 2;
    const gh = h * 0.58;

    ctx.fillStyle = '#2d333b';
    ctx.fillRect(gx - 3, gy - 3, gw + 6, gh + 6);
    ctx.fillStyle = '#5a829c';
    ctx.fillRect(gx, gy, gw, gh);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(gx + gw * 0.1, gy + gh * 0.08, gw * 0.18, gh * 0.82);

    if (rng() < 0.7) {
      eCtx.fillStyle = '#ffe5a3';
      eCtx.fillRect(gx, gy, gw, gh);
    }

    const colorA = awningColors[Math.floor(rng() * awningColors.length)];
    const stripes = 6;
    const stripeW = (sw - pad) / stripes;
    const ay = h * 0.18;
    const ah = h * 0.18;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : '#f4f1ea';
      ctx.fillRect(sx + pad * 0.5 + i * stripeW, ay, stripeW + 0.5, ah);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(sx + pad * 0.5, ay + ah, sw - pad, Math.max(2, h / 64));
  }

  const tex = toTexture(c, true);
  tex.userData.emissive = toTexture(ec, true);
  return tex;
}

function drawWeatherboard(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const boards = 12;
  const bh = h / boards;

  for (let i = 0; i < boards; i++) {
    const y = i * bh;
    const v = 228 + Math.floor((rng() - 0.5) * 10);
    const grad = ctx.createLinearGradient(0, y, 0, y + bh);
    grad.addColorStop(0, `rgb(${v + 4},${v + 2},${v - 8})`);
    grad.addColorStop(0.82, `rgb(${v - 10},${v - 12},${v - 20})`);
    grad.addColorStop(1, '#8c887d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, bh);
  }
  return toTexture(c, true);
}

function drawRoofTin(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ribs = 16;
  const rw = w / ribs;

  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
    grad.addColorStop(0, '#7c858e');
    grad.addColorStop(0.45, '#b6c0c9');
    grad.addColorStop(1, '#68717a');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, rw + 0.5, h);
  }

  ctx.fillStyle = 'rgba(130, 82, 54, 0.16)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(rng() * w, rng() * h, (6 + rng() * 16) * (w / 256), (3 + rng() * 8) * (h / 256));
  }
  return toTexture(c, true);
}

function drawRoofTile(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8e3826';
  ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 8;
  const rh = h / rows;
  const cw = w / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const tx = col * cw + offset;
      const ty = r * rh;
      const tone = Math.floor((rng() - 0.5) * 20);
      ctx.fillStyle = `rgb(${176 + tone},${74 + Math.floor(tone * 0.5)},${48 + Math.floor(tone * 0.4)})`;
      ctx.beginPath();
      ctx.arc(tx + cw * 0.5, ty + rh * 0.65, cw * 0.48, 0, Math.PI, false);
      ctx.lineTo(tx + cw * 0.02, ty);
      ctx.lineTo(tx + cw * 0.98, ty);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#5a2116';
      ctx.lineWidth = Math.max(1, w / 128);
      ctx.stroke();
    }
  }
  return toTexture(c, true);
}

function drawWaterNormal(w, h, rng) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const twoPi = Math.PI * 2;

  const heightAt = (u, v) => {
    const w1 = Math.sin(twoPi * (u * 3 + v * 2) + p1) * 0.4;
    const w2 = Math.cos(twoPi * (u * 5 - v * 4) + p2) * 0.3;
    const w3 = Math.sin(twoPi * (u * 8 + v * 7) + p3) * 0.2;
    return w1 + w2 + w3;
  };

  const du = 1 / w;
  const dv = 1 / h;
  const strength = 2.4;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const dx = (heightAt(u + du, v) - heightAt(u - du, v)) * strength;
      const dy = (heightAt(u, v + dv) - heightAt(u, v - dv)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return toTexture(c, false);
}

export function makeTextures(quality = 1) {
  const scale = quality === 0 ? 0.5 : 1;
  const sz = (n) => Math.max(16, Math.round(n * scale));
  const rng = mulberry32(20261201);

  return {
    asphalt: drawAsphalt(sz(256), sz(256), rng),
    roadLine: drawRoadLine(sz(512), sz(64)),
    crossing: drawCrossing(sz(256), sz(128)),
    sidewalk: drawSidewalk(sz(256), sz(256), rng),
    grass: drawGrass(sz(256), sz(256), rng),
    facadeOffice: drawFacadeOffice(sz(256), sz(256), rng),
    facadeBrick: drawFacadeBrick(sz(256), sz(256), rng),
    facadeApartment: drawFacadeApartment(sz(256), sz(256), rng),
    facadeShop: drawFacadeShop(sz(256), sz(128), rng),
    weatherboard: drawWeatherboard(sz(256), sz(256), rng),
    roofTin: drawRoofTin(sz(256), sz(256), rng),
    roofTile: drawRoofTile(sz(256), sz(256), rng),
    waterNormal: drawWaterNormal(sz(256), sz(256), rng),
  };
}

/*
使用示例：将 facadeOffice 贴图应用到 BoxGeometry 并按楼高设置 repeat
-------------------------------------------------------------------
import * as THREE from 'three';
import { makeTextures } from './textures.js';

const textures = makeTextures(1);
const width = 12;
const height = 36; // 假设每层 3 米，共 12 层；贴图内含 4 层，因此纵向 repeat = 3
const depth = 12;

const wallTex = textures.facadeOffice.clone();
wallTex.needsUpdate = true;
wallTex.repeat.set(width / 12, height / 12);

const emissiveTex = textures.facadeOffice.userData.emissive.clone();
emissiveTex.needsUpdate = true;
emissiveTex.repeat.copy(wallTex.repeat);

const wallMat = new THREE.MeshStandardMaterial({
  map: wallTex,
  emissive: new THREE.Color(0xffffff),
  emissiveMap: emissiveTex,
  emissiveIntensity: 1.0, // 白天可设为 0，夜晚调为 1.0
  roughness: 0.25,
  metalness: 0.6,
});

const roofMat = new THREE.MeshStandardMaterial({
  map: textures.roofTin,
  roughness: 0.7,
});

const geo = new THREE.BoxGeometry(width, height, depth);
// BoxGeometry 材质顺序: +X, -X, +Y(顶), -Y(底), +Z, -Z
const building = new THREE.Mesh(geo, [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]);
*/