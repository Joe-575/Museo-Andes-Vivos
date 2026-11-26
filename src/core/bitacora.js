import { count } from './ui.js';
const d = {};
export const has = id => id in d;
export const get = id => d[id];
export const add = (id, ok) => { d[id] = ok; count(Object.keys(d).length); };
export const stats = () => {
  const keys = Object.keys(d);
  const total = keys.length;
  const ok = keys.filter(k => d[k]).length;
  const score = ok * 100 + (total - ok) * 50;
  return { total, ok, score, maxScore: 1800 };
};
export const roomBreakdown = guion => {
  const order = [
    ['umbral', 'Umbral', 'Tríada de Peirce'],
    ['sala1', 'Sala 1', 'Gigantes de Fuego'],
    ['sala2', 'Sala 2', 'Cuando la Tierra Habló'],
    ['sala3', 'Sala 3', 'Guardianes IG-EPN'],
    ['sala4', 'Sala 4', 'Ingeniería que Resiste'],
    ['sala5', 'Sala 5', 'Ecuador se Levanta'],
  ];
  return order.map(([id, short, sub]) => {
    const signos = guion[id]?.signos || [];
    let read = 0, ok = 0;
    signos.forEach(s => {
      if (s.id in d) { read++; if (d[s.id]) ok++; }
    });
    const pts = ok * 100 + (read - ok) * 50;
    return { id, short, sub, read, total: signos.length, ok, pts, maxPts: signos.length * 100 };
  });
};
