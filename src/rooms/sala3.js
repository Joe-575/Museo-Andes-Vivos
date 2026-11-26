import * as THREE from 'three';
import { classify, record, label } from '../core/signs.js';
import { addSpatialSource, sfxTelemetry, sfxAnswer } from '../core/ambience.js';
import { contactShadow, createSharpCanvas, fitText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, addCoveStrip,
  galleryBench, museumPlinth, roomNumberPlaque, editorialLectern,
  museumPhotoFrame, addBaseboardAO,
} from '../core/museum.js';

const FOTOS_IG = [
  {
    id: 'foto_ig_epn', wiki: 'Escuela_Politécnica_Nacional', code: 'AV·03.A1 · QUITO · DESDE 1983',
    titulo: 'Instituto Geofísico · EPN',
    sub: 'Centro nacional de monitoreo sísmico y volcánico',
    ficha: 'Fundado en 1983 en la Escuela Politécnica Nacional, el IG-EPN opera más de 150 estaciones sísmicas, geodésicas y de gases en los Andes, la Costa y Galápagos.',
  },
  {
    id: 'foto_ig_cotopaxi', wiki: 'Cotopaxi', code: 'AV·03.A2 · ESTACIONES BREF Y VC1',
    titulo: 'Red de Monitoreo del Cotopaxi',
    sub: 'Sismómetros de banda ancha, inclinómetros y detectores de lahares',
    ficha: 'En el Cotopaxi, estaciones como BREF y VC1 transmiten en tiempo real hacia Quito para distinguir fracturas de roca (VT) del ascenso de fluidos magmáticos (LP).',
  },
  {
    id: 'foto_ig_tungurahua', wiki: 'Volcán_Tungurahua', code: 'AV·03.A3 · CIENCIA CIUDADANA',
    titulo: 'Vigías Comunitarios del Volcán',
    sub: 'Alianza entre el IG-EPN y habitantes de la montaña',
    ficha: 'Durante el ciclo eruptivo del Tungurahua (1999–2016) surgió la red de Vigías: campesinos y vecinos equipados con radios VHF que reportan bramidos, ceniza y lahares cada noche.',
  },
  {
    id: 'foto_ig_sangay', wiki: 'Volcán_Sangay', code: 'AV·03.A4 · CORDILLERA ORIENTAL',
    titulo: 'Vigilancia Remota · Sangay y Reventador',
    sub: 'Infrasonido y telemetría satelital en volcanes amazónicos',
    ficha: 'En volcanes de acceso complejo como el Sangay (5 230 m), el IG-EPN integra arreglos de infrasonido, cenizómetros y monitoreo satelital de dióxido de azufre.',
  },
];

const USGS_RESPALDO = [
  { mag: '4.6 Mw', lugar: '18 km NO de Puyo · Prof. 161 km', fecha: 'Catálogo IG-EPN / USGS', tipo: 'Subducción profunda' },
  { mag: '4.2 Mw', lugar: '12 km SE de Macas (Sangay) · Prof. 10 km', fecha: 'Catálogo IG-EPN / USGS', tipo: 'Cortical / Volcánico' },
  { mag: '4.9 Mw', lugar: '24 km O de Esmeraldas · Prof. 28 km', fecha: 'Catálogo IG-EPN / USGS', tipo: 'Interfaz Nazca–Sudamérica' },
  { mag: '3.8 Mw', lugar: '9 km N de Baños (Tungurahua) · Prof. 6 km', fecha: 'Catálogo IG-EPN / USGS', tipo: 'Tectónico andino' },
  { mag: '5.1 Mw', lugar: '31 km SO de Manta (Manabí) · Prof. 22 km', fecha: 'Catálogo IG-EPN / USGS', tipo: 'Subducción costera' },
];

function crearPantallaUSGS(isAlive) {
  const { tex, redraw } = createSharpCanvas(640, 420, 1.5);
  const dibujar = (lista, enVivo) => {
    if (!isAlive()) return;
    redraw(g => {
      g.fillStyle = '#0e1317'; g.fillRect(0, 0, 640, 420);
      g.strokeStyle = 'rgba(126,184,172,0.34)'; g.lineWidth = 2; g.strokeRect(12, 12, 616, 396);
      g.fillStyle = '#151e24'; g.fillRect(14, 14, 612, 48);
      g.fillStyle = '#d4e6e2'; g.font = '600 15px "IBM Plex Mono", monospace'; g.textAlign = 'left';
      fitText(g, 'REGISTRO SÍSMICO ECUADOR · USGS / IG-EPN', 28, 44, 384);
      g.fillStyle = enVivo ? '#7bc8a4' : '#d4b274'; g.font = '600 12px "IBM Plex Mono", monospace'; g.textAlign = 'right';
      fitText(g, enVivo ? '● TELEMETRÍA ACTIVA' : '● CATÁLOGO ARCHIVO', 610, 43, 195);

      lista.slice(0, 5).forEach((ev, i) => {
        const y = 78 + i * 62;
        g.fillStyle = i % 2 === 0 ? '#131b21' : '#10171c';
        g.fillRect(24, y, 592, 54);
        g.fillStyle = parseFloat(ev.mag) >= 4.8 ? '#b84c34' : '#3a7a6e';
        g.fillRect(24, y, 92, 54);
        g.fillStyle = '#f2ede4'; g.font = '600 16px "IBM Plex Mono", monospace'; g.textAlign = 'center';
        fitText(g, ev.mag, 70, y + 33, 82);
        g.fillStyle = '#e8eceb'; g.font = '500 14.5px Inter, sans-serif'; g.textAlign = 'left';
        fitText(g, ev.lugar, 130, y + 23, 472);
        g.fillStyle = '#8aa3a8'; g.font = '400 12.5px "IBM Plex Mono", monospace';
        fitText(g, `${ev.fecha} · ${ev.tipo}`, 130, y + 43, 472);
      });
      g.fillStyle = '#7b9298'; g.font = '500 11.5px "IBM Plex Mono", monospace'; g.textAlign = 'center';
      fitText(g, 'CUADRANTE ECUADOR · LAT -5.2° A +1.6° · LON -81.5° A -75.0°', 320, 398, 580);
    });
  };
  dibujar(USGS_RESPALDO, false);
  fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&minlatitude=-5.2&maxlatitude=1.6&minlongitude=-81.5&maxlongitude=-75.0&limit=5')
    .then(r => r.json())
    .then(d => {
      if (!d?.features?.length) return;
      const vivos = d.features.map(f => {
        const p = f.properties, dep = f.geometry?.coordinates?.[2] ?? 15;
        const dt = new Date(p.time).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' });
        return {
          mag: `${Number(p.mag).toFixed(1)} Mw`,
          lugar: `${p.place || 'Región del Ecuador'} · Prof. ${Math.round(dep)} km`,
          fecha: dt,
          tipo: dep > 70 ? 'Subducción intraslab' : 'Cortical / Interfaz',
        };
      });
      dibujar(vivos, true);
    })
    .catch(() => {});
  return tex;
}

function crearTexturaMetalenguaje() {
  const { tex, redraw } = createSharpCanvas(540, 380, 1.6);
  redraw(g => {
    g.fillStyle = '#14191d'; g.fillRect(0, 0, 540, 380);
    g.fillStyle = '#5c9e90'; g.fillRect(28, 26, 42, 2.5);
    g.textAlign = 'left';
    g.fillStyle = '#7bb8aa'; g.font = '600 12.5px "IBM Plex Mono", monospace';
    fitText(g, 'AV·03.02 · METALENGUAJE SÍSMICO IG-EPN', 82, 32, 430);
    g.fillStyle = '#f0ebe2'; g.font = '600 26px "Cormorant Garamond", Georgia, serif';
    fitText(g, 'Código de traducción de ondas', 28, 66, 484);

    const filas = [
      ['VT · Volcano-Tectónico', 'Alta frecuencia · Fractura de roca sólida', '#7bc8a4'],
      ['LP · Largo Periodo', 'Frecuencia media · Paso de gases y fluidos', '#d9b26e'],
      ['TRE · Tremor Armónico', 'Onda sostenida · Ascenso continuo de magma', '#c96846'],
      ['Mw · Magnitud Momento', 'Escala logarítmica · Energía total liberada', '#7bb0c8'],
    ];
    filas.forEach(([sigla, desc, col], i) => {
      const y = 86 + i * 62;
      g.fillStyle = '#1b2228'; g.fillRect(28, y, 484, 52);
      g.fillStyle = col; g.fillRect(28, y, 4, 52);
      g.font = '600 14px "IBM Plex Mono", monospace';
      fitText(g, sigla, 44, y + 22, 454);
      g.fillStyle = '#b4c0c4'; g.font = '400 13px Inter, sans-serif';
      fitText(g, desc, 44, y + 42, 454);
    });
    g.fillStyle = '#92b2aa'; g.font = '500 11.5px "IBM Plex Mono", monospace';
    fitText(g, 'SELECCIONA LA CONSOLA PARA DECODIFICAR EL METALENGUAJE', 28, 356, 484);
  });
  return tex;
}

export default function sala3(ctx) {
  const g = new THREE.Group(), taps = [], statusNodes = {};
  const ids = ['triadico', 'metalenguaje', 'semaforo'];
  let found = ids.filter(id => ctx.bit.has(id)).length, end = found === 3, alive = true;
  let alertTimer = 0, redrawAcc = 0, mapAcc = 0;
  let captureMode = false, capturePhase = 0, captureWindow = 0, captureAttempts = 0;
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  // ================= 1. SALA DE MONITOREO CONTEMPORÁNEA IG-EPN (OPTIMIZADA PARA 60 FPS) =================
  g.add(new THREE.HemisphereLight(0xa2b6c2, 0x22262a, 0.62));
  const keyLight = configureKeyLight(new THREE.DirectionalLight(0xe4ecf2, 1.25), { size: 13, near: 2, far: 28 });
  keyLight.position.set(4, 10, 6);
  g.add(keyLight);

  const screenBounce = new THREE.PointLight(0x6eb8ac, 20, 18, 1.5);
  screenBounce.position.set(0, 3.5, -5.6); g.add(screenBounce);
  const sirenLight = new THREE.PointLight(0xc92c24, 0, 24, 1.4);
  sirenLight.position.set(0, 6.0, -1.5); g.add(sirenLight);

  const matFloor = pal.floorDark;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), matFloor);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);

  // Esclusa acústica baja de entrada (z = 4.6..8.8, h = 3.2 m) abriéndose a doble altura técnica (h = 6.8 m)
  const entryCeil = new THREE.Mesh(new THREE.BoxGeometry(19, 0.4, 4.6), pal.walnut);
  entryCeil.position.set(0, 3.3, 6.8);
  const mainCeil = new THREE.Mesh(new THREE.PlaneGeometry(19, 14.8), pal.plasterDark);
  mainCeil.rotation.x = Math.PI / 2; mainCeil.position.set(0, 6.8, -1.8);
  g.add(entryCeil, mainCeil);

  // Listones acústicos verticales en muro oeste con InstancedMesh (1 solo draw call)
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.8, 19), pal.plasterDark);
  wallW.position.set(-9.1, 3.4, 0); wallW.receiveShadow = true;
  g.add(wallW);
  const slatCount = 29;
  const slatInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 6.4, 0.14), pal.walnut, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    dummy.position.set(-8.82, 3.2, -7.8 + i * 0.55);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  g.add(slatInst);
  // Muro este escalonado en hormigón visto + nicho empotrado para servidor de telemetría
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.8, 19), pal.concreteDark);
  wallE.position.set(9.1, 3.4, 0); wallE.receiveShadow = true;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(19, 6.8, 0.5), pal.concreteDark);
  backW.position.set(0, 3.4, -9.0);
  const rearW = new THREE.Mesh(new THREE.BoxGeometry(19, 6.8, 0.5), pal.andesiteDark);
  rearW.position.set(0, 3.4, 9.2);
  g.add(wallE, backW, rearW);
  addBaseboardAO(g, -8.7, 0, 18, Math.PI / 2, 0.55);
  addBaseboardAO(g, 8.75, 0, 18, -Math.PI / 2, 0.52);

  // Muro cortavista de acero pavonado y madera en la entrada que encuadra la vista hacia el muro de pantallas
  const baffle3 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 0.34), pal.steel);
  baffle3.position.set(-3.2, 1.6, 4.4); baffle3.castShadow = baffle3.receiveShadow = true;
  const plaque03 = roomNumberPlaque('03', 'Guardianes de la Montaña', 'Instituto Geofísico EPN · Signo triádico y metalenguaje', { dark: true });
  plaque03.position.set(-3.2, 1.9, 4.6);
  g.add(baffle3, plaque03);
  museumSpot(g, { from: [-3.2, 3.05, 6.4], to: [-3.2, 1.9, 4.6], color: 0xe6f0ec, intensity: 24, distance: 6, angle: 0.52 });

  // Luminarias arquitectónicas lineales suspendidas (luz neutra de observatorio)
  [-3.2, 2.8].forEach(x => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 7.6), pal.steel);
    bar.position.set(x, 5.45, -1.6);
    const diff = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 7.4), new THREE.MeshBasicMaterial({ color: 0xe8eff2 }));
    diff.rotation.x = Math.PI / 2; diff.position.set(x, 5.4, -1.6);
    g.add(bar, diff);
  });
  addCoveStrip(g, { pos: [0, 6.62, -8.55], size: [15.5, 0.06, 0.06], color: 0xcfe2e0, lightIntensity: 10, lightDist: 10 });

  // Rack técnico empotrado de forma asimétrica únicamente en esquina noreste (cero cajas espejo en 4 esquinas)
  const serverLeds = [];
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 2.4), pal.steel);
  rack.position.set(8.2, 1.9, -6.4); rack.castShadow = true; g.add(rack);
  for (let j = 0; j < 7; j++) {
    const lm = new THREE.MeshBasicMaterial({ color: j % 2 ? 0x67b887 : 0x5c9e90 });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.28), lm);
    l.position.set(7.63, 0.75 + j * 0.42, -6.4 + (j % 2 ? -0.45 : 0.45));
    g.add(l); serverLeds.push(l);
  }

  // Baliza de seguridad física sobria en el techo
  const beaconDomeMat = new THREE.MeshStandardMaterial({ color: 0x3b6e66, emissive: 0x2d5850, emissiveIntensity: 0.6, roughness: 0.3 });
  const ceilingBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.22, 16), beaconDomeMat);
  ceilingBeacon.position.set(0, 6.66, -2.0); g.add(ceilingBeacon);

  // Banca de observación trasera
  const bench3 = galleryBench(pal, { length: 3.0, depth: 0.6 });
  bench3.position.set(2.8, 0, 4.4);
  g.add(bench3);

  // ================= 2. MURO DE INSTRUMENTACIÓN DE 3 PANTALLAS CALIBRADAS =================
  const { tex: seisTex, redraw: redrawSeis } = createSharpCanvas(640, 420, 1.4, { mipmaps: false });
  function dibujarSismograma(t) {
    redrawSeis(s => {
      const isAlert = alertTimer > 0;
      const isCapActive = captureMode && captureWindow > 0;
      s.fillStyle = isAlert ? '#1c0f10' : '#0d1317'; s.fillRect(0, 0, 640, 420);
      s.strokeStyle = isAlert ? '#c94438' : isCapActive ? '#d9a44a' : 'rgba(110,176,164,0.4)';
      s.lineWidth = isCapActive ? 4 : 2; s.strokeRect(12, 12, 616, 396);

      s.strokeStyle = isAlert ? '#301a1c' : '#18242b'; s.lineWidth = 1;
      for (let x = 40; x < 620; x += 40) { s.beginPath(); s.moveTo(x, 64); s.lineTo(x, 378); s.stroke(); }
      for (let y = 84; y < 378; y += 34) { s.beginPath(); s.moveTo(20, y); s.lineTo(620, y); s.stroke(); }

      s.fillStyle = isAlert ? '#2b1214' : '#141e24'; s.fillRect(14, 14, 612, 46);
      s.fillStyle = isAlert ? '#e88a7d' : '#cfe3df'; s.font = '600 15px "IBM Plex Mono", monospace'; s.textAlign = 'left';
      fitText(s, 'ESTACIÓN COTOPAXI (BREF) · TIEMPO REAL', 26, 42, 370);
      s.fillStyle = isAlert ? '#e05848' : isCapActive ? '#e8bc62' : '#7bc8a4'; s.font = '600 13px "IBM Plex Mono", monospace'; s.textAlign = 'right';
      fitText(s, isAlert ? 'ENJAMBRE VT / LP' : isCapActive ? 'PULSO VT · CAPTURAR' : captureMode ? 'ESPERANDO PULSO VT...' : '● TRAZA ESTABLE', 610, 42, 215);

      const canales = [
        ['BHZ · Vertical (Ondas P)', 124, '#7bc8a4', 1.0],
        ['BHN · Norte-Sur (Ondas S)', 222, '#6eb8c4', 1.25],
        ['BHE · Este-Oeste (Tremor)', 320, '#d49a62', 1.15],
      ];
      canales.forEach(([nombre, y0, color, gain], cIdx) => {
        s.fillStyle = '#8aa4aa'; s.font = '500 12px "IBM Plex Mono", monospace'; s.textAlign = 'left';
        fitText(s, nombre, 26, y0 - 34, 576);
        s.strokeStyle = isAlert ? '#d95342' : isCapActive ? '#e8bc62' : color;
        s.lineWidth = isCapActive ? 2.8 : 2.0; s.beginPath();
        for (let x = 24; x <= 612; x += 4) {
          const u = x * 0.048 + t * 5.6 + cIdx * 1.7;
          let amp = (Math.sin(u) * 0.5 + Math.sin(u * 2.7) * 0.35 + Math.cos(u * 5.1) * 0.2) * 7;
          if (isAlert) {
            const pkt = Math.exp(-((x - (612 - ((5.5 - alertTimer) * 145) % 580)) ** 2) / 5200);
            amp += Math.sin(u * 5.2) * 42 * gain * pkt;
          } else if (isCapActive) {
            const cx = 612 - (2.6 - captureWindow) * 210;
            const pkt = Math.exp(-((x - cx) ** 2) / 3600);
            amp += Math.sin(u * 6.0) * 46 * gain * pkt;
          }
          const y = y0 + amp;
          x === 24 ? s.moveTo(x, y) : s.lineTo(x, y);
        }
        s.stroke();
      });

      if (isCapActive) {
        s.fillStyle = 'rgba(217, 164, 74, 0.2)'; s.fillRect(14, 360, 612, 44);
        s.fillStyle = '#f2d088'; s.font = '600 15px "IBM Plex Mono", monospace'; s.textAlign = 'center';
        fitText(s, 'PULSO VOLCANO-TECTÓNICO ACTIVO · TOCA ESTA PANTALLA', 320, 388, 588);
      } else {
        s.fillStyle = '#7c969c'; s.font = '500 11.5px "IBM Plex Mono", monospace'; s.textAlign = 'center';
        fitText(s, 'REPRESENTAMEN (TRAZO) → OBJETO (FRACTURA) → INTERPRETANTE (DIAGNÓSTICO)', 320, 398, 588);
      }
    });
  }
  dibujarSismograma(0);

  const { tex: mapTex, redraw: redrawMap } = createSharpCanvas(560, 420, 1.4, { mipmaps: false });
  const MAP_VOLCS = [
    ['Pichincha', 240, 142], ['Reventador', 332, 134], ['Cotopaxi', 262, 186],
    ['Tungurahua', 268, 240], ['Chimborazo', 216, 248], ['Sangay', 284, 294],
  ];
  function dibujarMapaRed(t) {
    redrawMap(m => {
      const isAlert = alertTimer > 0;
      m.fillStyle = '#0d1317'; m.fillRect(0, 0, 560, 420);
      m.strokeStyle = isAlert ? '#c94438' : 'rgba(110,176,164,0.4)'; m.lineWidth = 2; m.strokeRect(12, 12, 536, 396);
      m.fillStyle = isAlert ? '#2b1214' : '#141e24'; m.fillRect(14, 14, 532, 46);
      m.fillStyle = isAlert ? '#e88a7d' : '#cfe3df'; m.font = '600 15px "IBM Plex Mono", monospace'; m.textAlign = 'center';
      fitText(m, 'RED SÍSMICA NACIONAL · IG-EPN (150+ ESTACIONES)', 280, 42, 500);

      m.fillStyle = '#14222c'; m.strokeStyle = 'rgba(110,176,164,0.45)'; m.lineWidth = 1.6;
      m.beginPath();
      m.moveTo(210, 82); m.lineTo(315, 96); m.lineTo(418, 165); m.lineTo(380, 260);
      m.lineTo(295, 345); m.lineTo(222, 365); m.lineTo(155, 310); m.lineTo(148, 225);
      m.lineTo(165, 135); m.closePath(); m.fill(); m.stroke();

      const ang = (t * 1.1) % (Math.PI * 2);
      m.strokeStyle = isAlert ? 'rgba(201,68,56,0.38)' : 'rgba(110,176,164,0.28)';
      m.lineWidth = 1.6; m.beginPath(); m.moveTo(246, 152); m.lineTo(246 + Math.cos(ang) * 185, 152 + Math.sin(ang) * 185); m.stroke();

      MAP_VOLCS.forEach(([name, x, y], idx) => {
        m.strokeStyle = isAlert ? 'rgba(201,68,56,0.45)' : 'rgba(110,176,164,0.32)'; m.lineWidth = 1.2;
        m.beginPath(); m.moveTo(246, 152); m.lineTo(x, y); m.stroke();
        const pulse = 4.5 + Math.sin(t * 4.5 + idx) * 2.0;
        m.fillStyle = isAlert ? '#d94838' : idx === 2 ? '#d9b26e' : '#7bc8a4';
        m.beginPath(); m.arc(x, y, pulse, 0, Math.PI * 2); m.fill();
        m.fillStyle = '#dce8e6'; m.font = '500 12.5px Inter, sans-serif'; m.textAlign = idx % 2 ? 'left' : 'right';
        m.fillText(name, idx % 2 ? x + 10 : x - 10, y + 4);
      });
      m.fillStyle = '#7c969c'; m.font = '500 11.5px "IBM Plex Mono", monospace'; m.textAlign = 'center';
      fitText(m, isAlert ? 'TELEMETRÍA EN ALERTA · COTOPAXI / TUNGURAHUA' : 'ESTACIONES TRANSMITIENDO A QUITO (EPN)', 280, 396, 510);
    });
  }
  dibujarMapaRed(0);

  // Bastidor continuo de acero pavonado que empotra las 3 pantallas
  const consoleWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.0, 0.35), pal.steel);
  consoleWall.position.set(0, 3.65, -8.5); g.add(consoleWall);
  const crearPantallaMural = (x, z, ry, w, h, tex, id) => {
    const m = new THREE.Group(); m.position.set(x, 3.65, z); m.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), pal.steel);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    screen.position.z = 0.068;
    m.add(frame, screen); tag(m, id); g.add(m);
  };
  crearPantallaMural(-4.9, -7.6, 0.2, 4.6, 3.05, seisTex, 'pantalla_sismograma');
  crearPantallaMural(0, -8.2, 0, 4.2, 3.15, mapTex, 'mapa_red');
  crearPantallaMural(4.9, -7.6, -0.2, 4.6, 3.05, crearPantallaUSGS(() => alive), 'pantalla_usgs');

  // 4 Fotografías documentales del IG-EPN con montaje asimétrico (2 oeste, 2 este)
  const photoPos = [
    [-8.6, 2.35, 1.8, Math.PI / 2],
    [-8.6, 2.35, -3.4, Math.PI / 2],
    [8.7, 2.35, -1.6, -Math.PI / 2],
    [8.7, 2.35, 3.4, -Math.PI / 2],
  ];
  FOTOS_IG.forEach((item, idx) => {
    const [x, y, z, ry] = photoPos[idx];
    const fr = museumPhotoFrame(pal, item, () => alive, { width: 2.45, height: 1.86, darkMat: true });
    fr.position.set(x, y, z); fr.rotation.y = ry;
    tag(fr, item.id); g.add(fr);
    museumSpot(g, {
      from: [x + (ry > 0 ? 2.1 : -2.1), 5.2, z],
      to: [x, y, z],
      color: 0xeaf0ee, intensity: 28, distance: 8.5, angle: 0.5,
    });
  });

  // ================= 3. LAS 3 ESTACIONES INTERACTIVAS (MUSEOGRAFÍA CIENTÍFICA REAL) =================
  const matHit = new THREE.MeshBasicMaterial({ visible: false });

  // --- SIGNO 1: HELICORDER ANALÓGICO Y TRIÁNGULO DE PEIRCE (Oeste-norte) ---
  const sTriadico = new THREE.Group(); sTriadico.position.set(-4.3, 0, -2.4); sTriadico.rotation.y = 0.26;
  const triPlinth = museumPlinth(pal, { w: 2.15, h: 0.92, d: 1.15, material: pal.walnut, read: ctx.bit.has('triadico') });
  statusNodes.triadico = triPlinth.statusMat;

  const pCan = document.createElement('canvas'); pCan.width = 256; pCan.height = 128;
  const pg = pCan.getContext('2d');
  pg.fillStyle = '#ece6da'; pg.fillRect(0, 0, 256, 128);
  pg.strokeStyle = '#c8c0b4'; pg.lineWidth = 0.7;
  for (let x = 0; x < 256; x += 16) { pg.beginPath(); pg.moveTo(x, 0); pg.lineTo(x, 128); pg.stroke(); }
  pg.strokeStyle = '#1b262c'; pg.lineWidth = 1.4;
  for (let row = 18; row < 120; row += 22) {
    pg.beginPath();
    for (let x = 0; x <= 256; x += 4) {
      const spk = (x > 95 && x < 145 && row === 62) ? Math.sin(x * 1.4) * 16 : Math.sin(x * 0.7 + row) * 2.2;
      x === 0 ? pg.moveTo(x, row + spk) : pg.lineTo(x, row + spk);
    }
    pg.stroke();
  }
  const paperTex = new THREE.CanvasTexture(pCan); paperTex.colorSpace = THREE.SRGBColorSpace;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.88, 26), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.75 }));
  drum.rotation.z = Math.PI / 2; drum.position.set(0, 1.32, 0.12); drum.castShadow = true;
  const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.004, 0.58, 8), pal.bronze);
  stylus.position.set(0, 1.56, 0.42); stylus.rotation.x = -0.82;
  // Escultura sobria en bronce del triángulo de Peirce (sin anillos neón girando en el aire)
  const triadStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.38, 8), pal.steel);
  triadStand.position.set(0.68, 1.12, -0.26);
  const triadGroup = new THREE.Group(); triadGroup.position.set(0.68, 1.58, -0.26);
  triadGroup.add(new THREE.Mesh(new THREE.RingGeometry(0.28, 0.32, 3), pal.bronze));
  const lblTri = label('01 · Helicorder y Signo Triádico', { near: 9.5, kind: 'sign' }); lblTri.position.y = 2.35;
  const hitTri = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 1.4), matHit); hitTri.position.y = 1.1;
  sTriadico.add(triPlinth.group, drum, stylus, triadStand, triadGroup, lblTri, hitTri);
  tag(sTriadico, 'triadico'); g.add(sTriadico);

  // --- SIGNO 2: CONSOLA DE METALENGUAJE (Centro-este) ---
  const sMeta = new THREE.Group(); sMeta.position.set(0.5, 0, -0.8);
  const metaPlinth = museumPlinth(pal, { w: 1.95, h: 0.84, d: 1.0, material: pal.steel, read: ctx.bit.has('metalenguaje') });
  statusNodes.metalenguaje = metaPlinth.statusMat;
  const screenTilt = new THREE.Group(); screenTilt.position.set(0, 1.32, -0.06); screenTilt.rotation.x = -0.4;
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.22, 0.06), pal.steel);
  const sFace = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 1.14), new THREE.MeshStandardMaterial({ map: crearTexturaMetalenguaje(), roughness: 0.48 }));
  sFace.position.z = 0.036;
  screenTilt.add(sFrame, sFace);
  const lblMeta = label('02 · Metalenguaje IG-EPN', { near: 9.5, kind: 'sign' }); lblMeta.position.y = 2.25;
  const hitMeta = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 1.2), matHit); hitMeta.position.y = 1.05;
  sMeta.add(metaPlinth.group, screenTilt, lblMeta, hitMeta);
  tag(sMeta, 'metalenguaje'); g.add(sMeta);

  // --- SIGNO 3: SEMÁFORO VOLCÁNICO INDUSTRIAL + RADIO VHF DE VIGÍAS (Este-norte) ---
  const sSemaforo = new THREE.Group(); sSemaforo.position.set(5.1, 0, -2.2); sSemaforo.rotation.y = -0.36;
  const semPlinth = museumPlinth(pal, { w: 1.75, h: 0.42, d: 1.15, material: pal.andesiteDark, read: ctx.bit.has('semaforo') });
  statusNodes.semaforo = semPlinth.statusMat;
  const towerPost = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.55, 0.4), pal.steel);
  towerPost.position.set(-0.34, 1.7, 0); towerPost.castShadow = true;
  const bulbColors = [0xdbe4ec, 0xd9b232, 0xd96e26, 0xc92c28];
  const semBulbs = bulbColors.map((c, i) => {
    const yB = 0.85 + i * 0.56;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 16, 1, true, -Math.PI * 0.6, Math.PI * 1.2), pal.steel);
    visor.rotation.x = Math.PI / 2; visor.position.set(-0.34, yB + 0.02, 0.24);
    const mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i === 1 ? 1.5 : 0.12, roughness: 0.25 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mat);
    bulb.position.set(-0.34, yB, 0.18);
    sSemaforo.add(visor, bulb);
    return { mat, hex: c };
  });
  const radioStand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.86, 0.54), pal.walnut); radioStand.position.set(0.46, 0.85, 0.08);
  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), pal.steel); radioBody.position.set(0.46, 1.56, 0.08);
  const radioLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), new THREE.MeshBasicMaterial({ color: 0x7bc8a4 })); radioLcd.position.set(0.46, 1.68, 0.205);
  const radioAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.9, 8), pal.steel); radioAnt.position.set(0.58, 2.24, 0.08);
  const lblSem = label('03 · Semáforo volcánico y radio VHF', { near: 9.5, kind: 'sign' }); lblSem.position.y = 3.35;
  const hitSem = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.2, 1.3), matHit); hitSem.position.y = 1.6;
  sSemaforo.add(semPlinth.group, towerPost, radioStand, radioBody, radioLcd, radioAnt, lblSem, hitSem);
  tag(sSemaforo, 'semaforo'); g.add(sSemaforo);

  // Proyectores museográficos sobre las 3 estaciones
  museumSpot(g, { from: [-4.0, 5.4, -0.4], to: [-4.3, 1.3, -2.4], color: 0xeaf0ec, intensity: 32, distance: 9, angle: 0.44 });
  museumSpot(g, { from: [0.5, 5.4, 1.0], to: [0.5, 1.2, -0.8], color: 0xeaf0ec, intensity: 28, distance: 9, angle: 0.42 });
  museumSpot(g, { from: [4.8, 5.4, -0.2], to: [5.1, 1.7, -2.2], color: 0xffe8c6, intensity: 34, distance: 9.5, angle: 0.46 });

  // ================= 4. INTERACCIONES: CAPTURA EN VIVO VT + METALENGUAJE + ALERTA =================
  const updateNav = () => {
    ctx.ui.nav({ prev: () => ctx.go('sala2', -1), next: end ? () => ctx.go('sala4', 1) : null });
  };
  const check = () => {
    if (!end && found >= 3) {
      end = true; updateNav(); ctx.narrate('sala3', ['s3_5']);
    }
  };

  const iniciarCapturaVT = () => {
    const s = ctx.guion.sala3.signos.find(x => x.id === 'triadico');
    if (ctx.bit.has('triadico')) { ctx.ui.panel(s.explicacion); return; }
    if (captureMode && captureWindow > 0) {
      captureMode = false; captureWindow = 0;
      ctx.fx.flash('#7bc8a4', 440, 0.22);
      record(ctx, 'triadico', true, 'Pulso volcano-tectónico capturado e interpretado a tiempo. ' + s.explicacion);
      statusNodes.triadico?.color.setHex(0x67b887);
      found = ids.filter(id => ctx.bit.has(id)).length;
      check();
      return;
    }
    if (captureMode) {
      ctx.fx.toast('Atento al sismograma: espera el pulso VT...');
      return;
    }
    captureMode = true; capturePhase = 1.6; captureWindow = 0; captureAttempts = 0;
    ctx.ui.panel('Lectura en vivo: observa la pantalla izquierda (Estación Cotopaxi BREF) y tócala —o toca el Helicorder— en cuanto aparezca el pico ámbar VT.');
    ctx.fx.toast('Observa el sismograma izquierdo...');
  };

  const jugarMetalenguaje = async () => {
    const s = ctx.guion.sala3.signos.find(x => x.id === 'metalenguaje');
    if (ctx.bit.has('metalenguaje')) { ctx.ui.panel(s.explicacion); return; }
    const res = await ctx.ui.match(
      'Aplica el código técnico del IG-EPN (metalenguaje) para traducir cada señal sísmica a su fenómeno físico:',
      [
        { text: 'VT (Alta frecuencia)', answer: 'Fractura de roca' },
        { text: 'LP (Largo periodo)', answer: 'Paso de gases y fluidos' },
        { text: 'TRE (Tremor continuo)', answer: 'Ascenso de magma' },
        { text: 'Mw (Magnitud momento)', answer: 'Energía liberada' },
      ],
      ['Fractura de roca', 'Paso de gases y fluidos', 'Ascenso de magma', 'Energía liberada'],
      { kicker: 'Metalenguaje · Decodificador IG-EPN' }
    );
    if (!res) return;
    record(ctx, 'metalenguaje', res.ok, s.explicacion);
    statusNodes.metalenguaje?.color.setHex(0x67b887);
    found = ids.filter(id => ctx.bit.has(id)).length;
    check();
  };

  const dispararAlerta = () => {
    alertTimer = 5.5;
    sfxTelemetry();
    ctx.fx.shake(0.06, 2.0);
    ctx.fx.flash('#b83428', 460, 0.24);
    ctx.fx.toast('Protocolo de alerta · Enjambre VT/LP');
    ctx.ui.panel('Enjambre sísmico detectado en la estación Cotopaxi (BREF). El sistema asciende el semáforo volcánico a nivel rojo.');
  };

  return {
    group: g, taps,
    spawn: [0.2, 1.7, 6.8],
    // Objeto puente hacia Sala 4: giro hacia el Semáforo Volcánico y Radio VHF (de la alerta a la ingeniería preventiva)
    bridgeOut: { pos: [3.1, 1.95, -0.35], lookAt: [5.1, 1.75, -2.2], fov: 40, arc: 2.0 },
    bridgeBack: { pos: [-2.6, 1.8, -0.5], lookAt: [-4.3, 1.32, -2.4], fov: 42, arc: -1.8 },
    mood: { bg: 0x0d1215, fog: 0.016, motes: 0xb6d6d0, envIntensity: 0.28, exposure: 1.06 },
    limit: p => {
      p.x = Math.max(-7.8, Math.min(7.8, p.x));
      p.z = Math.max(-6.2, Math.min(8.0, p.z));
      if (p.x > -5.2 && p.x < -1.1 && p.z > 3.9 && p.z < 5.0) {
        if (p.z > 4.4) p.z = 5.0; else p.z = 3.9;
      }
    },
    hoverText: id => {
      if (id === 'triadico' || id === 'pantalla_sismograma') return captureMode && captureWindow > 0 ? 'CAPTURAR PULSO VT AHORA' : 'AV·03.01 · Capturar pulso VT en vivo';
      if (id === 'metalenguaje') return 'AV·03.02 · Decodificar metalenguaje sísmico';
      if (id === 'semaforo') return 'AV·03.03 · Semáforo volcánico y radio VHF';
      if (id === 'mapa_red') return 'Red Nacional de Sismógrafos IG-EPN';
      if (id === 'pantalla_usgs') return 'Registro sísmico USGS / IG-EPN';
      return 'Consultar reporte documental IG-EPN';
    },
    enter() {
      ctx.fx.setBloom(0.2, 0.94);
      updateNav();
      addSpatialSource({ position: [0, 3.2, -7.5], type: 'sismografo', refDistance: 3.5, maxDistance: 22, volume: 0.032 });
      addSpatialSource({ position: [5.1, 1.5, -2.2], type: 'radio', refDistance: 2.2, maxDistance: 15, volume: 0.02 });
      ctx.ui.action('Simular alerta volcano-tectónica', dispararAlerta);
      ctx.narrate('sala3', ['s3_1', 's3_2', 's3_3', 's3_4']);
    },
    leave() { alive = false; },
    async onTap(id) {
      if (id === 'mapa_red') {
        ctx.ui.panel('Red Nacional IG-EPN: más de 150 estaciones instaladas en Pichincha, Cotopaxi, Tungurahua, Chimborazo, Sangay y Reventador transmiten en tiempo real a la EPN.');
        return;
      }
      if (id === 'pantalla_usgs') {
        ctx.ui.panel('Registro Sísmico USGS / IG-EPN: reporta los eventos más recientes en el cuadrante del Ecuador con magnitud momento (Mw) y profundidad focal.');
        return;
      }
      const foto = FOTOS_IG.find(f => f.id === id);
      if (foto) { ctx.ui.panel(`${foto.titulo} — ${foto.ficha}`); return; }
      if (id === 'triadico' || id === 'pantalla_sismograma') { iniciarCapturaVT(); return; }
      if (id === 'metalenguaje') { await jugarMetalenguaje(); return; }
      const first = await classify(ctx, 'sala3', id);
      if (ctx.bit.has(id)) statusNodes[id]?.color.setHex(0x67b887);
      if (first) { found++; check(); }
    },
    update(t, dt) {
      if (captureMode) {
        if (capturePhase > 0) {
          capturePhase -= dt;
          if (capturePhase <= 0) {
            captureWindow = 2.6;
            sfxTelemetry();
            ctx.fx.toast('Pulso VT activo · Toca el sismograma');
          }
        } else if (captureWindow > 0) {
          captureWindow -= dt;
          if (captureWindow <= 0) {
            captureAttempts++;
            if (captureAttempts < 2) {
              capturePhase = 1.4;
              ctx.fx.toast('Pulso perdido · Espera la siguiente señal...');
            } else {
              captureMode = false;
              const s = ctx.guion.sala3.signos.find(x => x.id === 'triadico');
              sfxAnswer(false);
              record(ctx, 'triadico', false, 'El pulso pasó sin capturarse a tiempo. ' + s.explicacion);
              statusNodes.triadico?.color.setHex(0x67b887);
              found = ids.filter(id => ctx.bit.has(id)).length;
              check();
            }
          }
        }
      }

      if (alertTimer > 0) {
        alertTimer = Math.max(0, alertTimer - dt);
        const blink = Math.sin(t * 14) > 0;
        const level = Math.min(3, Math.floor((5.5 - alertTimer) * 1.1));
        screenBounce.color.setHex(0xc94234); screenBounce.intensity = 34;
        sirenLight.intensity = blink ? 52 : 12;
        sirenLight.position.set(Math.cos(t * 6) * 2.5, 6.0, -1.5 + Math.sin(t * 6) * 2.5);
        beaconDomeMat.emissive.setHex(blink ? 0xd93228 : 0x521210);
        beaconDomeMat.emissiveIntensity = blink ? 2.2 : 0.4;
        semBulbs.forEach((b, i) => { b.mat.emissiveIntensity = i === level ? 2.4 : 0.1; });
        if (alertTimer === 0) {
          screenBounce.color.setHex(0x6eb8ac); screenBounce.intensity = 20;
          sirenLight.intensity = 0;
          beaconDomeMat.emissive.setHex(0x2d5850); beaconDomeMat.emissiveIntensity = 0.6;
          semBulbs.forEach((b, i) => { b.mat.emissiveIntensity = i === 1 ? 1.5 : 0.12; });
        }
      }

      redrawAcc += dt;
      if (redrawAcc >= 0.08) { redrawAcc = 0; dibujarSismograma(t); }
      mapAcc += dt;
      if (mapAcc >= 0.14) { mapAcc = 0; dibujarMapaRed(t); }

      drum.rotation.x = t * (alertTimer > 0 ? 2.2 : 0.85);
      stylus.rotation.z = Math.sin(t * 22) * (alertTimer > 0 || captureWindow > 0 ? 0.16 : 0.022);
      triadGroup.rotation.y = t * 0.28;
      serverLeds.forEach((l, i) => { l.visible = Math.sin(t * (2.6 + (i % 4)) + i) > -0.25; });
    },
  };
}
