import * as THREE from 'three';
import { classify, record, label } from '../core/signs.js';
import { emitter, softDot } from '../core/fx.js';
import { addSpatialSource, sfxVaultChord, sfxTap } from '../core/ambience.js';
import { contactShadow, lightShaft, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, galleryBench,
  museumPlinth, roomNumberPlaque, editorialLectern,
  museumPhotoFrame,
} from '../core/museum.js';

const FOTOS_S5 = [
  {
    id: 'foto_s5_escudo', wiki: 'Escudo_del_Ecuador', code: 'AV·05.A1 · EMBLEMA 1900',
    titulo: 'El Escudo Nacional del Ecuador',
    sub: 'El Chimborazo y el río Guayas como signo de unidad territorial',
    ficha: 'Adoptado en su configuración definitiva en 1900: sitúa a un volcán real (el Chimborazo) en el corazón heráldico del país, transformando la geografía andina en símbolo de identidad compartida.',
  },
  {
    id: 'foto_s5_chimborazo', wiki: 'Volcán_Chimborazo', code: 'AV·05.A2 · MITO CULTURAL',
    titulo: 'Chimborazo · Cumbre de Identidad',
    sub: 'Del accidente geológico al relato nacional colectivo',
    ficha: 'Para Roland Barthes, el mito cultural toma un signo previo —la montaña nevada— y lo inviste con un segundo sentido histórico que cohesiona a la nación.',
  },
  {
    id: 'foto_s5_2016', wiki: 'Terremoto_de_Ecuador_de_2016', code: 'AV·05.A3 · ABRIL DE 2016',
    titulo: 'Solidaridad tras abril de 2016',
    sub: 'Memoria colectiva y resiliencia en Manabí y Esmeraldas',
    ficha: 'Tras el terremoto de 7.8 Mw en la costa ecuatoriana, brigadas universitarias, rescatistas y ciudadanos de todo el país tejieron una red de apoyo que marcó nuestra memoria contemporánea.',
  },
  {
    id: 'foto_s5_cotopaxi', wiki: 'Cotopaxi', code: 'AV·05.A4 · UCRONÍA PREVENTIVA',
    titulo: 'Cotopaxi · Memoria de 1877 y Presente',
    sub: 'Leer los signos del territorio transforma el desenlace',
    ficha: 'En junio de 1877 los lahares del Cotopaxi sorprendieron a los valles sin alerta previa. Hoy, interpretar los datos del IG-EPN y las rutas de evacuación permite reescribir la historia.',
  },
];

const BRAZIER_MSGS = [
  '1/4 · Rescatistas y cuerpos de bomberos',
  '2/4 · Brigadas solidarias de la EPN',
  '3/4 · Memoria de Manabí y Esmeraldas',
  '4/4 · Bóveda de Solidaridad encendida',
];

function crearTexturaUcronia() {
  const { tex, redraw } = createSharpCanvas(540, 640, 1.8);
  redraw(g => {
    g.fillStyle = '#181615'; g.fillRect(0, 0, 540, 640);
    g.fillStyle = '#c29c62'; g.fillRect(36, 32, 46, 2.5);
    g.textAlign = 'left';
    g.fillStyle = '#c29c62'; g.font = '600 12.5px "IBM Plex Mono", monospace';
    fitText(g, 'AV·05.03 · UCRONÍA PREVENTIVA', 94, 38, 410);
    g.fillStyle = '#f3ece0'; g.font = '600 34px "Cormorant Garamond", Georgia, serif';
    fitText(g, '¿Y si el Cotopaxi despertara hoy?', 36, 86, 468);

    // Bloque 1: Pasado 1877
    g.fillStyle = '#241a18'; g.fillRect(36, 120, 468, 184);
    g.fillStyle = '#a84432'; g.fillRect(36, 120, 4, 184);
    g.fillStyle = '#d48674'; g.font = '600 13px "IBM Plex Mono", monospace';
    fitText(g, 'PASADO · 26 DE JUNIO DE 1877', 56, 152, 430);
    g.fillStyle = '#e2d8ca'; g.font = '400 15px Inter, sans-serif';
    fitText(g, 'Sin red sismográfica, sin alertas tempranas ni rutas', 56, 192, 430);
    fitText(g, 'señalizadas. Los lahares descendieron hacia los valles', 56, 220, 430);
    fitText(g, 'sin que la población pudiera leer los signos previos.', 56, 248, 430);

    // Bloque 2: Presente preventivo
    g.fillStyle = '#16221e'; g.fillRect(36, 336, 468, 224);
    g.fillStyle = '#4e9e7c'; g.fillRect(36, 336, 4, 224);
    g.fillStyle = '#82c8a8'; g.font = '600 13px "IBM Plex Mono", monospace';
    fitText(g, 'ESCENARIO ALTERNATIVO · LECTURA DE SIGNOS', 56, 368, 430);
    g.fillStyle = '#e8eee9'; g.font = '400 15px Inter, sans-serif';
    fitText(g, '• El IG-EPN detecta pulsos VT y LP con días de antelación.', 56, 408, 430);
    fitText(g, '• Las comunidades comprenden el cambio de alerta.', 56, 438, 430);
    fitText(g, '• La señalética normativa guía a zonas altas seguras.', 56, 468, 430);
    g.fillStyle = '#d4b274'; g.font = '600 15px "Cormorant Garamond", Georgia, serif';
    fitText(g, 'Comprender el lenguaje de la Tierra protege la vida.', 56, 518, 430);

    g.fillStyle = '#c29c62'; g.font = '600 12px "IBM Plex Mono", monospace';
    fitText(g, 'SELECCIONA EL DÍPTICO PARA CATALOGAR UCRONÍA', 36, 600, 468);
  });
  return tex;
}

function crearChimborazoHorizonte() {
  const radio = 64, altura = 50;
  const geo = new THREE.PlaneGeometry(radio * 2, radio * 2, 48, 48);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), col = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const vx = P.getX(i), vz = -P.getY(i), r = Math.hypot(vx, vz), a = Math.atan2(vz, vx);
    const d1 = Math.hypot(vx, vz), d2 = Math.hypot(vx + radio * 0.22, vz - radio * 0.05), d3 = Math.hypot(vx - radio * 0.21, vz + radio * 0.06);
    const p1 = Math.max(0, 1 - d1 / (radio * 0.94)) ** 1.38 * altura;
    const p2 = Math.max(0, 1 - d2 / (radio * 0.74)) ** 1.45 * (altura * 0.9);
    const p3 = Math.max(0, 1 - d3 / (radio * 0.7)) ** 1.5 * (altura * 0.84);
    const ridge = Math.sin(a * 14 + r * 0.08) * 1.4 * Math.min(1, r / 12) * Math.max(0, 1 - r / radio);
    const h = Math.max(0, Math.max(p1, p2, p3) + ridge);
    const snowLine = altura * 0.36 + Math.cos(a * 7) * 3.0;
    if (h > snowLine) col.setHSL(0.58, 0.14, 0.62 + Math.cos(a * 7) * 0.05);
    else if (h > altura * 0.14) col.setHSL(0.6, 0.14, 0.2 + (h / altura) * 0.14);
    else col.setHSL(0.62, 0.16, 0.13);
    P.setZ(i, h);
    col.toArray(C, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
  m.position.set(0, -10, -82);
  return m;
}

export default function sala5(ctx) {
  const g = new THREE.Group(), taps = [], statusNodes = {};
  const ids = ['escudo', 'boveda', 'ucronia'];
  let found = ids.filter(id => ctx.bit.has(id)).length, end = found === 3, alive = true;
  let vaultLit = false, vaultIntensity = 0;
  const braziersLit = [false, false, false, false];
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 1. ATRIO CREPUSCULAR SEMIABIERTO FRENTE AL CHIMBORAZO =================
  const skyGeo = new THREE.SphereGeometry(210, 36, 20);
  const sP = skyGeo.attributes.position, sC = new Float32Array(sP.count * 3), tmpC = new THREE.Color();
  const cTop = new THREE.Color(0x060b16), cMid = new THREE.Color(0x16263d), cHor = new THREE.Color(0x5c3c2d);
  for (let i = 0; i < sP.count; i++) {
    const h = Math.max(0, sP.getY(i) / 210);
    if (h > 0.24) tmpC.copy(cMid).lerp(cTop, Math.pow((h - 0.24) / 0.76, 0.75));
    else tmpC.copy(cHor).lerp(cMid, h / 0.24);
    tmpC.toArray(sC, i * 3);
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(sC, 3));
  g.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

  // Estrellas sobrias del cielo de sierra
  const stPos = new Float32Array(520 * 3);
  for (let i = 0; i < 520; i++) {
    const v = new THREE.Vector3().setFromSphericalCoords(182, Math.random() * 1.18, Math.random() * Math.PI * 2);
    v.toArray(stPos, i * 3);
  }
  const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
  g.add(new THREE.Points(stGeo, new THREE.PointsMaterial({ color: 0xf0e8dc, size: 0.95, map: softDot(), transparent: true, opacity: 0.65, depthWrite: false, fog: false })));

  const chimboHorizonte = crearChimborazoHorizonte();
  g.add(chimboHorizonte);
  const lblChimboH = label('Chimborazo · 6 263 m', { near: Infinity, kind: 'landmark' });
  lblChimboH.position.set(0, 42, -82); g.add(lblChimboH);

  // Iluminación crepuscular + cálida ceremonial (3 luces reales en total para 60 FPS en Chrome/Edge)
  g.add(new THREE.HemisphereLight(0x88a4c6, 0x382a20, 0.78));
  const duskSun = configureKeyLight(new THREE.DirectionalLight(0xf2cfa2, 1.45), { size: 16, near: 4, far: 48 });
  duskSun.position.set(14, 22, 16);
  g.add(duskSun);

  const vaultLight = new THREE.PointLight(0xffd79c, 22, 30, 1.4);
  vaultLight.position.set(0.4, 5.2, -1.2); g.add(vaultLight);

  // Explanada arquitectónica asimétrica en piedra andesita y losas de hormigón oscuro con incrustaciones de bronce
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.7, 23.0), pal.floorDark);
  terrace.position.set(0, -0.35, -0.5); terrace.receiveShadow = true; g.add(terrace);
  const bronzeLine1 = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 20), pal.bronze);
  bronzeLine1.rotation.x = -Math.PI / 2; bronzeLine1.position.set(0.4, 0.008, -0.8);
  const bronzeLine2 = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.06), pal.bronze);
  bronzeLine2.rotation.x = -Math.PI / 2; bronzeLine2.position.set(0, 0.008, -1.2);
  g.add(bronzeLine1, bronzeLine2);

  // Pórtico cubierto asimétrico al oeste (columnata monumental en hormigón y travertino, h = 7.6 m)
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 20.0), pal.concreteDark);
  porticoRoof.position.set(-8.8, 7.4, 0); porticoRoof.castShadow = porticoRoof.receiveShadow = true;
  const porticoWallW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.6, 20.0), pal.travertine);
  porticoWallW.position.set(-11.8, 3.8, 0); porticoWallW.receiveShadow = true;
  g.add(porticoRoof, porticoWallW);
  [-8.0, -2.5, 3.0, 8.2].forEach(z => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.4, 0.45), pal.andesiteDark);
    col.position.set(-5.8, 3.7, z); col.castShadow = col.receiveShadow = true;
    g.add(col);
  });

  // Muro exento asimétrico al sureste (resguarda fotografías y enmarca el ingreso)
  const eastScreen = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.6, 11.2), pal.andesite);
  eastScreen.position.set(11.4, 2.3, 2.4); eastScreen.castShadow = eastScreen.receiveShadow = true;
  const plaque05 = roomNumberPlaque('05', 'Ecuador se Levanta', 'Símbolo patrio, solidaridad y ucronía preventiva', { dark: true });
  plaque05.position.set(11.12, 2.2, 6.2); plaque05.rotation.y = -Math.PI / 2;
  g.add(eastScreen, plaque05);
  museumSpot(g, { from: [8.8, 4.6, 6.2], to: [11.1, 2.2, 6.2], color: 0xffe4be, intensity: 30, distance: 7, angle: 0.52 });

  // Barandilla de vidrio estructural y pasamanos continuo de bronce abierto hacia el Chimborazo
  const northGlass = new THREE.Mesh(new THREE.BoxGeometry(23.6, 1.0, 0.03), pal.glass);
  northGlass.position.set(0, 0.52, -11.8);
  const northRail = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.05, 0.08), pal.bronze);
  northRail.position.set(0, 1.04, -11.8);
  const northCurb = new THREE.Mesh(new THREE.BoxGeometry(23.8, 0.14, 0.24), pal.andesiteDark);
  northCurb.position.set(0, 0.07, -11.8);
  g.add(northGlass, northRail, northCurb);

  // Banca contemplativa frente al espejo de agua y al Chimborazo
  const bench5 = galleryBench(pal, { length: 3.4, depth: 0.64 });
  bench5.position.set(-3.2, 0, 5.4);
  g.add(bench5);

  // 4 Fotografías curatoriales en el pórtico oeste y muro sureste
  const s5Coords = [
    [-11.45, 2.3, 4.2, Math.PI / 2],
    [-11.45, 2.3, -1.2, Math.PI / 2],
    [11.08, 2.3, 2.4, -Math.PI / 2],
    [11.08, 2.3, -1.6, -Math.PI / 2],
  ];
  FOTOS_S5.forEach((item, idx) => {
    const [x, y, z, ry] = s5Coords[idx];
    const fr = museumPhotoFrame(pal, item, () => alive, { width: 2.35, height: 1.78, darkMat: true });
    fr.position.set(x, y, z); fr.rotation.y = ry;
    tag(fr, item.id); g.add(fr);
    museumSpot(g, {
      from: [x + (ry > 0 ? 2.2 : -2.2), 5.6, z],
      to: [x, y, z],
      color: 0xffe6c2, intensity: 30, distance: 8.5, angle: 0.52,
    });
  });

  // ================= 2. LAS 3 OBRAS MONUMENTALES =================
  const matHit = new THREE.MeshBasicMaterial({ visible: false });

  // --- SIGNO 1: ESCUDO NACIONAL Y CHIMBORAZO (Bajo el pórtico oeste, bronce patinado y esmalte) ---
  const sEscudo = new THREE.Group(); sEscudo.position.set(-7.6, 0, -5.8); sEscudo.rotation.y = 0.52;
  const escPlinth = museumPlinth(pal, { w: 2.6, h: 0.92, d: 1.7, material: pal.andesiteDark, read: ctx.bit.has('escudo') });
  statusNodes.escudo = escPlinth.statusMat;

  const crest = new THREE.Group(); crest.position.set(0, 2.75, 0); crest.scale.setScalar(1.55);
  const geoLance = new THREE.CylinderGeometry(0.02, 0.02, 1.98, 10);
  [-0.54, -0.32, 0.32, 0.54].forEach(a => {
    const fg = new THREE.Group(); fg.rotation.z = a;
    fg.add(new THREE.Mesh(geoLance, pal.bronze));
    const side = a < 0 ? -1 : 1;
    [[0xd4a428, 0.22, 0.58], [0x1c4a82, 0.13, 0.4], [0xa4282e, 0.13, 0.27]].forEach(([c, h, y]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.035), new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));
      strip.position.set(side * 0.2, y, -0.04); fg.add(strip);
    });
    crest.add(fg);
  });
  [-1, 1].forEach(s => {
    const br = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 20, Math.PI * 0.68), new THREE.MeshStandardMaterial({ color: 0x2d5838, roughness: 0.7 }));
    br.position.set(s * 0.14, -0.1, -0.04); br.rotation.z = s > 0 ? -0.5 : Math.PI - 0.5; crest.add(br);
  });
  const ovalRim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 32), pal.bronze); ovalRim.rotation.x = Math.PI / 2; ovalRim.scale.set(0.84, 1, 1.18);
  const ovalSky = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.14, 32), new THREE.MeshStandardMaterial({ color: 0x427aa8, roughness: 0.55 })); ovalSky.rotation.x = Math.PI / 2; ovalSky.scale.set(0.84, 1, 1.18);
  const sun3D = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), pal.bronze); sun3D.position.set(0, 0.54, 0.09);
  const chimbo3D = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 22), new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.7 })); chimbo3D.position.set(0, 0.05, 0.08); chimbo3D.scale.z = 0.35;
  const river3D = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.05), new THREE.MeshStandardMaterial({ color: 0x22547d, roughness: 0.45 })); river3D.position.set(0, -0.32, 0.075);
  const matCondor = new THREE.MeshStandardMaterial({ color: 0x1d1816, roughness: 0.55, metalness: 0.25 });
  const cBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 8, 10), matCondor); cBody.position.set(0, 0.96, 0.05);
  [-1, 1].forEach(s => {
    const wMain = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.035), matCondor); wMain.position.set(s * 0.31, 1.01, 0.05); wMain.rotation.z = s * 0.22;
    const wTip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.085, 0.03), matCondor); wTip.position.set(s * 0.57, 1.09, 0.05); wTip.rotation.z = s * 0.36;
    crest.add(wMain, wTip);
  });
  crest.add(ovalRim, ovalSky, sun3D, chimbo3D, river3D, cBody);

  const lecEsc = editorialLectern(pal, {
    code: 'AV·05.01 · MITO CULTURAL',
    title: 'El Chimborazo en el Escudo',
    meta: 'RELIEVE EN BRONCE · ROLAND BARTHES',
    body: 'Integrar un volcán real en el emblema de la República convierte la geografía en símbolo patrio: un mito cultural que sintetiza unidad y soberanía.',
    footnote: 'SELECCIONA EL ESCUDO PARA CATALOGAR',
    dark: true,
  });
  lecEsc.position.set(1.75, 0, 0.7); lecEsc.rotation.y = -0.35;
  const lEsc = label('01 · Escudo Nacional y Chimborazo', { near: 11, kind: 'sign' }); lEsc.position.y = 4.95;
  const hitEsc = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.6, 1.8), matHit); hitEsc.position.y = 2.4;
  sEscudo.add(escPlinth.group, crest, lecEsc, lEsc, hitEsc);
  tag(sEscudo, 'escudo'); g.add(sEscudo);
  museumSpot(g, { from: [-5.8, 6.8, -3.4], to: [-7.6, 2.7, -5.8], color: 0xffe4bc, intensity: 58, distance: 14, angle: 0.45 });

  // --- SIGNO 2: ESPEJO DE AGUA Y BÓVEDA DE SOLIDARIDAD (MEMORIAL ABRIL 2016) ---
  const sBoveda = new THREE.Group(); sBoveda.position.set(0.4, 0, -1.2);
  const poolBase = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.36, 6.2), pal.andesiteDark); poolBase.position.y = 0.18; poolBase.receiveShadow = true;
  const waterMirror = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshStandardMaterial({ color: 0x0e1824, metalness: 0.86, roughness: 0.06 })
  );
  waterMirror.rotation.x = -Math.PI / 2; waterMirror.position.y = 0.37;
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(6.28, 0.04, 6.28), pal.bronze); poolRim.position.y = 0.37;
  const bovStatusMat = new THREE.MeshBasicMaterial({ color: ctx.bit.has('boveda') ? 0x67b887 : 0xc29c62 });
  statusNodes.boveda = bovStatusMat;
  const bovBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.025, 0.02), bovStatusMat); bovBar.position.set(0, 0.37, 3.16);

  // 4 columnas-luminarias en las esquinas del espejo de agua (sin 4 PointLights extras)
  const brazierFlames = [];
  const corners = [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]];
  corners.forEach(([bx, bz], i) => {
    const bg = new THREE.Group(); bg.position.set(bx, 0.36, bz);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 0.34), pal.andesite); col.position.y = 0.525; col.castShadow = true;
    const cup = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), pal.bronze); cup.position.y = 1.08;
    const fMat = new THREE.MeshStandardMaterial({ color: 0x5c4a38, emissive: 0x2e2014, emissiveIntensity: 0.2, roughness: 0.3 });
    const flame = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 12), fMat); flame.position.y = 1.24;
    const hitF = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.9), matHit); hitF.position.y = 0.8;
    bg.add(col, cup, flame, hitF);
    tag(bg, `farol_${i}`);
    sBoveda.add(bg);
    brazierFlames.push({ mesh: flame, mat: fMat });
  });

  // Instalación arquitectónica cenital: Bóveda de filamentos suspendidos en 2 InstancedMesh (50 → 2 draw calls)
  const canopyGroup = new THREE.Group(); canopyGroup.position.y = 5.6;
  for (let a = 0; a < 4; a++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 5.4, 8), pal.steel);
    post.position.set(corners[a][0], -2.5, corners[a][1]);
    canopyGroup.add(post);
  }
  const pendantMat = new THREE.MeshStandardMaterial({ color: 0x4a4035, emissive: 0xffd28a, emissiveIntensity: 0.08, roughness: 0.25 });
  const cordInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 5), pal.steel, 25);
  const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 8, 6), pendantMat, 25);
  const pDummy = new THREE.Object3D();
  let pIdx = 0;
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      const dist = Math.hypot(gx, gz);
      const drop = 0.65 + (2.9 - dist) * 0.34;
      pDummy.position.set(gx * 1.05, -drop / 2, gz * 1.05);
      pDummy.scale.set(1, drop, 1);
      pDummy.updateMatrix();
      cordInst.setMatrixAt(pIdx, pDummy.matrix);
      pDummy.position.set(gx * 1.05, -drop, gz * 1.05);
      pDummy.scale.set(1, 1, 1);
      pDummy.updateMatrix();
      bulbInst.setMatrixAt(pIdx, pDummy.matrix);
      pIdx++;
    }
  }
  canopyGroup.add(cordInst, bulbInst);
  const beam = lightShaft({ topR: 1.4, botR: 3.1, height: 6.2, color: 0xffdfaa, opacity: 0.015 });
  beam.position.y = 3.1;

  const lBov = label('02 · Bóveda de Solidaridad (Enciende las 4 luces)', { near: 11, kind: 'sign' }); lBov.position.y = 2.45;
  const hitPool = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 5.2), matHit); hitPool.position.y = 0.4;
  const poolHitGrp = new THREE.Group(); poolHitGrp.add(poolBase, waterMirror, poolRim, bovBar, hitPool);
  tag(poolHitGrp, 'boveda');
  sBoveda.add(contactShadow(4.5, 0.45), poolHitGrp, canopyGroup, beam, lBov);
  g.add(sBoveda);

  // Partículas cálidas muy sobrias que se elevan sobre el espejo de agua cuando se enciende la bóveda
  const warmLanterns = emitter({ n: 70, color: 0xffe0a4, size: 0.32, speed: 0.62, spread: 14, height: 18, add: true, opacity: 0.55, origin: [0.4, 1.0, -1.2] });
  warmLanterns.points.visible = false;
  g.add(warmLanterns.points);

  // --- SIGNO 3: DÍPTICO MONOLÍTICO DE LA UCRONÍA (Este-norte) ---
  const sUcronia = new THREE.Group(); sUcronia.position.set(6.8, 0, -5.2); sUcronia.rotation.y = -0.45;
  const ucrPlinth = museumPlinth(pal, { w: 2.9, h: 0.46, d: 1.35, material: pal.andesiteDark, read: ctx.bit.has('ucronia') });
  statusNodes.ucronia = ucrPlinth.statusMat;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.45, 0.24), pal.bronze); frameL.position.set(-1.32, 2.2, 0);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.45, 0.24), pal.bronze); frameR.position.set(1.32, 2.2, 0);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.28), pal.bronze); frameTop.position.set(0, 3.92, 0);
  const portalFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.44, 3.12),
    new THREE.MeshStandardMaterial({ map: crearTexturaUcronia(), roughness: 0.55 })
  );
  portalFace.position.set(0, 2.2, 0.02);
  const lUcr = label('03 · Díptico de la Ucronía «¿Y si…?»', { near: 11, kind: 'sign' }); lUcr.position.y = 4.45;
  const hitUcr = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.1, 1.1), matHit); hitUcr.position.y = 2.1;
  sUcronia.add(ucrPlinth.group, frameL, frameR, frameTop, portalFace, lUcr, hitUcr);
  tag(sUcronia, 'ucronia'); g.add(sUcronia);
  museumSpot(g, { from: [5.4, 6.2, -2.2], to: [6.8, 2.2, -5.2], color: 0xffe8c6, intensity: 44, distance: 12, angle: 0.48 });

  // ================= 3. LÓGICA DE BÓVEDA DE SOLIDARIDAD =================
  const encenderBoveda = () => {
    vaultLit = true;
    braziersLit.fill(true);
    brazierFlames.forEach(b => {
      b.mat.emissive.setHex(0xffc878);
      b.mat.emissiveIntensity = 1.9;
    });
    warmLanterns.points.visible = true;
    sfxVaultChord();
    ctx.fx.flash('#e6c486', 540, 0.2);
    ctx.fx.toast('Bóveda de Solidaridad · Ecuador se Levanta');
    ctx.ui.panel('Bóveda de Solidaridad encendida: las luminarias suspendidas sobre el espejo de agua honran la respuesta colectiva del Ecuador tras abril de 2016.');
  };

  const updateNav = () => {
    ctx.ui.nav({
      prev: () => ctx.go('sala4', -1),
      next: end ? () => ctx.go('bitacora', 1) : null,
      nextLabel: 'Ir al Gabinete de Archivo →',
    });
  };
  const check = () => {
    if (!end && found >= 3) {
      end = true; updateNav(); ctx.narrate('sala5', ['s5_5']);
    }
  };

  const encenderBrasero = idx => {
    if (!braziersLit[idx]) {
      braziersLit[idx] = true;
      brazierFlames[idx].mat.emissive.setHex(0xffc878);
      brazierFlames[idx].mat.emissiveIntensity = 1.9;
      vaultLight.intensity = 22 + braziersLit.filter(Boolean).length * 7;
      sfxTap();
      const litCount = braziersLit.filter(Boolean).length;
      ctx.fx.toast(BRAZIER_MSGS[litCount - 1]);
      if (litCount === 4) {
        encenderBoveda();
        if (!ctx.bit.has('boveda')) {
          const s = ctx.guion.sala5.signos.find(x => x.id === 'boveda');
          record(ctx, 'boveda', true, 'Has encendido las cuatro luces conmemorativas. ' + s.explicacion);
          statusNodes.boveda?.color.setHex(0x67b887);
          found = ids.filter(id => ctx.bit.has(id)).length;
          check();
        }
      }
    } else if (!ctx.bit.has('boveda')) {
      const nextUnlit = braziersLit.findIndex(v => !v);
      if (nextUnlit >= 0) encenderBrasero(nextUnlit);
    } else {
      const s = ctx.guion.sala5.signos.find(x => x.id === 'boveda');
      ctx.ui.panel(s.explicacion);
    }
  };

  return {
    group: g, taps,
    spawn: [0.2, 1.7, 9.2],
    // Objeto puente hacia Bitácora: arco curvo mirando hacia el Espejo de Agua y Bóveda de Solidaridad
    bridgeOut: { pos: [3.2, 2.9, 1.9], lookAt: [0.4, 0.45, -1.2], fov: 42, arc: 2.2 },
    bridgeBack: { pos: [-5.2, 2.4, -3.2], lookAt: [-7.6, 2.75, -5.8], fov: 42, arc: -1.9 },
    mood: { bg: 0x0c1422, fog: 0.0044, motes: 0xf2dfbe, envIntensity: 0.28, exposure: 1.06 },
    limit: p => {
      p.x = Math.max(-10.5, Math.min(10.2, p.x));
      p.z = Math.max(-10.6, Math.min(10.2, p.z));
    },
    hoverText: id => {
      if (id?.startsWith('farol_')) return 'Encender luminaria conmemorativa';
      if (id === 'boveda') return braziersLit.every(Boolean) ? 'AV·05.02 · Bóveda de Solidaridad' : 'Encender las 4 luces de solidaridad';
      if (id === 'escudo') return 'AV·05.01 · Escudo Nacional y Chimborazo';
      if (id === 'ucronia') return 'AV·05.03 · Díptico «¿Y si…?» (Ucronía)';
      return 'Consultar ficha curatorial';
    },
    enter() {
      ctx.fx.setBloom(0.24, 0.92);
      updateNav();
      addSpatialSource({ position: [0.4, 1.8, -1.2], type: 'vault', refDistance: 3.0, maxDistance: 20, volume: 0.036 });
      addSpatialSource({ position: [6.8, 2.0, -5.2], type: 'portal', refDistance: 2.5, maxDistance: 16, volume: 0.025 });
      ctx.ui.action('Encender Bóveda de Solidaridad', encenderBoveda);
      ctx.narrate('sala5', ['s5_1', 's5_2', 's5_3', 's5_4']);
    },
    leave() { alive = false; },
    async onTap(id) {
      const foto = FOTOS_S5.find(f => f.id === id);
      if (foto) { ctx.ui.panel(`${foto.titulo} — ${foto.ficha}`); return; }
      if (id?.startsWith('farol_')) { encenderBrasero(parseInt(id.slice(6), 10)); return; }
      if (id === 'boveda') {
        const nextUnlit = braziersLit.findIndex(v => !v);
        if (nextUnlit >= 0) { encenderBrasero(nextUnlit); return; }
        const s = ctx.guion.sala5.signos.find(x => x.id === 'boveda');
        ctx.ui.panel(s.explicacion);
        return;
      }
      const first = await classify(ctx, 'sala5', id);
      if (ctx.bit.has(id)) statusNodes[id]?.color.setHex(0x67b887);
      if (first) { found++; check(); }
    },
    update(t, dt) {
      if (vaultLit) {
        warmLanterns.update(dt);
        vaultIntensity = Math.min(1, vaultIntensity + dt * 0.65);
        pendantMat.emissiveIntensity = vaultIntensity * (1.45 + Math.sin(t * 2.2) * 0.22);
        vaultLight.intensity = 22 + vaultIntensity * 38;
        beam.userData.setOpacity?.(0.015 + vaultIntensity * 0.055);
      }
      brazierFlames.forEach((b, i) => {
        if (braziersLit[i]) b.mat.emissiveIntensity = 1.85 + Math.sin(t * 6.5 + i) * 0.25;
      });
    },
  };
}
