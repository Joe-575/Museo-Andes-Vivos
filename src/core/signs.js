import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { sfxAnswer } from './ambience.js';

// Pregunta curatorial por un signo del guion; devuelve true si es la primera vez que se cataloga.
export async function classify(ctx, room, id) {
  const s = ctx.guion[room].signos.find(x => x.id === id);
  if (!s) return false;
  if (ctx.bit.has(id)) { ctx.ui.panel(s.explicacion); return false; }
  const r = await ctx.ui.ask(s.pregunta, s.opciones, { correct: s.correcta });
  if (r == null) return false;
  const ok = r === s.correcta;
  record(ctx, id, ok, s.explicacion);
  return true;
}

export function record(ctx, id, ok, explicacion = '') {
  sfxAnswer(ok);
  ctx.bit.add(id, ok);
  ctx.ui.toast(ok ? 'Signo catalogado · +100 pts' : 'Registro completado · +50 pts');
  if (explicacion) ctx.ui.panel((ok ? 'Lectura precisa. ' : 'Nota curatorial. ') + explicacion, { tone: ok ? 'good' : 'bad' });
}

// Etiqueta curatorial discreta (se atenúa por distancia y bordes del encuadre).
export function label(text, { near = 8.5, kind = 'info' } = {}) {
  const d = document.createElement('div');
  d.className = `lbl ${kind}`;
  d.textContent = text;
  const o = new CSS2DObject(d);
  o.userData.near = near;
  return o;
}
