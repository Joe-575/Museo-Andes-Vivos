import * as THREE from 'three';

// Caché global de texturas PBR procedurales con mapas de color, normales y rugosidad reales.
// Marcadas con userData.keep para no regenerarlas ni destruirlas al cambiar de sala.
const cache = {};

// Generador determinista rápido para ruido mineral orgánico sin patrones repetitivos artificiales.
function hash2(x, y, seed = 1) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u, v, period, seed) {
  const x = u * period, y = v * period;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period, y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function fbmTile(u, v, basePeriod = 4, octaves = 4, seed = 1) {
  let val = 0, amp = 0.5, norm = 0, p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    val += tileNoise(u, v, p, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return val / norm;
}

function configureTex(tex, repeat, srgb) {
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.userData.keep = true;
  return tex;
}

function makeCanvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return configureTex(new THREE.CanvasTexture(c), repeat, srgb);
}

// Convierte un campo de alturas [0..1] (Float32Array) en un NormalMap tangente real (Sobel envolvente).
function heightToNormalTex(height, w, h, strength = 2.4, repeat = [1, 1]) {
  const data = new Uint8Array(w * h * 4);
  const at = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1), tc = at(x, y - 1), tr = at(x + 1, y - 1);
      const ml = at(x - 1, y), mr = at(x + 1, y);
      const bl = at(x - 1, y + 1), bc = at(x, y + 1), br = at(x + 1, y + 1);
      const dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      let nx = -dx * strength, ny = -dy * strength, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * w + x) * 4;
      data[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.needsUpdate = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return configureTex(tex, repeat, false);
}

// Construye un paquete PBR completo (map, normalMap, roughnessMap) a partir de una función por píxel.
function buildPBR(key, size, repeat, normalStrength, pixelFn) {
  if (cache[key]) return cache[key];
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const out = { r: 0, g: 0, b: 0, h: 0.5, rough: 0.8 };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      pixelFn(u, v, x, y, out);
      const i = y * size + x, p = i * 4;
      colorData[p] = Math.max(0, Math.min(255, Math.round(out.r)));
      colorData[p + 1] = Math.max(0, Math.min(255, Math.round(out.g)));
      colorData[p + 2] = Math.max(0, Math.min(255, Math.round(out.b)));
      colorData[p + 3] = 255;
      const rv = Math.max(0, Math.min(255, Math.round(out.rough * 255)));
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rv;
      roughData[p + 3] = 255;
      height[i] = out.h;
    }
  }

  const map = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  map.needsUpdate = true;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  configureTex(map, repeat, true);

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.needsUpdate = true;
  roughnessMap.generateMipmaps = true;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  configureTex(roughnessMap, repeat, false);

  const normalMap = heightToNormalTex(height, size, size, normalStrength, repeat);
  return (cache[key] = { map, normalMap, roughnessMap, roughness: 1.0, normalScale: new THREE.Vector2(1, 1) });
}

// 1. Piedra andesita tallada / sillería volcánica oscura (poros, juntas irregulares, patina húmeda).
export function andesiteStone(repeatX = 4, repeatY = 4) {
  return buildPBR(`andesite_${repeatX}_${repeatY}`, 256, [repeatX, repeatY], 3.2, (u, v, _x, _y, o) => {
    const rows = 4, row = Math.floor(v * rows);
    const colShift = (row % 2) * 0.37 + (row % 3) * 0.19;
    const cols = 2;
    const cu = (u * cols + colShift) % 1;
    const cv = (v * rows) % 1;
    const blockId = Math.floor((u * cols + colShift) % cols) + row * 7;
    const blockTone = (hash2(blockId, row, 11) - 0.5) * 14;

    const n1 = fbmTile(u, v, 6, 4, 3);
    const n2 = fbmTile(u, v, 24, 3, 29);
    const pore = tileNoise(u, v, 64, 53);
    const edgeH = Math.min(cv, 1 - cv), edgeV = Math.min(cu, 1 - cu);
    const seam = Math.min(edgeH * 1.4, edgeV) < 0.022 ? 1 : 0;
    const bevel = Math.min(1, Math.min(edgeH * 1.4, edgeV) / 0.065);

    const base = 42 + blockTone + (n1 - 0.5) * 20 + (n2 - 0.5) * 14 - (pore < 0.16 ? 12 : 0);
    const shade = seam ? 0.42 : 0.86 + bevel * 0.14;
    o.r = base * 1.03 * shade;
    o.g = base * 0.99 * shade;
    o.b = base * 0.95 * shade;
    o.h = seam ? 0.05 : 0.35 + bevel * 0.25 + n1 * 0.22 + n2 * 0.18 - (pore < 0.16 ? 0.14 : 0);
    o.rough = seam ? 0.96 : 0.72 + (1 - n1) * 0.18 + (pore < 0.16 ? 0.1 : 0);
  });
}

// 2. Hormigón visto entablado (estilo Tadao Ando / Zumthor: juntas de cimbra, conos metálicos, grano mineral).
export function boardFormedConcrete(repeatX = 3, repeatY = 2, light = false) {
  const key = `concrete_${repeatX}_${repeatY}_${light ? 'L' : 'D'}`;
  return buildPBR(key, 256, [repeatX, repeatY], 2.2, (u, v, _x, _y, o) => {
    const planks = 6;
    const pIdx = Math.floor(v * planks);
    const pv = (v * planks) % 1;
    const pTone = (hash2(pIdx, 3, 71) - 0.5) * 10;
    const grain = fbmTile(u, v * 0.35, 8, 4, 19);
    const fine = fbmTile(u, v, 32, 3, 41);
    const streak = fbmTile(u * 2, v * 0.25, 4, 3, 83);
    const seam = pv < 0.026 || pv > 0.974;
    const panelJoint = Math.abs((u * 2) % 1 - 0.5) > 0.493;

    // Conos de encofrado (tie-rod holes) espaciados discretamente
    const tu = ((u * 2) % 1) - 0.5, tv = ((v * 2) % 1) - 0.5;
    const tieDist = Math.hypot(tu, tv);
    const isTie = tieDist < 0.022;

    const mid = light ? 186 : 112;
    let val = mid + pTone + (grain - 0.5) * 18 + (fine - 0.5) * 10 + (streak - 0.5) * 10;
    if (seam || panelJoint) val *= 0.76;
    if (isTie) val *= 0.56;

    o.r = val * 1.02;
    o.g = val * 1.0;
    o.b = val * 0.96;
    o.h = isTie ? 0.08 : (seam || panelJoint) ? 0.22 : 0.55 + (grain - 0.5) * 0.16 + (fine - 0.5) * 0.12;
    o.rough = (seam || isTie) ? 0.94 : (light ? 0.66 : 0.72) + (1 - grain) * 0.18;
  });
}

// 3. Travertino mineral poroso con bandas sedimentarias horizontales.
export function travertineStone(repeatX = 3, repeatY = 3) {
  return buildPBR(`trav_${repeatX}_${repeatY}`, 256, [repeatX, repeatY], 2.1, (u, v, _x, _y, o) => {
    const warp = fbmTile(u, v, 4, 3, 61) * 0.14;
    const band = Math.sin((v + warp) * Math.PI * 12) * 0.5 + 0.5;
    const n1 = fbmTile(u, v * 3, 8, 4, 67);
    const pit = tileNoise(u * 2.5, v * 1.2, 48, 79);
    const isPit = pit < 0.13 && band < 0.55;
    const jv = (v * 3) % 1, ju = (u * 2 + (Math.floor(v * 3) % 2) * 0.5) % 1;
    const seam = jv < 0.015 || ju < 0.012;

    let r = 212 + (band - 0.5) * 20 + (n1 - 0.5) * 16;
    let g = 200 + (band - 0.5) * 19 + (n1 - 0.5) * 14;
    let b = 180 + (band - 0.5) * 17 + (n1 - 0.5) * 12;
    if (isPit) { r *= 0.78; g *= 0.76; b *= 0.73; }
    if (seam) { r *= 0.65; g *= 0.64; b *= 0.62; }
    o.r = r; o.g = g; o.b = b;
    o.h = seam ? 0.1 : isPit ? 0.18 : 0.65 + band * 0.12 + (n1 - 0.5) * 0.12;
    o.rough = seam ? 0.95 : isPit ? 0.92 : 0.52 + (1 - band) * 0.18;
  });
}

// 4. Estuco veneciano / cal mineral mate con veladuras de llana.
export function venetianPlaster(repeatX = 3, repeatY = 2, tint = [212, 204, 191]) {
  const key = `plaster_${repeatX}_${repeatY}_${tint.join('_')}`;
  return buildPBR(key, 256, [repeatX, repeatY], 1.15, (u, v, _x, _y, o) => {
    const cloud = fbmTile(u, v, 4, 4, 97);
    const trowel = fbmTile(u * 1.4, v * 0.7, 10, 3, 103);
    const micro = tileNoise(u, v, 64, 109);
    const k = 0.88 + cloud * 0.16 + (trowel - 0.5) * 0.08 + (micro - 0.5) * 0.03;
    o.r = tint[0] * k;
    o.g = tint[1] * k;
    o.b = tint[2] * k;
    o.h = 0.5 + (trowel - 0.5) * 0.2 + (micro - 0.5) * 0.08;
    o.rough = 0.54 + (1 - trowel) * 0.24;
  });
}

// 5. Piso de concreto pulido mineral con juntas de dilatación y reflejos difusos orgánicos.
export function polishedConcrete(repeatX = 5, repeatY = 5, dark = true) {
  const key = `pconc_${repeatX}_${repeatY}_${dark ? 'D' : 'L'}`;
  return buildPBR(key, 256, [repeatX, repeatY], 1.5, (u, v, _x, _y, o) => {
    const tiles = 2;
    const tu = (u * tiles) % 1, tv = (v * tiles) % 1;
    const tId = Math.floor(u * tiles) + Math.floor(v * tiles) * 3;
    const tVar = (hash2(tId, 5, 131) - 0.5) * 8;
    const seam = tu < 0.012 || tv < 0.012;
    const cloud = fbmTile(u, v, 5, 4, 137);
    const wear = fbmTile(u, v, 3, 3, 149);
    const speck = tileNoise(u, v, 64, 157);

    const base = (dark ? 52 : 168) + tVar + (cloud - 0.5) * 16 + (speck > 0.86 ? 9 : speck < 0.12 ? -8 : 0);
    const s = seam ? 0.52 : 1.0;
    o.r = base * 1.02 * s;
    o.g = base * 1.0 * s;
    o.b = base * 0.97 * s;
    o.h = seam ? 0.1 : 0.6 + (cloud - 0.5) * 0.1 + (speck - 0.5) * 0.06;
    // Variación real de rugosidad: zonas bruñidas por el tránsito (0.28) vs áreas más mate (0.56)
    o.rough = seam ? 0.92 : (dark ? 0.3 : 0.36) + wear * 0.24 + (1 - cloud) * 0.08;
  });
}

// 6. Madera noble de nogal andino con veta natural aceitada mate.
export function walnutWood(repeatX = 2, repeatY = 2) {
  return buildPBR(`walnut_${repeatX}_${repeatY}`, 256, [repeatX, repeatY], 1.6, (u, v, _x, _y, o) => {
    const warp = fbmTile(u, v * 0.5, 4, 3, 173) * 0.25;
    const rings = Math.sin((v * 14 + warp * 8) * Math.PI) * 0.5 + 0.5;
    const fine = fbmTile(u * 0.4, v * 3, 16, 3, 181);
    const plank = (v * 4) % 1;
    const seam = plank < 0.018;
    const k = (seam ? 0.45 : 1) * (0.76 + rings * 0.28 + (fine - 0.5) * 0.14);
    o.r = 96 * k;
    o.g = 64 * k;
    o.b = 44 * k;
    o.h = seam ? 0.12 : 0.55 + rings * 0.14 + (fine - 0.5) * 0.12;
    o.rough = seam ? 0.9 : 0.44 + (1 - rings) * 0.2;
  });
}

// 7. Metal cepillado con pátina sutil (bronce envejecido o acero pavonado).
export function brushedMetal(kind = 'bronze', repeatX = 2, repeatY = 2) {
  const key = `metal_${kind}_${repeatX}_${repeatY}`;
  const baseCol = kind === 'bronze' ? [164, 132, 86] : kind === 'corten' ? [118, 60, 38] : [64, 68, 74];
  return buildPBR(key, 128, [repeatX, repeatY], 1.0, (u, v, _x, _y, o) => {
    const brush = fbmTile(u * 0.3, v * 6, 12, 3, kind === 'bronze' ? 211 : 223);
    const patina = fbmTile(u, v, 4, 3, 229);
    const k = 0.82 + brush * 0.24 + (patina - 0.5) * 0.16;
    o.r = baseCol[0] * k;
    o.g = baseCol[1] * k;
    o.b = baseCol[2] * k;
    o.h = 0.5 + (brush - 0.5) * 0.22;
    o.rough = kind === 'corten'
      ? 0.68 + patina * 0.22
      : 0.26 + patina * 0.2 + (1 - brush) * 0.12;
  });
}

// Compatibilidad limpia con referencias previas
export const stoneFloor = (rx = 6, ry = 6) => polishedConcrete(rx, ry, true);
export const wallPlaster = (rx = 4, ry = 2) => venetianPlaster(rx, ry);
export const woodGrain = (rx = 2, ry = 2) => walnutWood(rx, ry);

// Textura de magma orgánico con corteza basáltica oscura (contenido, sin neón saturado).
export function magmaFlow(repeatX = 2, repeatY = 2) {
  const key = `magma_${repeatX}_${repeatY}`;
  if (cache[key]) return cache[key];
  const tex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#180907'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const x = (i * 61) % w, y = (i * 97) % h, r = 14 + (i % 5) * 11;
      const gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, '#ffba52');
      gr.addColorStop(0.35, '#cc4414');
      gr.addColorStop(0.75, '#421208');
      gr.addColorStop(1, 'rgba(24,9,7,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // Costras oscuras de lava enfriada
    for (let i = 0; i < 90; i++) {
      const x = (i * 83) % w, y = (i * 47) % h;
      g.fillStyle = 'rgba(18,12,11,0.58)';
      g.beginPath(); g.ellipse(x, y, 8 + (i % 10), 4 + (i % 6), i * 0.5, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [repeatX, repeatY] });
  return (cache[key] = tex);
}

// Sombra suave de contacto (Ambient Occlusion radial bajo pedestales, bancas y vitrinas).
let aoMat = null;
export function contactShadow(radius = 1.45, opacity = 0.55) {
  if (!aoMat) {
    const tex = makeCanvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      gr.addColorStop(0, 'rgba(5,4,3,0.78)');
      gr.addColorStop(0.45, 'rgba(5,4,3,0.42)');
      gr.addColorStop(0.78, 'rgba(5,4,3,0.12)');
      gr.addColorStop(1, 'rgba(5,4,3,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, { repeat: [1, 1] });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    aoMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, depthWrite: false });
    aoMat.userData.keep = true;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), aoMat.clone());
  m.material.opacity = opacity;
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

// Tira de oclusión ambiental lineal (encuentro muro-piso o esquina vertical) para peso arquitectónico real.
let linearAoTex = null;
export function linearAO(length = 8, width = 0.9, opacity = 0.52) {
  if (!linearAoTex) {
    linearAoTex = makeCanvasTex(32, 64, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(4,3,2,0.82)');
      gr.addColorStop(0.35, 'rgba(4,3,2,0.34)');
      gr.addColorStop(1, 'rgba(4,3,2,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, { repeat: [1, 1] });
    linearAoTex.wrapS = linearAoTex.wrapT = THREE.ClampToEdgeWrapping;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(length, width),
    new THREE.MeshBasicMaterial({ map: linearAoTex, transparent: true, opacity, depthWrite: false })
  );
  return m;
}

// Haz volumétrico realista con shader Fresnel + atenuación vertical (cero bordes duros de cilindro).
export function lightShaft({ topR = 1.1, botR = 3.2, height = 9.0, color = 0xffe8c4, opacity = 0.08 } = {}) {
  const geo = new THREE.CylinderGeometry(topR, botR, height, 32, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.85);
        float topFade = smoothstep(1.0, 0.82, vUv.y);
        float botFade = smoothstep(0.0, 0.42, vUv.y);
        float alpha = edge * topFade * botFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.setOpacity = v => { mat.uniforms.uOpacity.value = v; };
  return mesh;
}

// Lienzo HiDPI con filtrado anisotrópico 8x (tipografía editorial nítida en cualquier ángulo).
export function createSharpCanvas(w, h, scale = 1.6, { mipmaps = true } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = mipmaps;
  tex.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return { c, g, tex, redraw: fn => { g.save(); fn(g, w, h); g.restore(); tex.needsUpdate = true; } };
}

export function fitText(g, text, x, y, maxW) {
  const str = String(text ?? '');
  if (!maxW) { g.fillText(str, x, y); return; }
  const prevFont = g.font;
  const w = g.measureText(str).width;
  if (w > maxW) {
    const m = prevFont.match(/(\d+(?:\.\d+)?)px/);
    if (m) {
      const origPx = parseFloat(m[1]);
      const newPx = Math.max(9, origPx * (maxW / w) * 0.97);
      g.font = prevFont.replace(m[0], `${newPx.toFixed(1)}px`);
    }
  }
  g.fillText(str, x, y, maxW);
  g.font = prevFont;
}

export function wrapText(g, text, x, y, maxW, lineH, maxLines = 4) {
  const words = String(text ?? '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (g.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  lines.slice(0, maxLines).forEach((ln, i) => fitText(g, ln, x, y + i * lineH, maxW));
}
