const $ = s => document.querySelector(s);
const el = (tag, p = {}, ...kids) => { const e = Object.assign(document.createElement(tag), p); e.append(...kids); return e; };
const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Subtítulos ----------
let ccOn = true;
export const sub = t => { const e = $('#sub'); e.textContent = t || ''; e.hidden = !t || !ccOn; };
export const toggleCC = () => { ccOn = !ccOn; if (!ccOn) $('#sub').hidden = true; else if ($('#sub').textContent) $('#sub').hidden = false; return ccOn; };

// ---------- HUD visibilidad ----------
export const showHud = on => {
  $('#hud-left').hidden = !on;
  $('#hud-right').hidden = !on;
  if (!on) $('#journey').hidden = true;
};

// ---------- Transiciones visuales diferenciadas ----------
export const transitionIn = (kind = 'aperture', { code = '', label = '' } = {}) => {
  const tr = $('#transition');
  tr.dataset.kind = kind;
  tr.querySelector('.t-code').textContent = code;
  tr.querySelector('.t-label').textContent = label;
  void tr.offsetWidth;
  tr.classList.add('on');
};

export const transitionOut = () => {
  const tr = $('#transition');
  tr.classList.remove('on');
};

// ---------- Título curatorial de sala ----------
export const title = (t, { kicker = '', concept = '' } = {}) => {
  const e = $('#title');
  let main = t, kick = kicker;
  if (!kick && t.includes(' · ')) { [kick, main] = t.split(' · '); }
  e.replaceChildren(
    el('small', { textContent: kick }),
    el('strong', { textContent: main }),
    el('span', { textContent: concept }),
  );
  e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
  document.body.classList.add('cine');
  clearTimeout(title._t); title._t = setTimeout(() => document.body.classList.remove('cine'), 3400);
};

// ---------- Contador ----------
export const count = n => {
  const pad = String(n).padStart(2, '0');
  $('#count').textContent = `${pad} / 18`;
  $('#count').title = `Signos catalogados: ${n} de 18`;
  bump($('#count'));
};
const bump = e => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };

// ---------- Panel curatorial ----------
let tm;
export const panel = (t, { tone = '' } = {}) => {
  const e = $('#panel');
  clearTimeout(tm);
  if (!t) { e.hidden = true; return; }
  e.className = tone;
  e.replaceChildren(
    el('div', { className: 'ptxt', textContent: t }),
    el('button', { className: 'x', textContent: '×', ariaLabel: 'Cerrar', onclick: () => (e.hidden = true) })
  );
  e.hidden = false; bump(e);
  tm = setTimeout(() => (e.hidden = true), Math.max(7600, t.length * 65));
};

// ---------- Modal genérico con feedback ----------
let cancelAsk = null;
export const closeAsk = () => { if (cancelAsk) cancelAsk(); };
const openModal = (kind, build) => new Promise(res => {
  const m = $('#ask');
  if (!m.hidden) return res(null);
  $('#panel').hidden = true;
  const done = v => { cancelAsk = null; m.hidden = true; m.className = ''; res(v); };
  cancelAsk = () => done(null);
  m.className = kind;
  m.replaceChildren(...build(done), el('button', { className: 'x', textContent: '×', ariaLabel: 'Cerrar', onclick: () => done(null) }));
  m.hidden = false;
});

const feedback = async (m, ok) => {
  m.classList.add(ok ? 'good' : 'bad');
  flash(ok ? '#67b887' : '#c9624c', 380, ok ? 0.14 : 0.18);
  await wait(ok ? 850 : 1250);
};

export const ask = (q, opts, { correct, kicker = 'Lectura del signo' } = {}) => openModal('quiz', done => {
  const btns = opts.map((o, i) => el('button', {
    className: 'opt', innerHTML: `<b>${'ABCDE'[i]}</b>${o}`,
    onclick: async () => {
      if (correct == null) return done(o);
      btns.forEach(b => (b.disabled = true));
      const ok = o === correct;
      btns.forEach((b, j) => { if (opts[j] === correct) b.classList.add('right'); else if (b === btns[i]) b.classList.add('wrong'); });
      await feedback($('#ask'), ok);
      done(o);
    },
  }));
  return [el('small', { className: 'kick', textContent: kicker }), el('p', { textContent: q }), el('div', { className: 'opts' }, ...btns)];
});

export const order = (q, items, { kicker = 'Lectura diacrónica' } = {}) => openModal('order', done => {
  const picked = [];
  const slots = el('div', { className: 'slots' });
  const pool = el('div', { className: 'pool' });
  const check = el('button', { className: 'go', textContent: 'Comprobar', disabled: true });
  const redraw = () => {
    slots.replaceChildren(...items.map((_, i) => el('div', { className: 'slot' + (picked[i] ? ' on' : ''), innerHTML: `<b>${i + 1}</b>${picked[i] ?? ''}` })));
    check.disabled = picked.length !== items.length;
  };
  shuffle(items).forEach(t => {
    const b = el('button', { className: 'chip', textContent: t });
    b.onclick = () => {
      const k = picked.indexOf(t);
      if (k >= 0) { picked.splice(k, 1); b.classList.remove('used'); } else { picked.push(t); b.classList.add('used'); }
      redraw();
    };
    pool.append(b);
  });
  check.onclick = async () => {
    check.disabled = true;
    const ok = picked.every((t, i) => t === items[i]);
    [...slots.children].forEach((s, i) => s.classList.add(picked[i] === items[i] ? 'right' : 'wrong'));
    await feedback($('#ask'), ok);
    done({ ok, order: picked.slice() });
  };
  redraw();
  return [el('small', { className: 'kick', textContent: kicker }), el('p', { textContent: q }), slots, pool, check];
});

export const match = (q, items, categories, { kicker = 'Clasificación semiótica' } = {}) => openModal('match', done => {
  const choice = new Array(items.length).fill(null);
  const check = el('button', { className: 'go', textContent: 'Comprobar', disabled: true });
  const rows = items.map((it, i) => {
    const seg = categories.map(c => el('button', {
      className: 'seg', textContent: c,
      onclick: () => { choice[i] = c; seg.forEach(s => s.classList.toggle('sel', s.textContent === c)); check.disabled = choice.includes(null); },
    }));
    return el('div', { className: 'row' }, el('span', { className: 'it', textContent: it.text }), el('div', { className: 'segs' }, ...seg));
  });
  check.onclick = async () => {
    check.disabled = true;
    const results = rows.map((r, i) => {
      const ok = choice[i] === items[i].answer;
      r.classList.add(ok ? 'right' : 'wrong');
      return ok;
    });
    const n = results.filter(Boolean).length;
    await feedback($('#ask'), n === items.length);
    done({ ok: n === items.length, correct: n, total: items.length, results });
  };
  return [el('small', { className: 'kick', textContent: kicker }), el('p', { textContent: q }), el('div', { className: 'rows' }, ...rows), check];
});

// ---------- Efectos de pantalla ----------
export const flash = (color = '#fff', ms = 480, opacity = 0.28) => {
  const f = $('#flash');
  f.style.transition = 'none'; f.style.background = color; f.style.opacity = opacity;
  void f.offsetWidth;
  f.style.transition = `opacity ${ms}ms ease-out`; f.style.opacity = 0;
};
export const toast = (text, ms = 2600) => {
  const box = $('#toasts');
  while (box.children.length >= 2) box.firstChild.remove();
  const t = el('div', { className: 'toast', textContent: text });
  box.append(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 420);
};
export const theme = ({ accent = '#b89258', accent2, fade = '#141210' } = {}) => {
  const r = document.documentElement.style;
  r.setProperty('--accent', accent);
  r.setProperty('--accent2', accent2 || accent);
  r.setProperty('--fade', fade);
};

// ---------- Controles de sala ----------
export const lenses = (on, cb, active = 'cientifico') => {
  const e = $('#lenses');
  e.hidden = !on;
  const sync = sel => [...e.querySelectorAll('button')].forEach(b => b.classList.toggle('selected', b.dataset.l === sel));
  sync(active);
  e.onclick = ev => {
    const l = ev.target.dataset.l;
    if (!l) return;
    sync(l);
    cb(l);
  };
};
export const action = (label, cb) => {
  const b = $('#action-btn');
  b.hidden = !label; b.textContent = label || ''; b.onclick = cb || null;
};

export const profile = (stats, { onClose, onRestart } = {}) => {
  const box = $('#profile');
  if (!stats) { box.hidden = true; return; }
  const { total, ok, score = 0, maxScore = 1800 } = stats;
  const pct = total ? Math.round((ok / total) * 100) : 0;
  let rango = 'Lector en Formación';
  let desc = 'Has iniciado la lectura semiótica de los Andes, conectando fenómenos geológicos con su expresión cultural y técnica.';
  if (total >= 15 && pct >= 80) {
    rango = 'Curador y Lector Experto de los Andes';
    desc = 'Dominas la lectura completa de la exposición: distingues con rigor índices, íconos, símbolos, metalenguaje, retórica visual y memoria colectiva.';
  } else if (total >= 9 && pct >= 60) {
    rango = 'Intérprete de la Cordillera';
    desc = 'Articulas con solvencia las miradas científica, estructural y cultural sobre los volcanes y sismos del Ecuador.';
  }
  box.innerHTML = `
    <span class="badge">Bitácora Curatorial · ${score} / ${maxScore} pts · Museo Andes Vivos</span>
    <h2>${rango}</h2>
    <div class="meter"><i style="width:${Math.round((score / maxScore) * 100)}%"></i></div>
    <p><strong>Signos catalogados:</strong> ${total} de 18 &nbsp;·&nbsp; <strong>Precisión al primer intento:</strong> ${ok} (${pct}%)</p>
    <p>${desc}</p>
    <ul>
      <li><strong>00 · El Umbral:</strong> Tríada de Charles S. Peirce (ícono, índice, símbolo).</li>
      <li><strong>01 · Gigantes de Fuego:</strong> Saussure (significante y significado), denotación, connotación y metáfora.</li>
      <li><strong>02 · Cuando la Tierra Habló:</strong> Sincronía, diacronía y archivo sísmico nacional (1868–2016).</li>
      <li><strong>03 · Guardianes de la Montaña:</strong> Signo triádico y metalenguaje geofísico (IG-EPN / USGS).</li>
      <li><strong>04 · Ingeniería que Resiste:</strong> Retórica visual (antítesis), iconografía INEN/ISO y función apelativa.</li>
      <li><strong>05 · Ecuador se Levanta:</strong> Mito cultural del Chimborazo, memoria solidaria y ucronía preventiva.</li>
    </ul>
    <div class="actions">
      <button id="prof-close">Continuar en el archivo</button>
      <button id="prof-restart" class="sec">Regresar al Umbral</button>
    </div>`;
  box.querySelector('#prof-close').onclick = () => { box.hidden = true; onClose?.(); };
  box.querySelector('#prof-restart').onclick = () => { box.hidden = true; onRestart?.(); };
  box.hidden = false;
};

export const nav = ({ prev, next, nextLabel } = {}) => {
  const bPrev = $('#prev'), bNext = $('#next');
  bPrev.hidden = !prev; bPrev.onclick = prev || null;
  bNext.hidden = !next; bNext.onclick = next || null;
  bNext.textContent = nextLabel || 'Siguiente sala →';
};

const AUDIO_LABELS = { playing: '⏸', paused: '▶', idle: '♪' };
const AUDIO_TITLES = { playing: 'Pausar audioguía', paused: 'Reanudar audioguía', idle: 'Escuchar audioguía' };
export const audioBtn = (state, onClick) => {
  const b = $('#audio-btn');
  if (!state) { b.hidden = true; return; }
  b.hidden = false;
  b.dataset.state = state;
  b.textContent = AUDIO_LABELS[state] || AUDIO_LABELS.idle;
  b.title = AUDIO_TITLES[state] || AUDIO_TITLES.idle;
  if (onClick) b.onclick = onClick;
};

export const hint = (text, x, y) => {
  const h = $('#hint');
  if (!text) { h.hidden = true; return; }
  h.textContent = text; h.hidden = false;
  if (x != null) { h.style.left = `${x + 16}px`; h.style.top = `${y + 18}px`; h.classList.add('follow'); }
  else h.classList.remove('follow');
};

const STOPS = [
  ['umbral', '00'], ['sala1', '01'], ['sala2', '02'], ['sala3', '03'], ['sala4', '04'], ['sala5', '05'], ['bitacora', 'Archivo'],
];
const STOP_TITLES = {
  umbral: '00 · El Umbral',
  sala1: '01 · Gigantes de Fuego',
  sala2: '02 · Cuando la Tierra Habló',
  sala3: '03 · Guardianes de la Montaña',
  sala4: '04 · Ingeniería que Resiste',
  sala5: '05 · Ecuador se Levanta',
  bitacora: '06 · Gabinete de Archivo (Bitácora)',
};
export const journey = (current, visited, onJump) => {
  const navEl = $('#journey');
  navEl.hidden = false;
  const curIdx = STOPS.findIndex(([id]) => id === current);
  navEl.replaceChildren(...STOPS.map(([id, label], idx) => {
    const b = document.createElement('button');
    b.textContent = id === current && id.startsWith('sala') ? `Sala ${label}` : label;
    b.title = STOP_TITLES[id];
    const seen = visited.has(id) || id === current || id === 'bitacora';
    if (id === current) b.className = 'active';
    else if (seen) b.className = 'visited';
    b.disabled = !seen || id === current;
    b.onclick = () => onJump(id, idx > curIdx ? 1 : -1);
    return b;
  }));
};
