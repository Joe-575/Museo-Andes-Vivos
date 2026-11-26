import { Howl } from 'howler';
import { sub, audioBtn } from './ui.js';
import { setDucking } from './ambience.js';

let cur = null, tok = 0, pauseTimer = null;
let lines = [], replayLines = [], idx = 0, charOffset = 0, lastBoundary = 0;
let state = 'idle', pausedHowl = false;
let preferredVoice = null;

const syncUI = s => {
  state = s;
  setDucking(s === 'playing');
  audioBtn(lines.length || replayLines.length ? s : null, toggle);
};

// Selecciona la mejor voz neural o latinoamericana disponible como respaldo si aún no existen los MP3 de ElevenLabs.
function pickSpanishVoice() {
  if (preferredVoice) return preferredVoice;
  const voices = speechSynthesis.getVoices?.() || [];
  if (!voices.length) return null;
  const es = voices.filter(v => /^es[-_]/i.test(v.lang));
  if (!es.length) return null;
  const score = v => {
    let s = 0;
    if (/natural|neural|online|google|premium/i.test(v.name)) s += 50;
    if (/es-(EC|CO|MX|PE|419|US)/i.test(v.lang)) s += 30;
    if (/es-ES/i.test(v.lang)) s += 10;
    if (/luis|andrea|gonzalo|jorge|dalia|salome|alvaro/i.test(v.name)) s += 20;
    return s;
  };
  es.sort((a, b) => score(b) - score(a));
  preferredVoice = es[0];
  return preferredVoice;
}
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.onvoiceschanged = () => { preferredVoice = null; pickSpanishVoice(); };
}

function clearTimers() {
  if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
}

export function stop(clearAll = false) {
  tok++;
  clearTimers();
  pausedHowl = false;
  if (cur) { cur.stop(); cur = null; }
  speechSynthesis.cancel();
  sub('');
  idx = 0; charOffset = 0; lastBoundary = 0;
  if (clearAll) { lines = []; replayLines = []; }
  else if (replayLines.length) { lines = replayLines.slice(); }
  syncUI('idle');
}

function playCurrent() {
  if (idx >= lines.length) {
    lines = replayLines.slice();
    idx = 0; charOffset = 0; lastBoundary = 0;
    sub(''); syncUI('idle');
    return;
  }
  const line = lines[idx];
  const fullSpeech = line.habla || line.texto;
  const remainingSpeech = fullSpeech.slice(charOffset).trim() || fullSpeech;
  const my = ++tok;
  syncUI('playing');
  sub(line.texto);

  const nextLine = () => {
    if (my !== tok) return;
    const gap = idx < lines.length - 1 ? (line.pausaMs ?? 450) : 0;
    idx++; charOffset = 0; lastBoundary = 0;
    if (gap > 0) {
      pauseTimer = setTimeout(() => {
        if (my === tok && state === 'playing') playCurrent();
      }, gap);
    } else {
      playCurrent();
    }
  };

  const speakTTS = () => {
    if (my !== tok) return;
    cur = null;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(remainingSpeech);
    const voice = pickSpanishVoice();
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    else { u.lang = 'es-EC'; }
    u.rate = 0.94;
    u.pitch = 0.96;
    lastBoundary = charOffset;
    u.onboundary = e => {
      if (my === tok && typeof e.charIndex === 'number') {
        lastBoundary = charOffset + e.charIndex;
      }
    };
    u.onend = () => { if (my === tok && state === 'playing') nextLine(); };
    u.onerror = () => { if (my === tok && state === 'playing') nextLine(); };
    speechSynthesis.speak(u);
  };

  // Si se pausó a mitad de una locución del navegador, retoma desde la palabra exacta.
  if (charOffset > 0) {
    speakTTS();
    return;
  }

  cur = new Howl({
    src: [`audio/${line.id}.mp3`],
    html5: true,
    volume: 1.0,
    onend: nextLine,
    onloaderror: speakTTS,
    onplayerror: speakTTS,
  });
  cur.play();
}

// Carga una secuencia de líneas. Si isIntro=true la guarda como narración base de la sala para poder repetirla.
export function sequence(newLines, { autoPlay = true, isIntro = false } = {}) {
  tok++;
  clearTimers();
  pausedHowl = false;
  if (cur) { cur.stop(); cur = null; }
  speechSynthesis.cancel();
  const valid = (newLines || []).filter(Boolean);
  if (isIntro || !replayLines.length) replayLines = valid.slice();
  lines = valid.slice();
  idx = 0; charOffset = 0; lastBoundary = 0;
  if (!lines.length) { sub(''); syncUI('idle'); return; }
  if (autoPlay) playCurrent();
  else { sub(''); syncUI('idle'); }
}

export function toggle() {
  if (!lines.length && replayLines.length) lines = replayLines.slice();
  if (!lines.length) return;
  if (state === 'playing') {
    // Pausar guardando la palabra o segundo exacto donde se quedó
    tok++;
    clearTimers();
    syncUI('paused');
    if (cur && cur.playing()) {
      cur.pause();
      pausedHowl = true;
    } else {
      charOffset = lastBoundary;
      speechSynthesis.cancel();
    }
  } else if (state === 'paused') {
    // Continuar desde donde se quedó
    if (pausedHowl && cur) {
      pausedHowl = false;
      syncUI('playing');
      cur.play();
    } else {
      playCurrent();
    }
  } else {
    // Reproducir de nuevo desde el inicio de la sala
    lines = replayLines.slice();
    idx = 0; charOffset = 0; lastBoundary = 0;
    playCurrent();
  }
}
