/**
 * Effects and sounds of the boss events (core fx of src/core/boss.ts, bossatk.ts, shredhall.ts): attack windups
 * get a sound and an orange glow at the hull (the telegraph area itself is drawn by the renderer), weak point hits
 * a gold spark burst, a full meter a heavy break with shake, the tears a spark shower, belt switches a clank, the
 * grinder lip sparks and bites. Reduce motion: fewer sparks, no shake.
 */
import type { FxEvent } from '../core/fx';
import type { Renderer } from './renderer';
import { P } from '../art/palette';
import { BOSS_FX, FOE, SHAKE } from './feel';

const R = Math.random;

export function bossFx(r: Renderer, e: FxEvent): boolean {
  const calm = !!r.settings.calm;
  switch (e.type) {
    case 'bossAtk': {
      if (e.k === 'suctionOn') { r.onSfx('skillWind', { pan: r.pan(e.x, e.y), vol: 0.9, pitch: 0.6 }); return true; }
      r.addLight(e.x, e.y, 90, FOE.hot, Math.min(1.2, e.v));
      r.onSfx(e.k === 'lob' || e.k === 'shrapnel' ? 'laserCharge' : 'telegraph', { pan: r.pan(e.x, e.y), vol: 0.9, pitch: e.k === 'wallCharge' || e.k === 'headbutt' ? 0.7 : 1 });
      return true;
    }
    case 'bossMode':
      if (e.k === 'exposed') { r.ring(e.x, e.y, 2, BOSS_FX.weak, 0.6); r.onSfx('stagger', { pan: r.pan(e.x, e.y), pitch: 0.8 }); }
      return true;
    case 'weakHit': {
      const n = calm ? 2 : 5;
      for (let i = 0; i < n; i++) { const a = e.a + Math.PI + (R() - 0.5) * 1.6, sp = 60 + R() * 120; r.parts.spawn({ x: e.x, y: e.y, z: 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 60 + R() * 80, life: 0.3, frame: 'fx/spark', color: i % 2 ? BOSS_FX.weak : 0xffffff, orient: 1, grav: 400 }); }
      return true;
    }
    case 'weakBreak':
      r.ring(e.x, e.y, 2.6, BOSS_FX.weak, 0.6); r.ring(e.x, e.y, 1.6, P.cyanL, 0.5);
      if (!calm) { r.kick(SHAKE.stagger); r.zoomKick(0.06); }
      r.onSfx('stagger', { pan: r.pan(e.x, e.y), vol: 1, pitch: 0.7 }); r.onRumble(0.9, 300);
      return true;
    case 'bossTear': {
      const n = calm ? 10 : 40, sig = e.c === 1;
      for (let i = 0; i < n; i++) { const a = e.a + (R() - 0.5) * 2.8, sp = 90 + R() * 260; r.parts.spawn({ x: e.x, y: e.y, z: 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 60 + R() * 220, life: 0.6 + R() * 0.6, frame: 'fx/spark', color: i % 3 === 0 ? 0xffffff : sig ? 0xffc23a : P.molten, orient: 1, grav: 380, stretch: 1.3 }); }
      if (!calm) { r.kick(SHAKE.tear * 1.3); r.zoomKick(0.1); }
      r.onSfx(sig ? 'explodeBig' : 'shatter', { pan: r.pan(e.x, e.y) });
      return true;
    }
    case 'belt':
      if (e.k === 'switch') r.onSfx('land', { pan: r.pan(e.x, e.y), vol: 0.6, pitch: 0.6 });
      else r.onSfx('telegraph', { pan: r.pan(e.x, e.y), vol: 0.35, pitch: 1.4 });
      return true;
    case 'grinder': {
      const bite = e.c === 1, n = calm ? 1 : bite ? 8 : 2;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, sp = 80 + R() * 140; r.parts.spawn({ x: e.x + (R() - 0.5) * 16, y: e.y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.4, vz: 80 + R() * 160, life: 0.35 + R() * 0.3, frame: 'fx/spark', color: R() < 0.5 ? P.molten : 0xffe2a0, orient: 1, grav: 520 }); }
      if (bite) { r.onSfx('cut', { pan: r.pan(e.x, e.y), vol: 0.7, pitch: 0.6 }); if (!calm) r.kick(SHAKE.light); }
      return true;
    }
  }
  return false;
}

/** Per frame while the boss sucks: scrap streaks fly into the intake (a frontal cone) */
export function suctionStreaks(r: Renderer, x: number, y: number, face: number, reach: number, half: number): void {
  if (r.settings.calm ? R() > 0.25 : R() > 0.8) return;
  const a = face + (R() * 2 - 1) * half, d = reach * (0.4 + R() * 0.6), sp = d * 2.2;
  r.parts.spawn({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: 3 + R() * 10, vx: -Math.cos(a) * sp, vy: -Math.sin(a) * sp, vz: 10, life: 0.42, frame: 'fx/spark', color: R() < 0.5 ? P.steel : 0xd8dde6, orient: 1, stretch: 1.6 });
}
/** Grinder lip: a steady trickle of sparks along the mouth */
export function lipSparks(r: Renderer, x0: number, x1: number, y: number, dt: number): void {
  const n = BOSS_FX.lipSparks * dt * (r.settings.calm ? 0.3 : 1);
  if (R() > n) return;
  const x = x0 + R() * (x1 - x0), a = -Math.PI / 2 + (R() - 0.5) * 1.6, sp = 50 + R() * 90;
  r.parts.spawn({ x, y, z: 2, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp * 0.3, vz: 60 + R() * 120, life: 0.3 + R() * 0.3, frame: 'fx/spark', color: R() < 0.6 ? P.molten : 0xffe2a0, orient: 1, grav: 520 });
}
