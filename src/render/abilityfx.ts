/**
 * Visuals of the 18 abilities (design 2.8): each one has its own shape, colour accent and timing so it reads at a
 * glance. Player side uses the cool palette (cyan, chrome, electric white, molten gold for heat), enemy casts the
 * furnace palette. Instant shapes come from fx events (cast, quake, explode, beam, slash, abBoom ...); running
 * casts (whirl, field, trap, beam, leap) and summons are drawn every frame from world.casts / world.summons.
 */
import Phaser from 'phaser';
import type { FxEvent } from '../core/fx';
import type { World } from '../core/world';
import type { Proj } from '../core/entities';
import { AK } from '../core/abilities';
import { ABILITY_IDS } from '../data/abilities';
import { P } from '../art/palette';
import type { Renderer } from './renderer';
import type { Sfx } from '../audio/api';

const TAU = Math.PI * 2;
const R = Math.random;
const IDS = new Set<string>(ABILITY_IDS);
/** look of each ability: accent colour (player side), sound family */
interface AbLook { col: number; core: number; sfx: Sfx }
const ELEC = 0xc8e8ff, HEAT = 0xffd08a, STEEL = 0xdfe6ee, SIG = 0xffc23a;
export const AB_LOOK: Record<string, AbLook> = {
  whirl_cut: { col: P.cyan, core: 0xffffff, sfx: 'abBlade' },
  storm_thrust: { col: P.cyanL, core: 0xffffff, sfx: 'abBlade' },
  leap_strike: { col: P.cyan, core: 0xffffff, sfx: 'abHammer' },
  blade_wave: { col: P.cyan, core: 0xffffff, sfx: 'abBlade' },
  quake: { col: STEEL, core: 0xffffff, sfx: 'abHammer' },
  hammer_whirl: { col: STEEL, core: P.cyan, sfx: 'abHammer' },
  leap_smash: { col: STEEL, core: P.cyanL, sfx: 'abHammer' },
  shock_field: { col: ELEC, core: 0xffffff, sfx: 'abField' },
  burst_volley: { col: P.cyan, core: 0xffffff, sfx: 'abGun' },
  overload_beam: { col: P.cyan, core: 0xffffff, sfx: 'abBeam' },
  sentry_drone: { col: P.cyanL, core: 0xffffff, sfx: 'abSummon' },
  stasis_mine: { col: 0x9fe8ff, core: 0xffffff, sfx: 'abTrap' },
  slug_blast: { col: STEEL, core: 0xffffff, sfx: 'abGun' },
  recoil_jump: { col: HEAT, core: 0xffffff, sfx: 'abGun' },
  shrapnel_mine: { col: STEEL, core: P.cyan, sfx: 'abTrap' },
  dragon_breath: { col: HEAT, core: 0xffffff, sfx: 'abFire' },
  maelstrom: { col: SIG, core: P.red, sfx: 'abHammer' },
  scrap_shot: { col: STEEL, core: P.cyan, sfx: 'abGun' },
  rocket_jab: { col: P.cyanL, core: 0xffffff, sfx: 'abHammer' },
  ground_pound: { col: STEEL, core: P.cyan, sfx: 'abHammer' },
  shock_palm: { col: P.cyan, core: 0xffffff, sfx: 'abField' },
  fist_flurry: { col: STEEL, core: P.cyanL, sfx: 'abBlade' },
};
const lookOf = (id: string, team: number): AbLook => {
  const l = AB_LOOK[id] ?? AB_LOOK.whirl_cut;
  return team === 1 ? l : { col: P.hostile, core: P.molten, sfx: l.sfx };
};

/** Events of abilities. Returns true when handled. */
export function abilityEvent(r: Renderer, e: FxEvent): boolean {
  if (!IDS.has(e.k)) return false;
  const team = e.type === 'cast' || e.type === 'shot' ? (e.c === 0xff7a2a ? 0 : 1) : e.type === 'abField' || e.type === 'abTrap' ? (e.y2 | 0) : e.c === 0xff8a2a || e.c === 0xff7a2a ? 0 : 1;
  const L = lookOf(e.k, team), calm = r.settings.calm;
  switch (e.type) {
    case 'cast': {
      r.onSfx(L.sfx, { pan: r.pan(e.x, e.y), pitch: PITCH[e.k] ?? 1 });
      castShape(r, e, L);
      return true;
    }
    case 'slash': { // whirl ticks: one blurred sweep per tick
      const big = e.k === 'hammer_whirl' || e.k === 'maelstrom';
      r.addSlash(e.x, e.y, 8, e.a, e.v * 1.05, 2.2, 1, big ? 1 : 0, L.col, L.core, big ? 0.22 : 0.14);
      if (big && R() < 0.6) for (let i = 0; i < 3; i++) { const a = R() * TAU, d = e.v * (1.2 + R() * 0.6); r.parts.spawn({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, z: 2, vx: -Math.cos(a) * d * 2.5, vy: -Math.sin(a) * d * 2.5, life: 0.35, frame: e.k === 'maelstrom' ? 'fx/spark' : 'fx/dot', color: i ? L.col : L.core, orient: 1, stretch: 1 }); }
      return true;
    }
    case 'quake': case 'explode': {
      if (e.k === 'quake' || e.k === 'slug_blast' || e.k === 'dragon_breath') { coneBurst(r, e, L, calm); return true; }
      blastRing(r, e.x, e.y, e.v, L, e.k === 'leap_smash' ? 3 : 2, calm);
      r.onSfx(e.v > 50 ? 'explodeBig' : 'explode', { pan: r.pan(e.x, e.y) });
      return true;
    }
    case 'beam': {
      r.addBolt(e.x, e.y, 10, e.x2, e.y2, 10, L.col, 1 / 30, 5, true);
      if (R() < 0.5) r.parts.spawn({ x: e.x2, y: e.y2, z: 10, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 120, vz: 60, life: 0.25, frame: 'fx/spark', color: L.core, orient: 1, stretch: 1 });
      r.addLight(e.x2, e.y2, 50, L.col, 0.05);
      return true;
    }
    case 'land': blastRing(r, e.x, e.y, 30, L, 1, calm); r.onSfx('land'); return true;
    case 'spark': r.ring(e.x, e.y, 0.6, L.col, 0.25); return true;
    case 'abField': {
      r.ring(e.x, e.y, e.v / 22, L.col, 0.4);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; r.addBolt(e.x, e.y, 4, e.x + Math.cos(a) * e.v, e.y + Math.sin(a) * e.v, 2, L.col, 0.2, 1); }
      r.onSfx(e.k === 'recoil_jump' ? 'abFire' : 'abField', { pan: r.pan(e.x, e.y) });
      return true;
    }
    case 'abTrap': r.ring(e.x, e.y, 0.5, L.col, 0.25); r.onSfx('abTrap', { pan: r.pan(e.x, e.y), vol: 0.6 }); return true;
    case 'abBoom': {
      if (e.k === 'stasis_mine') {
        for (let i = 0; i < (calm ? 8 : 18); i++) { const a = (i / 18) * TAU; r.parts.spawn({ x: e.x, y: e.y, z: 4, vx: Math.cos(a) * e.v * 3, vy: Math.sin(a) * e.v * 3, vz: 40 + R() * 60, life: 0.6, frame: 'fx/shard', color: i % 2 ? 0x9fe8ff : 0xffffff, orient: 2, spin: 6, drag: 0.2 }); }
        r.ring(e.x, e.y, e.v / 20, 0x9fe8ff, 0.5); r.ring(e.x, e.y, e.v / 30, 0xffffff, 0.3);
        r.onSfx('stateOn', { pitch: 1.8, pan: r.pan(e.x, e.y) });
      } else {
        for (let i = 0; i < (calm ? 10 : 24); i++) { const a = R() * TAU, sp = e.v * (3 + R() * 4); r.parts.spawn({ x: e.x, y: e.y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: R() * 80, life: 0.3 + R() * 0.2, frame: 'fx/shard', color: i % 3 ? L.col : L.core, orient: 1, stretch: 1.5, add: false, grav: 120 }); }
        blastRing(r, e.x, e.y, e.v, L, 1, calm);
        r.onSfx('explode', { pan: r.pan(e.x, e.y) });
      }
      return true;
    }
    case 'shot': return false;
    default: return false;
  }
}
const PITCH: Record<string, number> = { whirl_cut: 1.2, storm_thrust: 1.4, leap_strike: 1.1, blade_wave: 1.3, quake: 0.7, hammer_whirl: 0.8, leap_smash: 0.6, shock_field: 1, burst_volley: 1.2, overload_beam: 0.9, sentry_drone: 1.3, stasis_mine: 1.5, slug_blast: 0.7, recoil_jump: 1, shrapnel_mine: 1.1, dragon_breath: 0.9, maelstrom: 0.55, scrap_shot: 0.85, rocket_jab: 1.2, ground_pound: 0.75, shock_palm: 1.1, fist_flurry: 1.4 };

function castShape(r: Renderer, e: FxEvent, L: AbLook): void {
  const a = e.a;
  switch (e.k) {
    case 'storm_thrust': {
      // long spear of light along aim, then speed lines
      r.addSlash(e.x, e.y, 10, a, 70, 0.2, 1, 3, L.col, L.core, 0.3);
      for (let i = 0; i < 8; i++) { const d = 10 + i * 8, o = (R() - 0.5) * 10; r.parts.spawn({ x: e.x + Math.cos(a) * d - Math.sin(a) * o, y: e.y + Math.sin(a) * d + Math.cos(a) * o, z: 10, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.18, frame: 'fx/spark', color: L.core, orient: 1, stretch: 2.5 }); }
      break;
    }
    case 'burst_volley': case 'scrap_shot': {
      for (let i = -2; i <= 2; i++) { const b = a + i * 0.18; r.parts.spawn({ x: e.x + Math.cos(b) * 10, y: e.y + Math.sin(b) * 10, z: 12, vx: Math.cos(b) * 60, vy: Math.sin(b) * 60, life: 0.12, frame: 'fx/spark', color: L.col, orient: 1, stretch: 2 }); }
      r.addLight(e.x, e.y, 50, L.col, 0.1);
      break;
    }
    case 'leap_strike': case 'leap_smash': {
      // a launch trail from the caster to the landing point
      r.addBolt(e.x, e.y, 6, e.x2 || e.x, e.y2 || e.y, 30, L.col, 0.35, 1.5);
      r.ring(e.x, e.y, 0.6, L.col, 0.25);
      break;
    }
    case 'recoil_jump': r.ring(e.x, e.y, 1, HEAT, 0.3); break;
    case 'sentry_drone': r.addBolt(e.x, e.y, 40, e.x, e.y, 0, L.col, 0.25, 2, true); break;
    case 'overload_beam': r.ring(e.x, e.y, 0.8, L.col, 0.4); r.addLight(e.x, e.y, 80, L.col, 0.4); break;
    case 'maelstrom': r.ring(e.x, e.y, 2.4, SIG, 0.5); r.ring(e.x, e.y, 1.6, P.red, 0.4); break;
    default: r.ring(e.x, e.y, 0.7, L.col, 0.25); break;
  }
}

/** cone shapes (quake: cracks, slug blast: white streaks + kick, dragon breath: molten flames) */
function coneBurst(r: Renderer, e: FxEvent, L: AbLook, calm: boolean): void {
  const a = e.a, rad = e.v, half = Math.max(0.3, (e.x2 || 60) * Math.PI / 360);
  if (e.k === 'quake') {
    for (let k = -2; k <= 2; k++) { const b = a + (k / 2) * half, ex = e.x + Math.cos(b) * rad, ey = e.y + Math.sin(b) * rad; r.addBolt(e.x, e.y, 0, ex, ey, 0, STEEL, 0.6, 2); }
    for (let i = 0; i < (calm ? 8 : 20); i++) { const b = a + (R() - 0.5) * 2 * half, d = R() * rad; r.parts.spawn({ x: e.x + Math.cos(b) * d, y: e.y + Math.sin(b) * d, z: 0, vx: Math.cos(b) * 30, vy: Math.sin(b) * 30, vz: 120 + R() * 140, life: 0.7, frame: 'fx/shard', color: R() < 0.5 ? P.graph4 : STEEL, grav: 480, add: false, orient: 2, spin: 12 }); }
    r.onSfx('slam', { pan: r.pan(e.x, e.y), pitch: 0.8 });
  } else if (e.k === 'dragon_breath') {
    for (let i = 0; i < (calm ? 14 : 34); i++) { const b = a + (R() - 0.5) * 2 * half, sp = rad * (2 + R() * 2.2); r.parts.spawn({ x: e.x + Math.cos(a) * 8, y: e.y + Math.sin(a) * 8, z: 10, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, vz: 20 + R() * 40, life: 0.35 + R() * 0.25, frame: 'fx/glow', color: i % 3 ? HEAT : 0xffffff, s0: 0.25, s1: 0.7, a0: 0.8, drag: 0.15 }); }
    r.addLight(e.x + Math.cos(a) * rad * 0.5, e.y + Math.sin(a) * rad * 0.5, rad * 1.6, HEAT, 0.35);
  } else {
    for (let i = 0; i < (calm ? 10 : 22); i++) { const b = a + (R() - 0.5) * 2 * half, sp = rad * (4 + R() * 4); r.parts.spawn({ x: e.x + Math.cos(a) * 8, y: e.y + Math.sin(a) * 8, z: 10, vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, life: 0.16 + R() * 0.1, frame: 'fx/spark', color: i % 2 ? 0xffffff : L.col, orient: 1, stretch: 3 }); }
    r.parts.spawn({ x: e.x + Math.cos(a) * 12, y: e.y + Math.sin(a) * 12, z: 10, life: 0.1, frame: 'fx/glow', color: 0xffffff, s0: 1.2, s1: 0.3 });
    r.kick(2.5);
    r.onSfx('explodeBig', { pan: r.pan(e.x, e.y), vol: 0.7 });
  }
}

function blastRing(r: Renderer, x: number, y: number, rad: number, L: AbLook, rings: number, calm: boolean): void {
  for (let i = 0; i < rings; i++) r.ring(x, y, (rad / 28) * (1 + i * 0.35), i % 2 ? L.core : L.col, 0.3 + i * 0.12);
  r.parts.spawn({ x, y, z: 6, life: 0.16, frame: 'fx/glow', color: 0xffffff, s0: rad / 30, s1: rad / 50, a0: calm ? 0.35 : 0.85 });
  for (let i = 0; i < (calm ? 6 : 14); i++) { const a = R() * TAU, sp = rad * (2 + R() * 3); r.parts.spawn({ x, y, z: 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: R() * 120, life: 0.3 + R() * 0.3, frame: 'fx/spark', color: i % 2 ? L.col : 0xffffff, orient: 1, stretch: 1 }); }
  r.addLight(x, y, rad * 2.2, L.col, 0.3);
  r.kick(rings > 2 ? 4 : 2);
}

/** Running casts and summons, drawn every frame (g ground layer, gf additive layer) */
export function drawCasts(r: Renderer, w: World, g: Phaser.GameObjects.Graphics, gf: Phaser.GameObjects.Graphics): void {
  const v = r.view, t = r.t;
  for (const c of w.casts) {
    if (!c.alive || !c.started) continue;
    const sx = v.vx(c.x, c.y), sy = v.vy(c.x, c.y), L = lookOf(c.id, c.team);
    const t01 = c.dur > 0 ? Math.min(1, c.t / c.dur) : 0;
    if (c.kind === AK.field) {
      if (c.id === 'recoil_jump' || c.id === 'dragon_breath') {
        // burning ground: molten flickers
        g.fillStyle(HEAT, 0.08 + 0.04 * Math.sin(t * 10)); g.fillCircle(sx, sy, c.radius);
        if (R() < 0.7) { const a = R() * TAU, d = R() * c.radius; r.parts.spawn({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, z: 0, vz: 40 + R() * 40, life: 0.4, frame: 'fx/glowS', color: R() < 0.3 ? 0xffffff : HEAT, s0: 0.7, s1: 0.1 }); }
      } else {
        g.fillStyle(L.col, 0.07 + 0.04 * Math.sin(t * 8)); g.fillCircle(sx, sy, c.radius);
        g.lineStyle(1.5, L.col, 0.75 * (1 - t01 * 0.5)); g.strokeCircle(sx, sy, c.radius);
        if (R() < 0.55) { const a = R() * TAU, d = R() * c.radius, b = a + (R() - 0.5) * 2; r.jagLine(gf, sx + Math.cos(a) * d, sy + Math.sin(a) * d, sx + Math.cos(b) * c.radius, sy + Math.sin(b) * c.radius, L.col, 1, 4); }
      }
    } else if (c.kind === AK.trap) {
      const on = Math.floor(t * (c.armed ? 6 : 2)) % 2 === 0;
      if (c.id === 'stasis_mine') {
        drawHex(g, sx, sy, 4, on ? L.col : P.graph3, 1);
        g.lineStyle(1, L.col, 0.35 + (on ? 0.2 : 0)); g.strokeCircle(sx, sy, c.radius * (0.5 + 0.1 * Math.sin(t * 6)));
      } else {
        g.fillStyle(on ? L.core : P.graph3, 1); g.fillTriangle(sx, sy - 4, sx + 4, sy + 3, sx - 4, sy + 3);
        g.lineStyle(1, L.col, 0.3); g.strokeCircle(sx, sy, c.radius * 0.6);
      }
    } else if (c.kind === AK.whirl) {
      const big = c.id === 'hammer_whirl' || c.id === 'maelstrom', sp = big ? 9 : 16;
      for (let k = 0; k < (big ? 3 : 2); k++) r.arc(gf, sx, sy - 6 - k * 3, c.radius * (1 - k * 0.22), t * sp * (k % 2 ? -1 : 1) + k, big ? 2.6 : 2, k ? L.core : L.col, big ? 3 : 2, 0.8);
      if (c.id === 'maelstrom') { g.fillStyle(P.red, 0.08); g.fillCircle(sx, sy, c.radius * 1.4); }
    } else if (c.kind === AK.beam && c.dur > 0) {
      const ang = c.ang + r.rot, x2 = sx + Math.cos(ang) * c.range, y2 = sy + Math.sin(ang) * c.range;
      const pulse = 0.75 + 0.25 * Math.sin(t * 40);
      gf.lineStyle(Math.max(6, c.radius * 2.2), L.col, 0.22 * pulse); gf.lineBetween(sx, sy - 10, x2, y2 - 10);
      gf.lineStyle(Math.max(3, c.radius), L.col, 0.7 * pulse); gf.lineBetween(sx, sy - 10, x2, y2 - 10);
      gf.lineStyle(1.5, 0xffffff, 1); gf.lineBetween(sx, sy - 10, x2, y2 - 10);
      for (let k = 1; k < 4; k++) { const f = ((t * 3 + k / 3) % 1); gf.lineStyle(1, 0xffffff, 0.6 * (1 - f)); gf.strokeCircle(sx + (x2 - sx) * f, sy - 10 + (y2 - sy) * f, 3 + f * 4); }
    } else if (c.kind === AK.leap && c.stage === 0) {
      gf.lineStyle(1, L.col, 0.6); gf.strokeCircle(v.vx(c.tx, c.ty), v.vy(c.tx, c.ty), 8 + 3 * Math.sin(t * 20));
    }
  }
  for (const m of w.summons) {
    if (!m.alive) continue;
    const sx = v.vx(m.x, m.y), sy = v.vy(m.x, m.y) - 16 - Math.sin(t * 4 + m.idx) * 2, col = m.team === 1 ? P.cyanL : P.hostile;
    g.fillStyle(0x000000, 0.35); g.fillEllipse(sx, sy + 16, 10, 4);
    drawHex(gf, sx, sy, 4, col, 1);
    r.arc(gf, sx, sy, 7, t * 6, 2, col, 1, 0.8);
    g.fillStyle(0xffffff, 1); g.fillRect(sx - 1, sy - 1, 2, 2);
  }
}

function drawHex(g: Phaser.GameObjects.Graphics, x: number, y: number, s: number, col: number, a: number): void {
  g.fillStyle(col, a); g.beginPath();
  for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU; if (i) g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s * 0.8); else g.moveTo(x + Math.cos(b) * s, y + Math.sin(b) * s * 0.8); }
  g.closePath(); g.fillPath();
}

/** Look of an ability projectile; false = the default projectile look */
export function abilityProj(q: Proj, im: Phaser.GameObjects.Image, ang: number, t: number): boolean {
  if (q.ability < 0 || q.team !== 1) return false;
  const id = ABILITY_IDS[q.ability];
  switch (id) {
    case 'blade_wave': im.setFrame('fx/ring').setScale(q.r / 22, q.r / 12).setRotation(ang).setTint(P.cyanL).setAlpha(0.95); return true;
    case 'burst_volley': im.setFrame('fx/spark').setScale(1.6, 0.9).setRotation(ang).setTint(P.cyan).setAlpha(1); return true;
    case 'scrap_shot': im.setFrame('fx/shard').setScale(1.3).setRotation(t * 18).setTint(STEEL).setAlpha(1); return true;
    default: return false;
  }
}
