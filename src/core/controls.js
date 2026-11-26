import nipplejs from 'nipplejs';
// WASD / flechas / joystick táctil con inercia orgánica y balanceo suave de pasos; arrastrar para mirar; toque = onTap.
export function Controls(cam, el, onTap) {
  const k = {}, mv = { x: 0, y: 0 }, vel = { x: 0, z: 0 };
  let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0, last = null, dist = 0, stepPhase = 0;

  const clearKeys = () => { for (const c in k) k[c] = 0; last = null; };
  addEventListener('keydown', e => (k[e.code] = 1));
  addEventListener('keyup', e => (k[e.code] = 0));
  addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });

  el.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; dist = 0; }, { passive: true });
  el.addEventListener('pointermove', e => {
    if (!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    last = [e.clientX, e.clientY]; dist += Math.abs(dx) + Math.abs(dy);
    targetYaw -= dx * 0.0046;
    targetPitch = Math.max(-1.15, Math.min(1.15, targetPitch - dy * 0.0046));
  }, { passive: true });
  addEventListener('pointerup', e => { if (last && dist < 6 && e.target === el) onTap(e.clientX, e.clientY); last = null; }, { passive: true });
  addEventListener('pointercancel', clearKeys, { passive: true });

  if (matchMedia('(pointer:coarse)').matches) {
    const j = nipplejs.create({ zone: document.querySelector('#joy'), mode: 'static', position: { left: '85px', bottom: '85px' } });
    j.on('move', (_, d) => { mv.x = d.vector.x; mv.y = d.vector.y; });
    j.on('end', () => { mv.x = mv.y = 0; });
  }

  return {
    look(y, p = 0) { yaw = targetYaw = y; pitch = targetPitch = p; vel.x = vel.z = 0; },
    update(dt, room) {
      const rotLerp = Math.min(1, dt * 14);
      yaw += (targetYaw - yaw) * rotLerp;
      pitch += (targetPitch - pitch) * rotLerp;

      let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + mv.y;
      let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + mv.x;
      // Normalizar diagonal para no caminar 41% más rápido en diagonal
      const mag = Math.hypot(f, s);
      if (mag > 1) { f /= mag; s /= mag; }

      const tx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * 4.6;
      const tz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * 4.6;

      const moveLerp = Math.min(1, dt * 8.5);
      vel.x += (tx - vel.x) * moveLerp;
      vel.z += (tz - vel.z) * moveLerp;

      const p = cam.position;
      p.x += vel.x * dt;
      p.z += vel.z * dt;
      room.limit?.(p);

      const speed = Math.hypot(vel.x, vel.z);
      let bob = 0;
      if (speed > 0.25) {
        stepPhase += dt * (4.5 + speed * 0.9);
        bob = Math.sin(stepPhase) * 0.032 * Math.min(1, speed / 4);
      }
      p.y = (room.ground?.(p.x, p.z) ?? 0) + 1.7 + bob;
      cam.rotation.set(pitch, yaw, 0, 'YXZ');
    },
  };
}
