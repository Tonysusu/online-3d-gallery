import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, colorSpace = THREE.SRGBColorSpace } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Emerald-green glazed Palace Museum roof tiles (翠綠琉璃瓦)
 */
export function createGlazedTileMaterial() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#184b3e';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 16;
  const colW = 512 / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * colW;
    const grad = ctx.createLinearGradient(x, 0, x + colW, 0);
    grad.addColorStop(0.0, '#0f332a');
    grad.addColorStop(0.28, '#1f6754');
    grad.addColorStop(0.55, '#2b846b');
    grad.addColorStop(0.82, '#174f40');
    grad.addColorStop(1.0, '#0b261f');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, colW, 512);
  }

  // Horizontal tile lap seams
  const rows = 12;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillStyle = 'rgba(185, 240, 215, 0.14)';
    ctx.fillRect(0, y + 3, 512, 2);
  }

  const map = finalizeTexture(c, { repeatX: 6, repeatY: 2.5 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.26,
    metalness: 0.15,
  });
}

/**
 * Palace dougong decorative frieze band (青綠彩繪額枋)
 */
export function createFriezeTexture() {
  const c = makeCanvas(1024, 128);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#18373d';
  ctx.fillRect(0, 0, 1024, 128);

  // Top & bottom gold trim bands
  ctx.fillStyle = '#c59d52';
  ctx.fillRect(0, 0, 1024, 10);
  ctx.fillRect(0, 118, 1024, 10);

  // Deep teal & crimson traditional geometric fret motifs
  const seg = 64;
  for (let x = 0; x < 1024; x += seg) {
    ctx.fillStyle = '#1f5458';
    ctx.fillRect(x + 6, 18, seg - 12, 92);
    ctx.strokeStyle = '#d3b06b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 12, 24, seg - 24, 80);

    // Inner vermilion lozenge accent
    ctx.fillStyle = '#8b261d';
    ctx.beginPath();
    ctx.moveTo(x + seg / 2, 36);
    ctx.lineTo(x + seg - 18, 64);
    ctx.lineTo(x + seg / 2, 92);
    ctx.lineTo(x + 18, 64);
    ctx.closePath();
    ctx.fill();

    // Gold center dot
    ctx.fillStyle = '#e5c67e';
    ctx.beginPath();
    ctx.arc(x + seg / 2, 64, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { repeatX: 3, repeatY: 1 });
}

/**
 * Subtle plaster wall texture with baked vertical light gradient (top soft skylight wash -> subtle floor AO)
 */
export function createPlasterWallMaterial(hexBase, hexTop, hexBottom, repeatX = 3) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, hexTop);
  grad.addColorStop(0.28, hexBase);
  grad.addColorStop(0.84, hexBase);
  grad.addColorStop(1.0, hexBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mineral plaster grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(30,24,18,0.035)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
  }

  const map = finalizeTexture(c, { repeatX, repeatY: 1 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.88,
    metalness: 0.02,
  });
}

/**
 * Warm herringbone oak parquet museum floor
 */
export function createParquetFloorMaterial() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 22;
  const tones = ['#6e4c32', '#64442c', '#765338', '#5c3d27', '#6c4a30'];

  for (let row = 0; row < 512 / plankH + 1; row++) {
    const y = row * plankH;
    const offset = (row % 2) * (plankW / 2);
    for (let col = -1; col < 512 / plankW + 2; col++) {
      const x = col * plankW + offset;
      ctx.fillStyle = tones[(row * 7 + col * 3 + 100) % tones.length];
      ctx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      // Fine wood grain lines
      ctx.fillStyle = 'rgba(35, 20, 10, 0.14)';
      ctx.fillRect(x + 2, y + 6, plankW - 4, 1);
      ctx.fillRect(x + 2, y + 14, plankW - 4, 1);
    }
  }

  const map = finalizeTexture(c, { repeatX: 7, repeatY: 13 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.42,
    metalness: 0.06,
  });
}

/**
 * Exterior granite forecourt stone slabs with subtle wet dusk reflection feel
 */
export function createForecourtStoneMaterial() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);

  const grid = 64;
  for (let y = 0; y < 512; y += grid) {
    for (let x = 0; x < 512; x += grid) {
      const shade = 44 + ((x * 3 + y * 5) % 16);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
      ctx.fillRect(x + 2, y + 2, grid - 4, grid - 4);
    }
  }

  const map = finalizeTexture(c, { repeatX: 10, repeatY: 8 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.34,
    metalness: 0.18,
  });
}

/**
 * White marble material (漢白玉階梯與欄杆)
 */
export function createMarbleMaterial() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ece8df';
  ctx.fillRect(0, 0, 512, 512);

  // Delicate marble veins
  ctx.strokeStyle = 'rgba(175, 168, 156, 0.25)';
  for (let i = 0; i < 18; i++) {
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < 512) {
      y += 32;
      x += (Math.random() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const map = finalizeTexture(c, { repeatX: 3, repeatY: 2 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.38,
    metalness: 0.04,
  });
}

/**
 * Dark walnut / rosewood trim material (深胡桃木／紫檀木框)
 */
export function createDarkWoodMaterial(color = '#3b2417') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,215,170,0.04)';
    ctx.fillRect(0, y, 256, 2);
  }

  const map = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.06,
  });
}

/**
 * Pre-baked soft warm museum spotlight halo (zero GPU shadow overhead on mobile!)
 */
export function createWallSpotlightHaloTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 92, 12, 128, 132, 126);
  grad.addColorStop(0.0, 'rgba(255, 244, 218, 0.42)');
  grad.addColorStop(0.45, 'rgba(255, 236, 198, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 230, 185, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp traditional gold-on-lacquer plaque texture (匾額與展廳銘牌)
 */
export function createCalligraphyPlaqueTexture(text, subtitle = '', {
  bg = '#1b1d26',
  border = '#c9a359',
  textColor = '#edd292',
  width = 1024,
  height = 360,
} = {}) {
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner gilt frames
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, width - 28, height - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Main traditional serif title
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(height * 0.34)}px "Noto Serif TC", "Songti TC", "PMingLiU", Georgia, serif`;
  ctx.fillText(text, width / 2, subtitle ? height * 0.43 : height * 0.52);

  if (subtitle) {
    ctx.fillStyle = 'rgba(235, 214, 168, 0.78)';
    ctx.font = `400 ${Math.round(height * 0.11)}px "Noto Serif TC", Georgia, serif`;
    ctx.fillText(subtitle, width / 2, height * 0.75);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Clean museum wall placard texture (預留作品說明牌)
 */
export function createMuseumPlacardTexture(exhibit) {
  const c = makeCanvas(320, 180);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, 320, 180);
  ctx.strokeStyle = '#d3c8b4';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 312, 172);

  ctx.fillStyle = '#8b261d';
  ctx.fillRect(20, 22, 6, 30);

  ctx.fillStyle = '#241d17';
  ctx.font = '700 28px "Noto Serif TC", "PingFang TC", sans-serif';
  ctx.fillText(`NO.${String(exhibit.slot).padStart(2, '0')}  ${exhibit.category}`, 38, 48);

  ctx.fillStyle = '#3b3229';
  ctx.font = '500 21px "Noto Serif TC", "PingFang TC", sans-serif';
  const label = exhibit.isPlaceholder ? '作品名稱（說明牌候補）' : exhibit.title;
  ctx.fillText(label.slice(0, 14), 22, 100);

  ctx.fillStyle = '#5c5044';
  ctx.font = '400 18px "Noto Serif TC", "PingFang TC", sans-serif';
  const sub = exhibit.year || exhibit.dimensions
    ? `${exhibit.year || ''} ${exhibit.dimensions || ''}`.trim()
    : '媒材／年份／說明待補';
  ctx.fillText(sub.slice(0, 18), 22, 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
