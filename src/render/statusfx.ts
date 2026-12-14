/**
 * The seven states on enemies (design 2.7), each with its own motion so it reads without colour too:
 * burn = flames rising, shock = crackling bolts, frost = ice crystals (frozen: white-blue body),
 * corrosion = dripping acid, concussion = orbiting dashes, hack = scanline glitch, leak = falling drops.
 * A row of state pips above the enemy shows stacks. Called per visible enemy; spawns are rate limited.
 */
import Phaser from 'phaser';
import type { Enemy } from '../core/entities';
import type { Renderer } from './renderer';
import { STATE_COL } from './combatfx';

const TAU = Math.PI * 2;
const R = Math.random;
const ORDER = ['burn', 'shock', 'frost', 'corrosion', 'concussion', 'hack', 'leak'] as const;

/** Body tint for the dominant visible state (0 = none): frost/frozen, hack */
export function stateTint(e: Enemy): number {
  if (e.stN[2] > 0 && e.stun > 0) return 0xcff6ff;
  if (e.stN[2] > 0) return 0xb8e4ff;
  if (e.stN[5] > 0) return 0xbfffe0;
  return 0;
}

export function drawStates(r: Renderer, e: Enemy, sx: number, sy: number, z: number, top: number, g: Phaser.GameObjects.Graphics, gt: Phaser.GameObjects.Graphics, dt: number): void {
  let pips = 0;
  for (let i = 0; i < 7; i++) if (e.stN[i] > 0) pips++;
  if (!pips) return;
  const t = r.t, cy = sy - z - 12, rr = Math.max(5, e.r);
  const k = Math.min(1, dt * 60);
  // pips: one coloured mark per state, a bar per stack (max 5)
  let x0 = sx - (pips * 5) / 2;
  for (let i = 0; i < 7; i++) {
    const n = e.stN[i];
    if (!n) continue;
    const c = STATE_COL[ORDER[i]];
    gt.fillStyle(0x05060c, 0.85).fillRect(x0 - 0.5, top - 9.5, 5, 5);
    gt.fillStyle(c, 1).fillRect(x0, top - 9, 4, 4);
    for (let s = 0; s < Math.min(5, n); s++) gt.fillStyle(c, 0.9).fillRect(x0 + s, top - 4, 0.6, 1.4);
    x0 += 5;
  }
  if (r.settings.calm && R() > 0.4) return;
  if (e.stN[0] && R() < 0.5 * k) r.parts.spawn({ x: e.x + (R() - 0.5) * rr, y: e.y + (R() - 0.5) * rr, z: z + 4 + R() * 10, vz: 40 + R() * 30, life: 0.45, frame: 'fx/glowS', color: R() < 0.3 ? 0xffd08a : STATE_COL.burn, s0: 0.7, s1: 0.1 });
  if (e.stN[1] && R() < 0.35 * k) { const a = R() * TAU; r.jagLine(g, sx, cy, sx + Math.cos(a) * (rr + 7), cy + Math.sin(a) * (rr + 7), STATE_COL.shock, 1, 3); }
  if (e.stN[2]) { if (R() < 0.15 * k) r.parts.spawn({ x: e.x + (R() - 0.5) * rr * 1.5, y: e.y + (R() - 0.5) * rr, z: z + R() * 16, life: 0.6, frame: 'fx/shard', color: STATE_COL.frost, s0: 0.7, s1: 0.4, orient: 2, spin: 2 }); }
  if (e.stN[3] && R() < 0.25 * k) r.parts.spawn({ x: e.x + (R() - 0.5) * rr, y: e.y + (R() - 0.5) * rr * 0.6, z: z + 8 + R() * 8, vz: -10, life: 0.6, frame: 'fx/dot', color: STATE_COL.corrosion, s0: 1, s1: 0.6, grav: 160, add: false });
  if (e.stN[4]) for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; gt.fillStyle(STATE_COL.concussion, 0.9).fillRect(sx + Math.cos(a) * 7 - 1.5, top - 13 + Math.sin(a) * 2, 3, 1); }
  if (e.stN[5] && Math.floor(t * 12) % 3 === 0) { const y = cy - 8 + ((t * 40) % 16); g.lineStyle(1, STATE_COL.hack, 0.7); g.lineBetween(sx - rr - 2, y, sx + rr + 2, y); }
  if (e.stN[6] && R() < 0.3 * k) r.parts.spawn({ x: e.x + (R() - 0.5) * rr, y: e.y, z: z + 6 + R() * 10, life: 0.5, frame: 'fx/dot', color: STATE_COL.leak, s0: 0.9, s1: 0.5, grav: 260, add: false });
}
