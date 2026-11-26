// Motor centralizado de paisaje sonoro, Audio Ducking, SFX cinemáticos y Audio Espacial 3D (Web Audio API).
import * as THREE from 'three';

let ac = null, master = null, duckGain = null, ambBus = null, sfxBus = null, spatialBus = null;
let roomNodes = [], spatialNodes = [], roomTimers = [];
let muted = false, currentRoom = null, isDucked = false;
let noiseBuf = null, whiteNoiseBuf = null;
let lensLayer = null;
const decodedCache = new Map();

async function loadAudioBuffer(ctx, url) {
  if (decodedCache.has(url)) return decodedCache.get(url);
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);
    decodedCache.set(url, buf);
    return buf;
  } catch {
    return null;
  }
}

function playDecodedSfx(url, volume, fallbackFn) {
  if (muted) return;
  const ctx = ensure(); if (!ctx) return;
  loadAudioBuffer(ctx, url).then(buf => {
    if (muted || !ac) return;
    if (!buf) { fallbackFn?.(); return; }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(sfxBus);
    src.start(ac.currentTime);
  });
}

const _pos = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();

const MOODS = {
  umbral:   { freqs: [110, 164.81, 220, 329.63], wind: 260, windQ: 1.5, windGain: 0.024, padGain: 0.032, lp: 520 },
  sala1:    { freqs: [73.42, 110, 146.83, 220],  wind: 440, windQ: 1.2, windGain: 0.052, padGain: 0.028, lp: 440, rumble: 0.042 },
  sala2:    { freqs: [65.41, 98, 130.81],        wind: 165, windQ: 1.8, windGain: 0.034, padGain: 0.028, lp: 340, rumble: 0.032 },
  sala3:    { freqs: [130.81, 196, 261.63],      wind: 310, windQ: 2.0, windGain: 0.016, padGain: 0.022, lp: 580, pulse: true },
  sala4:    { freqs: [146.83, 220, 293.66],      wind: 280, windQ: 1.7, windGain: 0.018, padGain: 0.022, lp: 540 },
  sala5:    { freqs: [146.83, 185, 220, 293.66, 369.99], wind: 240, windQ: 1.4, windGain: 0.015, padGain: 0.038, lp: 680 },
  bitacora: { freqs: [146.83, 220, 293.66, 369.99], wind: 200, windQ: 1.4, windGain: 0.012, padGain: 0.032, lp: 640 },
};

function ensure() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = new AC();

  master = ac.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ac.destination);

  // Bus con Audio Ducking automático para ambientes y fuentes espaciales 3D.
  duckGain = ac.createGain();
  duckGain.gain.value = isDucked ? 0.24 : 1.0;
  duckGain.connect(master);

  ambBus = ac.createGain();
  ambBus.gain.value = 1.0;
  ambBus.connect(duckGain);

  spatialBus = ac.createGain();
  spatialBus.gain.value = 1.0;
  spatialBus.connect(duckGain);

  // Bus directo para SFX interactivos (nítidos incluso mientras habla el narrador).
  sfxBus = ac.createGain();
  sfxBus.gain.value = 1.0;
  sfxBus.connect(master);

  return ac;
}

function getBrownNoise(ctx) {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.024 * w) / 1.024;
    d[i] = last * 3.3;
  }
  noiseBuf = buf;
  return buf;
}

function getWhiteNoise(ctx) {
  if (whiteNoiseBuf) return whiteNoiseBuf;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  whiteNoiseBuf = buf;
  return buf;
}

// ================= AUDIO DUCKING AUTOMÁTICO =================
export function setDucking(active) {
  isDucked = !!active;
  if (!ac || !duckGain) return;
  const now = ac.currentTime;
  const target = isDucked ? 0.24 : 1.0;
  const dur = isDucked ? 0.42 : 0.95;
  duckGain.gain.cancelScheduledValues(now);
  duckGain.gain.setValueAtTime(duckGain.gain.value, now);
  duckGain.gain.linearRampToValueAtTime(target, now + dur);
}

// ================= LIMPIEZA DE AMBIENTES Y FUENTES 3D =================
function fadeOutList(list, fadeSec = 0.6) {
  const now = ac ? ac.currentTime : 0;
  list.forEach(({ gain, stop }) => {
    try {
      if (gain && ac) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      }
      setTimeout(() => { try { stop?.(); } catch {} }, fadeSec * 1000 + 80);
    } catch {}
  });
}

export function clearSpatialSources() {
  fadeOutList(spatialNodes, 0.45);
  spatialNodes = [];
}

function stopRoomAmbience() {
  roomTimers.forEach(t => clearInterval(t));
  roomTimers = [];
  if (lensLayer) {
    fadeOutList([lensLayer], 0.4);
    lensLayer = null;
  }
  fadeOutList(roomNodes, 0.65);
  roomNodes = [];
  clearSpatialSources();
}

// ================= PAISAJES SONOROS MULTICAPA POR SALA =================
export function setRoomAmbience(name) {
  currentRoom = name;
  const ctx = ensure();
  if (!ctx) return;
  stopRoomAmbience();
  const cfg = MOODS[name] || MOODS.umbral;
  const now = ctx.currentTime;

  // 1. Viento andino orgánico con LFO lento en frecuencia y volumen
  const noise = ctx.createBufferSource();
  noise.buffer = getBrownNoise(ctx);
  noise.loop = true;
  const nFilter = ctx.createBiquadFilter();
  nFilter.type = 'bandpass';
  nFilter.frequency.value = cfg.wind;
  nFilter.Q.value = cfg.windQ;

  const windLfo = ctx.createOscillator();
  const windLfoGain = ctx.createGain();
  windLfo.frequency.value = 0.11;
  windLfoGain.gain.value = cfg.wind * 0.28;
  windLfo.connect(windLfoGain);
  windLfoGain.connect(nFilter.frequency);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(cfg.windGain, now + 1.5);
  noise.connect(nFilter);
  nFilter.connect(nGain);
  nGain.connect(ambBus);
  noise.start(now);
  windLfo.start(now);
  roomNodes.push({ gain: nGain, stop: () => { noise.stop(); windLfo.stop(); } });

  // 2. Pad armónico cálido con desafinación sutil (chorus natural) y filtro respiratorio
  const padLp = ctx.createBiquadFilter();
  padLp.type = 'lowpass';
  padLp.frequency.value = cfg.lp;
  const padLfo = ctx.createOscillator();
  const padLfoGain = ctx.createGain();
  padLfo.frequency.value = 0.08;
  padLfoGain.gain.value = cfg.lp * 0.22;
  padLfo.connect(padLfoGain);
  padLfoGain.connect(padLp.frequency);

  const padMaster = ctx.createGain();
  padMaster.gain.setValueAtTime(0.0001, now);
  padMaster.gain.linearRampToValueAtTime(cfg.padGain, now + 2.0);
  padLp.connect(padMaster);
  padMaster.connect(ambBus);
  padLfo.start(now);

  const oscs = [];
  cfg.freqs.forEach((f, idx) => {
    [-0.45, 0.45].forEach((detuneHz, side) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sine' : (side === 0 ? 'triangle' : 'sine');
      o.frequency.value = f + detuneHz;
      const og = ctx.createGain();
      og.gain.value = (idx === 0 ? 0.9 : 0.55) / (cfg.freqs.length * 2);
      o.connect(og);
      og.connect(padLp);
      o.start(now);
      oscs.push(o);
    });
  });
  roomNodes.push({ gain: padMaster, stop: () => { oscs.forEach(o => o.stop()); padLfo.stop(); } });

  // 3. Retumbo volcánico / telúrico sub-grave para Salas 1 y 2
  if (cfg.rumble) {
    const rSrc = ctx.createBufferSource();
    rSrc.buffer = getBrownNoise(ctx);
    rSrc.loop = true;
    const rLp = ctx.createBiquadFilter();
    rLp.type = 'lowpass';
    rLp.frequency.value = 78;
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.0001, now);
    rGain.gain.linearRampToValueAtTime(cfg.rumble, now + 2.2);
    rSrc.connect(rLp);
    rLp.connect(rGain);
    rGain.connect(ambBus);
    rSrc.start(now);
    roomNodes.push({ gain: rGain, stop: () => rSrc.stop() });
  }

  // 4. Pulso sutil de telemetría de observatorio para Sala 3
  if (cfg.pulse) {
    const id = setInterval(() => {
      if (muted || document.hidden || !ac) return;
      const t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = 1046.5;
      g.gain.setValueAtTime(0.011, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g);
      g.connect(ambBus);
      o.start(t);
      o.stop(t + 0.18);
    }, 5200);
    roomTimers.push(id);
  }
}

// Capa reactiva al cambiar entre Lente Científico y Lente Cultural en Sala 1
export function setLensAmbience(lens) {
  const ctx = ensure();
  if (!ctx || muted) return;
  if (lensLayer) {
    fadeOutList([lensLayer], 0.5);
    lensLayer = null;
  }
  const now = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(lens === 'cultural' ? 0.022 : 0.014, now + 0.8);
  g.connect(ambBus);

  const freqs = lens === 'cultural' ? [293.66, 392.0, 440.0] : [220.0, 329.63, 493.88];
  const oscs = freqs.map(f => {
    const o = ctx.createOscillator();
    o.type = lens === 'cultural' ? 'triangle' : 'sine';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = lens === 'cultural' ? 760 : 980;
    const og = ctx.createGain();
    og.gain.value = 1 / freqs.length;
    o.connect(lp);
    lp.connect(og);
    og.connect(g);
    o.start(now);
    return o;
  });
  lensLayer = { gain: g, stop: () => oscs.forEach(o => o.stop()) };
}

// ================= AUDIO ESPACIAL 3D (HRTF CON CÁMARA THREE.JS) =================
export function updateSpatialListener(camera) {
  if (!ac || ac.state !== 'running' || !camera) return;
  const listener = ac.listener;
  camera.getWorldPosition(_pos);
  _fwd.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  _up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
  const t = ac.currentTime;

  if (listener.positionX) {
    listener.positionX.setTargetAtTime(_pos.x, t, 0.03);
    listener.positionY.setTargetAtTime(_pos.y, t, 0.03);
    listener.positionZ.setTargetAtTime(_pos.z, t, 0.03);
    listener.forwardX.setTargetAtTime(_fwd.x, t, 0.03);
    listener.forwardY.setTargetAtTime(_fwd.y, t, 0.03);
    listener.forwardZ.setTargetAtTime(_fwd.z, t, 0.03);
    listener.upX.setTargetAtTime(_up.x, t, 0.03);
    listener.upY.setTargetAtTime(_up.y, t, 0.03);
    listener.upZ.setTargetAtTime(_up.z, t, 0.03);
  } else if (listener.setPosition) {
    listener.setPosition(_pos.x, _pos.y, _pos.z);
    listener.setOrientation(_fwd.x, _fwd.y, _fwd.z, _up.x, _up.y, _up.z);
  }
}

function createPanner(ctx, [x, y, z], refDistance = 3.2, maxDistance = 36, rolloff = 1.35) {
  const p = ctx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = refDistance;
  p.maxDistance = maxDistance;
  p.rolloffFactor = rolloff;
  if (p.positionX) {
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
  } else if (p.setPosition) {
    p.setPosition(x, y, z);
  }
  return p;
}

export function addSpatialSource({ position, type, refDistance = 3.2, maxDistance = 36, rolloff = 1.35, volume = 0.06 }) {
  const ctx = ensure();
  if (!ctx || !spatialBus) return null;
  const now = ctx.currentTime;
  const panner = createPanner(ctx, position, refDistance, maxDistance, rolloff);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 1.2);
  panner.connect(gain);
  gain.connect(spatialBus);

  const stops = [];

  if (type === 'volcano') {
    let aliveSrc = true;
    const activeStops = [];
    stops.push(() => { aliveSrc = false; activeStops.forEach(fn => { try { fn(); } catch {} }); });
    loadAudioBuffer(ctx, 'audio/sfx/volcano_rumble.mp3').then(buf => {
      if (!aliveSrc || !ac) return;
      if (buf) {
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(panner);
        src.start(ac.currentTime);
        activeStops.push(() => src.stop());
      } else {
        const src = ac.createBufferSource();
        src.buffer = getBrownNoise(ac);
        src.loop = true;
        const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 92;
        src.connect(flt); flt.connect(panner); src.start(ac.currentTime);
        activeStops.push(() => src.stop());
      }
    });
  } else if (type === 'fault') {
    const src = ctx.createBufferSource();
    src.buffer = getBrownNoise(ctx);
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 115;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.25;
    lg.gain.value = 26;
    lfo.connect(lg);
    lg.connect(flt.frequency);
    src.connect(flt);
    flt.connect(panner);
    src.start(now);
    lfo.start(now);
    stops.push(() => { src.stop(); lfo.stop(); });
  } else if (type === 'smoke' || type === 'radio') {
    const src = ctx.createBufferSource();
    src.buffer = type === 'radio' ? getWhiteNoise(ctx) : getBrownNoise(ctx);
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = type === 'radio' ? 1650 : 620;
    flt.Q.value = type === 'radio' ? 3.2 : 1.6;
    src.connect(flt);
    flt.connect(panner);
    src.start(now);
    stops.push(() => src.stop());
  } else {
    // 'globe', 'sismografo', 'lab', 'vault', 'portal'
    const chordMap = {
      globe: [164.81, 246.94],
      sismografo: [196.0, 293.66],
      lab: [110.0, 165.0],
      vault: [293.66, 440.0, 587.33],
      portal: [220.0, 329.63, 493.88],
    };
    const freqs = chordMap[type] || [220, 330];
    freqs.forEach(f => {
      const o = ctx.createOscillator();
      o.type = type === 'lab' ? 'triangle' : 'sine';
      o.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 820;
      const og = ctx.createGain();
      og.gain.value = 1 / freqs.length;
      o.connect(lp);
      lp.connect(og);
      og.connect(panner);
      o.start(now);
      stops.push(() => o.stop());
    });
  }

  const handle = { gain, stop: () => stops.forEach(fn => { try { fn(); } catch {} }) };
  spatialNodes.push(handle);
  return handle;
}

export function toggleAmbience() {
  muted = !muted;
  const ctx = ensure();
  if (ctx && master) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(muted ? 0 : 1, ctx.currentTime + 0.25);
  }
  if (!muted && currentRoom && !roomNodes.length) setRoomAmbience(currentRoom);
  return !muted;
}

export const isAmbienceOn = () => !muted;

// ================= EFECTOS DE SONIDO (SFX CINEMÁTICOS E INTERACTIVOS) =================
export function sfxTap() {
  if (muted) return;
  const ctx = ensure(); if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(540, t);
  o.frequency.exponentialRampToValueAtTime(740, t + 0.075);
  g.gain.setValueAtTime(0.042, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + 0.13);
}

export function sfxAnswer(ok) {
  if (muted) return;
  const ctx = ensure(); if (!ctx) return;
  const t = ctx.currentTime;
  const notes = ok ? [523.25, 659.25, 783.99, 1046.5] : [329.63, 277.18];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = ok ? 'sine' : 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.055, t + i * 0.085);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.085 + (ok ? 0.42 : 0.28));
    o.connect(g); g.connect(sfxBus);
    o.start(t + i * 0.085); o.stop(t + i * 0.085 + 0.46);
  });
}

export function sfxTransition(dir = 1) {
  if (muted) return;
  const ctx = ensure(); if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = getBrownNoise(ctx);
  const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = 1.6;
  flt.frequency.setValueAtTime(dir > 0 ? 170 : 680, t);
  flt.frequency.exponentialRampToValueAtTime(dir > 0 ? 840 : 170, t + 0.95);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.095, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  src.connect(flt); flt.connect(g); g.connect(sfxBus);
  src.start(t); src.stop(t + 1.1);
}

export function sfxPortalOpen() {
  playDecodedSfx('audio/sfx/portal.mp3', 0.62, () => {
    const ctx = ensure(); if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = getBrownNoise(ctx);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.14, t + 0.4);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    src.connect(lp); lp.connect(ng); ng.connect(sfxBus);
    src.start(t); src.stop(t + 2.3);
  });
}

export function sfxLens(lens) {
  if (muted) return;
  const ctx = ensure(); if (!ctx) return;
  const t = ctx.currentTime;
  const notes = lens === 'cultural' ? [392.0, 440.0, 587.33] : [660.0, 880.0];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = lens === 'cultural' ? 'triangle' : 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.001, t + i * 0.08);
    g.gain.linearRampToValueAtTime(0.055, t + i * 0.08 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.55);
    o.connect(g); g.connect(sfxBus);
    o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.6);
  });
}

export function sfxQuake() {
  playDecodedSfx('audio/sfx/quake.mp3', 0.72, () => {
    const ctx = ensure(); if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain(), flt = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(56, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 4.4);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 1.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 4.5);
    flt.type = 'lowpass'; flt.frequency.value = 105;
    osc.connect(flt); flt.connect(gain); gain.connect(sfxBus);
    osc.start(now); osc.stop(now + 4.55);
  });
}

export function sfxTelemetry() {
  playDecodedSfx('audio/sfx/telemetry.mp3', 0.52, () => {
    const ctx = ensure(); if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1320, 660, 1046.5].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      const t0 = now + i * 0.13;
      g.gain.setValueAtTime(0.075, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      o.connect(g); g.connect(sfxBus);
      o.start(t0); o.stop(t0 + 0.13);
    });
  });
}

export function sfxShakeTable() {
  playDecodedSfx('audio/sfx/shake_table.mp3', 0.65, () => {
    const ctx = ensure(); if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain(), lp = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(46, now);
    osc.frequency.linearRampToValueAtTime(84, now + 2.3);
    osc.frequency.linearRampToValueAtTime(40, now + 4.5);
    lp.type = 'lowpass'; lp.frequency.value = 240;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 4.6);
    osc.connect(lp); lp.connect(gain); gain.connect(sfxBus);
    osc.start(now); osc.stop(now + 4.7);
  });
}

export function sfxVaultChord() {
  playDecodedSfx('audio/sfx/vault_chord.mp3', 0.65, () => {
    const ctx = ensure(); if (!ctx) return;
    const now = ctx.currentTime;
    [293.66, 369.99, 440.0, 587.33, 739.99, 880.0].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i % 2 === 0 ? 'sine' : 'triangle';
      o.frequency.value = freq;
      const t0 = now + i * 0.11;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.055, t0 + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
      o.connect(g); g.connect(sfxBus);
      o.start(t0); o.stop(now + 3.9);
    });
  });
}
