import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import guion from './data/guion.json';
import { Controls } from './core/controls.js';
import * as ui from './core/ui.js';
import * as audio from './core/audio.js';
import * as bit from './core/bitacora.js';
import * as amb from './core/ambience.js';
import { createPalette, configureKeyLight, museumSpot, roomNumberPlaque } from './core/museum.js';
import { lightShaft, createSharpCanvas, fitText } from './core/textures.js';
import { softDot } from './core/fx.js';

const $ = s => document.querySelector(s);
const canvas = $('#c');

// Renderizador directo optimizado para Chrome/Edge (ANGLE/D3D11) y Firefox:
// sin pasadas costosas de UnrealBloomPass full-screen, sombras PCF rápidas y DPR acotado.
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 320);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
scene.environmentIntensity = 0.24;
pmrem.dispose();

// ---------- Identidad mineral por sala ----------
const THEMES = {
  umbral:   { accent: '#c0985c', accent2: '#c86a38', fade: '#141210', motes: 0xeed9b8 },
  sala1:    { accent: '#b89460', accent2: '#c4582a', fade: '#10151c', motes: 0xe6d6c4 },
  sala2:    { accent: '#c45e3a', accent2: '#a83c24', fade: '#120c0a', motes: 0xd9a88e },
  sala3:    { accent: '#4e9e8f', accent2: '#80bfa8', fade: '#0d1316', motes: 0xb6d6d0 },
  sala4:    { accent: '#6d8399', accent2: '#b88c3a', fade: '#e6dfd3', motes: 0xded6c8 },
  sala5:    { accent: '#c9a35d', accent2: '#9a7a44', fade: '#0e1420', motes: 0xf2dfbe },
  bitacora: { accent: '#c29c62', accent2: '#9c7848', fade: '#14110e', motes: 0xedd7b2 },
};

const CONCEPTS = {
  umbral: 'Charles S. Peirce · Ícono, índice y símbolo',
  sala1: 'Ferdinand de Saussure · Denotación, connotación y metáfora',
  sala2: 'Sincronía, diacronía y memoria sísmica del Ecuador',
  sala3: 'Signo triádico y metalenguaje geofísico · IG-EPN',
  sala4: 'Retórica visual, iconografía normativa y función apelativa',
  sala5: 'Mito cultural, solidaridad y ucronía preventiva',
  bitacora: 'Gabinete de archivo · Tu perfil como lector de signos',
};

// Perfiles de llegada únicos con giros, barridos y cambios de perspectiva (nunca solo avance recto)
const TRANSITION_PROFILES = {
  umbral: {
    kind: 'aperture', code: 'SALA 00 · INGRESO', label: 'El Umbral',
    arriveOffset: [1.6, 0.05, 4.4], arriveYawOff: -0.32, arrivePitchOff: 0.04, arriveFov: 50, targetFov: 64, ms: 1300,
  },
  sala1: {
    kind: 'aperture', code: 'SALA 01 · DEL ÍCONO AL GIGANTE REAL', label: 'Gigantes de Fuego',
    arriveOffset: [-2.6, -1.2, 2.2], arriveYawOff: -0.58, arrivePitchOff: -0.22, arriveFov: 46, targetFov: 68, ms: 1450,
  },
  sala2: {
    kind: 'tectonic', code: 'SALA 02 · DESCENSO A LA FALLA', label: 'Cuando la Tierra Habló',
    arriveOffset: [-2.2, -0.75, 2.8], arriveYawOff: 0.62, arrivePitchOff: -0.26, arriveFov: 52, targetFov: 64, ms: 1350,
  },
  sala3: {
    kind: 'airlock', code: 'SALA 03 · DEL PÉNDULO A LA TELEMETRÍA', label: 'Guardianes de la Montaña',
    arriveOffset: [-3.8, 0.1, 1.2], arriveYawOff: -0.64, arrivePitchOff: 0.04, arriveFov: 52, targetFov: 64, ms: 1300,
  },
  sala4: {
    kind: 'daylight', code: 'SALA 04 · DE LA ALERTA A LA ESTRUCTURA', label: 'Ingeniería que Resiste',
    arriveOffset: [-3.6, 0.4, 2.2], arriveYawOff: 0.56, arrivePitchOff: 0.08, arriveFov: 54, targetFov: 66, ms: 1350, exposureFlash: 1.75,
  },
  sala5: {
    kind: 'twilight', code: 'SALA 05 · DEL MAPA AL HORIZONTE', label: 'Ecuador se Levanta',
    arriveOffset: [-3.4, -0.35, 3.0], arriveYawOff: -0.68, arrivePitchOff: 0.16, arriveFov: 52, targetFov: 66, ms: 1450,
  },
  bitacora: {
    kind: 'oculus', code: 'SALA 06 · DEL MEMORIAL AL ARCHIVO', label: 'Bitácora del Lector',
    arriveOffset: [-3.2, 0.85, 2.6], arriveYawOff: 0.52, arrivePitchOff: -0.14, arriveFov: 50, targetFov: 62, ms: 1350,
  },
};

// Micro-partículas sutiles de polvo mineral
const mCount = 55, mPos = new Float32Array(mCount * 3);
for (let i = 0; i < mCount; i++) {
  mPos[i * 3] = (Math.random() - 0.5) * 16;
  mPos[i * 3 + 1] = Math.random() * 5.0 - 1.0;
  mPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
}
const mGeo = new THREE.BufferGeometry();
mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
const motes = new THREE.Points(mGeo, new THREE.PointsMaterial({
  size: 0.05, map: softDot(), transparent: true, opacity: 0.25,
  depthWrite: false, blending: THREE.AdditiveBlending, color: 0xeed9b8,
}));
motes.frustumCulled = false;
scene.add(motes);

// DPR adaptativo ligero (evita saturar GPUs integradas en pantallas HiDPI bajo Chrome/Edge)
const isTouch = matchMedia('(pointer:coarse)').matches;
let pr = Math.min(devicePixelRatio, isTouch ? 1.1 : 1.25);

const labels = new CSS2DRenderer();
labels.domElement.id = 'labels';
canvas.after(labels.domElement);

let hudBoxes = [];
function refreshHudBoxes() {
  const selectors = ['#hud-left', '#hud-right', '#journey', '#sub', '#panel'];
  hudBoxes = [];
  for (const sel of selectors) {
    const el = $(sel);
    if (!el || el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      hudBoxes.push({ l: r.left - 14, r: r.right + 14, t: r.top - 12, b: r.bottom + 12 });
    }
  }
}

function resize() {
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  labels.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  refreshHudBoxes();
}
addEventListener('resize', resize, { passive: true });
resize();

// ---------- Efectos cinematográficos ligeros ----------
const shakeOff = new THREE.Vector3();
let shakeAmp = 0, shakeDur = 0, shakeT = 0;
let expBase = 1.04, expPulse = 0, expPulseT = 0, expPulseDur = 1;
const fx = {
  shake(amp = 0.12, dur = 1) { shakeAmp = amp; shakeDur = dur; shakeT = 0; },
  flash: (color = '#ffffff', ms = 480, opacity = 0.26) => ui.flash(color, ms, opacity),
  // Emula un pulso luminoso fotográfico ajustando exposición sin costo de postprocesado
  bloom(extra = 0.35, dur = 1.4) { expPulse = Math.min(0.28, extra * 0.22); expPulseT = 0; expPulseDur = dur; },
  setBloom() {},
  toast: (t, ms) => ui.toast(t, ms),
};

const rooms = {
  umbral: () => import('./rooms/umbral.js'),
  sala1: () => import('./rooms/sala1.js'),
  sala2: () => import('./rooms/sala2.js'),
  sala3: () => import('./rooms/sala3.js'),
  sala4: () => import('./rooms/sala4.js'),
  sala5: () => import('./rooms/sala5.js'),
  bitacora: () => import('./rooms/bitacora.js'),
};
const visited = new Set();
let room = null, currentName = '', loading = false, started = false;
let introObj = null, introMode = true, introAnimating = false, introT = 0;

// ================= ESCENA 3D DE APERTURA: FACHADA MONOLÍTICA AL CREPÚSCULO ANDINO =================
function buildIntroPortico() {
  const g = new THREE.Group();
  const pal = createPalette();

  const skyGeo = new THREE.SphereGeometry(180, 28, 16);
  const sP = skyGeo.attributes.position, sC = new Float32Array(sP.count * 3), cTmp = new THREE.Color();
  const cTop = new THREE.Color(0x090f1a), cMid = new THREE.Color(0x1a2636), cHor = new THREE.Color(0x52392c);
  for (let i = 0; i < sP.count; i++) {
    const h = Math.max(0, sP.getY(i) / 180);
    if (h > 0.22) cTmp.copy(cMid).lerp(cTop, Math.pow((h - 0.22) / 0.78, 0.7));
    else cTmp.copy(cHor).lerp(cMid, h / 0.22);
    cTmp.toArray(sC, i * 3);
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(sC, 3));
  g.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

  const ridgeGeo = new THREE.PlaneGeometry(180, 42, 48, 6);
  const rP = ridgeGeo.attributes.position;
  for (let i = 0; i < rP.count; i++) {
    const x = rP.getX(i), y = rP.getY(i);
    if (y > -10) {
      const profile = Math.sin(x * 0.045) * 6.5 + Math.cos(x * 0.11 + 1.2) * 3.8 + Math.exp(-((x - 16) ** 2) / 260) * 14.5 + Math.exp(-((x + 34) ** 2) / 380) * 10.5;
      rP.setY(i, y + profile * ((y + 21) / 42));
    }
  }
  ridgeGeo.computeVertexNormals();
  const ridge = new THREE.Mesh(ridgeGeo, new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.96, metalness: 0.04 }));
  ridge.position.set(0, 4, -72);
  g.add(ridge);

  // Solo 3 luces reales en toda la fachada exterior (ultrarrápido en Chrome/Edge)
  g.add(new THREE.HemisphereLight(0x6c84a4, 0x261f1b, 0.58));
  const moonKey = configureKeyLight(new THREE.DirectionalLight(0xc2d4ec, 0.85), { size: 18, near: 2, far: 48 });
  moonKey.position.set(-14, 16, 18);
  g.add(moonKey);

  const interiorSpill = new THREE.PointLight(0xffd296, 56, 26, 1.55);
  interiorSpill.position.set(0, 3.6, -2.5);
  g.add(interiorSpill);

  const plazaMat = pal.floorDark.clone();
  plazaMat.color.setHex(0x8c8884);
  plazaMat.roughness = 0.84;
  plazaMat.metalness = 0.16;
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(54, 48), plazaMat);
  plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true; g.add(plaza);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(11.5 - s * 0.9, 0.16, 2.2), pal.andesite);
    step.position.set(-0.6 + s * 0.25, 0.08 + s * 0.16, 6.2 - s * 1.45);
    step.castShadow = step.receiveShadow = true; g.add(step);
  }

  const basinRim = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 11.4), pal.andesiteDark);
  basinRim.position.set(8.2, 0.14, 7.6); basinRim.receiveShadow = true;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(7.7, 10.9),
    new THREE.MeshStandardMaterial({ color: 0x151c24, roughness: 0.08, metalness: 0.78 })
  );
  water.rotation.x = -Math.PI / 2; water.position.set(8.2, 0.29, 7.6);
  g.add(basinRim, water);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(11.5, 11.8, 2.6), pal.concreteDark);
  wingL.position.set(-7.6, 5.9, 0.2); wingL.castShadow = wingL.receiveShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(13.0, 7.6, 2.8), pal.andesite);
  wingR.position.set(8.35, 3.8, 0.3); wingR.castShadow = wingR.receiveShadow = true;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(22.0, 3.2, 3.6), pal.concreteDark);
  lintel.position.set(0.8, 6.8, 0.5); lintel.castShadow = lintel.receiveShadow = true;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.42, 5.2), pal.walnut);
  canopy.position.set(1.2, 5.08, 2.3); canopy.castShadow = true;
  g.add(wingL, wingR, lintel, canopy);

  const { tex: signTex, redraw } = createSharpCanvas(720, 120, 1.8);
  redraw((ctx2, w, h) => {
    ctx2.clearRect(0, 0, w, h);
    ctx2.textAlign = 'center';
    ctx2.fillStyle = '#d4b27c';
    ctx2.font = '600 40px "Cormorant Garamond", Georgia, serif';
    fitText(ctx2, 'M U S E O   A N D E S   V I V O S', w / 2, 62, w - 40);
    ctx2.fillStyle = '#9a8c7a';
    ctx2.font = '500 13px "IBM Plex Mono", monospace';
    fitText(ctx2, 'ESCUELA POLITÉCNICA NACIONAL · QUITO · ECUADOR', w / 2, 94, w - 40);
  });
  const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.12), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  signPlane.position.set(0.4, 6.55, 2.34);
  g.add(signPlane);

  const doorGeo = new THREE.BoxGeometry(2.0, 4.75, 0.28);
  const doorL = new THREE.Group(); doorL.position.set(-1.14, 2.84, 0.35);
  const dMeshL = new THREE.Mesh(doorGeo, pal.andesiteDark); dMeshL.castShadow = true;
  const dTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.76, 0.31), pal.bronze); dTrimL.position.x = 0.96;
  doorL.add(dMeshL, dTrimL);

  const doorR = new THREE.Group(); doorR.position.set(1.14, 2.84, 0.35);
  const dMeshR = new THREE.Mesh(doorGeo, pal.andesiteDark); dMeshR.castShadow = true;
  const dTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.76, 0.31), pal.bronze); dTrimR.position.x = -0.96;
  doorR.add(dMeshR, dTrimR);
  g.add(doorL, doorR);

  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 14), pal.floorDark);
  corrFloor.rotation.x = -Math.PI / 2; corrFloor.position.set(0, 0.48, -6.4); corrFloor.receiveShadow = true;
  const corrCeil = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 14), pal.walnut);
  corrCeil.rotation.x = Math.PI / 2; corrCeil.position.set(0, 4.45, -6.4);
  const corrWallL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 14), pal.andesite); corrWallL.position.set(-2.6, 2.45, -6.4);
  const corrWallR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 14), pal.travertine); corrWallR.position.set(2.6, 2.45, -6.4);
  const baffle = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.4, 0.45), pal.travertine);
  baffle.position.set(-0.55, 2.55, -11.4);
  const plaque00 = roomNumberPlaque('00', 'El Umbral', 'Tríada de Charles S. Peirce · Leer los signos de la Tierra', { dark: false });
  plaque00.position.set(-0.55, 2.3, -11.14);
  g.add(corrFloor, corrCeil, corrWallL, corrWallR, baffle, plaque00);

  museumSpot(g, { from: [0.4, 4.2, -9.2], to: [-0.55, 2.25, -11.1], color: 0xffe2b8, realLight: false, withBeam: true, beamOpacity: 0.045 });

  const slitBeam = lightShaft({ topR: 0.35, botR: 2.4, height: 8.5, color: 0xffd59c, opacity: 0.085 });
  slitBeam.position.set(0, 2.4, 3.2); slitBeam.rotation.x = Math.PI / 2.2;
  g.add(slitBeam);

  [-4.2, 4.4].forEach((bx, idx) => {
    const bol = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.26), pal.andesiteDark);
    bol.position.set(bx, 0.36, 9.2 - idx * 1.4); bol.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.28), pal.bronze);
    cap.position.set(bx, 0.72, 9.2 - idx * 1.4);
    const glowBand = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.27), new THREE.MeshBasicMaterial({ color: 0xffd59e }));
    glowBand.position.set(bx, 0.62, 9.2 - idx * 1.4);
    g.add(bol, cap, glowBand);
  });

  const mistCount = 45, mArr = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mArr[i * 3] = (Math.random() - 0.5) * 28;
    mArr[i * 3 + 1] = 0.4 + Math.random() * 4.5;
    mArr[i * 3 + 2] = -2 + Math.random() * 18;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mArr, 3));
  const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({
    size: 1.9, map: softDot(), color: 0xbac8d8, transparent: true, opacity: 0.06, depthWrite: false,
  }));
  g.add(mist);

  return { group: g, doorL, doorR, slitBeam, interiorSpill, mist };
}

function mountIntro() {
  introObj = buildIntroPortico();
  scene.background = new THREE.Color(0x0d1420);
  scene.fog = new THREE.FogExp2(0x131a24, 0.017);
  scene.environmentIntensity = 0.26;
  expBase = 1.05;
  renderer.toneMappingExposure = expBase;
  scene.add(introObj.group);
  camera.position.set(2.4, 2.25, 14.2);
  camera.rotation.set(0.06, 0.16, 0, 'YXZ');
  camera.fov = 50;
  camera.updateProjectionMatrix();
}

function disposeGroup(grp) {
  scene.remove(grp);
  const mats = new Set(), geos = new Set();
  grp.traverse(o => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; }
    if (o.geometry && !o.geometry.userData?.keep) geos.add(o.geometry);
    if (o.material) [].concat(o.material).forEach(m => { if (!m.userData?.keep) mats.add(m); });
  });
  geos.forEach(g => g.dispose());
  mats.forEach(m => {
    ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'aoMap'].forEach(k => {
      if (m[k] && !m[k].userData?.keep) m[k].dispose();
    });
    m.dispose();
  });
  renderer.renderLists.dispose();
}

function disposeRoom(r) {
  r.leave?.();
  disposeGroup(r.group);
}

const ctx = {
  scene, camera, ui, bit, guion, go, fx,
  narrate: (r, ids) => {
    const lineasSala = guion[r]?.lineas || [];
    const isIntro = ids[0]?.endsWith('1');
    const firstVisit = !visited.has(r);
    if (isIntro) visited.add(r);
    ui.journey(r, visited, go);
    audio.sequence(
      ids.map(i => lineasSala.find(l => l.id === i)),
      { autoPlay: !isIntro || firstVisit, isIntro }
    );
  },
};

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Vuelo cinematográfico con interpolación por cuaterniones (giros suaves sin saltos 360°)
// Soporta arco orbital (arcSide) y encuadre exacto hacia un objeto puente (lookAt).
function fly({ toPos, toYaw = 0, toPitch = 0, lookAt = null, toFov = 64, ms = 900, arcSide = 0, expFrom = null, expTo = null }) {
  const p0 = camera.position.clone();
  const p1 = new THREE.Vector3(...toPos);
  const q0 = camera.quaternion.clone();
  const tmpCam = new THREE.Object3D();
  tmpCam.position.copy(p1);
  if (lookAt) {
    tmpCam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  } else {
    tmpCam.rotation.set(toPitch, toYaw, 0, 'YXZ');
  }
  const q1 = tmpCam.quaternion.clone();

  // Punto de control intermedio para curva cinematográfica (giro orgánico alrededor del objeto)
  const mid = p0.clone().add(p1).multiplyScalar(0.5);
  if (arcSide !== 0) {
    const dirV = p1.clone().sub(p0);
    const perp = new THREE.Vector3(-dirV.z, 0, dirV.x).normalize();
    mid.addScaledVector(perp, arcSide);
    mid.y += Math.abs(arcSide) * 0.14;
  }

  const f0 = camera.fov;
  const t0 = performance.now();
  return new Promise(res => {
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = ease(k);
      if (arcSide !== 0) {
        const u = 1 - e;
        camera.position.set(
          u * u * p0.x + 2 * u * e * mid.x + e * e * p1.x,
          u * u * p0.y + 2 * u * e * mid.y + e * e * p1.y,
          u * u * p0.z + 2 * u * e * mid.z + e * e * p1.z
        );
      } else {
        camera.position.lerpVectors(p0, p1, e);
      }
      camera.quaternion.slerpQuaternions(q0, q1, e);
      camera.fov = f0 + (toFov - f0) * e;
      camera.updateProjectionMatrix();
      if (expFrom != null && expTo != null) {
        renderer.toneMappingExposure = expFrom + (expTo - expFrom) * e;
      }
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
}

let roomLabels = [];
const scanLabels = () => {
  roomLabels = [];
  room?.group.traverse(o => { if (o.isCSS2DObject) roomLabels.push(o); });
};

async function go(name, dir = 1, { skipDeparture = false } = {}) {
  if (loading || !rooms[name] || name === currentName) return;
  loading = true;
  const prevRoom = room;
  currentName = name;
  if (name === 'bitacora') Object.keys(rooms).forEach(k => visited.add(k));
  history.replaceState(null, '', `#${name}`);
  audio.stop(true);
  ui.closeAsk(); ui.panel(''); ui.lenses(false, () => {}); ui.action(''); ui.nav({}); ui.profile(null); ui.hint('');
  canvas.style.cursor = 'grab';
  camera.rotation.z = 0; shakeAmp = 0; shakeOff.set(0, 0, 0);

  const th = THEMES[name] || THEMES.umbral;
  const tr = TRANSITION_PROFILES[name] || TRANSITION_PROFILES.umbral;
  ui.theme(th);

  let veilTimer = null;
  try {
    if (prevRoom && !skipDeparture) {
      amb.sfxTransition(dir);
      // Usa la transición temática hacia el objeto puente de la sala actual (giro + acercamiento!)
      const bridge = dir > 0 ? prevRoom.bridgeOut : prevRoom.bridgeBack;
      const expStart = renderer.toneMappingExposure;
      const expPeak = tr.exposureFlash ? tr.exposureFlash : expStart;

      veilTimer = setTimeout(() => ui.transitionIn(tr.kind, { code: tr.code, label: tr.label }), 420);

      if (bridge) {
        await fly({
          toPos: bridge.pos,
          lookAt: bridge.lookAt,
          toFov: bridge.fov ?? 42,
          arcSide: bridge.arc ?? 1.8,
          ms: 980,
          expFrom: expStart,
          expTo: expPeak,
        });
      } else {
        const outPos = [camera.position.x + (dir > 0 ? 1.8 : -1.8), camera.position.y + 0.6, camera.position.z + (dir > 0 ? -3.2 : 3.2)];
        await fly({ toPos: outPos, toYaw: camera.rotation.y + (dir > 0 ? 0.55 : -0.55), toPitch: -0.1, toFov: 50, arcSide: 1.4, ms: 860, expFrom: expStart, expTo: expPeak });
      }
      await new Promise(r => setTimeout(r, 220));
      disposeRoom(prevRoom);
      room = null; roomLabels = [];
    }

    room = (await rooms[name]()).default(ctx);
    if (room.mood.theme) ui.theme({ ...th, ...room.mood.theme });
    motes.material.color.set(room.mood.motes ?? th.motes);
    scene.background = new THREE.Color(room.mood.bg);
    scene.fog = new THREE.FogExp2(room.mood.bg, room.mood.fog);
    scene.environmentIntensity = room.mood.envIntensity ?? 0.24;
    expBase = room.mood.exposure ?? 1.04;
    renderer.toneMappingExposure = tr.exposureFlash ? tr.exposureFlash * 0.92 : expBase;
    scene.add(room.group);
    scanLabels();
    amb.setRoomAmbience(name);
    ui.showHud(true);
    ui.journey(name, visited, go);
    refreshHudBoxes();

    const [sx, sy, sz] = room.spawn, ty = room.yaw || 0, tp = room.pitch || 0;
    const [ox, oy, oz] = tr.arriveOffset;
    const sign = dir > 0 ? 1 : -0.6;
    camera.position.set(sx + ox * sign, sy + oy * sign, sz + oz * sign);
    camera.rotation.set(tp + (tr.arrivePitchOff || 0) * sign, ty + (tr.arriveYawOff || 0) * sign, 0, 'YXZ');
    camera.fov = dir > 0 ? tr.arriveFov : 56;
    camera.updateProjectionMatrix();

    clearTimeout(veilTimer);
    ui.transitionOut();
    ui.title(guion[name]?.titulo || 'Bitácora · Gabinete de Archivo', { concept: room.concept || CONCEPTS[name] });

    // Llegada con giro elegante hacia el encuadre principal de la sala
    await fly({
      toPos: [sx, sy, sz],
      toYaw: ty,
      toPitch: tp,
      toFov: tr.targetFov || 64,
      arcSide: (tr.arriveYawOff || 0) * -1.4,
      ms: tr.ms || 1300,
      expFrom: renderer.toneMappingExposure,
      expTo: expBase,
    });
    controls.look(ty, tp);
    loading = false;
    room.enter?.();
    scanLabels();
    setTimeout(refreshHudBoxes, 120);
  } catch (err) {
    console.error('Error al cargar sala:', err);
    clearTimeout(veilTimer);
    ui.transitionOut();
    loading = false;
    currentName = '';
  }
}

addEventListener('hashchange', () => {
  if (!started) return;
  const h = location.hash.slice(1);
  if (rooms[h] && h !== currentName) go(h, 1);
});

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const controls = Controls(camera, canvas, (x, y) => {
  if (!room?.taps || loading || introMode) return;
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(room.taps, false)[0];
  if (h) {
    amb.sfxTap();
    ui.hint('');
    room.onTap(h.object.userData.id, h);
  }
});

let lastHoverCheck = 0;
canvas.addEventListener('pointermove', e => {
  if (!room?.taps || loading || introMode || e.buttons) return;
  const now = performance.now();
  if (now - lastHoverCheck < 90) return;
  lastHoverCheck = now;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(room.taps, false)[0];
  canvas.style.cursor = h ? 'pointer' : 'grab';
  const tip = h && (room.hoverText?.(h.object.userData.id) || 'Explorar pieza');
  ui.hint(tip || '', e.clientX, e.clientY);
}, { passive: true });

// Anticolisión en espacio de pantalla: evita que las etiquetas 3D se monten sobre botones HUD
// (como "Lente cultural") o se apilen una encima de otra.
const tmpV = new THREE.Vector3();
function updateLabels() {
  const W = innerWidth, H = innerHeight;
  const candidates = [];

  for (const o of roomLabels) {
    if (!o.visible) continue;
    o.getWorldPosition(tmpV);
    const d = tmpV.distanceTo(camera.position);
    const near = o.userData.near ?? 8.5;
    let a = near === Infinity ? 1 : Math.max(0, Math.min(1, (near + 1.4 - d) / 3.0));
    tmpV.project(camera);
    if (tmpV.z > 1 || a <= 0.02) {
      o.element.style.opacity = '0';
      continue;
    }
    const sx = (tmpV.x * 0.5 + 0.5) * W;
    const sy = (-tmpV.y * 0.5 + 0.5) * H;
    const edge = Math.max(Math.abs(tmpV.x), Math.abs(tmpV.y) * 0.92);
    if (edge > 0.78) a *= Math.max(0, (0.94 - edge) / 0.16);

    const bw = Math.max(96, o.element.offsetWidth || 150) * 0.5 + 8;
    const bh = Math.max(24, o.element.offsetHeight || 28) * 0.5 + 6;
    const box = { l: sx - bw, r: sx + bw, t: sy - bh, b: sy + bh };

    // Desvanece si invade cualquier botón/barra HUD (incluyendo Lente científico/cultural, acciones o subtítulos)
    let hitsHud = false;
    for (const hb of hudBoxes) {
      if (box.l < hb.r && box.r > hb.l && box.t < hb.b && box.b > hb.t) {
        hitsHud = true;
        break;
      }
    }
    if (hitsHud || sy < 62 || sy > H - 68) {
      o.element.style.opacity = '0';
      continue;
    }
    candidates.push({ o, d, a, box });
  }

  // Prioriza las piezas más cercanas y oculta etiquetas que se solaparían entre sí
  candidates.sort((x, y) => x.d - y.d);
  const placed = [];
  for (const c of candidates) {
    let overlap = false;
    for (const pb of placed) {
      if (c.box.l < pb.r && c.box.r > pb.l && c.box.t < pb.b && c.box.b > pb.t) {
        overlap = true;
        break;
      }
    }
    if (overlap) {
      c.o.element.style.opacity = '0';
    } else {
      placed.push(c.box);
      c.o.element.style.opacity = c.a.toFixed(2);
    }
  }
}

mountIntro();

const clock = new THREE.Clock();
let acc = 0, n = 0, frame = 0;

renderer.setAnimationLoop(() => {
  if (document.hidden) return;
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;

  if (introMode && introObj) {
    introObj.mist.position.x = Math.sin(t * 0.08) * 2.2;
    introObj.interiorSpill.intensity = 56 + Math.sin(t * 1.4) * 3;
    if (!introAnimating) {
      camera.position.set(
        2.35 + Math.sin(t * 0.22) * 0.65,
        2.2 + Math.cos(t * 0.18) * 0.09,
        14.1 + Math.cos(t * 0.2) * 0.35
      );
      camera.lookAt(0.2, 3.1, -1.5);
    } else {
      introT += dt;
      const dur = 3.45;
      const k = Math.min(1, introT / dur);
      const e = ease(k);
      const doorSlide = ease(Math.min(1, introT / 2.15)) * 1.92;
      introObj.doorL.position.x = -1.14 - doorSlide;
      introObj.doorR.position.x = 1.14 + doorSlide;
      introObj.slitBeam.userData.setOpacity?.(0.085 + doorSlide * 0.035);
      camera.position.set(
        2.35 * (1 - e),
        2.2 + (2.02 - 2.2) * e + Math.sin(k * Math.PI * 5) * 0.016 * (1 - k * 0.5),
        14.1 - e * 21.6
      );
      camera.lookAt(-0.35 * e, 2.35 + (1 - e) * 0.6, -12.5);
      camera.fov = 50 + e * 14;
      camera.updateProjectionMatrix();
      motes.position.set(camera.position.x, camera.position.y - 0.8, camera.position.z - 2);
    }
  } else if (room) {
    camera.position.sub(shakeOff); shakeOff.set(0, 0, 0);
    if (!loading) controls.update(dt, room);
    room.update?.(t, dt);
    if (shakeAmp > 0 && !loading) {
      shakeT += dt;
      const k = Math.max(0, 1 - shakeT / shakeDur), a = shakeAmp * k * k;
      shakeOff.set(
        Math.sin(t * 47) * a + Math.sin(t * 91) * a * 0.4,
        Math.cos(t * 59) * a * 0.6,
        Math.sin(t * 37) * a * 0.7
      );
      camera.position.add(shakeOff);
      camera.rotation.z += Math.sin(t * 29) * a * 0.1;
      if (k <= 0) shakeAmp = 0;
    }
    amb.updateSpatialListener(camera);
    motes.position.set(camera.position.x, camera.position.y - 0.9 + Math.sin(t * 0.35) * 0.14, camera.position.z);
    motes.rotation.y = t * 0.012;
    if (++frame % 3 === 0) updateLabels();
    if (frame % 36 === 0) refreshHudBoxes();
    if (frame % 90 === 0) scanLabels();
  }

  if (expPulse > 0) {
    expPulseT += dt;
    const k = Math.max(0, 1 - expPulseT / expPulseDur);
    renderer.toneMappingExposure = expBase + expPulse * k;
    if (k <= 0) { expPulse = 0; renderer.toneMappingExposure = expBase; }
  }

  renderer.render(scene, camera);
  labels.render(scene, camera);

  // Escalado dinámico suave de resolución si baja de 44 FPS (protege laptops con GPU integrada)
  acc += dt;
  if (++n === 60) {
    const avgDt = acc / n;
    if (avgDt > 1 / 44 && pr > 0.85) {
      pr = Math.max(0.85, +(pr - 0.15).toFixed(2));
      resize();
    }
    acc = n = 0;
  }
});

// ================= EVENTOS HUD E INICIO CINEMATOGRÁFICO =================
$('#hud-toggle').onclick = () => {
  amb.sfxTap();
  const opts = $('#hud-opts');
  opts.hidden = !opts.hidden;
};
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#hud-left')) $('#hud-opts').hidden = true;
});
$('#reset').onclick = () => {
  if (!room || loading) return;
  amb.sfxTap();
  camera.rotation.z = 0;
  camera.position.set(...room.spawn);
  controls.look(room.yaw || 0, room.pitch || 0);
};
$('#amb-btn').onclick = () => {
  const on = amb.toggleAmbience();
  $('#amb-btn').textContent = on ? 'Paisaje sonoro: Activo' : 'Paisaje sonoro: Silencio';
};
$('#cc-btn').onclick = () => {
  const on = ui.toggleCC();
  $('#cc-btn').textContent = on ? 'Subtítulos: Activos' : 'Subtítulos: Ocultos';
};
$('#fs-btn').onclick = () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
};
document.addEventListener('fullscreenchange', () => {
  $('#fs-btn').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
});

$('#go').onclick = async () => {
  if (started) return;
  started = true;
  const startEl = $('#start');
  startEl.classList.add('leaving');
  amb.sfxPortalOpen();
  introAnimating = true;
  introT = 0;

  const h = location.hash.slice(1);
  const targetRoom = rooms[h] ? h : 'umbral';

  const glideMs = targetRoom === 'umbral' ? 3000 : 1100;
  setTimeout(() => startEl.remove(), 1100);
  await new Promise(r => setTimeout(r, glideMs));

  const prof = TRANSITION_PROFILES[targetRoom] || TRANSITION_PROFILES.umbral;
  ui.transitionIn(prof.kind, { code: prof.code, label: prof.label });
  await new Promise(r => setTimeout(r, 560));

  if (introObj) {
    disposeGroup(introObj.group);
    introObj = null;
  }
  introMode = false;
  introAnimating = false;
  await go(targetRoom, 1, { skipDeparture: true });
};
