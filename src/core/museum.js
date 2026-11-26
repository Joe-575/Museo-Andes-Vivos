import * as THREE from 'three';
import {
  andesiteStone, boardFormedConcrete, travertineStone, venetianPlaster,
  polishedConcrete, walnutWood, brushedMetal, contactShadow, linearAO,
  lightShaft, createSharpCanvas, fitText, wrapText,
} from './textures.js';

// ================= MATERIALES ARQUITECTÓNICOS DE REFERENCIA =================
export function createPalette() {
  const bronzePbr = brushedMetal('bronze', 2, 2);
  const steelPbr = brushedMetal('steel', 2, 2);
  const cortenPbr = brushedMetal('corten', 2, 2);
  return {
    andesite: new THREE.MeshStandardMaterial({ ...andesiteStone(4, 3), metalness: 0.08 }),
    andesiteDark: new THREE.MeshStandardMaterial({ ...andesiteStone(3, 3), color: 0xb8b2ac, metalness: 0.1 }),
    concreteDark: new THREE.MeshStandardMaterial({ ...boardFormedConcrete(3, 2, false), metalness: 0.05 }),
    concreteLight: new THREE.MeshStandardMaterial({ ...boardFormedConcrete(3, 2, true), metalness: 0.04 }),
    travertine: new THREE.MeshStandardMaterial({ ...travertineStone(3, 2), metalness: 0.04 }),
    plasterWarm: new THREE.MeshStandardMaterial({ ...venetianPlaster(3, 2, [218, 210, 198]), metalness: 0.03 }),
    plasterDark: new THREE.MeshStandardMaterial({ ...venetianPlaster(3, 2, [46, 44, 42]), metalness: 0.06 }),
    floorDark: new THREE.MeshStandardMaterial({ ...polishedConcrete(5, 5, true), metalness: 0.12 }),
    floorLight: new THREE.MeshStandardMaterial({ ...polishedConcrete(5, 5, false), metalness: 0.08 }),
    walnut: new THREE.MeshStandardMaterial({ ...walnutWood(2, 2), metalness: 0.04 }),
    bronze: new THREE.MeshStandardMaterial({ ...bronzePbr, metalness: 0.84 }),
    steel: new THREE.MeshStandardMaterial({ ...steelPbr, metalness: 0.78 }),
    corten: new THREE.MeshStandardMaterial({ ...cortenPbr, metalness: 0.38 }),
    // MeshStandardMaterial ligero en lugar de MeshPhysicalMaterial (mucho más veloz en ANGLE/Chrome/Edge)
    glass: new THREE.MeshStandardMaterial({
      color: 0xdbe8f0, roughness: 0.08, metalness: 0.28,
      transparent: true, opacity: 0.19, depthWrite: false,
    }),
  };
}

// ================= ILUMINACIÓN MUSEOGRÁFICA OPTIMIZADA (60 FPS EN CHROME/EDGE/FIREFOX) =================
export const SHADOW_RES = typeof window !== 'undefined' && matchMedia('(pointer:coarse)').matches ? 512 : 1024;

export function configureKeyLight(light, { size = 14, near = 1, far = 40 } = {}) {
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_RES, SHADOW_RES);
  light.shadow.camera.near = near;
  light.shadow.camera.far = far;
  light.shadow.camera.left = -size;
  light.shadow.camera.right = size;
  light.shadow.camera.top = size;
  light.shadow.camera.bottom = -size;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.028;
  return light;
}

// Textura radial suave compartida para pools de luz arquitectónica sin sobrecargar el shader con 10+ SpotLights.
let lightPoolTex = null;
function getLightPoolTex() {
  if (lightPoolTex) return lightPoolTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,244,224,0.42)');
  gr.addColorStop(0.45, 'rgba(255,236,204,0.16)');
  gr.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  lightPoolTex = new THREE.CanvasTexture(c);
  lightPoolTex.userData.keep = true;
  return lightPoolTex;
}

// Proyector museográfico en riel. Por defecto usa luminaria física + haz sutil (realLight=false)
// para evitar 10+ SpotLights en el fragment shader; activa realLight=true solo en los 1-2 acentos principales por sala.
export function museumSpot(parent, {
  from = [0, 5.2, 1.5],
  to = [0, 1.2, 0],
  color = 0xffe6c4,
  intensity = 34,
  distance = 16,
  angle = 0.42,
  penumbra = 0.78,
  castShadow = false,
  withBeam = false,
  beamOpacity = 0.04,
  realLight = false,
} = {}) {
  let spot = null;
  if (realLight) {
    spot = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 1.65);
    spot.position.set(...from);
    spot.target.position.set(...to);
    if (castShadow) {
      spot.castShadow = true;
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0005;
      spot.shadow.normalBias = 0.025;
    }
    parent.add(spot, spot.target);
  }

  // Luminaria física en techo (canister mate + lente cálida)
  const fixture = new THREE.Group();
  fixture.position.set(...from);
  fixture.lookAt(...to);
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.45, metalness: 0.72 })
  );
  housing.rotation.x = Math.PI / 2;
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.068, 10),
    new THREE.MeshBasicMaterial({ color })
  );
  lens.position.z = 0.125;
  fixture.add(housing, lens);
  parent.add(fixture);

  if (withBeam || !realLight) {
    const vFrom = new THREE.Vector3(...from);
    const vTo = new THREE.Vector3(...to);
    const dist = vFrom.distanceTo(vTo);
    const botR = Math.tan(angle * 0.65) * dist;
    const beam = lightShaft({ topR: 0.08, botR, height: dist, color, opacity: withBeam ? beamOpacity : 0.026 });
    const mid = vFrom.clone().add(vTo).multiplyScalar(0.5);
    beam.position.copy(mid);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), vTo.clone().sub(vFrom).normalize());
    parent.add(beam);
  }
  return spot || { intensity: 0, isFakeSpot: true, fixture };
}

// Pool de luz arquitectónica en el suelo bajo obras destacadas (costo casi nulo en GPU).
export function floorLightPool(x, z, radius = 2.4, color = 0xffe4bc, opacity = 0.34) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getLightPoolTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.014, z);
  return m;
}

// Luz perimetral oculta en foseado (cove lighting). Usa PointLight solo si realLight=true.
export function addCoveStrip(parent, { pos, size, color = 0xffdeb0, lightIntensity = 0, lightDist = 9, realLight = false } = {}) {
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    new THREE.MeshBasicMaterial({ color })
  );
  strip.position.set(...pos);
  parent.add(strip);
  if (realLight && lightIntensity > 0) {
    const pl = new THREE.PointLight(color, lightIntensity, lightDist, 1.8);
    pl.position.set(pos[0], pos[1] - 0.18, pos[2]);
    parent.add(pl);
    return pl;
  }
  return strip;
}

// ================= MOBILIARIO, ZÓCALOS, VITRINAS Y SEÑALÉTICA ARQUITECTÓNICA =================

// Banca integrada de galería (monolito de basalto/hormigón + asiento de nogal andino con bisel).
export function galleryBench(pal, { length = 2.6, depth = 0.62, height = 0.46 } = {}) {
  const g = new THREE.Group();
  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.24, height - 0.08, depth - 0.14), pal.andesite);
  baseL.position.set(-length * 0.34, (height - 0.08) / 2, 0);
  baseL.castShadow = baseL.receiveShadow = true;
  const baseR = baseL.clone();
  baseR.position.x = length * 0.34;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(length, 0.085, depth), pal.walnut);
  seat.position.y = height - 0.042;
  seat.castShadow = seat.receiveShadow = true;
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(length + 0.008, 0.014, depth + 0.008), pal.bronze);
  inlay.position.y = height - 0.086;
  g.add(contactShadow(length * 0.56, 0.46), baseL, baseR, seat, inlay);
  return g;
}

// Plinto museográfico monolítico con zócalo retranqueado (shadow-gap) e indicador de lectura discreto en bronce.
export function museumPlinth(pal, {
  w = 1.35, h = 0.96, d = 1.35, material = null, read = false, withVitrine = false, vitrineH = 1.25,
} = {}) {
  const g = new THREE.Group();
  const mat = material || pal.andesite;
  // Zócalo retranqueado oscuro (shadow-reveal)
  const reveal = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.12, 0.08, d - 0.12),
    new THREE.MeshStandardMaterial({ color: 0x0e0d0c, roughness: 0.95 })
  );
  reveal.position.y = 0.04;
  // Cuerpo principal
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.1, d), mat);
  body.position.y = 0.08 + (h - 0.1) / 2;
  body.castShadow = body.receiveShadow = true;
  // Remate superior con filete en bronce patinado
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.024, d + 0.02), pal.bronze);
  cap.position.y = h - 0.01;

  // Indicador discreto de lectura empotrado en el canto frontal (sustituye los cristales flotantes de videojuego)
  const statusMat = new THREE.MeshBasicMaterial({ color: read ? 0x67b887 : 0xd4a45a });
  const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.014), statusMat);
  statusBar.position.set(0, h - 0.01, d / 2 + 0.016);

  g.add(contactShadow(Math.max(w, d) * 0.82, 0.52), reveal, body, cap, statusBar);

  if (withVitrine) {
    const vit = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, vitrineH, d - 0.08), pal.glass);
    vit.position.y = h + vitrineH / 2;
    const edgeMat = pal.steel;
    const t = 0.016;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(t, vitrineH, t), edgeMat);
      post.position.set(sx * (w - 0.08) / 2, h + vitrineH / 2, sz * (d - 0.08) / 2);
      g.add(post);
    });
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.018, d - 0.06), edgeMat);
    topRim.position.y = h + vitrineH;
    g.add(vit, topRim);
  }

  return { group: g, statusMat, topY: h };
}

// Placa arquitectónica de número de sala en bajorrelieve (ej. "01 · GIGANTES DE FUEGO").
export function roomNumberPlaque(num, title, subtitle = '', { dark = true } = {}) {
  const { tex, redraw } = createSharpCanvas(512, 220, 2);
  redraw((g, w, h) => {
    g.fillStyle = dark ? '#1d1b1a' : '#d5cdc0';
    g.fillRect(0, 0, w, h);
    // Filete fino de latón
    g.strokeStyle = dark ? 'rgba(176,142,92,0.5)' : 'rgba(62,54,44,0.35)';
    g.lineWidth = 2;
    g.strokeRect(14, 14, w - 28, h - 28);

    // Número monumental con efecto tallado en bajorrelieve (sombra superior + brillo inferior)
    g.textAlign = 'left';
    g.font = '700 104px "Cormorant Garamond", Georgia, serif';
    g.fillStyle = dark ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.55)';
    g.fillText(num, 30, 128);
    g.fillStyle = dark ? '#c29c62' : '#3a342e';
    g.fillText(num, 32, 130);

    // Separador vertical
    g.fillStyle = dark ? 'rgba(194,156,98,0.45)' : 'rgba(58,52,46,0.3)';
    g.fillRect(164, 44, 1.5, 132);

    // Título editorial y subtítulo técnico
    g.fillStyle = dark ? '#b8955c' : '#6c5a42';
    g.font = '600 12px "IBM Plex Mono", Inter, monospace';
    fitText(g, 'SALA DE EXPOSICIÓN · ANDES VIVOS', 186, 68, 294);
    g.fillStyle = dark ? '#efe7da' : '#1e1c1a';
    g.font = '700 32px "Cormorant Garamond", Georgia, serif';
    fitText(g, title, 186, 112, 294);
    g.fillStyle = dark ? '#a69d92' : '#585149';
    g.font = '500 13px Inter, sans-serif';
    wrapText(g, subtitle, 186, 140, 294, 19, 2);
  });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.92, 0.045),
    [
      new THREE.MeshStandardMaterial({ color: dark ? 0x262321 : 0xbfb6a8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: dark ? 0x262321 : 0xbfb6a8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: dark ? 0x262321 : 0xbfb6a8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: dark ? 0x262321 : 0xbfb6a8, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.85 }),
    ]
  );
  mesh.castShadow = true;
  return mesh;
}

// Cédula museográfica editorial (retícula suiza, sin bordes neón, voz de curador real).
export function createEditorialPlacard({
  code = 'AV·00.01',
  title = '',
  meta = '',
  body = '',
  footnote = '',
  dark = false,
  w = 520,
  h = 340,
} = {}) {
  const { tex, redraw } = createSharpCanvas(w, h, 2);
  redraw(g => {
    g.fillStyle = dark ? '#191716' : '#f1ebe0';
    g.fillRect(0, 0, w, h);
    // Sutil textura de papel algodón / pizarra
    g.fillStyle = dark ? 'rgba(255,255,255,0.018)' : 'rgba(60,48,32,0.025)';
    for (let i = 0; i < 180; i++) g.fillRect((i * 73) % w, (i * 41) % h, 2, 2);

    // Línea superior editorial fina
    g.fillStyle = dark ? '#b8945c' : '#8a6b3e';
    g.fillRect(32, 28, 42, 2.5);

    g.textAlign = 'left';
    g.fillStyle = dark ? '#b8945c' : '#7b6038';
    g.font = '600 13px "IBM Plex Mono", Inter, monospace';
    fitText(g, code, 86, 34, w - 120);

    g.fillStyle = dark ? '#f3ece0' : '#1b1917';
    g.font = '700 30px "Cormorant Garamond", Georgia, serif';
    fitText(g, title, 32, 78, w - 64);

    if (meta) {
      g.fillStyle = dark ? '#a69d92' : '#5f574e';
      g.font = '500 13px "IBM Plex Mono", Inter, monospace';
      fitText(g, meta, 32, 104, w - 64);
    }

    g.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(27,25,23,0.14)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(32, 122); g.lineTo(w - 32, 122); g.stroke();

    g.fillStyle = dark ? '#ddd5c8' : '#2f2b27';
    g.font = '400 15.5px Inter, sans-serif';
    wrapText(g, body, 32, 154, w - 64, 24, 6);

    if (footnote) {
      g.fillStyle = dark ? '#b8945c' : '#7b6038';
      g.font = '600 12px "IBM Plex Mono", Inter, monospace';
      fitText(g, footnote, 32, h - 24, w - 64);
    }
  });
  return tex;
}

// Atril de lectura inclinado de museo (acero pavonado + placa editorial).
export function editorialLectern(pal, placardOpts, { height = 1.02 } = {}) {
  const g = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.42), pal.steel);
  foot.position.y = 0.015;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.055, height, 0.055), pal.steel);
  stem.position.y = height / 2; stem.castShadow = true;
  const head = new THREE.Group();
  head.position.set(0, height + 0.03, 0.04);
  head.rotation.x = -0.58;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.024), pal.bronze);
  plate.castShadow = true;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.42),
    new THREE.MeshStandardMaterial({ map: createEditorialPlacard(placardOpts), roughness: 0.65 })
  );
  face.position.z = 0.014;
  head.add(plate, face);
  g.add(contactShadow(0.42, 0.35), foot, stem, head);
  return g;
}

// Cuadro fotográfico museográfico con paspartú de algodón, marco fino de nogal y ficha editorial inferior.
const wikiUrlCache = {};
export function museumPhotoFrame(pal, item, isAlive, {
  width = 2.2, height = 1.68, darkMat = false,
} = {}) {
  const { tex, redraw } = createSharpCanvas(640, 488, 1.6);
  const paint = img => {
    if (!isAlive()) return;
    redraw((g, w, h) => {
      // Paspartú de papel algodón o pizarra museográfica
      g.fillStyle = darkMat ? '#191817' : '#efe9df';
      g.fillRect(0, 0, w, h);

      const px = 34, py = 30, pw = w - 68, ph = 324;
      // Bisel interno del paspartú
      g.fillStyle = darkMat ? '#0e0d0c' : '#d5cdc0';
      g.fillRect(px - 2, py - 2, pw + 4, ph + 4);

      if (img) {
        const ir = img.width / img.height, tr = pw / ph;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
        else { sh = img.width / tr; sy = (img.height - sh) / 2; }
        g.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
      } else {
        // Silueta fotográfica monocroma mientras carga Wikipedia
        const gr = g.createLinearGradient(0, py, 0, py + ph);
        gr.addColorStop(0, '#2a2c30'); gr.addColorStop(0.65, '#4c4640'); gr.addColorStop(1, '#1c1a18');
        g.fillStyle = gr; g.fillRect(px, py, pw, ph);
        g.fillStyle = '#24211f';
        g.beginPath(); g.moveTo(px + 40, py + ph); g.lineTo(px + pw * 0.45, py + 88); g.lineTo(px + pw * 0.56, py + 88); g.lineTo(px + pw - 40, py + ph); g.closePath(); g.fill();
      }

      // Ficha editorial izquierda (retícula suiza)
      g.textAlign = 'left';
      g.fillStyle = darkMat ? '#b8945c' : '#7b6038';
      g.font = '600 11.5px "IBM Plex Mono", Inter, monospace';
      fitText(g, item.code || 'ARCHIVO FOTOGRÁFICO · COLECCIÓN ANDES VIVOS', px, py + ph + 30, pw);

      g.fillStyle = darkMat ? '#f2eadc' : '#1b1917';
      g.font = '700 23px "Cormorant Garamond", Georgia, serif';
      fitText(g, item.titulo, px, py + ph + 58, pw);

      g.fillStyle = darkMat ? '#9d958b' : '#575049';
      g.font = '400 13px Inter, sans-serif';
      fitText(g, item.sub, px, py + ph + 82, pw);
    });
  };
  paint(null);
  const loadUrl = url => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => paint(im);
    im.src = url;
  };
  if (item.wiki) {
    if (wikiUrlCache[item.wiki]) loadUrl(wikiUrlCache[item.wiki]);
    else {
      fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.wiki)}`)
        .then(r => r.json())
        .then(d => {
          const url = d?.thumbnail?.source;
          if (!url) return;
          wikiUrlCache[item.wiki] = url;
          loadUrl(url);
        })
        .catch(() => {});
    }
  }

  const grp = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.065), pal.walnut);
  frame.castShadow = true;
  const innerRim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, height + 0.03, 0.07), pal.bronze);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.02 })
  );
  art.position.z = 0.037;
  grp.add(frame, innerRim, art);
  return grp;
}

// Aplica tiras de AO en la base de un conjunto de paredes rectangulares o poligonales.
export function addBaseboardAO(parent, x, z, length, rotY = 0, opacity = 0.5) {
  const ao = linearAO(length, 0.85, opacity);
  ao.rotation.x = -Math.PI / 2;
  ao.rotation.z = rotY;
  ao.position.set(x, 0.011, z);
  parent.add(ao);
  return ao;
}
