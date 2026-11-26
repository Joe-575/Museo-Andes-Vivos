import * as THREE from 'three';
import { classify, record, label } from '../core/signs.js';
import { emitter, softDot } from '../core/fx.js';
import { addSpatialSource, setLensAmbience, sfxLens, sfxQuake } from '../core/ambience.js';
import { magmaFlow, contactShadow, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, galleryBench,
  museumPlinth, roomNumberPlaque, createEditorialPlacard,
  editorialLectern, museumPhotoFrame,
} from '../core/museum.js';

const R0 = 4.6;
const DECK_Y = 21.5;

const relief = (x, z) => {
  const d = Math.hypot(x, z), ang = Math.atan2(z, x);
  const cone = Math.max(0, 1 - d / 42) ** 1.54 * 27.8;
  const gullies = (Math.sin(ang * 9 + d * 0.09) * 0.72 + Math.cos(ang * 14 - d * 0.06) * 0.38) * Math.min(1, d / 10) * Math.max(0, 1 - d / 48);
  const rimAsym = d > 3.5 && d < 9 ? Math.sin(ang + 0.6) * 0.9 * (1 - Math.abs(d - 5.5) / 3.5) : 0;
  const n = Math.sin(x * 0.17) * Math.cos(z * 0.15) * 1.1 + Math.sin(x * 0.07 + z * 0.08) * 1.7;
  return cone + gullies + rimAsym + n * (d > 11 ? 0.95 : 0.25) - Math.max(0, R0 - d) * 2.4;
};
const ground = () => DECK_Y;

const LENTES = {
  cientifico: {
    bg: new THREE.Color(0x0f1b28),
    sun: new THREE.Color(0xcbdcf0),
    hemi: new THREE.Color(0x6e88a6),
    sky: new THREE.Color(0xffffff),
    theme: { accent: '#7da8c9', accent2: '#c45e32', fade: '#0f1b28' },
  },
  cultural: {
    bg: new THREE.Color(0x211512),
    sun: new THREE.Color(0xf2bc86),
    hemi: new THREE.Color(0xb87e54),
    sky: new THREE.Color(0xf0b284),
    theme: { accent: '#c99b5b', accent2: '#c4582a', fade: '#211512' },
  },
};

const FOTOS_MIRADOR = [
  {
    id: 'foto_s1_erupcion', wiki: 'Volcán_Tungurahua', code: 'AV·01.A1 · DENOTACIÓN GEOFÍSICA',
    titulo: 'Tungurahua · Ciclo eruptivo 1999–2016',
    sub: 'Columna de tefra, flujos piroclásticos y monitoreo continuo',
    ficha: 'Denotación científica: el Tungurahua (5 023 m) es un estratovolcán andesítico. Entre 1999 y 2016 su actividad fue registrada por el IG-EPN junto a una red ejemplar de vigías comunitarios.',
  },
  {
    id: 'foto_s1_chimborazo', wiki: 'Volcán_Chimborazo', code: 'AV·01.A2 · CONNOTACIÓN ANDINA',
    titulo: 'Taita Chimborazo y Mama Tungurahua',
    sub: 'Parentesco simbólico de las montañas en la memoria Puruhá',
    ficha: 'Connotación cultural: en la tradición Puruhá y Salasaka, las cumbres poseen carácter, género y vínculo familiar. Taita Chimborazo y Mama Tungurahua sostienen un diálogo milenario sobre el callejón interandino.',
  },
];

function crearTexturaEstela() {
  const { tex, redraw } = createSharpCanvas(540, 620, 2);
  redraw((g, w, h) => {
    g.fillStyle = '#1b1918'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8945c'; g.fillRect(36, 36, 48, 2.5);
    g.textAlign = 'left';
    g.fillStyle = '#b8945c'; g.font = '600 13px "IBM Plex Mono", monospace';
    fitText(g, 'AV·01.02 · FERDINAND DE SAUSSURE', 98, 42, w - 134);

    g.fillStyle = '#a0978c'; g.font = '500 13px "IBM Plex Mono", monospace';
    fitText(g, 'SIGNIFICANTE · FORMA MATERIAL (SONIDOS Y LETRAS)', 36, 114, w - 72);
    g.fillStyle = '#f3ece0'; g.font = '600 54px "Cormorant Garamond", Georgia, serif';
    fitText(g, '«Tungurahua»', 36, 180, w - 72);
    g.fillStyle = '#bfb5a8'; g.font = '400 16px "IBM Plex Mono", monospace';
    fitText(g, '/ tun - gu - RA - wa / · Kichwa: Tunkurawa', 36, 222, w - 72);

    // Filete divisorio saussureano en bronce
    g.fillStyle = '#b8945c'; g.fillRect(36, 286, w - 72, 2);
    g.fillStyle = '#b8945c'; g.font = '500 12px "IBM Plex Mono", monospace';
    fitText(g, 'BARRA DE SIGNIFICACIÓN · UNIÓN INDIVISIBLE DEL SIGNO', 36, 312, w - 72);

    g.fillStyle = '#c88c5c'; g.font = '500 13px "IBM Plex Mono", monospace';
    fitText(g, 'SIGNIFICADO · CONCEPTO MENTAL', 36, 378, w - 72);
    g.fillStyle = '#f3ece0'; g.font = '600 46px "Cormorant Garamond", Georgia, serif';
    fitText(g, '«Garganta de fuego»', 36, 438, w - 72);
    g.fillStyle = '#bfb5a8'; g.font = '400 16px Inter, sans-serif';
    fitText(g, 'tunku (garganta) + rawra (ardiente / incandescente)', 36, 480, w - 72);

    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(36, 540, w - 72, 1);
    g.fillStyle = '#b8945c'; g.font = '600 12px "IBM Plex Mono", monospace';
    fitText(g, 'SELECCIONA LA ESTELA PARA SEPARAR SIGNIFICANTE Y SIGNIFICADO', 36, 576, w - 72);
  });
  return tex;
}

function crearTexturaTextil() {
  const { tex, redraw } = createSharpCanvas(320, 160, 2);
  redraw((g, w, h) => {
    const bandas = ['#6c241b', '#a87c32', '#223e54', '#ded2bc', '#6c241b', '#2b4d3a', '#a87c32', '#6c241b'];
    bandas.forEach((b, i) => { g.fillStyle = b; g.fillRect(0, i * 20, w, 20); });
    // Trama tejida realista
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
    g.fillStyle = '#e6dac4';
    for (let x = 10; x < w; x += 28) {
      g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 9, 70); g.lineTo(x + 18, 80); g.lineTo(x + 9, 90); g.closePath(); g.fill();
    }
  });
  return tex;
}

function crearTexturaRegla() {
  const { tex, redraw } = createSharpCanvas(140, 280, 2);
  redraw(g => {
    g.fillStyle = '#dde2e5'; g.fillRect(0, 0, 140, 280);
    g.fillStyle = '#6c665f'; g.fillRect(0, 182, 140, 98);
    g.strokeStyle = '#22262a'; g.fillStyle = '#22262a'; g.lineWidth = 2.5; g.font = '600 16px "IBM Plex Mono", monospace';
    for (let i = 1; i <= 6; i++) {
      const y = 262 - i * 38;
      g.beginPath(); g.moveTo(12, y); g.lineTo(48, y); g.stroke();
      fitText(g, `${i * 2} mm`, 56, y + 5, 72);
    }
  });
  return tex;
}

function crearVolcanEsculpido({ x, z, radio, altura, tipo }) {
  const geo = new THREE.PlaneGeometry(radio * 2, radio * 2, 44, 44);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), col = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const vx = P.getX(i), vz = -P.getY(i), r = Math.hypot(vx, vz), a = Math.atan2(vz, vx);
    let h = 0;
    if (tipo === 'cotopaxi') {
      const cone = Math.max(0, 1 - r / radio) ** 1.48 * altura;
      const ribs = (Math.sin(a * 11) * 0.8 + Math.cos(a * 17 + r * 0.15) * 0.45) * Math.min(1, r / 8) * Math.max(0, 1 - r / radio);
      const crater = Math.max(0, 3.6 - r) * 1.4;
      h = Math.max(0, cone + ribs - crater);
      const snowLine = altura * 0.44 + Math.sin(a * 9) * 2.5 + Math.cos(a * 5) * 1.4;
      if (r < 3.4) col.setHex(0x3a322d);
      else if (h > snowLine) col.setHSL(0.58, 0.12, 0.78 + Math.sin(a * 11) * 0.05);
      else if (h > altura * 0.16) col.setHSL(0.06, 0.14, 0.22 + (h / altura) * 0.15);
      else col.setHSL(0.22, 0.16, 0.17 + (h / altura) * 0.1);
    } else {
      const d1 = Math.hypot(vx, vz), d2 = Math.hypot(vx + radio * 0.24, vz - radio * 0.06), d3 = Math.hypot(vx - radio * 0.22, vz + radio * 0.08);
      const p1 = Math.max(0, 1 - d1 / (radio * 0.92)) ** 1.38 * altura;
      const p2 = Math.max(0, 1 - d2 / (radio * 0.72)) ** 1.45 * (altura * 0.91);
      const p3 = Math.max(0, 1 - d3 / (radio * 0.68)) ** 1.5 * (altura * 0.85);
      const ridge = Math.sin(a * 14 + r * 0.09) * 1.15 * Math.min(1, r / 10) * Math.max(0, 1 - r / radio);
      h = Math.max(0, Math.max(p1, p2, p3) + ridge);
      const rockRib = Math.sin(a * 14 + r * 0.09) > 0.62 && h < altura * 0.82;
      const snowLine = altura * 0.4 + Math.cos(a * 7) * 2.8;
      if (h > snowLine && !rockRib) col.setHSL(0.58, 0.14, 0.8 + Math.cos(a * 7) * 0.05);
      else if (h > altura * 0.18) col.setHSL(0.06, 0.12, 0.2 + (h / altura) * 0.13);
      else col.setHSL(0.09, 0.18, 0.22);
    }
    P.setZ(i, h);
    col.toArray(C, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const group = new THREE.Group(); group.position.set(x, 0, z);
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })));
  return group;
}

export default function sala1(ctx) {
  const g = new THREE.Group(), taps = [], mistLayers = [], used = new Set();
  const ids = ['ceniza', 'tungurahua', 'mama'];
  let found = ids.filter(id => ctx.bit.has(id)).length, end = found === 3, alive = true;
  let currentLens = 'cientifico', lensT = 1, erupT = -1;
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 0. CIELO CREPUSCULAR ANDINO REALISTA =================
  const skyGeo = new THREE.SphereGeometry(220, 36, 20);
  const sPos = skyGeo.attributes.position, sCol = new Float32Array(sPos.count * 3), tmpC = new THREE.Color();
  const cTop = new THREE.Color(0x091322), cMid = new THREE.Color(0x1f354e), cHor = new THREE.Color(0x634b44);
  for (let i = 0; i < sPos.count; i++) {
    const h = Math.max(0, sPos.getY(i) / 220);
    if (h > 0.24) tmpC.copy(cMid).lerp(cTop, Math.pow((h - 0.24) / 0.76, 0.72));
    else tmpC.copy(cHor).lerp(cMid, h / 0.24);
    tmpC.toArray(sCol, i * 3);
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  g.add(new THREE.Mesh(skyGeo, skyMat));

  // Estrellas muy sutiles de altura
  const sp = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    const v = new THREE.Vector3().setFromSphericalCoords(190, Math.random() * 1.15, Math.random() * Math.PI * 2);
    v.toArray(sp, i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe6edf8, size: 0.9, map: softDot(), transparent: true, opacity: 0.6, depthWrite: false, fog: false })));

  // ================= 1. VOLCÁN TUNGURAHUA SUAVIZADO + CORDILLERA Y NEBLINA REAL =================
  const geo = new THREE.PlaneGeometry(175, 175, 84, 84), P = geo.attributes.position;
  const C = new Float32Array(P.count * 3), col = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = -P.getY(i), y = relief(x, z), d = Math.hypot(x, z), ang = Math.atan2(z, x);
    P.setZ(i, y);
    const wiggle = Math.sin(d * 0.28) * 0.08;
    const minLava = Math.min(Math.abs(ang - (1.22 + wiggle)), Math.abs(ang - (1.66 - wiggle)), Math.abs(ang - (2.12 + wiggle)));
    if (d < R0 + 0.6) col.setHex(0xb8461c);
    else if (d > R0 && d < 24 && minLava < 0.036) col.setHex(0xc85622);
    else if (d > R0 && d < 25 && minLava < 0.07) col.setHex(0x4a2016);
    else if (y > 19.5 && Math.sin(ang * 9 + d * 0.09) > 0.25) col.setHex(0xd6dce2);
    else if (y > 7.0) col.setHSL(0.06, 0.14, 0.18 + Math.min(0.16, y / 145) + Math.sin(x * 0.6) * 0.018);
    else col.setHSL(0.24, 0.18, 0.15 + y * 0.012);
    col.toArray(C, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));

  const cy = relief(0, 0);
  const lavaTex = magmaFlow(2, 2);
  const lavaLake = new THREE.Mesh(
    new THREE.CircleGeometry(R0 - 0.3, 32),
    new THREE.MeshStandardMaterial({ map: lavaTex, emissiveMap: lavaTex, emissive: 0xd94c18, emissiveIntensity: 1.5, roughness: 0.7 })
  );
  lavaLake.rotation.x = -Math.PI / 2; lavaLake.position.y = cy + 1.55; g.add(lavaLake);

  const lblTung = label('Mama Tungurahua · 5 023 m', { near: Infinity, kind: 'landmark' });
  lblTung.position.set(0, cy + 9.2, 0); g.add(lblTung);

  const cotopaxi = crearVolcanEsculpido({ x: -60, z: -48, radio: 36, altura: 42, tipo: 'cotopaxi' });
  const cotoPlume = emitter({ n: 28, color: 0xdfe6ee, size: 1.6, speed: 0.9, spread: 2.2, height: 14, opacity: 0.28, origin: [-60, 38, -48] });
  const lblCoto = label('Cotopaxi · 5 897 m', { near: Infinity, kind: 'landmark' }); lblCoto.position.set(-60, 45.5, -48);
  const chimborazo = crearVolcanEsculpido({ x: 62, z: -44, radio: 44, altura: 47, tipo: 'chimborazo' });
  const lblChimbo = label('Taita Chimborazo · 6 263 m', { near: Infinity, kind: 'landmark' }); lblChimbo.position.set(62, 50.5, -44);
  g.add(cotopaxi, cotoPlume.points, lblCoto, chimborazo, lblChimbo);

  // Mar de nubes realista en capas suaves de bruma (sin dodecaedros poligonales)
  const mistMat = new THREE.MeshBasicMaterial({
    map: softDot(), color: 0xc2d0de, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, rad = 36 + (i % 4) * 14;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(34 + (i % 3) * 14, 24 + (i % 2) * 10), mistMat);
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(Math.sin(a) * rad, 12.2 + (i % 3) * 2.2, Math.cos(a) * rad - 8);
    sheet.userData = { a, rad };
    g.add(sheet); mistLayers.push(sheet);
  }

  // ================= 2. ILUMINACIÓN ATMOSFÉRICA + ERUPCIÓN ESTROMBOLIANA =================
  const hemi = new THREE.HemisphereLight(0x6e88a6, 0x2c221c, 0.72);
  const sun = configureKeyLight(new THREE.DirectionalLight(0xcbdcf0, 1.55), { size: 15, near: 8, far: 72 });
  sun.position.set(-22, 46, 44);
  sun.target.position.set(0, DECK_Y, 30);
  g.add(hemi, sun, sun.target);

  const fire = new THREE.PointLight(0xd9501c, 680, 95, 1.75); fire.position.set(0, cy + 5.0, 0);
  const ash = emitter({ n: 210, color: 0x827b75, size: 2.3, speed: 2.8, spread: 6.0, height: 38, opacity: 0.36, origin: [0, cy + 1.2, 0] });
  const sparks = emitter({ n: 95, color: 0xe67a32, size: 0.52, speed: 7.5, spread: 2.8, height: 22, add: true, opacity: 0.75, origin: [0, cy + 1.2, 0] });
  g.add(fire, ash.points, sparks.points);

  const bombs = [];
  const bombGeo = new THREE.DodecahedronGeometry(0.38, 1);
  const bombMat = new THREE.MeshStandardMaterial({ color: 0x3b1810, emissive: 0xff6620, emissiveIntensity: 2.4, roughness: 0.6 });
  for (let i = 0; i < 24; i++) {
    const bm = new THREE.Mesh(bombGeo, bombMat);
    bm.visible = false;
    bm.userData = { vx: 0, vy: 0, vz: 0, delay: 0 };
    g.add(bm); bombs.push(bm);
  }
  const shockRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.8, 48),
    new THREE.MeshBasicMaterial({ color: 0xf0a060, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  shockRing.rotation.x = -Math.PI / 2; shockRing.position.set(0, cy + 5, 0); g.add(shockRing);

  // ================= 3. PABELLÓN-MIRADOR CONTEMPORÁNEO ASIMÉTRICO (HORMIGÓN, NOGAL Y VIDRIO) =================
  const mirador = new THREE.Group();
  mirador.position.set(0, DECK_Y, 31);

  // Plataforma asimétrica en voladizo (losa de hormigón + tarima de nogal desplazada)
  const concreteSlab = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.55, 16.5), pal.concreteDark);
  concreteSlab.position.set(0.4, -0.28, 0.6); concreteSlab.receiveShadow = true;
  const deckWood = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.08, 14.8), pal.walnut);
  deckWood.position.set(0.3, 0.04, 0.4); deckWood.receiveShadow = true;
  // Voladizo mirador frontal trapezoidal desplazado hacia el oeste
  const prow = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.48, 3.4), pal.andesite);
  prow.position.set(-1.6, -0.22, -8.8); prow.receiveShadow = true;
  mirador.add(concreteSlab, deckWood, prow);

  // Pabellón cubierto de llegada (zona sur-oeste: compresión cubierta que enmarca el volcán como un cuadro)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.36, 6.2), pal.concreteDark);
  canopyRoof.position.set(-2.0, 4.15, 5.4); canopyRoof.rotation.x = 0.08; canopyRoof.castShadow = canopyRoof.receiveShadow = true;
  const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.08, 5.6), pal.walnut);
  canopySoffit.position.set(-2.0, 3.94, 5.4); canopySoffit.rotation.x = 0.08;
  const windWallW = new THREE.Mesh(new THREE.BoxGeometry(0.52, 4.3, 9.2), pal.andesite);
  windWallW.position.set(-9.1, 2.15, 3.6); windWallW.castShadow = windWallW.receiveShadow = true;
  const windWallBack = new THREE.Mesh(new THREE.BoxGeometry(14.2, 4.0, 0.5), pal.concreteDark);
  windWallBack.position.set(-2.2, 2.0, 8.3); windWallBack.castShadow = windWallBack.receiveShadow = true;
  // Columna esbelta asimétrica de acero pavonado sosteniendo la esquina del voladizo
  const steelCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 0.24), pal.steel);
  steelCol.position.set(4.8, 2.1, 2.7); steelCol.castShadow = true;
  mirador.add(canopyRoof, canopySoffit, windWallW, windWallBack, steelCol);

  // Muro bajo cortaviento en nicho sureste (resguarda el altar andino)
  const alcoveWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.8, 5.2), pal.travertine);
  alcoveWall.position.set(8.6, 1.4, -0.4); alcoveWall.castShadow = alcoveWall.receiveShadow = true;
  mirador.add(alcoveWall);

  // Placa de sala 01 tallada en el muro oeste del pabellón + focos cálidos bajo la cubierta
  const plaque01 = roomNumberPlaque('01', 'Gigantes de Fuego', 'Mirador de la Cordillera · Denotación y connotación', { dark: true });
  plaque01.position.set(-8.8, 2.15, 4.4); plaque01.rotation.y = Math.PI / 2;
  mirador.add(plaque01);
  museumSpot(mirador, { from: [-6.8, 3.8, 4.4], to: [-8.8, 2.1, 4.4], color: 0xffe4be, intensity: 34, distance: 8, angle: 0.55 });

  // Banca arquitectónica bajo el pabellón mirando directamente a Mama Tungurahua
  const viewBench = galleryBench(pal, { length: 3.4, depth: 0.62 });
  viewBench.position.set(-2.8, 0.08, 4.6);
  mirador.add(viewBench);

  // Barandilla minimalista de vidrio estructural y pasamanos continuo de bronce patinado
  const addRailSegment = (x1, z1, x2, z2) => {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    const grp = new THREE.Group();
    grp.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    grp.rotation.y = ang;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.05, len), pal.glass);
    glass.position.y = 0.56;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, len + 0.04), pal.bronze);
    cap.position.y = 1.1;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, len), pal.steel);
    base.position.y = 0.05;
    grp.add(glass, cap, base);
    mirador.add(grp);
  };
  addRailSegment(-7.3, -10.4, 4.1, -10.4);
  addRailSegment(-9.3, -7.4, -7.3, -10.4);
  addRailSegment(4.1, -10.4, 9.8, -7.4);
  addRailSegment(-9.3, -1.2, -9.3, -7.4);
  addRailSegment(9.8, -7.4, 9.8, 7.2);

  // Visor binocular arquitectónico en bronce pavonado en el extremo frontal del voladizo
  const scope = new THREE.Group(); scope.position.set(-1.5, 0.08, -9.4);
  const scBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.14, 18), pal.steel); scBase.position.y = 0.07;
  const scPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 1.26, 14), pal.bronze); scPillar.position.y = 0.7; scPillar.castShadow = true;
  const scFork = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.11), pal.bronze); scFork.position.y = 1.34;
  [-0.075, 0.075].forEach(bx => {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.66, 14), pal.steel);
    tube.position.set(bx, 1.42, -0.04); tube.rotation.x = 0.42;
    scope.add(tube);
  });
  scope.add(scBase, scPillar, scFork);
  tag(scope, 'telescopio'); mirador.add(scope);

  // 2 Fotografías curatoriales montadas en el muro trasero del pabellón (protegidas bajo cubierta)
  FOTOS_MIRADOR.forEach((item, idx) => {
    const fr = museumPhotoFrame(pal, item, () => alive, { width: 2.35, height: 1.78, darkMat: true });
    fr.position.set(-5.6 + idx * 5.2, 2.15, 7.98);
    fr.rotation.y = Math.PI;
    tag(fr, item.id);
    mirador.add(fr);
    museumSpot(mirador, { from: [-5.6 + idx * 5.2, 3.8, 6.2], to: [-5.6 + idx * 5.2, 2.1, 7.95], color: 0xffe6c2, intensity: 30, distance: 7, angle: 0.52 });
  });
  g.add(mirador);

  // ================= 4. LAS 3 PIEZAS SEMIÓTICAS (COMPOSICIÓN ASIMÉTRICA, CERO CRISTALES) =================
  const statusNodes = {};
  const matHit = new THREE.MeshBasicMaterial({ visible: false });

  // --- SIGNO 1: CENIZÓMETRO DE CAMPO (Índice) — Voladizo noroeste ---
  const sCeniza = new THREE.Group();
  sCeniza.position.set(-5.6, DECK_Y + 0.08, 23.6);
  sCeniza.rotation.y = 0.45;
  const cenPad = museumPlinth(pal, { w: 1.65, h: 0.24, d: 1.65, material: pal.andesiteDark, read: ctx.bit.has('ceniza') });
  statusNodes.ceniza = cenPad.statusMat;
  const ashMound = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x625e59, roughness: 0.96 }));
  ashMound.position.y = 0.32;
  const bombSample = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 2), new THREE.MeshStandardMaterial({ color: 0x2d2724, roughness: 0.92 }));
  bombSample.position.set(-0.46, 0.38, 0.28); bombSample.castShadow = true;
  [-1, 0.2, 1.4].forEach(a => {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 1.32, 8), pal.steel);
    lg.position.set(Math.sin(a) * 0.24, 0.88, Math.cos(a) * 0.24);
    lg.rotation.z = -Math.sin(a) * 0.2; lg.rotation.x = Math.cos(a) * 0.2;
    sCeniza.add(lg);
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 22), new THREE.MeshStandardMaterial({ map: crearTexturaRegla(), roughness: 0.28 }));
  tube.position.y = 1.48; tube.castShadow = true;
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.17, 0.26, 22), pal.steel);
  funnel.position.y = 1.96; funnel.castShadow = true;
  const lecCen = editorialLectern(pal, {
    code: 'AV·01.01 · ÍNDICE',
    title: 'Cenizómetro de campo',
    meta: 'ESTACIÓN DE MONITOREO · FLANCO DEL TUNGURAHUA',
    body: 'La caída de tefra milimétrica permite reconstruir la altura y energía de la columna eruptiva. Cada grano es una huella física directa.',
    footnote: 'SELECCIONA EL INSTRUMENTO PARA CATALOGAR',
    dark: true,
  });
  lecCen.position.set(1.25, 0, 0.65); lecCen.rotation.y = -0.5;
  const localAsh = emitter({ n: 26, color: 0xb6afa8, size: 0.13, speed: 0.28, spread: 0.65, height: 1.1, opacity: 0.35, origin: [0, 1.6, 0] });
  const lblCen = label('01 · Cenizómetro de campo', { near: 9.5, kind: 'sign' }); lblCen.position.y = 2.55;
  const hitCen = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 2.0), matHit); hitCen.position.y = 1.2;
  sCeniza.add(cenPad.group, ashMound, bombSample, tube, funnel, lecCen, localAsh.points, lblCen, hitCen);
  tag(sCeniza, 'ceniza'); g.add(sCeniza);

  // --- SIGNO 2: ESTELA BILINGÜE «TUNGURAHUA» (Saussure) — Eje noreste ---
  const sNombre = new THREE.Group();
  sNombre.position.set(2.8, DECK_Y + 0.08, 25.4);
  sNombre.rotation.y = -0.32;
  const stPlinth = museumPlinth(pal, { w: 1.95, h: 0.42, d: 0.92, material: pal.andesiteDark, read: ctx.bit.has('tungurahua') });
  statusNodes.tungurahua = stPlinth.statusMat;
  const stBody = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.95, 0.22), pal.andesite);
  stBody.position.y = 1.4; stBody.castShadow = true;
  const stRim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.01, 0.16), pal.bronze); stRim.position.y = 1.4;
  const tablet = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.82),
    new THREE.MeshStandardMaterial({ map: crearTexturaEstela(), roughness: 0.56 })
  );
  tablet.position.set(0, 1.4, 0.115);
  const lblNom = label('02 · Estela «Tungurahua» (Saussure)', { near: 9.5, kind: 'sign' }); lblNom.position.y = 2.75;
  const hitNom = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 1.0), matHit); hitNom.position.y = 1.3;
  sNombre.add(stPlinth.group, stBody, stRim, tablet, lblNom, hitNom);
  tag(sNombre, 'tungurahua'); g.add(sNombre);

  // --- SIGNO 3: MESA CURATORIAL «MAMA TUNGURAHUA» (Metáfora) — Nicho este ---
  const sMama = new THREE.Group();
  sMama.position.set(6.8, DECK_Y + 0.08, 30.6);
  sMama.rotation.y = -Math.PI / 2;
  const mamaPlinth = museumPlinth(pal, { w: 1.75, h: 0.84, d: 1.35, material: pal.travertine, read: ctx.bit.has('mama') });
  statusNodes.mama = mamaPlinth.statusMat;
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.06, 0.98),
    new THREE.MeshStandardMaterial({ map: crearTexturaTextil(), roughness: 0.88 })
  );
  cloth.position.y = 0.87;
  // Chakana escultórica en bronce envejecido montada sobre soporte de museo
  const chakana = new THREE.Group(); chakana.position.set(0, 1.54, 0);
  const ckPin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.35, 8), pal.steel); ckPin.position.y = -0.46;
  const ckV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, 0.1), pal.bronze); ckV.castShadow = true;
  const ckH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 0.1), pal.bronze); ckH.castShadow = true;
  const ckM = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.09), pal.bronze);
  const ckCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18), pal.andesiteDark); ckCenter.rotation.x = Math.PI / 2;
  chakana.add(ckPin, ckV, ckH, ckM, ckCenter);
  const incense = emitter({ n: 18, color: 0xe6dac6, size: 0.12, speed: 0.25, spread: 0.12, height: 0.72, opacity: 0.28, origin: [0.55, 0.95, 0.2] });
  const lecMama = editorialLectern(pal, {
    code: 'AV·01.03 · METÁFORA',
    title: 'Mama Tungurahua',
    meta: 'COSMOVISIÓN PURUHÁ · CHAKANA EN BRONCE',
    body: 'Nombrar a la montaña como madre volcánica traslada un vínculo humano al paisaje. La metáfora transforma la geología en relato vivo.',
    footnote: 'SELECCIONA LA PIEZA PARA CATALOGAR',
    dark: true,
  });
  lecMama.position.set(-1.35, 0, 0.55); lecMama.rotation.y = 0.45;
  const lblMama = label('03 · Altar «Mama Tungurahua»', { near: 9.5, kind: 'sign' }); lblMama.position.y = 2.4;
  const hitMama = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 1.5), matHit); hitMama.position.y = 1.2;
  sMama.add(mamaPlinth.group, cloth, chakana, incense.points, lecMama, lblMama, hitMama);
  tag(sMama, 'mama'); g.add(sMama);

  // Una sola luz cálida estratégica sobre el mirador (mantiene el presupuesto total en 4 luces)
  const deckWarm = new THREE.PointLight(0xffe0b5, 24, 18, 1.5);
  deckWarm.position.set(1.2, DECK_Y + 3.8, 28.5);
  g.add(deckWarm);

  // ================= 5. CAPAS ÓPTICAS REFINADAS DE LOS DOS LENTES (SIN NEÓN) =================
  // Lente Científico: curvas de nivel topográficas finas + conducto magmático técnico
  const sciGroup = new THREE.Group();
  const matContour = new THREE.MeshBasicMaterial({ color: 0x8bc2e6, side: THREE.DoubleSide, transparent: true, opacity: 0.48 });
  [[28, relief(28, 0) + 0.3], [21, relief(21, 0) + 0.3], [14, relief(14, 0) + 0.3], [8, relief(8, 0) + 0.3]].forEach(([r, y]) => {
    const cRing = new THREE.Mesh(new THREE.RingGeometry(r - 0.14, r, 72), matContour);
    cRing.rotation.x = -Math.PI / 2; cRing.position.y = y; sciGroup.add(cRing);
  });
  const magmaChamber = new THREE.Mesh(
    new THREE.SphereGeometry(6.8, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xd46234, wireframe: true, transparent: true, opacity: 0.26 })
  );
  magmaChamber.position.y = 6.5; magmaChamber.scale.set(1.25, 0.7, 1.25);
  const magmaAxis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.8, 22, 16, 3, true),
    new THREE.MeshBasicMaterial({ color: 0x8bc2e6, wireframe: true, transparent: true, opacity: 0.32 })
  );
  magmaAxis.position.y = 15.5;
  sciGroup.add(magmaChamber, magmaAxis);
  g.add(sciGroup);

  // Lente Cultural: arcos estelares delicados uniendo las cumbres + Chakana astronómica fina
  const culGroup = new THREE.Group(); culGroup.visible = false;
  const matCulLine = new THREE.LineBasicMaterial({ color: 0xd9b26e, transparent: true, opacity: 0.55 });
  const mkStarArc = (toX, toY, toZ, nPts) => {
    const pts = [];
    for (let i = 0; i < nPts; i++) {
      const k = i / (nPts - 1);
      pts.push(new THREE.Vector3(k * toX, cy + 7 + Math.sin(k * Math.PI) * 19 + k * (toY - cy - 7), k * toZ));
    }
    return [
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), matCulLine),
      new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({
        color: 0xf2d6a0, size: 1.15, map: softDot(), transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending,
      })),
    ];
  };
  const skyChakana = new THREE.Group(); skyChakana.position.set(0, cy + 14.5, 0);
  const matThinGold = new THREE.MeshBasicMaterial({ color: 0xe6c27a, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  skyChakana.add(
    new THREE.Mesh(new THREE.RingGeometry(2.6, 2.74, 48), matThinGold),
    new THREE.Mesh(new THREE.RingGeometry(3.8, 3.88, 4), matThinGold)
  );
  culGroup.add(skyChakana, ...mkStarArc(62, 47, -44, 36), ...mkStarArc(-60, 42, -48, 32));
  g.add(culGroup);

  // ================= 6. ERUPCIÓN ESTROMBOLIANA + LENTES + INTERACCIÓN =================
  const provocarErupcion = () => {
    if (erupT >= 0 && erupT < 4.5) return;
    erupT = 0;
    sfxQuake();
    ctx.fx.shake(0.15, 2.6);
    ctx.fx.flash('#d9662c', 520, 0.28);
    ctx.fx.bloom(0.55, 2.8);
    ctx.fx.toast('Actividad estromboliana · Tungurahua');
    ctx.ui.panel('Actividad estromboliana: observa la proyección balística de bombas volcánicas, la onda de choque y el aumento de la columna de tefra sobre Mama Tungurahua.');
    bombs.forEach((bm, i) => {
      const a = Math.random() * Math.PI * 2, spd = 7 + Math.random() * 13;
      bm.position.set((Math.random() - 0.5) * 3, cy + 2, (Math.random() - 0.5) * 3);
      bm.userData = { vx: Math.cos(a) * spd, vy: 18 + Math.random() * 15, vz: Math.sin(a) * spd, delay: (i / bombs.length) * 1.4 };
      bm.visible = false;
    });
  };

  const updateNav = () => {
    ctx.ui.nav({ prev: () => ctx.go('umbral', -1), next: end ? () => ctx.go('sala2', 1) : null });
  };
  const check = () => {
    if (!end && found >= 3) {
      end = true; updateNav(); ctx.narrate('sala1', ['s1_5']);
    }
  };

  const lensFrom = { bg: LENTES.cientifico.bg.clone(), sun: LENTES.cientifico.sun.clone(), hemi: LENTES.cientifico.hemi.clone(), sky: LENTES.cientifico.sky.clone() };
  const lens = l => {
    if (!LENTES[l]) return;
    used.add(l); currentLens = l; lensT = 0;
    lensFrom.bg.copy(ctx.scene.background);
    lensFrom.sun.copy(sun.color);
    lensFrom.hemi.copy(hemi.color);
    lensFrom.sky.copy(skyMat.color);
    sfxLens(l);
    setLensAmbience(l);
    ctx.ui.theme(LENTES[l].theme);
    ctx.fx.flash(l === 'cientifico' ? '#9bc2e0' : '#d9a060', 380, 0.14);
    sciGroup.visible = l === 'cientifico';
    culGroup.visible = l === 'cultural';
    ctx.ui.panel(ctx.guion.sala1.lentes[l]);
    check();
  };

  const jugarSaussure = async () => {
    const s = ctx.guion.sala1.signos.find(x => x.id === 'tungurahua');
    if (ctx.bit.has('tungurahua')) { ctx.ui.panel(s.explicacion); return; }
    const res = await ctx.ui.match(
      'Según Ferdinand de Saussure, separa cada componente del signo «Tungurahua» en Significante (forma) o Significado (concepto):',
      [
        { text: 'La palabra escrita «Tungurahua»', answer: 'Significante' },
        { text: 'Los sonidos /tun-gu-RA-wa/', answer: 'Significante' },
        { text: 'La idea de «garganta de fuego»', answer: 'Significado' },
        { text: 'El concepto mental de montaña ardiente', answer: 'Significado' },
      ],
      ['Significante', 'Significado'],
      { kicker: 'Ferdinand de Saussure · Signo lingüístico' }
    );
    if (!res) return;
    record(ctx, 'tungurahua', res.ok, s.explicacion);
    statusNodes.tungurahua?.color.setHex(0x67b887);
    found = ids.filter(id => ctx.bit.has(id)).length;
    check();
  };

  return {
    group: g, taps,
    spawn: [-1.2, DECK_Y + 1.7, 36.2],
    // Objeto puente hacia Sala 2: giro a la izquierda hacia el Cenizómetro y picado hacia el abismo geológico
    bridgeOut: { pos: [-3.4, DECK_Y + 2.35, 25.4], lookAt: [-5.6, DECK_Y + 0.85, 23.6], fov: 40, arc: -2.0 },
    bridgeBack: { pos: [-5.4, DECK_Y + 2.0, 35.4], lookAt: [-8.8, DECK_Y + 2.1, 35.4], fov: 46, arc: 1.8 },
    pitch: -0.05,
    mood: { bg: 0x0f1b28, fog: 0.0052, motes: 0xe6d6c4, envIntensity: 0.3, exposure: 1.06 },
    ground,
    limit: p => {
      p.x = Math.max(-8.1, Math.min(8.6, p.x));
      p.z = Math.max(21.8, Math.min(38.0, p.z));
      if (p.z < 23.6) p.x = Math.max(-6.4, Math.min(3.5, p.x));
    },
    hoverText: id => {
      if (id === 'telescopio') return 'Visor geodésico · Avenida de los Volcanes';
      if (id === 'tungurahua') return 'AV·01.02 · Estela de Saussure';
      if (id === 'ceniza') return 'AV·01.01 · Cenizómetro de campo (Índice)';
      if (id === 'mama') return 'AV·01.03 · Altar «Mama Tungurahua» (Metáfora)';
      return 'Consultar ficha fotográfica';
    },
    enter() {
      ctx.fx.setBloom(0.24, 0.92);
      updateNav();
      addSpatialSource({ position: [0, 26, 0], type: 'volcano', refDistance: 12, maxDistance: 95, rolloff: 0.9, volume: 0.13 });
      ctx.ui.lenses(true, lens, currentLens);
      ctx.ui.action('Simular erupción estromboliana', provocarErupcion);
      ctx.narrate('sala1', ['s1_1', 's1_2', 's1_3', 's1_4']);
    },
    leave() { alive = false; },
    async onTap(id) {
      if (id === 'telescopio') {
        ctx.ui.panel('Visor Geodésico: al centro Mama Tungurahua (5 023 m), al noroeste el cono glaciar del Cotopaxi (5 897 m) y al suroeste el macizo del Chimborazo (6 263 m).');
        return;
      }
      const foto = FOTOS_MIRADOR.find(f => f.id === id);
      if (foto) { ctx.ui.panel(`${foto.titulo} — ${foto.ficha}`); return; }
      if (id === 'tungurahua') { await jugarSaussure(); return; }
      const first = await classify(ctx, 'sala1', id);
      if (ctx.bit.has(id)) statusNodes[id]?.color.setHex(0x67b887);
      if (first) { found++; check(); }
    },
    update(t, dt) {
      if (lensT < 1) {
        lensT = Math.min(1, lensT + dt * 0.92);
        const k = lensT * lensT * (3 - 2 * lensT);
        const tgt = LENTES[currentLens];
        ctx.scene.background.copy(lensFrom.bg).lerp(tgt.bg, k);
        ctx.scene.fog.color.copy(ctx.scene.background);
        sun.color.copy(lensFrom.sun).lerp(tgt.sun, k);
        hemi.color.copy(lensFrom.hemi).lerp(tgt.hemi, k);
        skyMat.color.copy(lensFrom.sky).lerp(tgt.sky, k);
      }

      const erupBoost = erupT >= 0 ? Math.max(0, 1 - erupT / 5.5) : 0;
      ash.update(dt * (1 + erupBoost * 2.0));
      sparks.update(dt * (1 + erupBoost * 2.4));
      localAsh.update(dt * (1 + erupBoost * 2.1));
      cotoPlume.update(dt); incense.update(dt);
      lavaLake.rotation.z = t * 0.06;
      lavaTex.offset.y = t * 0.06;
      fire.intensity = 650 + Math.sin(t * 6.5) * 95 + erupBoost * 1450;

      mistLayers.forEach(cl => {
        const na = cl.userData.a + t * 0.008;
        cl.position.x = Math.sin(na) * cl.userData.rad;
        cl.position.z = Math.cos(na) * cl.userData.rad - 8;
      });
      if (culGroup.visible) skyChakana.rotation.y = t * 0.16;
      else { magmaChamber.rotation.y = t * 0.18; magmaAxis.rotation.y = -t * 0.25; }

      if (erupT >= 0) {
        erupT += dt;
        const sr = Math.min(1, erupT / 1.9);
        shockRing.scale.setScalar(1 + sr * 13);
        shockRing.material.opacity = (1 - sr) * 0.55;
        bombs.forEach(bm => {
          if (erupT < bm.userData.delay) return;
          bm.visible = true;
          bm.position.x += bm.userData.vx * dt;
          bm.position.y += bm.userData.vy * dt;
          bm.position.z += bm.userData.vz * dt;
          bm.userData.vy -= 14.5 * dt;
          bm.rotation.x += dt * 3.5; bm.rotation.y += dt * 2.5;
          if (bm.position.y < relief(bm.position.x, bm.position.z) - 0.5) bm.visible = false;
        });
        if (erupT >= 5.6) {
          erupT = -1;
          shockRing.material.opacity = 0;
          bombs.forEach(bm => (bm.visible = false));
        }
      }
    },
  };
}
