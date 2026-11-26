import * as THREE from 'three';
import { classify, label } from '../core/signs.js';
import { emitter } from '../core/fx.js';
import { addSpatialSource, sfxPortalOpen, sfxAnswer } from '../core/ambience.js';
import { contactShadow, lightShaft, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, addCoveStrip,
  galleryBench, museumPlinth, roomNumberPlaque, createEditorialPlacard,
  editorialLectern, museumPhotoFrame, addBaseboardAO,
} from '../core/museum.js';

// [latitud, longitud]: Cotopaxi, Tungurahua, Pichincha, Chimborazo, Reventador, Sangay
const VOLC = [[-0.68, -78.44], [-1.47, -78.44], [-0.17, -78.6], [-1.47, -78.82], [-0.08, -77.66], [-2, -78.34]];
const GATE_Z = -12.8;

const GALERIA = [
  {
    id: 'foto_cotopaxi', wiki: 'Cotopaxi', code: 'AV·00.A1 · 5 897 M S. N. M.',
    titulo: 'Volcán Cotopaxi',
    sub: 'Estratovolcán glaciar activo · Cordillera Real',
    ficha: 'Archivo fotográfico del Cotopaxi (5 897 m): su perfil cónico nevado constituye uno de los íconos geográficos más reconocibles del Ecuador. Su reactivación de 2015 permanece bajo vigilancia continua del IG-EPN.',
  },
  {
    id: 'foto_humboldt', wiki: 'Alexander_von_Humboldt', code: 'AV·00.A2 · EXPEDICIÓN 1802',
    titulo: 'Humboldt y Bonpland en los Andes',
    sub: 'Avenida de los Volcanes y perfil hipsométrico del Chimborazo',
    ficha: 'En junio de 1802, Alexander von Humboldt y Aimé Bonpland ascendieron el Pichincha y el Chimborazo (~5 878 m), acuñaron la expresión «Avenida de los Volcanes» e inauguraron la lectura biogeográfica moderna de los Andes.',
  },
  {
    id: 'foto_tungurahua', wiki: 'Volcán_Tungurahua', code: 'AV·00.A3 · CICLO 1999–2016',
    titulo: 'Erupción del Tungurahua',
    sub: 'Columna de tefra y red comunitaria de vigías',
    ficha: 'Durante diecisiete años de actividad eruptiva (1999–2016), científicos del IG-EPN y vigías campesinos de Baños y Penipe consolidaron un lenguaje compartido para interpretar ceniza, bramidos e infrasonido.',
  },
  {
    id: 'foto_chimborazo', wiki: 'Volcán_Chimborazo', code: 'AV·00.A4 · 6 263 M S. N. M.',
    titulo: 'Taita Chimborazo',
    sub: 'Punto más alejado del centro terrestre · Ascenso de 1880',
    ficha: 'Por el abultamiento ecuatorial del planeta, la cumbre del Chimborazo es el punto terrestre más lejano del centro de la Tierra. Edward Whymper y los hermanos Carrel alcanzaron su cima en enero de 1880.',
  },
  {
    id: 'foto_pichincha', wiki: 'Guagua_Pichincha', code: 'AV·00.A5 · OCTUBRE DE 1999',
    titulo: 'Guagua Pichincha sobre Quito',
    sub: 'Caldera activa al occidente de la capital (4 784 m)',
    ficha: 'El 7 de octubre de 1999, una columna eruptiva de más de 12 kilómetros se elevó sobre Quito, dejando una capa de ceniza que demostró la convivencia directa de la ciudad con un volcán activo.',
  },
  {
    id: 'foto_reventador', wiki: 'Volcán_El_Reventador', code: 'AV·00.A6 · 3 562 M S. N. M.',
    titulo: 'El Reventador · Vigilancia IG-EPN',
    sub: 'Erupción continua en la vertiente amazónica desde 2002',
    ficha: 'Enclavado en la selva alta de Sucumbíos y Napo, El Reventador mantiene actividad eruptiva casi continua desde noviembre de 2002, monitoreada mediante telemetría sísmica e infrasonido.',
  },
];

export default function umbral(ctx) {
  const g = new THREE.Group(), taps = [], statusNodes = {};
  const ids = ['humo', 'maqueta', 'bandera'];
  let done = ids.filter(id => ctx.bit.has(id)).length, open = done === 3, alive = true;
  let doorSlide = open ? 1 : 0;
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 1. ARQUITECTURA ASIMÉTRICA: COMPRESIÓN DE INGRESO → ATRIO CON ÓCULO =================
  // Máximo 4 luces reales en la sala para 60 FPS fluidos en Chrome/Edge + pools/haces arquitectónicos
  g.add(new THREE.HemisphereLight(0xd2c8ba, 0x26211c, 0.56));

  const oculusSun = configureKeyLight(new THREE.DirectionalLight(0xfff1dc, 1.65), { size: 15, near: 2, far: 34 });
  oculusSun.position.set(-4.5, 15.5, 1.5);
  oculusSun.target.position.set(-0.8, 0, -3.4);
  g.add(oculusSun, oculusSun.target);

  // Luz fría de páramo filtrándose tras la compuerta norte hacia Sala 1 (PointLight ligera)
  const gateGlow = new THREE.PointLight(0xa4c6e2, open ? 48 : 8, 20, 1.5);
  gateGlow.position.set(0, 3.6, GATE_Z - 1.2);
  g.add(gateGlow);

  // Pavimento continuo de concreto mineral pulido con variación real de rugosidad
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(25, 29), pal.floorDark);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.5);
  floor.receiveShadow = true;
  g.add(floor);

  // Incrustación arquitectónica de bronce discreta marcando el eje diagonal del atrio (reemplaza vetas de lava falsas)
  const brassInlay = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 18.5), pal.bronze);
  brassInlay.rotation.x = -Math.PI / 2;
  brassInlay.position.set(-0.8, 0.008, -2.2);
  g.add(brassInlay);

  // --- ZONA A: CORREDOR DE COMPRESIÓN SUR (h = 3.4 m, cálido e íntimo) ---
  const compCeil = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 7.0), pal.walnut);
  compCeil.position.set(0.3, 3.55, 10.6); compCeil.castShadow = compCeil.receiveShadow = true;
  const entryWallW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.0, 7.6), pal.andesite);
  entryWallW.position.set(-3.8, 2.0, 10.6); entryWallW.receiveShadow = true;
  const entryWallE = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.0, 7.6), pal.travertine);
  entryWallE.position.set(4.3, 2.0, 10.6); entryWallE.receiveShadow = true;
  const entryBack = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.4, 0.55), pal.andesiteDark);
  entryBack.position.set(0.25, 2.2, 14.1);
  g.add(compCeil, entryWallW, entryWallE, entryBack);
  addBaseboardAO(g, -3.5, 10.6, 7.2, Math.PI / 2);
  addBaseboardAO(g, 4.0, 10.6, 7.2, -Math.PI / 2);

  // Placa en bajorrelieve "00 · El Umbral" bañada por luz rasante al entrar
  const plaque00 = roomNumberPlaque('00', 'El Umbral', 'Tríada de Peirce · Ícono, índice y símbolo', { dark: false });
  plaque00.position.set(4.0, 2.05, 10.2);
  plaque00.rotation.y = -Math.PI / 2;
  g.add(plaque00);
  museumSpot(g, { from: [2.4, 3.25, 10.2], to: [4.0, 2.0, 10.2], color: 0xffe4bc, intensity: 28, distance: 6.5, angle: 0.55 });

  // Muro cortavista asimétrico (baffle wall) que oculta parcialmente el nicho oeste y crea sightline hacia el óculo
  const baffle = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 0.42), pal.travertine);
  baffle.position.set(-2.8, 2.4, 5.6);
  baffle.castShadow = baffle.receiveShadow = true;
  g.add(baffle);
  addBaseboardAO(g, -2.8, 5.84, 4.2, 0);

  // Cédula curatorial introductoria en el frente del muro cortavista (iluminación rasante suave sin deslumbramiento)
  const introCard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.4),
    new THREE.MeshStandardMaterial({
      map: createEditorialPlacard({
        code: 'CURADURÍA · SALA 00',
        title: 'El territorio como texto',
        meta: 'CINTURÓN DE FUEGO DEL PACÍFICO · ECUADOR',
        body: 'Nada en la cordillera es mudo. Una columna de vapor, una maqueta topográfica y un pabellón nacional operan bajo reglas semióticas distintas. Recorre el atrio y descifra los tres modos del signo según Charles S. Peirce para franquear el paso al mirador.',
        footnote: 'COLECCIÓN PERMANENTE · ESCUELA POLITÉCNICA NACIONAL',
        dark: true,
      }),
      roughness: 0.88,
    })
  );
  introCard.position.set(-2.8, 2.05, 5.83);
  g.add(introCard);
  museumSpot(g, { from: [-2.6, 3.4, 8.2], to: [-2.8, 2.05, 5.82], color: 0xffe6c4, intensity: 11, distance: 7.5, angle: 0.48 });

  // --- ZONA B: GRAN ATRIO ASIMÉTRICO (h = 10.4 m) CON MUROS MONOLÍTICOS Y ÓCULO CENITAL ---
  const H = 10.4;
  // Muro oeste escalonado (andesita tallada + nicho retraído de la fumarola)
  const wallW1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, H, 12.0), pal.andesite);
  wallW1.position.set(-10.6, H / 2, 1.0); wallW1.receiveShadow = true;
  const wallW2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, H, 9.6), pal.concreteDark);
  wallW2.position.set(-9.2, H / 2, -9.0); wallW2.receiveShadow = true;
  const wallWJoin = new THREE.Mesh(new THREE.BoxGeometry(2.0, H, 0.7), pal.andesite);
  wallWJoin.position.set(-9.9, H / 2, -4.6);
  // Muro este inclinado ligeramente (galería fotográfica de estuco mineral cálido)
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.6, H, 21.0), pal.plasterWarm);
  wallE.position.set(9.8, H / 2, -2.5); wallE.rotation.y = -0.09; wallE.receiveShadow = true;
  // Muro sur sobre el corredor de compresión
  const wallSouthHigh = new THREE.Mesh(new THREE.BoxGeometry(21.5, H - 3.6, 0.6), pal.concreteDark);
  wallSouthHigh.position.set(0, 3.6 + (H - 3.6) / 2, 7.1);
  const wallSouthW = new THREE.Mesh(new THREE.BoxGeometry(7.2, H, 0.6), pal.andesite);
  wallSouthW.position.set(-7.2, H / 2, 7.1);
  const wallSouthE = new THREE.Mesh(new THREE.BoxGeometry(6.0, H, 0.6), pal.concreteDark);
  wallSouthE.position.set(7.1, H / 2, 7.1);
  // Muro norte monumental enmarcando la compuerta hacia Sala 1
  const wallNL = new THREE.Mesh(new THREE.BoxGeometry(8.6, H, 1.1), pal.concreteDark);
  wallNL.position.set(-6.4, H / 2, GATE_Z); wallNL.receiveShadow = true;
  const wallNR = new THREE.Mesh(new THREE.BoxGeometry(8.6, H, 1.1), pal.concreteDark);
  wallNR.position.set(6.4, H / 2, GATE_Z); wallNR.receiveShadow = true;
  const wallNTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, H - 5.2, 1.1), pal.concreteDark);
  wallNTop.position.set(0, 5.2 + (H - 5.2) / 2, GATE_Z);
  g.add(wallW1, wallW2, wallWJoin, wallE, wallSouthHigh, wallSouthW, wallSouthE, wallNL, wallNR, wallNTop);

  // AO arquitectónica en encuentro piso-muro
  addBaseboardAO(g, -10.2, 1.0, 11.8, Math.PI / 2, 0.56);
  addBaseboardAO(g, -8.8, -9.0, 9.0, Math.PI / 2, 0.56);
  addBaseboardAO(g, -6.2, GATE_Z + 0.6, 8.2, 0, 0.58);
  addBaseboardAO(g, 6.2, GATE_Z + 0.6, 8.2, 0, 0.58);

  // Techo de hormigón con gran óculo desplazado (x = -0.8, z = -3.4) y foseado perimetral oculto
  const ceilMat = pal.concreteDark;
  const cN = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 7.6), ceilMat); cN.position.set(0, H, -9.8);
  const cS = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 8.2), ceilMat); cS.position.set(0, H, 3.6);
  const cW = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.5, 7.0), ceilMat); cW.position.set(-7.6, H, -3.4);
  const cE = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.5, 7.0), ceilMat); cE.position.set(6.6, H, -3.4);
  g.add(cN, cS, cW, cE);

  // Marco escultórico del óculo + cielo andino visible en la abertura + haz volumétrico Fresnel
  const oculusSky = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ color: 0xcfddec })
  );
  oculusSky.rotation.x = Math.PI / 2;
  oculusSky.position.set(-0.8, H + 0.8, -3.4);
  const oculusRim = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.75, 0.25), pal.travertine);
  const oRim1 = oculusRim.clone(); oRim1.position.set(-0.8, H + 0.15, -6.0);
  const oRim2 = oculusRim.clone(); oRim2.position.set(-0.8, H + 0.15, -0.8);
  const oRim3 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.75, 5.4), pal.travertine); oRim3.position.set(-3.4, H + 0.15, -3.4);
  const oRim4 = oRim3.clone(); oRim4.position.set(1.8, H + 0.15, -3.4);
  g.add(oculusSky, oRim1, oRim2, oRim3, oRim4);

  const oculusBeam = lightShaft({ topR: 2.0, botR: 4.1, height: H - 0.5, color: 0xffe9c8, opacity: 0.06 });
  oculusBeam.position.set(-0.8, H / 2, -3.4);
  g.add(oculusBeam);

  // Foseado perimetral cálido (cove lighting) en los muros oeste y norte
  addCoveStrip(g, { pos: [-10.1, H - 0.32, 1.0], size: [0.08, 0.08, 11.2], color: 0xffdeb2, lightIntensity: 10, lightDist: 10 });
  addCoveStrip(g, { pos: [9.3, H - 0.32, -2.5], size: [0.08, 0.08, 18.0], color: 0xffdeb2, lightIntensity: 14, lightDist: 12 });

  // Rieles técnicos negros suspendidos del techo para proyectores
  const trackMat = pal.steel;
  const trackE = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 17.5), trackMat);
  trackE.position.set(7.2, 5.8, -2.2);
  const trackW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 12.5), trackMat);
  trackW.position.set(-6.0, 5.8, -1.6);
  g.add(trackE, trackW);

  // ================= 2. GALERÍA FOTOGRÁFICA EN MURO ESTE + BANCA DE DESCANSO =================
  // Colocadas en ritmo asimétrico (2 trípticos con respiro central y banca de nogal)
  const photoZ = [4.6, 1.8, -1.0, -4.4, -7.2, -10.0];
  GALERIA.forEach((item, idx) => {
    const z = photoZ[idx];
    const x = 9.45 + (z + 2.5) * Math.sin(0.09) - 0.36;
    const frame = museumPhotoFrame(pal, item, () => alive, { width: 2.25, height: 1.72, darkMat: false });
    frame.position.set(x, 2.25, z);
    frame.rotation.y = -Math.PI / 2 - 0.09;
    tag(frame, item.id);
    g.add(frame);
    if (idx % 2 === 0) {
      museumSpot(g, {
        from: [x - 2.2, 5.7, z - 0.9],
        to: [x, 2.2, z - 1.2],
        color: 0xffe8c6,
        intensity: 30,
        distance: 9.5,
        angle: 0.56,
        penumbra: 0.85,
      });
    }
  });

  // Banca de descanso integrada frente a la galería fotográfica
  const bench1 = galleryBench(pal, { length: 3.1, depth: 0.64 });
  bench1.position.set(5.4, 0, 1.4);
  bench1.rotation.y = -Math.PI / 2 - 0.09;
  g.add(bench1);

  // ================= 3. ESFERA GEOFÍSICA ARMILAR (u2) SUSPENDIDA BAJO EL ÓCULO =================
  const globe = new THREE.Group();
  globe.position.set(-0.8, 5.8, -6.4);
  // Cables de suspensión reales desde el techo
  [-0.08, 0.08].forEach(cx => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 4.6, 6), pal.steel);
    cable.position.set(cx, 2.3, 0);
    globe.add(cable);
  });
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 36, 26),
    new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.42, metalness: 0.32 })
  );
  const latGeo = new THREE.TorusGeometry(1.22, 0.014, 8, 56);
  const meridianA = new THREE.Mesh(latGeo, pal.bronze);
  const meridianB = new THREE.Mesh(latGeo, pal.bronze); meridianB.rotation.y = Math.PI / 2;
  const equator = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.018, 8, 56), pal.bronze); equator.rotation.x = Math.PI / 2;
  const armillary = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.022, 10, 64), pal.bronze); armillary.rotation.set(0.75, 0.35, 0);
  globe.add(core, meridianA, meridianB, equator, armillary);

  const geoDot = new THREE.SphereGeometry(0.055, 12, 12);
  const matDot = new THREE.MeshStandardMaterial({ color: 0xd9662c, emissive: 0xc44818, emissiveIntensity: 1.4, roughness: 0.3 });
  const dots = VOLC.map(([la, lo]) => {
    const d = new THREE.Mesh(geoDot, matDot);
    d.position.setFromSphericalCoords(1.22, Math.PI / 2 - (la + 1) * 0.5, (lo + 78.4) * 0.5);
    globe.add(d); return d;
  });
  g.add(globe);

  // ================= 4. COMPUERTA MONOLÍTICA DESLIZANTE HACIA SALA 1 (SIN PORTAL MÁGICO) =================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, GATE_Z);
  // Antecámara luminosa visible al abrir las hojas (luz fría de altura del páramo)
  const backChamber = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.4),
    new THREE.MeshBasicMaterial({ color: 0x8eaac4 })
  );
  backChamber.position.set(0, 2.7, -1.6);
  gateGroup.add(backChamber);

  const doorGeo = new THREE.BoxGeometry(2.25, 5.15, 0.36);
  const gateL = new THREE.Group(); gateL.position.set(open ? -3.0 : -1.14, 2.58, 0.1);
  const gateLM = new THREE.Mesh(doorGeo, pal.andesiteDark); gateLM.castShadow = gateLM.receiveShadow = true;
  const gateLB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.16, 0.4), pal.bronze); gateLB.position.x = 1.1;
  gateL.add(gateLM, gateLB);

  const gateR = new THREE.Group(); gateR.position.set(open ? 3.0 : 1.14, 2.58, 0.1);
  const gateRM = new THREE.Mesh(doorGeo, pal.andesiteDark); gateRM.castShadow = gateRM.receiveShadow = true;
  const gateRB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.16, 0.4), pal.bronze); gateRB.position.x = -1.1;
  gateR.add(gateRM, gateRB);

  const plaque01 = roomNumberPlaque('01', 'Gigantes de Fuego', 'Mirador de Mama Tungurahua · Acceso tras leer los 3 signos', { dark: true });
  plaque01.position.set(-3.4, 2.6, 0.58);
  gateGroup.add(gateL, gateR, plaque01);

  const gateBeam = lightShaft({ topR: 1.2, botR: 2.8, height: 8.5, color: 0xb6d2ea, opacity: open ? 0.08 : 0.015 });
  gateBeam.position.set(0, 2.6, 3.2);
  gateBeam.rotation.x = Math.PI / 2;
  gateGroup.add(gateBeam);

  const doorLabel = label('Paso a Sala 01 · Gigantes de Fuego', { near: 14, kind: 'sign' });
  doorLabel.position.set(0, 5.65, 0.65);
  doorLabel.visible = open;
  const gateHit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.2, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  gateHit.position.set(0, 2.6, 0.2);
  gateGroup.add(doorLabel, gateHit);
  tag(gateGroup, 'portal_sala1');
  g.add(gateGroup);

  // ================= 5. LAS 3 PIEZAS DE PEIRCE + ATRIL CURATORIAL (CERO CRISTALES FLOTANTES) =================
  const matHit = new THREE.MeshBasicMaterial({ visible: false });

  // --- SIGNO 1: EL HUMO (Índice) — Pozo geológico de fumarola en el nicho oeste ---
  const humo = new THREE.Group();
  humo.position.set(-6.6, 0, -1.6);
  const pitCurb = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.28, 36, 1, true), pal.andesiteDark);
  pitCurb.position.y = 0.14;
  const pitRim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 10, 48), pal.bronze);
  pitRim.rotation.x = Math.PI / 2; pitRim.position.y = 0.28;
  const fumGeo = new THREE.PlaneGeometry(3.4, 3.4, 42, 42);
  const fP = fumGeo.attributes.position, fC = new Float32Array(fP.count * 3), col = new THREE.Color();
  for (let i = 0; i < fP.count; i++) {
    const x = fP.getX(i), z = -fP.getY(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
    const mask = Math.max(0, 1 - (r / 1.65) ** 2.4);
    const ridge = Math.sin(a * 7 + r * 4) * 0.08 + Math.cos(x * 5) * Math.sin(z * 5) * 0.05;
    const mound = Math.max(0, 1 - r / 1.55) ** 1.4 * 0.88;
    const pit = Math.max(0, 0.38 - r) * 1.65;
    const y = r > 1.58 ? 0.02 : Math.max(0.02, (mound + ridge - pit) * mask + 0.1);
    fP.setZ(i, y);
    if (r < 0.22) col.setHex(0xb8481c);
    else if (r < 0.45) col.setHex(0x8e8034);
    else col.setHSL(0.06, 0.09, 0.14 + y * 0.12);
    col.toArray(fC, i * 3);
  }
  fumGeo.setAttribute('color', new THREE.BufferAttribute(fC, 3));
  fumGeo.rotateX(-Math.PI / 2); fumGeo.computeVertexNormals();
  const fumMesh = new THREE.Mesh(fumGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  fumMesh.receiveShadow = true;

  // Sensor de gases de campo (trípode metálico real + anemómetro)
  const station = new THREE.Group(); station.position.set(0.86, 0.28, 0.62);
  [-0.9, 0.3, 1.5].forEach(a => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), pal.steel);
    leg.position.set(Math.sin(a) * 0.11, 0.28, Math.cos(a) * 0.11);
    leg.rotation.z = -Math.sin(a) * 0.24; leg.rotation.x = Math.cos(a) * 0.24;
    station.add(leg);
  });
  const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.12), pal.corten); sensorBox.position.y = 0.58;
  const anemometer = new THREE.Group(); anemometer.position.set(0, 0.78, 0);
  [0, 2.09, 4.18].forEach(a => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.01), pal.steel);
    arm.position.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07); arm.rotation.y = -a;
    anemometer.add(arm);
  });
  station.add(sensorBox, anemometer);

  // Atril editorial de la fumarola con indicador de bronce/esmeralda
  const lecHumo = editorialLectern(pal, {
    code: 'AV·00.01 · PEIRCE',
    title: 'Columna de vapor y azufre',
    meta: 'MUESTRA FUMARÓLICA · GUAGUA PICHINCHA',
    body: 'El humo volcánico no imita al magma ni obedece a una convención humana: existe por contigüidad física directa con el calor subterráneo.',
    footnote: 'SELECCIONA LA PIEZA PARA CATALOGAR',
    dark: true,
  });
  lecHumo.position.set(1.85, 0, 1.35);
  lecHumo.rotation.y = 0.72;
  const stHumoMat = new THREE.MeshBasicMaterial({ color: ctx.bit.has('humo') ? 0x67b887 : 0xd4a45a });
  statusNodes.humo = stHumoMat;
  const stHumoBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.02), stHumoMat);
  stHumoBar.position.set(1.85, 1.04, 1.35);

  const smoke = emitter({ n: 85, color: 0xd8d2ca, size: 0.56, speed: 0.72, spread: 0.42, height: 3.0, opacity: 0.34, origin: [0, 0.62, 0] });
  const ventLight = new THREE.PointLight(0xd96024, 9, 5.5, 1.8); ventLight.position.set(0, 0.5, 0);
  const lblHumo = label('01 · Fumarola volcánica', { near: 9.5, kind: 'sign' }); lblHumo.position.set(0, 2.35, 0);
  const hitHumo = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.4, 14), matHit); hitHumo.position.y = 1.1;
  humo.add(contactShadow(2.1, 0.45), pitCurb, pitRim, fumMesh, station, lecHumo, stHumoBar, smoke.points, ventLight, lblHumo, hitHumo);
  tag(humo, 'humo'); g.add(humo);
  museumSpot(g, { from: [-5.4, 5.7, 0.4], to: [-6.6, 0.8, -1.6], color: 0xffe4bc, intensity: 48, distance: 12, angle: 0.44, withBeam: true, beamOpacity: 0.04 });

  // --- SIGNO 2: LA MAQUETA (Ícono) — Mesa arquitectónica monolítica bajo el óculo cenital ---
  const maqueta = new THREE.Group();
  maqueta.position.set(-0.8, 0, -3.4);
  const maqPlinth = museumPlinth(pal, { w: 2.25, h: 0.92, d: 2.25, material: pal.concreteDark, read: ctx.bit.has('maqueta') });
  statusNodes.maqueta = maqPlinth.statusMat;

  // Modelo topográfico cortado (acabado mineral mate + conducto interior iluminado)
  const vGeo = new THREE.PlaneGeometry(1.82, 1.82, 52, 52);
  const vP = vGeo.attributes.position, vC = new Float32Array(vP.count * 3);
  for (let i = 0; i < vP.count; i++) {
    const x = vP.getX(i), z = -vP.getY(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
    let h = Math.max(0, 1 - r / 0.88) ** 1.48 * 1.08 + Math.sin(a * 9) * 0.03 * Math.min(1, r * 2) - Math.max(0, 0.13 - r) * 1.5;
    h = Math.max(0.02, h);
    const isCut = x > 0.02 && z > 0.02 && r < 0.84;
    if (isCut) {
      vP.setZ(i, h * 0.34);
      if (r < 0.09) col.setHex(0xc94c1d);
      else if (r < 0.26 && h < 0.52) col.setHex(0x8e3318);
      else col.setHex(Math.floor(r * 26) % 2 === 0 ? 0x3b342e : 0x564c43);
    } else {
      vP.setZ(i, h);
      if (r < 0.1) col.setHex(0xb8461c);
      else if (h > 0.68) col.setHex(0xece9e2);
      else if (h > 0.28) col.setHSL(0.08, 0.14, 0.26 + h * 0.16);
      else col.setHSL(0.14, 0.16, 0.24 + h * 0.14);
    }
    col.toArray(vC, i * 3);
  }
  vGeo.setAttribute('color', new THREE.BufferAttribute(vC, 3));
  vGeo.rotateX(-Math.PI / 2); vGeo.computeVertexNormals();
  const volcModel = new THREE.Group(); volcModel.position.y = 0.94;
  const volcMesh = new THREE.Mesh(vGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
  volcMesh.castShadow = volcMesh.receiveShadow = true;
  const conduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.07, 0.88, 12),
    new THREE.MeshStandardMaterial({ color: 0xd95622, emissive: 0xc84818, emissiveIntensity: 1.5, roughness: 0.4 })
  );
  conduit.position.y = 0.44;
  // Base de escala graduada en bronce alrededor del corte
  const scaleRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.96, 48), pal.bronze);
  scaleRing.rotation.x = -Math.PI / 2; scaleRing.position.y = 0.012;
  volcModel.add(volcMesh, conduit, scaleRing);

  const lecMaq = editorialLectern(pal, {
    code: 'AV·00.02 · PEIRCE',
    title: 'Corte estratigráfico volcánico',
    meta: 'MAQUETA EN RESINA MINERAL · ESCALA 1:25 000',
    body: 'Reproduce por semejanza formal la geometría externa del cono y la arquitectura interna de su cámara magmática. La similitud visual funda su lectura.',
    footnote: 'SELECCIONA LA MAQUETA PARA CATALOGAR',
    dark: true,
  });
  lecMaq.position.set(1.55, 0, 1.15);
  lecMaq.rotation.y = -0.58;

  const lblMaq = label('02 · Maqueta topográfica', { near: 9.5, kind: 'sign' }); lblMaq.position.set(0, 2.45, 0);
  const hitMaq = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.3, 2.5), matHit); hitMaq.position.y = 1.15;
  maqueta.add(maqPlinth.group, volcModel, lecMaq, lblMaq, hitMaq);
  tag(maqueta, 'maqueta'); g.add(maqueta);
  museumSpot(g, { from: [-0.8, 7.6, -0.8], to: [-0.8, 1.2, -3.4], color: 0xfff0d8, intensity: 48, distance: 14, angle: 0.44, realLight: true });

  // --- SIGNO 3: LA BANDERA (Símbolo) — Nicho vertical de travertino al noreste ---
  const bandera = new THREE.Group();
  bandera.position.set(5.6, 0, -5.8);
  bandera.rotation.y = -0.52;
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.4, 0.35), pal.travertine);
  nicheBack.position.set(0, 2.7, -0.7); nicheBack.castShadow = nicheBack.receiveShadow = true;
  const banPlinth = museumPlinth(pal, { w: 2.6, h: 0.44, d: 1.3, material: pal.andesite, read: ctx.bit.has('bandera') });
  statusNodes.bandera = banPlinth.statusMat;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 3.15, 14), pal.bronze);
  pole.position.set(-0.88, 2.0, -0.05); pole.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), pal.bronze);
  finial.position.set(-0.88, 3.6, -0.05);

  const flagGeo = new THREE.PlaneGeometry(1.92, 1.26, 24, 12);
  const flPos = flagGeo.attributes.position, flNorm = flagGeo.attributes.normal, flCol = new Float32Array(flPos.count * 3);
  for (let i = 0; i < flPos.count; i++) {
    const vy = flPos.getY(i);
    // Tonos textiles sobrios y reales (no RGB fluorescente)
    col.setHex(vy > 0 ? 0xd9a828 : vy > -0.315 ? 0x184785 : 0xa8262b);
    col.toArray(flCol, i * 3);
  }
  flagGeo.setAttribute('color', new THREE.BufferAttribute(flCol, 3));
  const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
  flagMesh.position.set(0.1, 2.86, -0.04); flagMesh.castShadow = true;

  const crest = new THREE.Group(); crest.position.set(0.1, 2.86, 0.01);
  const shieldRim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20), pal.bronze);
  shieldRim.rotation.x = Math.PI / 2; shieldRim.scale.set(0.84, 1, 1.16);
  const shieldSky = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), new THREE.MeshStandardMaterial({ color: 0x3f78a8, roughness: 0.6 }));
  shieldSky.rotation.x = Math.PI / 2; shieldSky.scale.set(0.84, 1, 1.16);
  const chimbo = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.13, 12), new THREE.MeshStandardMaterial({ color: 0xeae6de, roughness: 0.7 }));
  chimbo.position.set(0, 0.01, 0.02); chimbo.scale.z = 0.35;
  crest.add(shieldRim, shieldSky, chimbo);

  const lecBan = editorialLectern(pal, {
    code: 'AV·00.03 · PEIRCE',
    title: 'Pabellón Nacional del Ecuador',
    meta: 'TEJIDO DE SEDA Y LANILLA · CONVENCIÓN HISTÓRICA',
    body: 'Tres franjas cromáticas no guardan parecido físico ni causal con el territorio: su significado nace de un pacto histórico y cultural compartido.',
    footnote: 'SELECCIONA EL PABELLÓN PARA CATALOGAR',
    dark: true,
  });
  lecBan.position.set(1.65, 0, 0.8);
  lecBan.rotation.y = -0.35;

  const lblBan = label('03 · Pabellón nacional', { near: 9.5, kind: 'sign' }); lblBan.position.set(0, 4.1, 0);
  const hitBan = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 1.5), matHit); hitBan.position.set(0, 2.2, 0);
  bandera.add(nicheBack, banPlinth.group, pole, finial, flagMesh, crest, lecBan, lblBan, hitBan);
  tag(bandera, 'bandera'); g.add(bandera);
  museumSpot(g, { from: [3.6, 5.7, -3.5], to: [5.6, 2.6, -5.8], color: 0xffe6c2, intensity: 54, distance: 12, angle: 0.46 });

  // --- MESA CURATORIAL DE PEIRCE (Clasificación integral de los 3 signos) ---
  const altar = new THREE.Group();
  altar.position.set(2.4, 0, 4.4);
  altar.rotation.y = -0.4;
  const altBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.94, 0.85), pal.andesiteDark);
  altBase.position.y = 0.47; altBase.castShadow = altBase.receiveShadow = true;
  const altCap = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.9), pal.bronze); altCap.position.y = 0.955;
  const lecDesk = new THREE.Group(); lecDesk.position.set(0, 1.12, 0.04); lecDesk.rotation.x = -0.52;
  const lecFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.88, 0.04), pal.walnut);
  const lecFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.8),
    new THREE.MeshStandardMaterial({
      map: createEditorialPlacard({
        code: 'TRÍADA DE CHARLES S. PEIRCE',
        title: 'Mesa de clasificación semiótica',
        meta: 'ÍCONO · ÍNDICE · SÍMBOLO',
        body: '• Ícono: representa por semejanza formal con el objeto.\n• Índice: señala por huella física o relación de causa.\n• Símbolo: significa por acuerdo cultural o ley.',
        footnote: 'TOCA ESTA MESA PARA CLASIFICAR LAS 3 PIEZAS',
        dark: false,
      }),
      roughness: 0.58,
    })
  );
  lecFace.position.z = 0.025;
  lecDesk.add(lecFrame, lecFace);
  const lblAltar = label('Mesa de Peirce · Clasificar tríada', { near: 8.5, kind: 'sign' }); lblAltar.position.set(0, 1.82, 0);
  const hitAltar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.1), matHit); hitAltar.position.y = 0.85;
  altar.add(contactShadow(1.35, 0.45), altBase, altCap, lecDesk, lblAltar, hitAltar);
  tag(altar, 'altar_peirce'); g.add(altar);
  museumSpot(g, { from: [2.4, 4.8, 5.4], to: [2.4, 1.0, 4.4], color: 0xffebc8, intensity: 30, distance: 8, angle: 0.42 });

  // ================= 6. LÓGICA DE APERTURA MONOLÍTICA E INTERACCIÓN =================
  const syncReadVisuals = () => {
    ids.forEach(id => {
      if (ctx.bit.has(id) && statusNodes[id]) statusNodes[id].color.setHex(0x67b887);
    });
  };

  const abrirPortal = (conNarracion = false) => {
    open = true;
    sfxPortalOpen();
    ctx.fx.shake(0.08, 1.6);
    ctx.fx.toast('Compuerta hacia Sala 01 abierta');
    doorLabel.visible = true;
    ctx.ui.nav({ next: () => ctx.go('sala1', 1) });
    ctx.ui.action('Pasar a Sala 01 · Mirador', () => ctx.go('sala1', 1));
    if (conNarracion) ctx.narrate('umbral', ['u4']);
  };

  const jugarAltarPeirce = async () => {
    const pendientes = ids.filter(id => !ctx.bit.has(id));
    if (!pendientes.length) {
      ctx.ui.panel('Has catalogado la tríada completa de Peirce: el humo volcánico (índice), la maqueta a escala (ícono) y el pabellón tricolor (símbolo). Avanza por la compuerta norte hacia la Sala 01.');
      return;
    }
    const items = [
      { id: 'humo', text: 'La columna de humo brotando de la fumarola', answer: 'Índice' },
      { id: 'maqueta', text: 'La maqueta topográfica a escala del volcán', answer: 'Ícono' },
      { id: 'bandera', text: 'El pabellón tricolor del Ecuador', answer: 'Símbolo' },
    ];
    const res = await ctx.ui.match(
      'Clasifica las tres piezas del Umbral según la tríada de Charles S. Peirce:',
      items,
      ['Ícono', 'Índice', 'Símbolo'],
      { kicker: 'Mesa de Peirce · Tríada del signo' }
    );
    if (!res) return;
    let newlyRead = 0, ptsGain = 0;
    items.forEach((it, idx) => {
      if (!ctx.bit.has(it.id)) {
        ctx.bit.add(it.id, res.results[idx]);
        ptsGain += res.results[idx] ? 100 : 50;
        newlyRead++;
      }
    });
    if (newlyRead > 0) {
      sfxAnswer(res.ok);
      ctx.fx.toast(`Tríada catalogada · +${ptsGain} pts`);
    }
    syncReadVisuals();
    ctx.ui.panel(
      res.ok
        ? 'Lectura exacta: el humo es índice (huella física del calor), la maqueta es ícono (semejanza visual) y el pabellón es símbolo (acuerdo histórico).'
        : `Has acertado ${res.correct} de 3. Recuerda: humo = índice (causa física), maqueta = ícono (semejanza), pabellón = símbolo (convención cultural).`,
      { tone: res.ok ? 'good' : 'bad' }
    );
    done = ids.filter(id => ctx.bit.has(id)).length;
    if (done === 3 && !open && newlyRead > 0) {
      setTimeout(() => alive && abrirPortal(true), 480);
    }
  };

  const updateAction = () => {
    if (open) ctx.ui.action('Pasar a Sala 01 · Mirador', () => ctx.go('sala1', 1));
    else ctx.ui.action('Clasificar tríada de Peirce', jugarAltarPeirce);
  };

  return {
    group: g, taps,
    spawn: [0.35, 1.7, 10.6],
    // Objeto puente hacia Sala 1: giro orbital acercándose al cráter de la Maqueta Topográfica
    bridgeOut: { pos: [0.55, 2.35, -1.75], lookAt: [-0.8, 1.38, -3.4], fov: 38, arc: 1.9 },
    bridgeBack: { pos: [1.5, 2.0, 9.6], lookAt: [4.0, 2.05, 10.2], fov: 46, arc: -1.4 },
    mood: { bg: 0x11100f, fog: 0.015, motes: 0xeed9b8, envIntensity: 0.28, exposure: 1.06 },
    limit: p => {
      // Corredor sur estrecho vs atrio amplio
      if (p.z > 7.2) {
        p.x = Math.max(-2.9, Math.min(3.4, p.x));
        p.z = Math.min(12.6, p.z);
      } else {
        p.x = Math.max(-8.4, Math.min(8.2, p.x));
        p.z = Math.max(open ? GATE_Z + 0.8 : GATE_Z + 1.8, p.z);
      }
      // Colisión suave con el muro cortavista (baffle en x=[-4.9..-0.7], z=[5.1..6.1])
      if (p.x > -5.1 && p.x < -0.45 && p.z > 4.9 && p.z < 6.3) {
        if (p.z > 5.6) p.z = 6.3; else p.z = 4.9;
      }
    },
    hoverText: id => {
      if (id === 'altar_peirce') return 'Mesa de Peirce · Clasificar los 3 signos';
      if (id === 'portal_sala1') return open ? 'Avanzar a Sala 01 · Gigantes de Fuego' : 'Compuerta cerrada — cataloga los 3 signos';
      if (id === 'humo') return 'AV·00.01 · Fumarola volcánica (Índice)';
      if (id === 'maqueta') return 'AV·00.02 · Maqueta topográfica (Ícono)';
      if (id === 'bandera') return 'AV·00.03 · Pabellón nacional (Símbolo)';
      return 'Consultar ficha fotográfica de archivo';
    },
    enter() {
      ctx.fx.setBloom(0.18, 0.94);
      if (open) ctx.ui.nav({ next: () => ctx.go('sala1', 1) });
      updateAction();
      addSpatialSource({ position: [-0.8, 5.2, -6.4], type: 'globe', refDistance: 3.0, maxDistance: 18, volume: 0.028 });
      addSpatialSource({ position: [-6.6, 1.0, -1.6], type: 'smoke', refDistance: 2.4, maxDistance: 15, volume: 0.024 });
      ctx.narrate('umbral', ['u1', 'u2', 'u3']);
    },
    leave() { alive = false; },
    async onTap(id) {
      if (id === 'portal_sala1') {
        if (open) ctx.go('sala1', 1);
        else ctx.ui.panel('La compuerta monolítica hacia el mirador permanece cerrada: cataloga la fumarola, la maqueta y el pabellón —individualmente o en la Mesa de Peirce— para abrir el paso.');
        return;
      }
      if (id === 'altar_peirce') { await jugarAltarPeirce(); return; }
      const pic = GALERIA.find(x => x.id === id);
      if (pic) { ctx.ui.panel(`${pic.titulo} — ${pic.ficha}`); return; }
      const first = await classify(ctx, 'umbral', id);
      syncReadVisuals();
      done = ids.filter(x => ctx.bit.has(x)).length;
      if (first && done === 3 && !open) abrirPortal(true);
    },
    update(t, dt) {
      smoke.update(dt);
      anemometer.rotation.y = t * 4.2;
      volcModel.rotation.y = t * 0.08;
      globe.rotation.y = t * 0.09;
      armillary.rotation.z = t * 0.14;
      dots.forEach((d, i) => d.scale.setScalar(1 + 0.25 * Math.sin(t * 2.8 + i)));

      // Apertura física suave de las hojas de piedra y bronce
      const targetSlide = open ? 1 : 0;
      doorSlide += (targetSlide - doorSlide) * Math.min(1, dt * 1.45);
      gateL.position.x = -1.14 - doorSlide * 1.88;
      gateR.position.x = 1.14 + doorSlide * 1.88;
      gateGlow.intensity = 8 + doorSlide * 40;
      gateBeam.userData.setOpacity?.(0.015 + doorSlide * 0.07);
      ventLight.intensity = 8.5 + Math.sin(t * 6.5) * 1.6;

      // Ondeo textil natural de la bandera
      for (let i = 0; i < flPos.count; i++) {
        const u = (flPos.getX(i) + 0.96) / 1.92;
        const vy = flPos.getY(i);
        const phase = u * 3.8 - t * 2.6 + vy * 0.9;
        flPos.setZ(i, Math.sin(phase) * 0.075 * u);
        const dzdx = Math.cos(phase) * 0.2 * u;
        const inv = 1 / Math.hypot(dzdx, 1);
        flNorm.setXYZ(i, -dzdx * inv, 0, inv);
      }
      flPos.needsUpdate = true; flNorm.needsUpdate = true;
      crest.position.z = 0.01 + Math.sin(1.9 - t * 2.6) * 0.038;

      const p = ctx.camera.position;
      if (open && p.z < GATE_Z + 1.4 && Math.abs(p.x) < 2.0) ctx.go('sala1', 1);
    },
  };
}
