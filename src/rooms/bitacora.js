import * as THREE from 'three';
import { label } from '../core/signs.js';
import { sfxVaultChord, sfxTap } from '../core/ambience.js';
import { contactShadow, lightShaft, createSharpCanvas, fitText, wrapText } from '../core/textures.js';
import {
  createPalette, configureKeyLight, museumSpot, addCoveStrip,
  galleryBench, museumPlinth, roomNumberPlaque, addBaseboardAO,
} from '../core/museum.js';

function obtenerRango(total, pct) {
  if (total >= 15 && pct >= 80) {
    return { titulo: 'Curador y Lector Experto de los Andes', color: '#7bc8a4', leyenda: 'Dominas la lectura científica, estructural y cultural de todo el recorrido.' };
  }
  if (total >= 9 && pct >= 60) {
    return { titulo: 'Intérprete de la Cordillera', color: '#d6b278', leyenda: 'Conectas con solvencia volcanes, sismos, ingeniería y memoria colectiva.' };
  }
  return { titulo: 'Lector de Signos en Ruta', color: '#c4b8a8', leyenda: 'Selecciona cualquiera de las seis estelas del gabinete para regresar a esa sala.' };
}

function crearTexturaMuroArchivo(stats, desglose) {
  const { tex, redraw } = createSharpCanvas(840, 500, 1.8);
  const { total, ok, score, maxScore } = stats;
  const pct = total ? Math.round((ok / total) * 100) : 0;
  const rango = obtenerRango(total, pct);

  redraw((g, w, h) => {
    g.fillStyle = '#181615'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(194,156,98,0.4)'; g.lineWidth = 2; g.strokeRect(16, 16, w - 32, h - 32);

    g.fillStyle = '#c29c62'; g.fillRect(36, 38, 48, 2.5);
    g.textAlign = 'left';
    g.fillStyle = '#c29c62'; g.font = '600 13px "IBM Plex Mono", monospace';
    fitText(g, 'SALA 06 · GABINETE DE ARCHIVO · BITÁCORA DEL LECTOR', 96, 44, 680);

    // Bloque izquierdo: Puntaje
    g.fillStyle = '#12100f'; g.fillRect(36, 72, 248, 124);
    g.strokeStyle = 'rgba(194,156,98,0.34)'; g.lineWidth = 1.5; g.strokeRect(36, 72, 248, 124);
    g.textAlign = 'center';
    g.fillStyle = '#9a9084'; g.font = '500 12px "IBM Plex Mono", monospace'; fitText(g, 'PUNTAJE ACUMULADO', 160, 100, 220);
    g.fillStyle = '#f3ece0'; g.font = '600 44px "Cormorant Garamond", Georgia, serif'; fitText(g, `${score} / ${maxScore}`, 160, 152, 224);
    g.fillStyle = '#c29c62'; g.font = '500 12px "IBM Plex Mono", monospace'; fitText(g, `${total}/18 SIGNOS · ${pct}% PRECISIÓN`, 160, 182, 224);

    // Bloque derecho: Rango curatorial y barra
    const rx = 310, rw = 492;
    g.textAlign = 'left';
    g.fillStyle = rango.color; g.font = '600 28px "Cormorant Garamond", Georgia, serif'; fitText(g, rango.titulo, rx, 108, rw);
    g.fillStyle = '#cfc6b8'; g.font = '400 14.5px Inter, sans-serif'; wrapText(g, rango.leyenda, rx, 138, rw, 21, 2);

    g.fillStyle = '#2a2623'; g.fillRect(rx, 182, rw, 8);
    const fillW = Math.round((total / 18) * rw);
    if (fillW > 0) {
      g.fillStyle = '#c29c62';
      g.fillRect(rx, 182, fillW, 8);
    }

    // Desglose por las 6 salas
    desglose.forEach((rm, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2);
      const x = 36 + col * 392, y = 222 + row * 78, cw = 374, ch = 64;
      const completo = rm.read === rm.total && rm.total > 0;
      g.fillStyle = completo ? '#18241e' : '#1f1c1a'; g.fillRect(x, y, cw, ch);
      g.fillStyle = completo ? '#67b887' : '#8a7048'; g.fillRect(x, y, 4, ch);
      g.textAlign = 'left';
      g.fillStyle = '#f3ece0'; g.font = '600 15px Inter, sans-serif'; fitText(g, `${rm.short} · ${rm.sub}`, x + 16, y + 26, 250);
      g.fillStyle = '#9c9388'; g.font = '500 12px "IBM Plex Mono", monospace'; fitText(g, `Catalogados: ${rm.read}/${rm.total} · 1.er intento: ${rm.ok}/${rm.total}`, x + 16, y + 48, 250);
      g.textAlign = 'right';
      g.fillStyle = '#d6b278'; g.font = '600 14px "IBM Plex Mono", monospace'; fitText(g, `${rm.pts} pts`, x + cw - 14, y + 38, 86);
    });

    g.textAlign = 'center'; g.fillStyle = '#9e9488'; g.font = '500 12px "IBM Plex Mono", monospace';
    fitText(g, 'TOCA CUALQUIER ESTELA DEL GABINETE PARA VOLVER A ESA SALA DE EXPOSICIÓN', w / 2, h - 28, w - 72);
  });
  return tex;
}

export default function bitacora(ctx) {
  const g = new THREE.Group(), taps = [], archivePillars = [];
  const tag = (o, id) => o.traverse(m => { if (m.isMesh) { m.userData.id = id; taps.push(m); } });
  const pal = createPalette();

  const stats = ctx.bit.stats();
  const desglose = ctx.bit.roomBreakdown(ctx.guion);
  const scoreRatio = Math.max(0.2, stats.score / stats.maxScore);
  let revealTimer = -1;

  // ================= 1. SALÓN DE ARCHIVO Y LECTURA EN NOGAL, ANDESITA Y BRONCE =================
  g.add(new THREE.HemisphereLight(0xd2c4ae, 0x26201a, 0.56));
  const skylight = configureKeyLight(new THREE.DirectionalLight(0xffe9ca, 1.4), { size: 13, near: 1, far: 26 });
  skylight.position.set(2, 11, 3);
  g.add(skylight);

  const tableLight = new THREE.PointLight(0xffdca8, 28, 18, 1.5);
  tableLight.position.set(0, 3.8, -1.2); g.add(tableLight);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 19), pal.floorDark);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);

  // Alfombra mineral / tarima de nogal centrada bajo la lucerna
  const rug = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.03, 9.6), pal.walnut);
  rug.position.set(0, 0.015, -1.2); rug.receiveShadow = true;
  const rugTrim = new THREE.Mesh(new THREE.BoxGeometry(8.92, 0.02, 9.72), pal.bronze);
  rugTrim.position.set(0, 0.01, -1.2);
  g.add(rug, rugTrim);

  // Muros revestidos en nogal acanalado (oeste), travertino (este) y andesita oscura (norte)
  const H = 6.2;
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(18, H, 0.5), pal.andesiteDark); wallN.position.set(0, H / 2, -8.8); wallN.receiveShadow = true;
  const wallS = new THREE.Mesh(new THREE.BoxGeometry(18, H, 0.5), pal.concreteDark); wallS.position.set(0, H / 2, 9.0);
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.5, H, 18.2), pal.plasterDark); wallW.position.set(-8.8, H / 2, 0);
  const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.5, H, 18.2), pal.travertine); wallE.position.set(8.8, H / 2, 0); wallE.receiveShadow = true;
  g.add(wallN, wallS, wallW, wallE);
  addBaseboardAO(g, 0, -8.45, 17, 0, 0.55);
  addBaseboardAO(g, -8.45, 0, 17, Math.PI / 2, 0.55);
  addBaseboardAO(g, 8.45, 0, 17, -Math.PI / 2, 0.45);

  // Listones verticales de nogal en pared oeste con InstancedMesh (1 draw call)
  const wCount = 27;
  const wInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, H - 0.6, 0.14), pal.walnut, wCount);
  const wDummy = new THREE.Object3D();
  for (let i = 0; i < wCount; i++) {
    wDummy.position.set(-8.5, H / 2, -7.8 + i * 0.6);
    wDummy.updateMatrix();
    wInst.setMatrixAt(i, wDummy.matrix);
  }
  g.add(wInst);

  // Techo artesonado con lucerna cenital cálida sobre la mesa central
  const cN = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 6.2), pal.concreteDark); cN.position.set(0, H, -6.0);
  const cS = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 7.2), pal.concreteDark); cS.position.set(0, H, 5.6);
  const cW = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.4, 5.6), pal.concreteDark); cW.position.set(-5.8, H, -0.8);
  const cE = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.4, 5.6), pal.concreteDark); cE.position.set(5.8, H, -0.8);
  const skyLightPane = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.2), new THREE.MeshBasicMaterial({ color: 0xf0e4cf }));
  skyLightPane.rotation.x = Math.PI / 2; skyLightPane.position.set(0, H + 0.5, -0.8);
  const beam = lightShaft({ topR: 1.6, botR: 3.4, height: H - 0.4, color: 0xffe6bc, opacity: 0.05 });
  beam.position.set(0, H / 2, -0.8);
  g.add(cN, cS, cW, cE, skyLightPane, beam);
  addCoveStrip(g, { pos: [0, H - 0.25, -8.35], size: [14, 0.06, 0.06], color: 0xffdeb2, lightIntensity: 10, lightDist: 10 });

  // Placa "06 · Gabinete de Archivo" al entrar a la derecha + banca de lectura
  const plaque06 = roomNumberPlaque('06', 'Gabinete de Archivo', 'Bitácora del lector · Síntesis del recorrido', { dark: false });
  plaque06.position.set(8.48, 2.05, 5.2); plaque06.rotation.y = -Math.PI / 2;
  const bench6 = galleryBench(pal, { length: 2.8, depth: 0.62 });
  bench6.position.set(5.8, 0, 2.8); bench6.rotation.y = -Math.PI / 2;
  g.add(plaque06, bench6);
  museumSpot(g, { from: [6.4, 4.6, 5.2], to: [8.45, 2.0, 5.2], color: 0xffe4bc, intensity: 28, distance: 7, angle: 0.52 });

  // ================= 2. MURO DE ARCHIVO MONUMENTAL + MESA DE LECTURA ASIMÉTRICA =================
  const boardGroup = new THREE.Group(); boardGroup.position.set(0.4, 3.45, -8.42);
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.86, 0.12), pal.bronze);
  const bScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 3.68),
    new THREE.MeshStandardMaterial({ map: crearTexturaMuroArchivo(stats, desglose), roughness: 0.62 })
  );
  bScreen.position.z = 0.07;
  boardGroup.add(bFrame, bScreen);
  tag(boardGroup, 'tablero_score'); g.add(boardGroup);
  museumSpot(g, { from: [0.4, 5.8, -5.0], to: [0.4, 3.4, -8.4], color: 0xffebd0, intensity: 36, distance: 10, angle: 0.56 });

  // Mesa de lectura desplazada al eje izquierdo para mantener despejada la línea de visión al muro de archivo
  const deskGroup = new THREE.Group(); deskGroup.position.set(-2.55, 0, -0.6); deskGroup.rotation.y = 0.28;
  const deskPlinth = museumPlinth(pal, { w: 2.35, h: 0.9, d: 1.4, material: pal.walnut, read: stats.total >= 12 });
  const astroBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.12, 24), pal.andesiteDark);
  astroBase.position.y = 0.98;
  const astroStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.34, 12), pal.bronze);
  astroStem.position.y = 1.18;
  const eyeCoreGrp = new THREE.Group(); eyeCoreGrp.position.y = 1.66;
  eyeCoreGrp.scale.setScalar(0.68 + scoreRatio * 0.36);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.026, 12, 48), pal.bronze);
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 10, 42), pal.bronze); midRing.rotation.x = Math.PI / 3;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.016, 10, 36), pal.steel); innerRing.rotation.y = Math.PI / 3;
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 14), pal.bronze);
  eyeCoreGrp.add(outerRing, midRing, innerRing, coreSphere);
  const lblDesk = label('Revelar perfil de lector', { near: 8.5, kind: 'sign' }); lblDesk.position.y = 2.36;
  const hitDesk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 1.6), new THREE.MeshBasicMaterial({ visible: false })); hitDesk.position.y = 1.25;
  deskGroup.add(deskPlinth.group, astroBase, astroStem, eyeCoreGrp, lblDesk, hitDesk);
  tag(deskGroup, 'tablero_score'); g.add(deskGroup);

  // ================= 3. SEIS ESTELAS DE SALA EN ARCO ASIMÉTRICO (ACCESO DIRECTO A CADA SALA) =================
  const pillarSpots = [
    [-6.2, -5.0, 0.72],
    [-6.6, -1.6, 1.22],
    [-5.8, 2.2, 1.62],
    [5.8, -5.0, -0.72],
    [6.4, -1.8, -1.22],
    [5.6, 1.6, -1.62],
  ];

  desglose.forEach((rm, idx) => {
    const [px, pz, ry] = pillarSpots[idx];
    const signos = ctx.guion[rm.id]?.signos || [];
    const completo = rm.read === rm.total && rm.total > 0;
    const ped = new THREE.Group();
    ped.position.set(px, 0, pz);
    ped.rotation.y = ry;

    const pl = museumPlinth(pal, { w: 1.05, h: 1.18, d: 0.78, material: pal.andesite, read: completo });
    ped.add(pl.group);

    // 3 medallones empotrados en la cara superior indicando cada signo de esa sala
    const meds = [];
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const sign = signos[sIdx];
      const has = sign && ctx.bit.has(sign.id);
      const ok = has && ctx.bit.get(sign.id);
      const colHex = ok ? 0x67b887 : has ? 0xd4a45a : 0x3b3835;
      const mMat = new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: has ? 0.65 : 0.05, roughness: 0.35, metalness: 0.5 });
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 18), mMat);
      med.position.set((sIdx - 1) * 0.28, 1.2, 0.04);
      ped.add(med);
      meds.push({ mat: mMat, baseInt: has ? 0.65 : 0.05 });
    }

    const lbl = label(`${rm.short} · ${rm.read}/${rm.total}`, { near: 9.5, kind: 'info' });
    lbl.position.set(0, 1.72, 0);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.9;
    ped.add(lbl, hit);
    tag(ped, `ir_${rm.id}`); g.add(ped);

    const spot = museumSpot(g, {
      from: [px * 0.78, 5.6, pz * 0.85],
      to: [px, 1.2, pz],
      color: 0xffe4bc, intensity: completo ? 34 : 18, distance: 9, angle: 0.4,
    });
    archivePillars.push({ spot, baseSpot: completo ? 34 : 18, meds, flared: false });
  });

  // ================= 4. REVELACIÓN CEREMONIAL EN CASCADA DE PROYECTORES =================
  const revelarPerfil = () => {
    if (revealTimer >= 0) return;
    revealTimer = 0;
    archivePillars.forEach(p => (p.flared = false));
    ctx.fx.toast('Iluminando tu recorrido de archivo...');
  };

  return {
    group: g, taps,
    spawn: [0, 1.7, 6.8],
    bridgeOut: { pos: [-0.8, 1.85, 1.5], lookAt: [-2.55, 1.55, -0.6], fov: 40, arc: 1.7 },
    bridgeBack: { pos: [-0.8, 1.85, 1.5], lookAt: [-2.55, 1.55, -0.6], fov: 40, arc: -1.7 },
    mood: { bg: 0x12100e, fog: 0.014, motes: 0xedd7b2, envIntensity: 0.28, exposure: 1.06 },
    limit: p => {
      p.x = Math.max(-7.6, Math.min(7.6, p.x));
      p.z = Math.max(-7.2, Math.min(7.8, p.z));
    },
    hoverText: id => {
      if (id === 'tablero_score') return 'Revelar tu perfil curatorial de lector';
      if (id?.startsWith('ir_')) {
        const rm = desglose.find(x => x.id === id.slice(3));
        return rm ? `Regresar a ${rm.short} (${rm.read}/${rm.total} signos · ${rm.pts} pts)` : 'Ir a la sala';
      }
      return 'Explorar archivo';
    },
    enter() {
      ctx.fx.setBloom(0.2, 0.94);
      ctx.ui.nav({
        prev: () => ctx.go('sala5', -1),
        next: () => ctx.go('umbral', -1),
        nextLabel: 'Regresar al Umbral →',
      });
      ctx.ui.action('Revelar mi perfil de lector', revelarPerfil);
      ctx.narrate('bitacora', ['b1', 'b2']);
    },
    leave() {},
    onTap(id) {
      if (id === 'tablero_score') { revelarPerfil(); return; }
      if (id?.startsWith('ir_')) ctx.go(id.slice(3), -1);
    },
    update(t, dt) {
      outerRing.rotation.y = t * 0.22;
      midRing.rotation.z = -t * 0.28;
      innerRing.rotation.x = t * 0.34;

      if (revealTimer >= 0) {
        revealTimer += dt;
        const step = Math.floor(revealTimer / 0.26);
        for (let i = 0; i < Math.min(6, step + 1); i++) {
          const ap = archivePillars[i];
          if (!ap.flared) {
            ap.flared = true;
            sfxTap();
            ap.spot.intensity = 72;
            ap.meds.forEach(m => (m.mat.emissiveIntensity = 1.9));
          }
        }
        if (revealTimer >= 1.85) {
          sfxVaultChord();
          ctx.fx.flash('#e6cfa4', 520, 0.18);
          ctx.fx.toast(`${stats.score} / ${stats.maxScore} pts · Perfil revelado`);
          ctx.ui.profile(ctx.bit.stats(), { onRestart: () => ctx.go('umbral', -1) });
          archivePillars.forEach(ap => {
            ap.spot.intensity = ap.baseSpot;
            ap.meds.forEach(m => (m.mat.emissiveIntensity = m.baseInt));
          });
          revealTimer = -1;
        }
      }
    },
  };
}
