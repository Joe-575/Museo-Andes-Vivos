import * as THREE from 'three';
// Color con intensidad > 1.
export const glow = (hex, i = 2) => new THREE.Color(hex).multiplyScalar(i);

// Textura redonda y difusa compartida (marcada con keep para no destruirla al cambiar de sala).
let dot;
export const softDot = () => {
  if (dot) return dot;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.38, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  dot.userData.keep = true;
  return dot;
};

// Partículas que suben desde "origin" y reaparecen al llegar a "height" (humo, ceniza, chispas, faroles).
export function emitter({ n = 200, color = 0xffffff, size = 0.2, speed = 1, spread = 1, height = 5, add = false, opacity, origin = [0, 0, 0] }) {
  const pos = new Float32Array(n * 3), vel = new Float32Array(n);
  const reset = i => {
    pos[i * 3] = origin[0] + (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = origin[1];
    pos[i * 3 + 2] = origin[2] + (Math.random() - 0.5) * spread;
  };
  for (let i = 0; i < n; i++) {
    reset(i);
    pos[i * 3 + 1] += (speed >= 0 ? 1 : -1) * Math.random() * height;
    vel[i] = 0.6 + Math.random() * 0.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: softDot(), transparent: true,
    opacity: opacity ?? (add ? 0.92 : 0.48),
    depthWrite: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  points.frustumCulled = false;
  const update = dt => {
    for (let i = 0; i < n; i++) {
      pos[i * 3 + 1] += speed * vel[i] * dt;
      pos[i * 3] += (Math.random() - 0.5) * 0.012 * spread;
      if (speed >= 0 ? pos[i * 3 + 1] - origin[1] > height : origin[1] - pos[i * 3 + 1] > height) reset(i);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { points, update };
}
