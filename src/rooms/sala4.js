import * as THREE from 'three';
import { classify, record, label } from '../core/signs.js';
import { emitter } from '../core/fx.js';
import { addSpatialSource, sfxShakeTable } from '../core/ambience.js';
import { lightShaft, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, galleryBench,
  museumPlinth, roomNumberPlaque, editorialLectern,
  museumPhotoFrame, addBaseboardAO,
} from '../core/museum.js';

const FOTOS_ING = [
  {
    id: 'foto_ing_aislador', wiki: 'Aislamiento_sísmico', code: 'AV·04.A1 · DISIPACIÓN BASAL',
    titulo: 'Aisladores Sísmicos y Disipadores',
    sub: 'Ingeniería estructural que desacopla el edificio del suelo',
    ficha: 'El aislamiento basal emplea apoyos elastoméricos con núcleo de plomo entre la cimentación y la superestructura, absorbiendo hasta el 70 % de la aceleración horizontal sísmica.',
  },
  {
    id: 'foto_ing_epn', wiki: 'Escuela_Politécnica_Nacional', code: 'AV·04.A2 · NORMA NEC · EPN',
    titulo: 'Investigación Estructural · EPN',
    sub: 'Ensayos de hormigón armado, mampostería y actualización de la NEC',
    ficha: 'Los laboratorios de ingeniería civil y geofísica de la EPN evalúan la ductilidad de pórticos de acero y hormigón para actualizar los mapas de peligro sísmico de la Norma Ecuatoriana de la Construcción.',
  },
  {
    id: 'foto_ing_lahar', wiki: 'Lahar', code: 'AV·04.A3 · GESTIÓN DE RIESGOS',
    titulo: 'Mapas de Peligro de Lahares',
    sub: 'Flujos de lodo volcánico y rutas de evacuación a zonas altas',
    ficha: 'Si una erupción funde el casquete glaciar del Cotopaxi, los lahares descienden por los ríos Cutuchi, Pita y Santa Clara. La cartografía preventiva orienta a la población hacia lomas seguras.',
  },
  {
    id: 'foto_ing_2016', wiki: 'Terremoto_de_Ecuador_de_2016', code: 'AV·04.A4 · PERITAJE 2016',
    titulo: 'Lecciones Estructurales de 2016',
    sub: 'Vulnerabilidad de «piso blando» frente a pórticos arriostrados',
    ficha: 'Tras el terremoto de Pedernales (7.8 Mw), los peritajes demostraron que los edificios con planta baja abierta sin muros de corte colapsan por «piso blando», mientras las estructuras dúctiles resisten.',
  },
];

function crearTexturaSenaletica() {
  const { tex, redraw } = createSharpCanvas(520, 640, 1.8);
  redraw(g => {
    g.fillStyle = '#f2ede4'; g.fillRect(0, 0, 520, 640);
    // Señal normativa INEN / ISO 7010 fiel y limpia
    g.fillStyle = '#0d7a47'; g.fillRect(24, 24, 472, 344);
    g.strokeStyle = '#f8f8f6'; g.lineWidth = 5; g.strokeRect(36, 36, 448, 320);
    g.fillStyle = '#f8f8f6'; g.fillRect(72, 70, 126, 196);
    g.fillStyle = '#0d7a47'; g.fillRect(86, 84, 98, 182);
    g.fillStyle = '#f8f8f6';
    g.beginPath(); g.arc(216, 114, 19, 0, Math.PI * 2); g.fill();
    g.lineWidth = 17; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#f8f8f6';
    g.beginPath(); g.moveTo(206, 144); g.lineTo(176, 196); g.lineTo(134, 222); g.stroke();
    g.beginPath(); g.moveTo(176, 196); g.lineTo(212, 232); g.lineTo(244, 248); g.stroke();
    g.beginPath(); g.moveTo(196, 154); g.lineTo(150, 158); g.lineTo(130, 142); g.stroke();
    g.beginPath(); g.moveTo(196, 154); g.lineTo(235, 174); g.lineTo(255, 156); g.stroke();
    g.beginPath(); g.moveTo(434, 168); g.lineTo(306, 168); g.moveTo(350, 122); g.lineTo(298, 168); g.lineTo(350, 214); g.stroke();

    g.textAlign = 'center';
    g.fillStyle = '#ffffff'; g.font = '700 26px Inter, sans-serif'; fitText(g, 'RUTA DE EVACUACIÓN', 260, 312, 412);
    g.font = '500 14.5px "IBM Plex Mono", monospace'; fitText(g, 'ZONA SEGURA ANTE SISMOS Y LAHARES', 260, 340, 412);

    // Ficha curatorial editorial inferior (retícula suiza)
    g.textAlign = 'left';
    g.fillStyle = '#7b6038'; g.fillRect(32, 396, 40, 2.5);
    g.font = '600 12.5px "IBM Plex Mono", monospace';
    fitText(g, 'AV·04.02 · ICONOGRAFÍA NORMA INEN / ISO', 84, 402, 400);
    g.fillStyle = '#1b1917'; g.font = '700 27px "Cormorant Garamond", Georgia, serif';
    fitText(g, 'Síntesis entre ícono y símbolo', 32, 444, 456);
    g.fillStyle = '#383430'; g.font = '400 15px Inter, sans-serif';
    fitText(g, '• Silueta humana en carrera: ícono (semejanza visual).', 32, 488, 456);
    fitText(g, '• Fondo verde y flecha direccional: símbolo (convención ISO).', 32, 518, 456);
    fitText(g, 'Diseñada para ser comprendida en menos de un segundo.', 32, 556, 456);
    g.fillStyle = '#0d7a47'; g.font = '600 12px "IBM Plex Mono", monospace';
    fitText(g, 'SELECCIONA EL PÓRTICO PARA CLASIFICAR SEÑALES', 32, 606, 456);
  });
  return tex;
}

function crearTexturaPlacaAntitesis() {
  const { tex, redraw } = createSharpCanvas(620, 110, 1.8);
  redraw(g => {
    g.fillStyle = '#1b1917'; g.fillRect(0, 0, 620, 110);
    g.fillStyle = '#b8945c'; g.fillRect(24, 20, 40, 2.5);
    g.textAlign = 'left';
    g.fillStyle = '#b8945c'; g.font = '600 12px "IBM Plex Mono", monospace';
    fitText(g, 'RETÓRICA VISUAL · ANTÍTESIS ESTRUCTURAL', 76, 26, 520);
    g.fillStyle = '#f2eadc'; g.font = '600 26px "Cormorant Garamond", Georgia, serif';
    fitText(g, 'Colapso por piso blando  vs.  Resistencia sismorresistente NEC', 24, 72, 572);
  });
  return tex;
}

export default function sala4(ctx) {
  const g = new THREE.Group(), taps = [], statusNodes = {};
  const ids = ['mesa', 'senal', 'mapa_lahar'];
  let found = ids.filter(id => ctx.bit.has(id)).length, end = found === 3, alive = true;
  let shakeTimer = -1, collapsed = false;
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 1. NAVE DE ENSAYOS DE HORMIGÓN CLARO CON CUBIERTA EN DIENTES DE SIERRA =================
  g.add(new THREE.HemisphereLight(0xf6f2ea, 0x8f877b, 0.85));
  const skylightSun = configureKeyLight(new THREE.DirectionalLight(0xfff8ee, 1.45), { size: 15, near: 2, far: 36 });
  skylightSun.position.set(8, 16, 9);
  skylightSun.target.position.set(0, 0, -2);
  g.add(skylightSun, skylightSun.target);

  // Losa de reacción estructural de concreto pulido claro con anclajes en 1 solo InstancedMesh
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(21, 24), pal.floorLight);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const anchorInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 8), pal.steel, 25);
  const aDummy = new THREE.Object3D();
  let aIdx = 0;
  for (let gx = -6; gx <= 6; gx += 3) {
    for (let gz = -8; gz <= 4; gz += 3) {
      aDummy.position.set(gx, 0.008, gz);
      aDummy.updateMatrix();
      anchorInst.setMatrixAt(aIdx++, aDummy.matrix);
    }
  }
  g.add(anchorInst);

  // Muros de hormigón visto claro + estuco mineral cálido + zona de compresión sur
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.6, 24), pal.concreteLight);
  wallW.position.set(-10.1, 4.8, 0); wallW.receiveShadow = true;
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.6, 24), pal.plasterWarm);
  wallE.position.set(10.1, 4.8, 0); wallE.receiveShadow = true;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(20.6, 9.6, 0.55), pal.concreteLight);
  backW.position.set(0, 4.8, -11.6); backW.receiveShadow = true;
  const rearW = new THREE.Mesh(new THREE.BoxGeometry(20.6, 9.6, 0.55), pal.travertine);
  rearW.position.set(0, 4.8, 11.8);
  g.add(wallW, wallE, backW, rearW);
  addBaseboardAO(g, -9.75, 0, 23, Math.PI / 2, 0.35);
  addBaseboardAO(g, 9.75, 0, 23, -Math.PI / 2, 0.32);
  addBaseboardAO(g, 0, -11.25, 19.6, 0, 0.35);

  // Vestíbulo bajo de entrada (compresión, h = 3.6 m) + muro cortavista de travertino + banca
  const entryDeck = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.38, 4.4), pal.walnut);
  entryDeck.position.set(0, 3.65, 9.6);
  const baffle4 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 0.36), pal.travertine);
  baffle4.position.set(3.2, 1.7, 7.2); baffle4.castShadow = baffle4.receiveShadow = true;
  const plaque04 = roomNumberPlaque('04', 'Ingeniería que Resiste', 'Laboratorio de ensayos · Retórica visual e iconografía', { dark: false });
  plaque04.position.set(3.2, 2.05, 7.42);
  const bench4 = galleryBench(pal, { length: 3.0, depth: 0.62 });
  bench4.position.set(-4.6, 0, 7.0);
  g.add(entryDeck, baffle4, plaque04, bench4);

  // Cubierta en dientes de sierra (shed roof) con tragaluces cenitales norte y haces de luz natural
  const skyPaneMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fa });
  [-7.2, -1.2, 4.8].forEach(z => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.34, 5.2), pal.concreteLight);
    slope.position.set(0, 8.6, z + 0.6); slope.rotation.x = 0.24;
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 1.85), skyPaneMat);
    sky.position.set(0, 8.95, z - 1.75);
    const beam = lightShaft({ topR: 2.2, botR: 4.4, height: 8.8, color: 0xfff5e4, opacity: 0.048 });
    beam.position.set(0, 4.4, z - 0.6); beam.rotation.x = 0.16;
    g.add(slope, sky, beam);
  });

  // Pórticos estructurales en acero pavonado + puente grúa industrial sobrio
  [-10.0, -3.0, 4.2].forEach(z => {
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.4, 0.32), pal.steel); cL.position.set(-9.65, 4.7, z);
    const cR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.4, 0.32), pal.steel); cR.position.set(9.65, 4.7, z);
    g.add(cL, cR);
  });
  const craneBridge = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.48, 0.56), pal.steel); craneBridge.position.set(0, 7.3, -3.0);
  const craneAccent = new THREE.Mesh(new THREE.BoxGeometry(19.02, 0.1, 0.58), new THREE.MeshStandardMaterial({ color: 0xb88c32, roughness: 0.45, metalness: 0.3 }));
  craneAccent.position.set(0, 7.12, -3.0);
  const craneHoist = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.62, 0.84), pal.andesiteDark); craneHoist.position.set(-0.6, 6.85, -3.0);
  g.add(craneBridge, craneAccent, craneHoist);

  // 4 Fotografías técnicas con ritmo asimétrico (paspartú algodón)
  const photoCoord = [
    [-9.7, 2.35, 3.6, Math.PI / 2],
    [-9.7, 2.35, -5.6, Math.PI / 2],
    [9.7, 2.35, -1.8, -Math.PI / 2],
    [9.7, 2.35, -7.8, -Math.PI / 2],
  ];
  FOTOS_ING.forEach((item, idx) => {
    const [x, y, z, ry] = photoCoord[idx];
    const fr = museumPhotoFrame(pal, item, () => alive, { width: 2.55, height: 1.94, darkMat: false });
    fr.position.set(x, y, z); fr.rotation.y = ry;
    tag(fr, item.id); g.add(fr);
  });

  // ================= 2. PROTAGONISTA: MESA VIBRATORIA UNIAXIAL (ANTÍTESIS) =================
  const matHit = new THREE.MeshBasicMaterial({ visible: false });
  const sMesa = new THREE.Group(); sMesa.position.set(-0.6, 0, -3.2);

  // Barandilla baja de vidrio y acero pavonado alrededor de la zona de ensayo
  [[0, 2.5, 6.6, 0.04], [0, -2.5, 6.6, 0.04], [-3.3, 0, 0.04, 5.0], [3.3, 0, 0.04, 5.0]].forEach(([x, z, w, d]) => {
    const gl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, d), pal.glass); gl.position.set(x, 0.45, z);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.04, d + 0.02), pal.steel); rail.position.set(x, 0.9, z);
    sMesa.add(gl, rail);
  });

  const fixedBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.54, 3.3), pal.andesiteDark);
  fixedBase.position.y = 0.27; fixedBase.castShadow = fixedBase.receiveShadow = true;
  const mesaStatusMat = new THREE.MeshBasicMaterial({ color: ctx.bit.has('mesa') ? 0x67b887 : 0xb89258 });
  statusNodes.mesa = mesaStatusMat;
  const mesaStatusBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.02), mesaStatusMat);
  mesaStatusBar.position.set(0, 0.54, 1.66);

  const mkTag = (txt, bg) => {
    const { tex, redraw } = createSharpCanvas(320, 64, 2);
    redraw(gc => {
      gc.fillStyle = bg; gc.fillRect(0, 0, 320, 64);
      gc.textAlign = 'center'; gc.fillStyle = '#f6efe3'; gc.font = '600 15px "IBM Plex Mono", monospace';
      fitText(gc, txt, 160, 38, 290);
    });
    return tex;
  };
  const tagWeak = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.38), new THREE.MeshStandardMaterial({ map: mkTag('SIN REFUERZO · PISO BLANDO', '#8f3026'), roughness: 0.6 }));
  tagWeak.position.set(-1.3, 0.28, 1.665);
  const tagStrong = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.38), new THREE.MeshStandardMaterial({ map: mkTag('NORMA NEC · AISLADORES', '#1f6e4a'), roughness: 0.6 }));
  tagStrong.position.set(1.3, 0.28, 1.665);

  const actuator = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.35, 18), pal.corten);
  actuator.rotation.z = Math.PI / 2; actuator.position.set(-3.3, 0.72, 0); actuator.castShadow = true;
  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 14), pal.steel);
  pistonRod.rotation.z = Math.PI / 2; pistonRod.position.set(-2.45, 0.72, 0);
  sMesa.add(fixedBase, mesaStatusBar, tagWeak, tagStrong, actuator, pistonRod);

  const tableTop = new THREE.Group(); tableTop.position.y = 0.58;
  const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 2.8), pal.steel);
  deckPlate.position.y = 0.1; deckPlate.castShadow = deckPlate.receiveShadow = true;
  tableTop.add(deckPlate);

  // Edificio A (Izquierda): Sin refuerzo / Piso blando
  const bldgWeak = new THREE.Group(); bldgWeak.position.set(-1.3, 0.2, 0);
  const weakStories = [], weakGroundCols = [], cracks = [];
  const matConcrete = pal.concreteLight;
  const matBrick = new THREE.MeshStandardMaterial({ color: 0x9c4e38, roughness: 0.86 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x5c7c94, metalness: 0.55, roughness: 0.18 });
  const matCrack = new THREE.MeshBasicMaterial({ color: 0xc93828 });
  const geoSlab = new THREE.BoxGeometry(1.42, 0.11, 1.42);
  const geoThinCol = new THREE.BoxGeometry(0.085, 0.86, 0.085);

  for (let lv = 0; lv < 3; lv++) {
    const story = new THREE.Group();
    const baseY = lv * 0.9;
    story.position.y = baseY;
    story.userData = { baseY, vy: 0, vx: 0, rz: 0, rx: 0 };
    [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(geoThinCol, matConcrete);
      col.position.set(cx, 0.43, cz); col.castShadow = true;
      story.add(col);
      if (lv === 0) {
        weakGroundCols.push(col);
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), matCrack);
        cr.position.set(cx, 0.43, cz); cr.rotation.z = 0.6; cr.visible = false;
        story.add(cr); cracks.push(cr);
      }
    });
    if (lv > 0) {
      const infill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 1.18), matBrick); infill.position.y = 0.43; infill.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.22), matGlass); win.position.y = 0.46;
      story.add(infill, win);
    }
    const slab = new THREE.Mesh(geoSlab, matConcrete); slab.position.y = 0.86; slab.castShadow = true;
    story.add(slab);
    bldgWeak.add(story); weakStories.push(story);
  }

  const debris = [];
  const debGeo = new THREE.BoxGeometry(0.16, 0.12, 0.14);
  for (let i = 0; i < 18; i++) {
    const db = new THREE.Mesh(debGeo, i % 2 ? matBrick : matConcrete);
    db.visible = false;
    db.userData = { vx: 0, vy: 0, vz: 0, rot: 0 };
    bldgWeak.add(db); debris.push(db);
  }
  const collapseDust = emitter({ n: 70, color: 0xc8bfb4, size: 0.52, speed: 1.3, spread: 1.7, height: 2.1, opacity: 0.35, origin: [-1.9, 0.4, -3.2] });
  collapseDust.points.visible = false;
  g.add(collapseDust.points);

  // Edificio B (Derecha): Sismorresistente Norma NEC con aisladores basales y arriostramiento
  const bldgStrong = new THREE.Group(); bldgStrong.position.set(1.3, 0.2, 0);
  const geoIso = new THREE.CylinderGeometry(0.16, 0.16, 0.2, 16);
  const matIso = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.38, metalness: 0.35 });
  [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]].forEach(([cx, cz]) => {
    const iso = new THREE.Mesh(geoIso, matIso); iso.position.set(cx, 0.1, cz); bldgStrong.add(iso);
  });
  const strongSuper = new THREE.Group(); strongSuper.position.y = 0.2;
  const geoStrongCol = new THREE.BoxGeometry(0.14, 0.84, 0.14);
  const geoBrace = new THREE.CylinderGeometry(0.032, 0.032, 1.46, 10);
  for (let lv = 0; lv < 3; lv++) {
    const y0 = lv * 0.86;
    [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(geoStrongCol, pal.steel); col.position.set(cx, y0 + 0.42, cz); col.castShadow = true; strongSuper.add(col);
    });
    [-0.58, 0.58].forEach(zFace => {
      [-0.84, 0.84].forEach(ang => {
        const br = new THREE.Mesh(geoBrace, pal.bronze); br.position.set(0, y0 + 0.42, zFace); br.rotation.z = ang; strongSuper.add(br);
      });
    });
    const slab = new THREE.Mesh(geoSlab, pal.concreteLight); slab.position.y = y0 + 0.84; slab.castShadow = true; strongSuper.add(slab);
  }
  bldgStrong.add(strongSuper);

  const antitesisBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.75),
    new THREE.MeshStandardMaterial({ map: crearTexturaPlacaAntitesis(), roughness: 0.55 })
  );
  antitesisBanner.position.set(0, 4.15, 0); antitesisBanner.visible = false;

  tableTop.add(bldgWeak, bldgStrong);
  const lMesa = label('01 · Mesa vibratoria (Antítesis)', { near: 10.5, kind: 'sign' }); lMesa.position.set(0, 4.55, 0);
  const hitMesa = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 3.2), matHit); hitMesa.position.y = 1.8;
  sMesa.add(tableTop, antitesisBanner, lMesa, hitMesa);
  tag(sMesa, 'mesa'); g.add(sMesa);

  // ================= 3. SIGNO 2: PÓRTICO DE SEÑALÉTICA NORMATIVA INEN/ISO (Oeste) =================
  const sSenal = new THREE.Group(); sSenal.position.set(-5.8, 0, 1.8); sSenal.rotation.y = 0.48;
  const gantryL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 3.85, 12), pal.steel); gantryL.position.set(-0.96, 1.92, 0); gantryL.castShadow = true;
  const gantryR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 3.85, 12), pal.steel); gantryR.position.set(0.96, 1.92, 0); gantryR.castShadow = true;
  const gantryTop = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 0.14), pal.steel); gantryTop.position.set(0, 3.85, 0);
  const signPanel = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.14, 0.08), pal.steel); signPanel.position.y = 2.48; signPanel.castShadow = true;
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.05), new THREE.MeshStandardMaterial({ map: crearTexturaSenaletica(), roughness: 0.52 }));
  signFace.position.set(0, 2.48, 0.046);
  const senStatusMat = new THREE.MeshBasicMaterial({ color: ctx.bit.has('senal') ? 0x67b887 : 0xb89258 });
  statusNodes.senal = senStatusMat;
  const senBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.02), senStatusMat); senBar.position.set(0, 1.38, 0.05);
  const lSenal = label('02 · Señalética normativa INEN/ISO', { near: 10, kind: 'sign' }); lSenal.position.y = 4.25;
  const hitSenal = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.8, 1.0), matHit); hitSenal.position.y = 2.1;
  sSenal.add(gantryL, gantryR, gantryTop, signPanel, signFace, senBar, lSenal, hitSenal);
  tag(sSenal, 'senal'); g.add(sSenal);

  // ================= 4. SIGNO 3: MESA TOPOGRÁFICA DE LAHARES EN MADERA FRESADA (Este) =================
  const sMapa = new THREE.Group(); sMapa.position.set(5.4, 0, 1.6); sMapa.rotation.y = -0.46;
  const mapPlinth = museumPlinth(pal, { w: 2.35, h: 0.88, d: 1.95, material: pal.walnut, read: ctx.bit.has('mapa_lahar') });
  statusNodes.mapa_lahar = mapPlinth.statusMat;
  const mapDeck = new THREE.Group(); mapDeck.position.y = 0.92;
  const valleyBase = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 1.72), new THREE.MeshStandardMaterial({ color: 0x3b4d3c, roughness: 0.85 }));
  valleyBase.position.y = 0.05;
  const volcCone = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.8, 28), new THREE.MeshStandardMaterial({ color: 0x5c5249, roughness: 0.88 }));
  volcCone.position.set(0, 0.48, -0.38); volcCone.castShadow = true;
  const volcSnow = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.36, 28), new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.72 }));
  volcSnow.position.set(0, 0.7, -0.38);
  const laharRed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 1.22), new THREE.MeshStandardMaterial({ color: 0xa83828, roughness: 0.6 })); laharRed.position.set(0, 0.115, 0.16);
  const laharOrange = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 1.22), new THREE.MeshStandardMaterial({ color: 0xc98a32, roughness: 0.68 })); laharOrange.position.set(0, 0.105, 0.16);
  const evacArrows = [];
  [-0.72, 0.72].forEach((hx, idx) => {
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.28, 20), new THREE.MeshStandardMaterial({ color: 0x2d6b47, roughness: 0.82 })); hill.position.set(hx, 0.22, 0.28);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0x1e8f52, roughness: 0.45 }));
    arrow.position.set(hx * 0.56, 0.28, 0.3); arrow.rotation.z = idx === 0 ? 1.15 : -1.15; evacArrows.push(arrow);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), pal.bronze); pole.position.set(hx, 0.52, 0.36);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.015), new THREE.MeshStandardMaterial({ color: 0x0d7a47, roughness: 0.5 })); flag.position.set(hx + 0.09, 0.64, 0.36);
    mapDeck.add(hill, arrow, flag, pole);
  });
  mapDeck.add(valleyBase, volcCone, volcSnow, laharRed, laharOrange);
  const lecMapa = editorialLectern(pal, {
    code: 'AV·04.03 · FUNCIÓN APELATIVA',
    title: 'Cartografía de peligro de lahares',
    meta: 'VOLCÁN COTOPAXI · RÍOS CUTUCHI Y PITA',
    body: 'La cartografía de riesgo busca movilizar al receptor hacia zonas seguras antes de la llegada del flujo. Predomina la función apelativa.',
    footnote: 'SELECCIONA LA MAQUETA PARA CATALOGAR',
    dark: false,
  });
  lecMapa.position.set(1.55, 0, 0.65); lecMapa.rotation.y = -0.4;
  const lMapa = label('03 · Maqueta de lahares', { near: 10, kind: 'sign' }); lMapa.position.y = 2.35;
  const hitMapa = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.0, 2.1), matHit); hitMapa.position.y = 1.1;
  sMapa.add(mapPlinth.group, mapDeck, lecMapa, lMapa, hitMapa);
  tag(sMapa, 'mapa_lahar'); g.add(sMapa);

  // ================= 5. COLAPSO DE PISO BLANDO + ICONOGRAFÍA ISO =================
  const resetEdificioDebil = () => {
    collapsed = false;
    antitesisBanner.visible = false;
    collapseDust.points.visible = false;
    weakStories.forEach(st => { st.position.set(0, st.userData.baseY, 0); st.rotation.set(0, 0, 0); });
    weakGroundCols.forEach(c => { c.visible = true; c.rotation.set(0, 0, 0); c.position.y = 0.43; });
    cracks.forEach(cr => (cr.visible = false));
    debris.forEach(db => (db.visible = false));
  };

  const activarMesa = () => {
    if (shakeTimer >= 0 && shakeTimer < 5.5) return;
    resetEdificioDebil();
    shakeTimer = 0;
    sfxShakeTable();
    ctx.fx.shake(0.11, 3.2);
    ctx.fx.toast('Ensayo sísmico uniaxial en curso...');
    debris.forEach(db => {
      db.position.set((Math.random() - 0.5) * 1.1, 0.5 + Math.random() * 1.6, (Math.random() - 0.5) * 1.1);
      db.userData = { vx: (Math.random() - 0.5) * 2.6, vy: 1.4 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 2.2, rot: (Math.random() - 0.5) * 7 };
    });
  };

  const jugarSenaletica = async () => {
    const s = ctx.guion.sala4.signos.find(x => x.id === 'senal');
    if (ctx.bit.has('senal')) { ctx.ui.panel(s.explicacion); return; }
    const res = await ctx.ui.match(
      'Asocia cada código visual de la normativa INEN / ISO con su significado preventivo:',
      [
        { text: 'Verde + silueta corriendo y flecha', answer: 'Evacuación / Zona segura' },
        { text: 'Triángulo amarillo con borde negro', answer: 'Advertencia de peligro' },
        { text: 'Círculo rojo con barra diagonal', answer: 'Prohibición / Alto' },
        { text: 'Círculo azul con pictograma blanco', answer: 'Obligación (uso de EPP)' },
      ],
      ['Evacuación / Zona segura', 'Advertencia de peligro', 'Prohibición / Alto', 'Obligación (uso de EPP)'],
      { kicker: 'Iconografía · Norma INEN / ISO' }
    );
    if (!res) return;
    record(ctx, 'senal', res.ok, s.explicacion);
    statusNodes.senal?.color.setHex(0x67b887);
    found = ids.filter(id => ctx.bit.has(id)).length;
    check();
  };

  const updateNav = () => {
    ctx.ui.nav({ prev: () => ctx.go('sala3', -1), next: end ? () => ctx.go('sala5', 1) : null });
  };
  const check = () => {
    if (!end && found >= 3) {
      end = true; updateNav(); ctx.narrate('sala4', ['s4_5']);
    }
  };

  return {
    group: g, taps,
    spawn: [-0.8, 1.7, 9.6],
    // Objeto puente hacia Sala 5: órbita derecha hacia la Maqueta Topográfica de Lahares (del mapa al horizonte andino)
    bridgeOut: { pos: [3.5, 2.1, 3.2], lookAt: [5.4, 1.32, 1.6], fov: 38, arc: 2.0 },
    bridgeBack: { pos: [-3.8, 2.2, 3.6], lookAt: [-5.8, 2.45, 1.8], fov: 44, arc: -1.8 },
    mood: { bg: 0xddd6ca, fog: 0.0065, motes: 0xded6c8, envIntensity: 0.36, exposure: 1.02 },
    limit: p => {
      p.x = Math.max(-8.8, Math.min(8.8, p.x));
      p.z = Math.max(-9.8, Math.min(10.6, p.z));
      if (p.x > 0.9 && p.x < 5.5 && p.z > 6.6 && p.z < 7.8) {
        if (p.z > 7.2) p.z = 7.8; else p.z = 6.6;
      }
    },
    hoverText: id => {
      if (id === 'mesa') return 'AV·04.01 · Mesa vibratoria (Antítesis)';
      if (id === 'senal') return 'AV·04.02 · Clasificar señales INEN / ISO';
      if (id === 'mapa_lahar') return 'AV·04.03 · Maqueta de lahares (Función apelativa)';
      return 'Consultar ficha técnica EPN';
    },
    enter() {
      ctx.fx.setBloom(0.14, 0.98);
      updateNav();
      addSpatialSource({ position: [-0.6, 1.5, -3.2], type: 'lab', refDistance: 2.8, maxDistance: 18, volume: 0.028 });
      ctx.ui.action('Activar mesa vibratoria', activarMesa);
      ctx.narrate('sala4', ['s4_1', 's4_2', 's4_3', 's4_4']);
    },
    leave() { alive = false; },
    async onTap(id) {
      const foto = FOTOS_ING.find(f => f.id === id);
      if (foto) { ctx.ui.panel(`${foto.titulo} — ${foto.ficha}`); return; }
      if (id === 'senal') { await jugarSenaletica(); return; }
      const first = await classify(ctx, 'sala4', id);
      if (ctx.bit.has(id)) statusNodes[id]?.color.setHex(0x67b887);
      if (first) { found++; check(); }
    },
    update(t, dt) {
      evacArrows.forEach((a, i) => { a.position.y = 0.28 + Math.sin(t * 3.8 + i) * 0.028; });

      if (shakeTimer >= 0) {
        shakeTimer += dt;
        const activeShake = shakeTimer < 4.5;
        const env = activeShake ? Math.sin(Math.min(1, shakeTimer / 4.5) * Math.PI) : 0;
        const disp = Math.sin(t * 28) * 0.24 * env;
        tableTop.position.x = disp;
        pistonRod.position.x = -2.45 + disp * 0.85;

        strongSuper.position.x = -disp * 0.72;
        strongSuper.rotation.z = Math.sin(t * 28) * 0.012 * env;

        if (shakeTimer > 0.7 && !collapsed) {
          cracks.forEach(cr => (cr.visible = true));
          weakStories.forEach((st, idx) => {
            st.position.x = Math.sin(t * 28 - idx * 0.45) * (0.15 + idx * 0.08) * env;
            st.rotation.z = Math.sin(t * 28 - idx * 0.4) * (0.13 - idx * 0.02) * env;
          });
        }

        if (shakeTimer >= 1.7 && !collapsed) {
          collapsed = true;
          collapseDust.points.visible = true;
          weakGroundCols.forEach((c, i) => { c.rotation.z = (i % 2 ? 1.15 : -1.15); c.position.y = 0.16; });
          debris.forEach(db => (db.visible = true));
        }

        if (collapsed) {
          collapseDust.update(dt * 1.4);
          const targets = [
            { y: 0.06, x: -0.22, rz: 0.22, rx: 0.08 },
            { y: 0.56, x: 0.18, rz: -0.34, rx: -0.14 },
            { y: 1.18, x: -0.32, rz: 0.42, rx: 0.16 },
          ];
          weakStories.forEach((st, idx) => {
            const tg = targets[idx];
            st.position.y += (tg.y - st.position.y) * Math.min(1, dt * 6.0);
            st.position.x += (tg.x - st.position.x) * Math.min(1, dt * 4.5);
            st.rotation.z += (tg.rz - st.rotation.z) * Math.min(1, dt * 5.0);
            st.rotation.x += (tg.rx - st.rotation.x) * Math.min(1, dt * 5.0);
          });
          debris.forEach(db => {
            db.userData.vy -= 11 * dt;
            db.position.x += db.userData.vx * dt;
            db.position.y += db.userData.vy * dt;
            db.position.z += db.userData.vz * dt;
            db.rotation.x += db.userData.rot * dt; db.rotation.y += db.userData.rot * dt;
            if (db.position.y < 0.08) { db.position.y = 0.08; db.userData.vx *= 0.6; db.userData.vz *= 0.6; db.userData.vy = 0; db.userData.rot *= 0.6; }
          });
        }

        if (shakeTimer >= 3.2 && !antitesisBanner.visible) {
          antitesisBanner.visible = true;
          ctx.fx.toast('Antítesis: Piso blando colapsa · Norma NEC resiste');
        }

        if (shakeTimer >= 8.2) {
          shakeTimer = -1;
          tableTop.position.x = 0; pistonRod.position.x = -2.45;
          strongSuper.position.x = 0; strongSuper.rotation.z = 0;
          resetEdificioDebil();
        }
      }
    },
  };
}
