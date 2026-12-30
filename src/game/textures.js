import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createSandstoneTexture(base = '#d4ba90', mortar = '#aa8e65', repeatX = 1, repeatY = 1) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle blocky stone variation
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const cw = 256 / cols;
    const offset = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const shade = (Math.sin(r * 13.7 + col * 7.3) * 0.5 + 0.5) * 14 - 7;
      ctx.fillStyle = shadeColor(base, shade);
      ctx.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
    }
    ctx.fillStyle = mortar;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(0, r * rh, 256, 2);
    ctx.globalAlpha = 1;
  }

  // Slight warm weathering bottom-up
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,244,220,0.08)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(110,80,45,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Light grain speckles
  for (let i = 0; i < 380; i++) {
    const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.12)' : 'rgba(90,65,35,0.11)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundTexture(repeat = 14) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dfd0ae';
  ctx.fillRect(0, 0, 256, 256);

  // Soft sand dunes & paving lines
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const s = Math.sin(x * 0.13 + y * 0.17) * 7;
      ctx.fillStyle = shadeColor('#dfd0ae', s);
      ctx.fillRect(x + 1, y + 1, 62, 62);
    }
  }
  ctx.strokeStyle = 'rgba(155,126,84,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,235,0.18)' : 'rgba(140,108,68,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createThemedGroundTexture(theme = 'dust', repeat = 15) {
  const [c, ctx] = makeCanvas(256, 256);

  if (theme === 'rust') {
    // Weathered industrial concrete slabs with grime & subtle oil variation
    ctx.fillStyle = '#6f6c68';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const s = Math.sin(x * 0.21 + y * 0.37) * 9;
        ctx.fillStyle = shadeColor('#6f6c68', s);
        ctx.fillRect(x + 1, y + 1, 62, 62);
      }
    }
    ctx.strokeStyle = 'rgba(40,36,32,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 480; i++) {
      const x = (Math.sin(i * 63.1) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 29.7) * 0.5 + 0.5) * 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138,76,44,0.16)' : 'rgba(35,34,32,0.18)';
      ctx.fillRect(x, y, 3, 2);
    }
  } else if (theme === 'prison') {
    // Cold northern concrete with snow patches
    ctx.fillStyle = '#9aa3ac';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(232,239,246,0.58)';
    for (let i = 0; i < 18; i++) {
      const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 31.7) * 0.5 + 0.5) * 256;
      ctx.beginPath();
      ctx.ellipse(x, y, 26 + (i % 4) * 8, 18 + (i % 3) * 7, i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(62,72,84,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
  } else if (theme === 'province') {
    // European cobblestone paving
    ctx.fillStyle = '#aba396';
    ctx.fillRect(0, 0, 256, 256);
    const rw = 32, rh = 24;
    for (let r = 0; r < 256 / rh; r++) {
      const off = (r % 2) * (rw / 2);
      for (let col = -1; col <= 256 / rw; col++) {
        const s = Math.sin(r * 9.1 + col * 13.3) * 14;
        ctx.fillStyle = shadeColor('#b9b0a0', s);
        ctx.fillRect(col * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
      }
    }
  } else if (theme === 'hanami') {
    // Clean Japanese stone garden tiles with warm neutral border
    ctx.fillStyle = '#cbc4bc';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const s = Math.sin(x * 0.17 + y * 0.23) * 7;
        ctx.fillStyle = shadeColor('#d3ccc4', s);
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = 'rgba(110,98,88,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    // Very sparse subtle fallen petals (accent only)
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(232,162,182,0.55)';
      const x = (Math.sin(i * 41.9) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 73.1) * 0.5 + 0.5) * 256;
      ctx.fillRect(x, y, 4, 3);
    }
  } else if (theme === 'breeze') {
    // Bright Mediterranean limestone paving
    ctx.fillStyle = '#e5e2d9';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const s = Math.sin(x * 0.11 + y * 0.19) * 5;
        ctx.fillStyle = shadeColor('#ebe8e0', s);
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = 'rgba(145,165,180,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
  } else if (theme === 'dune') {
    // Golden desert urban stone & sand drift
    ctx.fillStyle = '#e0c089';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        const s = Math.sin(x * 0.13 + y * 0.17) * 9;
        ctx.fillStyle = shadeColor('#e2c38d', s);
        ctx.fillRect(x + 1, y + 1, 62, 62);
      }
    }
    for (let i = 0; i < 450; i++) {
      const x = (Math.sin(i * 87.3) * 0.5 + 0.5) * 256;
      const y = (Math.cos(i * 51.9) * 0.5 + 0.5) * 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,210,0.18)' : 'rgba(148,104,48,0.14)';
      ctx.fillRect(x, y, 3, 2);
    }
  } else {
    return createGroundTexture(repeat);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createThemedWallTexture(base, mortar, theme = 'dust', repeatX = 1, repeatY = 1) {
  if (theme === 'rust') {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    // Corrugated vertical ribs
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, 0, 8, 256);
    }
    // Bottom rust & weathering gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(130,52,22,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Subtle yellow/black industrial stripe near base
    ctx.fillStyle = 'rgba(214,162,48,0.38)';
    ctx.fillRect(0, 214, 256, 12);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  if (theme === 'prison') {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    // Cast concrete panels with tie holes
    ctx.strokeStyle = 'rgba(40,46,54,0.34)';
    ctx.lineWidth = 3;
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(35,42,50,0.45)';
    for (let y = 32; y < 256; y += 64) {
      for (let x = 24; x < 256; x += 64) ctx.fillRect(x, y, 4, 4);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(235,242,248,0.22)');
    grad.addColorStop(0.25, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(32,38,46,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  if (theme === 'breeze') {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, 256, 256);
    // Clean whitewashed Mediterranean plaster with subtle blue base trim
    ctx.fillStyle = 'rgba(62,134,204,0.34)';
    ctx.fillRect(0, 224, 256, 12);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(140,155,170,0.08)';
      ctx.fillRect((Math.sin(i * 33.7) * 0.5 + 0.5) * 256, (Math.cos(i * 71.3) * 0.5 + 0.5) * 256, 3, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  if (theme === 'hanami') {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    // Japanese timber beams framing plaster wall panels
    ctx.fillStyle = '#5a3d2b';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 186, 256, 70);
    ctx.fillRect(0, 0, 16, 256);
    ctx.fillRect(120, 0, 14, 256);
    ctx.fillRect(240, 0, 16, 256);
    // Subtle wood plank lines on lower wainscot
    ctx.fillStyle = 'rgba(25,15,10,0.25)';
    for (let y = 200; y < 256; y += 14) ctx.fillRect(0, y, 256, 2);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  return createSandstoneTexture(base, mortar, repeatX, repeatY);
}

export function createCrateTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9f7545';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  for (let i = 0; i < 6; i++) {
    const y = i * (256 / 6);
    ctx.fillStyle = shadeColor('#9f7545', (i % 2 === 0 ? 1 : -1) * 7);
    ctx.fillRect(0, y + 1, 256, 256 / 6 - 2);
    ctx.fillStyle = 'rgba(55,35,15,0.35)';
    ctx.fillRect(0, y, 256, 2);
  }

  // Diagonal cross brace
  ctx.strokeStyle = '#79542b';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(234, 234);
  ctx.stroke();

  ctx.strokeStyle = '#b48854';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(234, 234);
  ctx.stroke();

  // Outer frame
  ctx.strokeStyle = '#6f4c27';
  ctx.lineWidth = 28;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#b68a56';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 208, 208);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSiteDecalTexture(letter = 'A', arrowDir = 'left') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.save();
  ctx.fillStyle = letter === 'B' ? '#b83226' : '#a82c26';
  ctx.shadowColor = 'rgba(120,25,20,0.45)';
  ctx.shadowBlur = 6;
  ctx.font = 'bold 148px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 102);

  ctx.strokeStyle = letter === 'B' ? '#b83226' : '#a82c26';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (arrowDir === 'right') {
    ctx.moveTo(62, 186);
    ctx.lineTo(192, 186);
    ctx.moveTo(152, 152);
    ctx.lineTo(196, 186);
    ctx.lineTo(152, 220);
  } else {
    ctx.moveTo(195, 186);
    ctx.lineTo(66, 186);
    ctx.moveTo(106, 152);
    ctx.lineTo(62, 186);
    ctx.lineTo(106, 220);
  }
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSiteADecalTexture() {
  return createSiteDecalTexture('A', 'left');
}

export function createBombZoneTexture(letter = 'A') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const isB = letter === 'B';
  ctx.strokeStyle = isB ? 'rgba(235, 92, 34, 0.88)' : 'rgba(220, 62, 34, 0.88)';
  ctx.lineWidth = 12;
  ctx.setLineDash([28, 16]);
  ctx.strokeRect(14, 14, 228, 228);
  ctx.setLineDash([]);

  ctx.fillStyle = isB ? 'rgba(235, 92, 34, 0.15)' : 'rgba(220, 62, 34, 0.15)';
  ctx.fillRect(20, 20, 216, 216);

  ctx.fillStyle = isB ? 'rgba(225, 76, 28, 0.86)' : 'rgba(205, 48, 28, 0.86)';
  ctx.font = '900 120px Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 132);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyTexture() {
  const [c, ctx] = makeCanvas(64, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#4f86cc');
  grad.addColorStop(0.35, '#76a9e3');
  grad.addColorStop(0.58, '#b8d4ee');
  grad.addColorStop(0.68, '#ebd9b8');
  grad.addColorStop(1.0, '#d9c094');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shadeColor(hex, delta) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}
