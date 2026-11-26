import * as THREE from 'three';
import { classify, record, label } from '../core/signs.js';
import { emitter } from '../core/fx.js';
import { addSpatialSource, sfxQuake } from '../core/ambience.js';
import { magmaFlow, contactShadow, lightShaft, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, addCoveStrip,
  galleryBench, museumPlinth, roomNumberPlaque, editorialLectern,
  museumPhotoFrame, addBaseboardAO,
} from '../core/museum.js';

const FAULT_X = -1.2;

const SISMOS = [
  {
    id: 'sismo_1868', anio: '1868', fecha: '16 de agosto de 1868', lugar: 'Ibarra y Otavalo', mw: '~7.2 Mw · Intensidad X',
    code: 'AV·02.H1 · IMBABURA 1868', titulo: 'Terremoto de Ibarra (1868)', sub: '~7.2 Mw · Falla cortical del norte andino',
    wiki: 'Ibarra_(Ecuador)', x: -6.8, z: 3.4, side: 1,
    ficha: 'Terremoto de Imbabura (16 ago 1868, ~7.2 Mw): originado en el sistema de fallas corticales del norte andino. Devastó edificaciones coloniales de adobe y tapial en Ibarra, Otavalo y Cotacachi.',
  },
  {
    id: 'sismo_1949', anio: '1949', fecha: '5 de agosto de 1949', lugar: 'Ambato y Pelileo', mw: '6.8 Mw · ~5 050 víctimas',
    code: 'AV·02.H2 · TUNGURAHUA 1949', titulo: 'Terremoto de Ambato y Pelileo (1949)', sub: '6.8 Mw · Origen de la normativa sísmica nacional',
    wiki: 'Terremoto_de_Ambato_de_1949', x: 5.8, z: 0.4, side: -1,
    ficha: 'Terremoto de Ambato y Pelileo (5 ago 1949, 6.8 Mw): destruyó por completo Pelileo y gran parte de Ambato. Marcó un quiebre diacrónico: impulsó los primeros códigos de construcción sismorresistente del Ecuador.',
  },
  {
    id: 'sismo_1987', anio: '1987', fecha: '5 de marzo de 1987', lugar: 'El Reventador (Napo)', mw: '6.1 y 6.9 Mw · Deslizamientos',
    code: 'AV·02.H3 · NAPO 1987', titulo: 'Sismos de El Reventador (1987)', sub: '6.1 y 6.9 Mw · Vulnerabilidad de infraestructura estratégica',
    wiki: 'Volcán_El_Reventador', x: -6.8, z: -4.4, side: 1,
    ficha: 'Sismos de El Reventador (5 mar 1987, 6.1 y 6.9 Mw): provocaron deslaves y flujos de lodo que destruyeron ~40 km del Oleoducto Transecuatoriano (SOTE), revelando la fragilidad de la infraestructura en ladera.',
  },
  {
    id: 'sismo_2016', anio: '2016', fecha: '16 de abril de 2016', lugar: 'Pedernales (Manabí)', mw: '7.8 Mw · Subducción Nazca',
    code: 'AV·02.H4 · MANABÍ 2016', titulo: 'Terremoto de Pedernales (2016)', sub: '7.8 Mw · 18:58 · Interfaz Nazca–Sudamericana',
    wiki: 'Terremoto_de_Ecuador_de_2016', x: 5.8, z: -6.4, side: -1,
    ficha: 'Terremoto de Pedernales (16 abr 2016, 18:58, 7.8 Mw): ruptura de subducción entre la placa de Nazca y Sudamérica. Dejó 673 fallecidos, movilizó a todo el país y consolidó la red sísmica del IG-EPN y la norma NEC.',
  },
];

export default function sala2(ctx) {
  const g = new THREE.Group(), taps = [], cables = [], statusNodes = {};
  const ids = ['grieta', 'historia', 'hablo'];
  let found = ids.filter(id => ctx.bit.has(id)).length, end = found === 3, alive = true;
  let quakeTime = -1, quakePhaseTimer = null;
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 1. TRINCHERA GEOLÓGICA ASIMÉTRICA CON TECHO EN CUÑA =================
  g.add(new THREE.HemisphereLight(0x888078, 0x261a14, 0.56));

  const slitSun = configureKeyLight(new THREE.DirectionalLight(0xd8e2ec, 1.45), { size: 15, near: 2, far: 34 });
  slitSun.position.set(4, 15, 4);
  slitSun.target.position.set(FAULT_X, 0, -2);
  g.add(slitSun, slitSun.target);

  // Luz subterránea contenida dentro de la fosa (se intensifica solo durante el sismo)
  const faultLight = new THREE.PointLight(0xc85224, 18, 20, 1.6);
  faultLight.position.set(FAULT_X, 0.8, -1.5);
  g.add(faultLight);
  const alarmLight = new THREE.PointLight(0xc93224, 0, 28, 1.4);
  alarmLight.position.set(0, 6.4, -1);
  g.add(alarmLight);

  // Dos losas tectónicas asimétricas separadas por la falla longitudinal en x = FAULT_X (-1.2)
  const plateL = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.8, 26), pal.floorDark);
  plateL.position.set(FAULT_X - 4.7, -0.4, -0.5); plateL.receiveShadow = true;
  const plateR = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.8, 26), pal.floorDark);
  plateR.position.set(FAULT_X + 6.0, -0.4, -0.5); plateR.receiveShadow = true;
  g.add(plateL, plateR);

  // Fondo profundo de la fosa tectónica con estratos y magma contenido
  const trenchFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 26), pal.andesiteDark);
  trenchFloor.rotation.x = -Math.PI / 2; trenchFloor.position.set(FAULT_X, -1.6, -0.5);
  const faultTex = magmaFlow(1, 7);
  const faultGlowMat = new THREE.MeshStandardMaterial({
    map: faultTex, emissiveMap: faultTex, emissive: 0xc44216, emissiveIntensity: 0.75, roughness: 0.8,
  });
  const faultVein = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 24), faultGlowMat);
  faultVein.rotation.x = -Math.PI / 2; faultVein.position.set(FAULT_X, -1.56, -0.5);
  // Paredes verticales de la fosa
  const trenchSideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 25.5), pal.andesite);
  trenchSideL.position.set(FAULT_X - 0.92, -0.82, -0.5);
  const trenchSideR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 25.5), pal.andesite);
  trenchSideR.position.set(FAULT_X + 0.92, -0.82, -0.5);
  // Perfiles de borde en acero Corten a lo largo de la trinchera
  [-0.92, 0.92].forEach(dx => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 25.5), pal.corten);
    curb.position.set(FAULT_X + dx, 0.04, -0.5);
    g.add(curb);
  });
  g.add(trenchFloor, faultVein, trenchSideL, trenchSideR);

  // 3 Pasarelas asimétricas de acero Corten y vidrio laminado cruzando la falla
  [7.4, -0.6, -8.2].forEach(z => {
    const brGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 2.0), pal.glass);
    brGlass.position.set(FAULT_X, 0.03, z);
    const brFrame = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 2.12), pal.corten);
    brFrame.position.set(FAULT_X, 0.0, z);
    g.add(brGlass, brFrame);
  });

  // Muros asimétricos: muro oeste en piedra andesita maciza, muro este en hormigón visto con nichos retraídos
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 10.4, 26), pal.andesite);
  wallW.position.set(-9.2, 5.2, -0.5); wallW.receiveShadow = true;
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.4, 26), pal.concreteDark);
  wallE.position.set(8.6, 5.2, -0.5); wallE.receiveShadow = true;
  // Estratos monolíticos tallados sobre el muro norte con grieta vertical real (sin placa neón plana)
  const backL = new THREE.Mesh(new THREE.BoxGeometry(8.6, 10.6, 1.2), pal.andesiteDark);
  backL.position.set(FAULT_X - 4.7, 5.3, -13.0); backL.receiveShadow = true;
  const backR = new THREE.Mesh(new THREE.BoxGeometry(10.8, 10.6, 1.2), pal.concreteDark);
  backR.position.set(FAULT_X + 5.9, 5.3, -13.0); backR.receiveShadow = true;
  const backSlitGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 9.8),
    new THREE.MeshBasicMaterial({ color: 0xb0c2d4 })
  );
  backSlitGlow.position.set(FAULT_X, 4.9, -13.45);
  const wallS = new THREE.Mesh(new THREE.BoxGeometry(19, 10, 0.6), pal.concreteDark);
  wallS.position.set(0, 5.0, 12.4);
  g.add(wallW, wallE, backL, backR, backSlitGlow, wallS);

  addBaseboardAO(g, -8.75, -0.5, 25, Math.PI / 2, 0.6);
  addBaseboardAO(g, 8.2, -0.5, 25, -Math.PI / 2, 0.56);

  // Compresión de llegada sur (h = 3.5 m) + techo inclinado asimétrico ascendente (4.6 m → 9.4 m) con raja cenital
  const entryCeil = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.45, 5.6), pal.concreteDark);
  entryCeil.position.set(0, 3.65, 9.6);
  const wedgeL = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 21.5), pal.concreteDark);
  wedgeL.position.set(FAULT_X - 4.6, 7.1, -2.5); wedgeL.rotation.x = 0.21;
  const wedgeR = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 21.5), pal.concreteDark);
  wedgeR.position.set(FAULT_X + 6.0, 7.1, -2.5); wedgeR.rotation.x = 0.21;
  const slitSky = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 19.5), new THREE.MeshBasicMaterial({ color: 0xbfd0e0 }));
  slitSky.rotation.x = Math.PI / 2 + 0.21; slitSky.position.set(FAULT_X, 7.5, -2.5);
  g.add(entryCeil, wedgeL, wedgeR, slitSky);

  // Haz de luz cenital Fresnel bajando desde la grieta del techo hacia la falla
  const trenchBeam = lightShaft({ topR: 0.7, botR: 2.3, height: 8.6, color: 0xd4e2f0, opacity: 0.055 });
  trenchBeam.position.set(FAULT_X, 4.4, -3.5);
  g.add(trenchBeam);

  // Placa en bajorrelieve "02 · Cuando la Tierra Habló" al descender
  const plaque02 = roomNumberPlaque('02', 'Cuando la Tierra Habló', 'Sincronía, diacronía y archivo sísmico 1868–2016', { dark: true });
  plaque02.position.set(-8.75, 2.0, 9.2); plaque02.rotation.y = Math.PI / 2;
  g.add(plaque02);
  museumSpot(g, { from: [-6.8, 3.3, 9.2], to: [-8.7, 2.0, 9.2], color: 0xffe4be, intensity: 28, distance: 6.5, angle: 0.55 });

  // Muro cortavista bajo junto a la entrada este + banca de descanso
  const baffle2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.36), pal.andesiteDark);
  baffle2.position.set(3.4, 1.6, 6.9); baffle2.castShadow = baffle2.receiveShadow = true;
  const bench2 = galleryBench(pal, { length: 2.8, depth: 0.62 });
  bench2.position.set(5.4, 0, 5.2); bench2.rotation.y = -Math.PI / 2;
  g.add(baffle2, bench2);

  // Luminarias arquitectónicas suspendidas que oscilan con física real durante el sismo
  const alarmBulbs = [];
  [-7.5, -1.8, 3.6].forEach((z, idx) => {
    const hCeil = 5.4 + (-z + 5) * 0.21;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.32, 0.36), pal.steel);
    beam.position.set(0, hCeil, z); g.add(beam);
    [-3.8, 3.2].forEach(x => {
      const piv = new THREE.Group(); piv.position.set(x, hCeil - 0.16, z);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 6), pal.steel); cord.position.y = -0.75;
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.24, 14), pal.steel); shade.position.y = -1.56;
      const bMat = new THREE.MeshBasicMaterial({ color: 0xffdeb4 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bMat); bulb.position.y = -1.66;
      piv.add(cord, shade, bulb); g.add(piv); cables.push(piv); alarmBulbs.push(bMat);
    });
  });

  // Onda sísmica discreta + polvo mineral cayendo durante el terremoto + rocas
  const waveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.05, 48),
    new THREE.MeshBasicMaterial({ color: 0xd96b38, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  waveRing.rotation.x = -Math.PI / 2; waveRing.position.set(FAULT_X, 0.06, -1.5); g.add(waveRing);
  const quakeDust = emitter({ n: 85, color: 0x9c9086, size: 0.65, speed: -1.7, spread: 14, height: 8.2, opacity: 0.32, origin: [0, 8.2, -1] });
  quakeDust.points.visible = false;
  g.add(quakeDust.points);

  const fallingRocks = [];
  const fallGeo = new THREE.DodecahedronGeometry(0.24, 1);
  for (let i = 0; i < 28; i++) {
    const rk = new THREE.Mesh(fallGeo, pal.andesiteDark);
    rk.visible = false;
    rk.userData = { vy: 0, rot: 0, delay: 0 };
    g.add(rk); fallingRocks.push(rk);
  }

  // ================= 2. 4 VITRINAS HISTÓRICAS ASIMÉTRICAS (1868, 1949, 1987, 2016) =================
  SISMOS.forEach(s => {
    const st = new THREE.Group(); st.position.set(s.x, 0, s.z);
    const vit = museumPlinth(pal, { w: 2.0, h: 0.88, d: 1.75, material: pal.andesiteDark, withVitrine: true, vitrineH: 1.45 });
    st.add(vit.group);
    const lbl = label(`${s.anio} · ${s.lugar}`, { near: 8.2, kind: 'info' });
    lbl.position.set(0, 2.58, 0);
    st.add(lbl);

    const dio = new THREE.Group(); dio.position.y = 0.92;
    if (s.anio === '1868') {
      const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.88, 12), pal.travertine); col1.position.set(-0.38, 0.44, 0); col1.rotation.z = 0.1;
      const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.56, 12), pal.travertine); col2.position.set(0.38, 0.28, 0); col2.rotation.z = -0.24;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.085, 10, 16, Math.PI * 0.65), pal.corten); arch.position.set(-0.02, 0.86, 0); arch.rotation.z = 0.34;
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 12), pal.bronze); bell.position.set(0.22, 0.12, 0.3); bell.rotation.z = 1.25;
      dio.add(col1, col2, arch, bell);
    } else if (s.anio === '1949') {
      const tLow = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.64), pal.travertine); tLow.position.y = 0.28;
      const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.52), pal.plasterWarm); tTop.position.set(0.12, 0.8, 0.04); tTop.rotation.z = -0.18;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.32, 4), pal.bronze); dome.position.set(0.18, 1.18, 0.04); dome.rotation.y = Math.PI / 4; dome.rotation.z = -0.18;
      dio.add(tLow, tTop, dome);
    } else if (s.anio === '1987') {
      const slope = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.88, 14), new THREE.MeshStandardMaterial({ color: 0x32422d, roughness: 0.9 })); slope.position.set(-0.16, 0.44, -0.08);
      const slide = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x624a38, roughness: 0.92 })); slide.position.set(0.22, 0.25, 0.14);
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 12), pal.corten); p1.rotation.z = Math.PI / 2; p1.position.set(-0.3, 0.32, 0.34);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.6, 12), pal.corten); p2.rotation.z = 1.2; p2.position.set(0.3, 0.2, 0.4);
      dio.add(slope, slide, p1, p2);
    } else {
      const sea = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 1.25), new THREE.MeshStandardMaterial({ color: 0x223c52, roughness: 0.22, metalness: 0.35 })); sea.position.set(-0.34, 0.06, 0);
      const land = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 1.25), new THREE.MeshStandardMaterial({ color: 0x4b5842, roughness: 0.88 })); land.position.set(0.34, 0.1, 0);
      const hypo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), new THREE.MeshStandardMaterial({ color: 0xd94e22, emissive: 0xc44216, emissiveIntensity: 1.5 })); hypo.position.set(-0.24, 0.14, 0.04);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.38), pal.concreteLight); bldg.position.set(0.34, 0.58, -0.16);
      dio.add(sea, land, hypo, bldg);
    }
    st.add(dio);

    // Fotografía museográfica empotrada en el muro detrás de cada vitrina
    const photo = museumPhotoFrame(pal, s, () => alive, { width: 2.35, height: 1.78, darkMat: true });
    photo.position.set(s.side * -1.8, 2.75, 0);
    photo.rotation.y = s.side * (Math.PI / 2);
    st.add(photo);
    tag(st, s.id); g.add(st);

    museumSpot(g, {
      from: [s.x + s.side * 1.4, 5.2, s.z + 0.6],
      to: [s.x, 1.3, s.z],
      color: 0xffe4bc, intensity: 36, distance: 10, angle: 0.48,
    });
  });

  // ================= 3. LOS 3 SIGNOS SEMIÓTICOS (CERO OCTAEDROS FLOTANTES) =================
  const matHit = new THREE.MeshBasicMaterial({ visible: false });

  // --- SIGNO 1: CORTE ESTRATIGRÁFICO EN VOLADIZO SOBRE LA FALLA (Índice) ---
  const sGrieta = new THREE.Group(); sGrieta.position.set(FAULT_X - 1.9, 0, 3.6);
  const grPlinth = museumPlinth(pal, { w: 1.9, h: 0.72, d: 1.35, material: pal.steel, read: ctx.bit.has('grieta') });
  statusNodes.grieta = grPlinth.statusMat;
  const strataCols = [0x2a2420, 0x543c2e, 0x82654f, 0x3b2e28];
  strataCols.forEach((scCol, idx) => {
    const m = new THREE.MeshStandardMaterial({ color: scCol, roughness: 0.9 });
    const lyA = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.84), m);
    lyA.position.set(-0.36, 0.84 + idx * 0.18, 0); lyA.castShadow = true;
    const lyB = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.84), m);
    lyB.position.set(0.38, 0.78 + idx * 0.16, 0.1); lyB.rotation.z = -0.14; lyB.castShadow = true;
    sGrieta.add(lyA, lyB);
  });
  const fissureGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.66, 0.82),
    new THREE.MeshStandardMaterial({ color: 0xc94e22, emissive: 0xc44218, emissiveIntensity: 1.3, roughness: 0.5 })
  );
  fissureGlow.position.set(0.01, 1.08, 0.04);
  const lecGr = editorialLectern(pal, {
    code: 'AV·02.01 · ÍNDICE',
    title: 'Fractura en estratos andinos',
    meta: 'CORTE GEOLÓGICO · DESPLAZAMIENTO CO-SÍSMICO',
    body: 'La grieta abierta en la roca es la cicatriz directa de la energía elástica liberada. Señala su causa física sin necesidad de convención.',
    footnote: 'SELECCIONA LA PIEZA PARA CATALOGAR',
    dark: true,
  });
  lecGr.position.set(-1.35, 0, 0.85); lecGr.rotation.y = 0.5;
  const lblGrieta = label('01 · Fractura estratigráfica', { near: 9.5, kind: 'sign' }); lblGrieta.position.y = 2.05;
  const hitG = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 1.6), matHit); hitG.position.y = 1.0;
  sGrieta.add(grPlinth.group, fissureGlow, lecGr, lblGrieta, hitG);
  tag(sGrieta, 'grieta'); g.add(sGrieta);

  // --- SIGNO 2: SINCRONÍA Y DIACRONÍA — OBELISCO CRONOLÓGICO (Ordenar los 4 sismos) ---
  const sHistoria = new THREE.Group(); sHistoria.position.set(FAULT_X, 0, -4.4);
  const histPlinth = museumPlinth(pal, { w: 2.4, h: 0.52, d: 1.65, material: pal.andesiteDark, read: ctx.bit.has('historia') });
  statusNodes.historia = histPlinth.statusMat;
  const { tex: clkTex, redraw: drawClk } = createSharpCanvas(180, 180, 2);
  drawClk(cg => {
    cg.fillStyle = '#181514'; cg.beginPath(); cg.arc(90, 90, 82, 0, Math.PI * 2); cg.fill();
    cg.strokeStyle = '#b8945c'; cg.lineWidth = 4; cg.stroke();
    cg.textAlign = 'center';
    cg.fillStyle = '#f2eadc'; cg.font = '600 32px "IBM Plex Mono", monospace'; fitText(cg, '18:58', 90, 80, 128);
    cg.fillStyle = '#c45c34'; cg.font = '600 13px "IBM Plex Mono", monospace'; fitText(cg, '16 ABR 2016', 90, 108, 128);
    cg.fillStyle = '#9a9084'; cg.font = '500 11px "IBM Plex Mono", monospace'; fitText(cg, 'SINCRONÍA', 90, 132, 114);
  });
  const syncClock = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.1, 28), pal.bronze);
  syncClock.rotation.x = Math.PI / 2; syncClock.position.set(-0.56, 1.56, 0);
  const syncFace = new THREE.Mesh(new THREE.CircleGeometry(0.49, 28), new THREE.MeshStandardMaterial({ map: clkTex, roughness: 0.45 }));
  syncFace.position.set(-0.56, 1.56, 0.055);
  // 4 columnas diacrónicas escalonadas (1868 → 2016) en acero corten y bronce
  [0.65, 1.05, 1.48, 1.96].forEach((h, i) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, 0.2), i === 3 ? pal.bronze : pal.corten);
    bar.position.set(0.12 + i * 0.28, 0.52 + h / 2, 0); bar.castShadow = true;
    sHistoria.add(bar);
  });
  const lblHist = label('02 · Sincronía y diacronía (Ordenar)', { near: 10, kind: 'sign' }); lblHist.position.y = 2.95;
  const hitH = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 1.8), matHit); hitH.position.y = 1.4;
  sHistoria.add(histPlinth.group, syncClock, syncFace, lblHist, hitH);
  tag(sHistoria, 'historia'); g.add(sHistoria);
  museumSpot(g, { from: [FAULT_X, 6.4, -1.6], to: [FAULT_X, 1.4, -4.4], color: 0xffe8c6, intensity: 48, distance: 12, angle: 0.42 });

  // --- SIGNO 3: SISMÓGRAFO DE PÉNDULO HISTÓRICO («La Tierra habló» · Metáfora) ---
  const sHablo = new THREE.Group(); sHablo.position.set(2.5, 0, 2.8); sHablo.rotation.y = -0.35;
  const habPlinth = museumPlinth(pal, { w: 1.75, h: 0.78, d: 1.25, material: pal.andesiteDark, read: ctx.bit.has('hablo') });
  statusNodes.hablo = habPlinth.statusMat;
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 12, 32, Math.PI), pal.bronze); archFrame.position.y = 1.72;
  [-0.68, 0.68].forEach(px => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 0.94, 12), pal.steel);
    post.position.set(px, 1.25, 0); post.castShadow = true; sHablo.add(post);
  });
  const pendArm = new THREE.Group(); pendArm.position.set(0, 2.38, 0);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.05, 6), pal.bronze); wire.position.y = -0.52;
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), pal.bronze); bob.position.y = -1.04; bob.castShadow = true;
  pendArm.add(wire, bob);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.68, 24), new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.78 }));
  drum.rotation.z = Math.PI / 2; drum.position.set(0, 1.06, 0); drum.castShadow = true;
  const inkRing = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.009, 6, 28), new THREE.MeshBasicMaterial({ color: 0xa83824 }));
  inkRing.rotation.y = Math.PI / 2; inkRing.position.set(0, 1.06, 0);
  const lecHab = editorialLectern(pal, {
    code: 'AV·02.03 · METÁFORA',
    title: '«Cuando la Tierra habló»',
    meta: 'SISMÓGRAFO DE PÉNDULO · ARCHIVO HISTÓRICO',
    body: 'La corteza no posee voz: libera energía elástica en ondas P y S. Llamarlo «rugido» o «habla» es una metáfora que humaniza lo telúrico.',
    footnote: 'SELECCIONA EL INSTRUMENTO PARA CATALOGAR',
    dark: true,
  });
  lecHab.position.set(1.3, 0, 0.55); lecHab.rotation.y = -0.45;
  const lblHablo = label('03 · Sismógrafo de péndulo (Metáfora)', { near: 9.5, kind: 'sign' }); lblHablo.position.y = 2.85;
  const hitHab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 1.4), matHit); hitHab.position.y = 1.4;
  sHablo.add(habPlinth.group, archFrame, pendArm, drum, inkRing, lecHab, lblHablo, hitHab);
  tag(sHablo, 'hablo'); g.add(sHablo);
  museumSpot(g, { from: [2.5, 5.2, 4.4], to: [2.5, 1.4, 2.8], color: 0xffe4bc, intensity: 36, distance: 10, angle: 0.44 });

  // ================= 4. SIMULADOR SÍSMICO 7.8 Mw + ORDEN DIACRÓNICO =================
  const simularSismo = () => {
    if (quakeTime >= 0) return;
    quakeTime = 0;
    sfxQuake();
    ctx.fx.shake(0.08, 1.5);
    ctx.fx.flash('#c86834', 360, 0.16);
    ctx.fx.toast('Fase 1 · Ondas P (compresión)');
    ctx.ui.panel('Simulación 7.8 Mw — Fase 1: Ondas P de compresión vertical (~6 km/s). En segundos llegan las ondas S de cizalla.');
    quakeDust.points.visible = true;
    fallingRocks.forEach((rk, i) => {
      rk.position.set((Math.random() - 0.5) * 14, 7.6 + Math.random() * 2.0, (Math.random() - 0.5) * 18);
      rk.scale.setScalar(0.5 + Math.random() * 0.95);
      rk.userData = { vy: -1 - Math.random() * 2.5, rot: (Math.random() - 0.5) * 6, delay: 1.3 + (i / fallingRocks.length) * 2.8, bounced: false };
      rk.visible = false;
    });
    clearTimeout(quakePhaseTimer);
    quakePhaseTimer = setTimeout(() => {
      if (!alive || quakeTime < 0) return;
      ctx.fx.shake(0.24, 3.6);
      ctx.fx.flash('#b82a1a', 520, 0.28);
      ctx.fx.bloom(0.5, 3.2);
      ctx.fx.toast('Fase 2 · Ondas S (7.8 Mw)');
      ctx.ui.panel('Fase 2: Ondas S y superficiales — cizalla horizontal severa. Observa el desplazamiento de las losas sobre la falla y el péndulo sísmico.');
    }, 1450);
  };

  const jugarOrdenSismos = async () => {
    const s = ctx.guion.sala2.signos.find(x => x.id === 'historia');
    if (ctx.bit.has('historia')) { ctx.ui.panel(s.explicacion); return; }
    const res = await ctx.ui.order(
      'Haz una lectura DIACRÓNICA: ordena los cuatro terremotos del Ecuador del más antiguo al más reciente:',
      [
        '1868 · Ibarra y Otavalo (~7.2 Mw)',
        '1949 · Ambato y Pelileo (6.8 Mw)',
        '1987 · El Reventador, Napo (6.9 Mw)',
        '2016 · Pedernales, Manabí (7.8 Mw)',
      ],
      { kicker: 'Diacronía · Evolución en el tiempo' }
    );
    if (!res) return;
    record(ctx, 'historia', res.ok, s.explicacion);
    statusNodes.historia?.color.setHex(0x67b887);
    found = ids.filter(id => ctx.bit.has(id)).length;
    check();
  };

  const updateNav = () => {
    ctx.ui.nav({ prev: () => ctx.go('sala1', -1), next: end ? () => ctx.go('sala3', 1) : null });
  };
  const check = () => {
    if (!end && found >= 3) {
      end = true; updateNav(); ctx.narrate('sala2', ['s2_5']);
    }
  };

  return {
    group: g, taps,
    spawn: [0.4, 1.7, 10.4],
    // Objeto puente hacia Sala 3: giro hacia el Sismógrafo de Péndulo histórico (del registro analógico al IG-EPN)
    bridgeOut: { pos: [1.15, 1.68, 4.45], lookAt: [2.5, 1.32, 2.8], fov: 38, arc: 2.1 },
    bridgeBack: { pos: [-1.2, 2.4, 5.2], lookAt: [-1.2, 7.6, -2.5], fov: 48, arc: -1.6 },
    mood: { bg: 0x100d0c, fog: 0.018, motes: 0xd9a88e, envIntensity: 0.26, exposure: 1.06 },
    limit: p => {
      p.x = Math.max(-7.8, Math.min(7.4, p.x));
      p.z = Math.max(-10.5, Math.min(11.2, p.z));
      if (p.x > 1.5 && p.x < 5.3 && p.z > 6.3 && p.z < 7.5) {
        if (p.z > 6.9) p.z = 7.5; else p.z = 6.3;
      }
    },
    hoverText: id => {
      if (id === 'historia') return 'AV·02.02 · Ordenar sismos (Diacronía)';
      if (id === 'grieta') return 'AV·02.01 · Corte estratigráfico (Índice)';
      if (id === 'hablo') return 'AV·02.03 · Sismógrafo de péndulo (Metáfora)';
      return 'Consultar crónica sísmica histórica';
    },
    enter() {
      ctx.fx.setBloom(0.22, 0.94);
      updateNav();
      addSpatialSource({ position: [FAULT_X, 0.4, -1.0], type: 'fault', refDistance: 3.5, maxDistance: 24, volume: 0.075 });
      ctx.ui.action('Simular sismo 7.8 Mw', simularSismo);
      ctx.narrate('sala2', ['s2_1', 's2_2', 's2_3', 's2_4']);
    },
    leave() { alive = false; clearTimeout(quakePhaseTimer); },
    async onTap(id) {
      const sismo = SISMOS.find(s => s.id === id);
      if (sismo) { ctx.ui.panel(`${sismo.lugar} (${sismo.fecha} · ${sismo.mw}) — ${sismo.ficha}`); return; }
      if (id === 'historia') { await jugarOrdenSismos(); return; }
      const first = await classify(ctx, 'sala2', id);
      if (ctx.bit.has(id)) statusNodes[id]?.color.setHex(0x67b887);
      if (first) { found++; check(); }
    },
    update(t, dt) {
      faultTex.offset.y = t * (quakeTime >= 0 ? 0.28 : 0.05);
      drum.rotation.x = t * (quakeTime >= 0 ? 2.4 : 0.7);

      if (quakeTime >= 0) {
        quakeTime += dt;
        const isS = quakeTime > 1.45;
        const env = Math.sin(Math.min(1, quakeTime / 5.8) * Math.PI);
        quakeDust.update(dt * 1.7);

        const split = (isS ? 0.36 : 0.07) * env;
        const jitter = Math.sin(t * 40) * (isS ? 0.12 : 0.025) * env;
        plateL.position.x = FAULT_X - 4.7 - split + jitter;
        plateR.position.x = FAULT_X + 6.0 + split - jitter;

        const wProg = (quakeTime * 0.8) % 1;
        waveRing.scale.setScalar(1 + wProg * 12);
        waveRing.material.opacity = (1 - wProg) * 0.55 * env;
        faultLight.intensity = 18 + (isS ? 95 : 28) * env + Math.sin(t * 36) * 20 * env;
        faultGlowMat.emissiveIntensity = 0.75 + (isS ? 1.4 : 0.4) * env;
        const strobe = isS && Math.sin(t * 18) > 0 ? 1 : 0;
        alarmLight.intensity = strobe * 68 * env;
        alarmBulbs.forEach(m => m.color.setHex(strobe ? 0xd93828 : 0xffcfa0));

        cables.forEach((c, i) => { c.rotation.z = Math.sin(t * 5.4 + i) * (isS ? 0.36 : 0.12) * env; });
        pendArm.rotation.z = Math.sin(t * 13) * (isS ? 0.52 : 0.16) * env;

        fallingRocks.forEach(rk => {
          if (quakeTime < rk.userData.delay) return;
          rk.visible = true;
          rk.userData.vy -= 18 * dt;
          rk.position.y += rk.userData.vy * dt;
          rk.rotation.x += rk.userData.rot * dt;
          rk.rotation.z += rk.userData.rot * 0.7 * dt;
          if (rk.position.y < 0.2) {
            rk.position.y = 0.2;
            if (!rk.userData.bounced) { rk.userData.vy = Math.abs(rk.userData.vy) * 0.3; rk.userData.bounced = true; }
            else { rk.userData.vy = 0; rk.userData.rot *= 0.85; }
          }
        });

        if (quakeTime >= 5.8) {
          quakeTime = -1;
          plateL.position.x = FAULT_X - 4.7; plateR.position.x = FAULT_X + 6.0;
          waveRing.material.opacity = 0;
          faultLight.intensity = 18; alarmLight.intensity = 0;
          faultGlowMat.emissiveIntensity = 0.75;
          alarmBulbs.forEach(m => m.color.setHex(0xffdeb4));
          cables.forEach(c => (c.rotation.z = 0));
          pendArm.rotation.z = 0;
          quakeDust.points.visible = false;
          setTimeout(() => { if (alive && quakeTime < 0) fallingRocks.forEach(rk => (rk.visible = false)); }, 2400);
        }
      } else {
        faultLight.intensity = 18 + Math.sin(t * 2.8) * 3;
        pendArm.rotation.z = Math.sin(t * 1.3) * 0.035;
      }
    },
  };
}
