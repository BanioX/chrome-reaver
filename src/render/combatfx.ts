/**
 * Combat feel of phase 2 (design 2.4-2.7, 7): layer-coloured impacts, pooled damage numbers by layer and type,
 * crit emphasis, breaks, stagger, parry, reflection, tear-off moment, charged shots, states, combinations, drops.
 * Called by Renderer.handle for every fx event; returns true when the event is handled here.
 */
import type { FxEvent } from '../core/fx';
import { HF } from '../core/types/combat';
import { RARITIES } from '../core/types/ids';
import { P, RARITY } from '../art/palette';
import { t } from '../i18n';
import type { Renderer } from './renderer';
import { LAYER_COL, LAYER_CSS, TYPE_CSS, SHAKE, TEAR, OWN, FOE } from './feel';

const TAU = Math.PI * 2;
const R = Math.random;
/** colour of every state (enemy overlays and number labels) */
export const STATE_COL: Record<string, number> = { burn: 0xff7a2a, shock: 0xb8a8ff, frost: 0x9fe8ff, corrosion: 0x9be05a, concussion: 0xf0d0a0, hack: 0x7fffb0, leak: 0xdfe8f0, frozen: 0xcff6ff };
const COMBO_COL: Record<string, number> = { shatter: 0xcff6ff, short_circuit: 0xc8b8ff, deflagration: 0xff9a3a, thermal_shock: 0xffffff, creeping_current: 0xb8d8ff, system_crash: 0x7fffb0 };

/** the number of the last hit, recoloured by its layer events that follow in the same drain */
let lastNum: { id: number; best: number } = { id: -2, best: 0 };

export function combatFx(r: Renderer, e: FxEvent): boolean {
  const calm = r.settings.calm;
  switch (e.type) {
    case 'hit': case 'crit': {
      if (e.k === 'player') return true;
      const crit = e.type === 'crit', dot = (e.x2 & HF.DOT) !== 0, heavy = (e.x2 & (HF.HEAVY | HF.ENDER | HF.SMASH | HF.PARRY | HF.TEAR)) !== 0;
      const type = TYPE_CSS[e.y2 | 0] ?? '#ffffff';
      if (dot) { r.dmgText(e.x, e.y, e.z + 4, e.v, type, false, '', '#05060c', 0.8); lastNum.id = -2; return true; }
      const d = r.dmgText(e.x, e.y, e.z + 6, e.v, crit ? '#ffffff' : LAYER_CSS.structure, crit, crit ? `${Math.round(e.v)}!` : '', crit ? '#1590b8' : '#05060c', crit ? 1.35 : heavy ? 1.1 : 1);
      lastNum = { id: e.id, best: 0 };
      lastText = d;
      // impact core: white pop and a short light
      r.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.09, frame: 'fx/glow', color: 0xffffff, s0: crit ? 1 : heavy ? 0.75 : 0.5, s1: 0.15, a0: calm ? 0.35 : 0.9 });
      if (crit) { r.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.2, frame: 'fx/ring', color: OWN.charged, s0: 0.15, s1: 0.85, a0: 0.9 }); r.aberrate(0.35); }
      r.addLight(e.x, e.y, crit ? 70 : heavy ? 55 : 40, crit ? OWN.charged : 0xfff0e0, 0.1);
      r.kick(crit ? SHAKE.crit : heavy ? SHAKE.heavy : SHAKE.light);
      r.onSfx(crit ? 'crit' : heavy || e.v > 40 ? 'hitHeavy' : 'hit', { pan: r.pan(e.x, e.y) });
      r.onRumble(crit ? 0.5 : heavy ? 0.4 : 0.2, crit ? 60 : 30);
      return true;
    }
    case 'hitShield': case 'hitArmor': case 'hitStructure': {
      const mine = e.k === 'player';
      const layer = e.type === 'hitShield' ? 'shield' : e.type === 'hitArmor' ? 'armor' : 'structure';
      if (!mine && lastNum.id === e.id && e.v > lastNum.best && lastText) { lastNum.best = e.v; r.recolor(lastText, LAYER_CSS[layer]); }
      layerSparks(r, e, layer, mine);
      return true;
    }
    case 'shieldBreak': case 'armorBreak': {
      const sh = e.type === 'shieldBreak', col = sh ? LAYER_COL.shield : LAYER_COL.armor;
      r.ring(e.x, e.y, 1.2, col, 0.35);
      r.ring(e.x, e.y, 0.7, 0xffffff, 0.2);
      const n = calm ? 8 : 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + R() * 0.3, sp = 90 + R() * 120;
        r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 60 + R() * 100, life: 0.5 + R() * 0.3, frame: sh ? 'fx/hex' : 'fx/shard', color: i % 3 ? col : 0xffffff, s0: sh ? 0.5 : 1.1, s1: 0.2, grav: sh ? 0 : 420, add: sh, orient: 2, spin: 12, drag: sh ? 0.05 : 0.3 });
      }
      r.dmgText(e.x, e.y, e.z + 16, 0, LAYER_CSS[sh ? 'shield' : 'armor'], true, t(sh ? 'fx.shieldBreak' : 'fx.armorBreak'), '#05060c', 0.9);
      r.onSfx('shieldBreak', { pan: r.pan(e.x, e.y), pitch: sh ? 1.2 : 0.7 });
      r.kick(SHAKE.heavy);
      return true;
    }
    case 'stagger': {
      r.ring(e.x, e.y, 1.6, P.chromeL, 0.4);
      r.ring(e.x, e.y, 1.0, P.cyan, 0.3);
      for (let i = 0; i < (calm ? 8 : 20); i++) { const a = R() * TAU, sp = 60 + R() * 160; r.parts.spawn({ x: e.x, y: e.y, z: e.z + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 80 + R() * 120, life: 0.4 + R() * 0.4, frame: 'fx/spark', color: i % 2 ? P.molten : 0xffffff, orient: 1, stretch: 1.4, grav: 300 }); }
      r.dmgText(e.x, e.y, e.z + 30, 0, '#f4f8fc', true, t('fx.stagger'), '#1590b8', 1.2);
      r.kick(SHAKE.stagger); r.zoomKick(0.6);
      r.onSfx('stagger', { pan: r.pan(e.x, e.y) }); r.onRumble(0.7, 120);
      return true;
    }
    case 'parry': {
      r.flash(0xe8ffff, calm ? 0.1 : 0.35);
      r.ring(e.x, e.y, 1.8, OWN.charged, 0.3);
      r.ring(e.x, e.y, 1.1, 0xffffff, 0.22);
      for (let i = 0; i < 16; i++) { const a = e.a + Math.PI + (R() - 0.5) * 2.4, sp = 140 + R() * 200; r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: R() * 80, life: 0.25 + R() * 0.2, frame: 'fx/spark', color: i % 2 ? 0xffffff : P.cyan, orient: 1, stretch: 1.6 }); }
      r.addLight(e.x, e.y, 90, OWN.charged, 0.2);
      r.dmgText(e.x, e.y, e.z + 22, 0, '#e8ffff', true, t('fx.parry'), '#1590b8', 1.2);
      r.kick(SHAKE.parry); r.aberrate(0.6);
      r.onSfx('parry', { pan: r.pan(e.x, e.y) }); r.onRumble(0.8, 90);
      return true;
    }
    case 'reflect': {
      r.ring(e.x, e.y, 0.6, OWN.reflect, 0.18);
      for (let i = 0; i < 8; i++) { const a = e.a + (R() - 0.5) * 1.2, sp = 120 + R() * 120; r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.2, frame: 'fx/spark', color: i % 2 ? 0xffffff : OWN.reflect, orient: 1, stretch: 1.2 }); }
      r.onSfx('reflect', { pan: r.pan(e.x, e.y) });
      return true;
    }
    case 'finisher': {
      // c = 1: the full moment (elite, boss): camera on the pair; the normal enemy's snap needs no start effect
      if (e.c !== 1) return true;
      if (!calm) r.flash(0xffffff, 0.3);
      r.finisherFocus(e.x, e.y, e.id);
      r.onSfx('finisher'); r.onRumble(1, 220);
      return true;
    }
    case 'tearoff': tearFx(r, e, calm); return true;
    case 'shot': {
      if (e.k === 'player' || e.k === 'charged') {
        const ch = e.k === 'charged';
        r.muzzle(e.a, ch);
        r.onSfx(ch ? 'chargedShot' : 'shot', { vol: ch ? 1 : 0.45, pitch: ch ? 1 : 0.95 + R() * 0.1 });
        if (ch) r.kick(SHAKE.light * 1.5);
        return true;
      }
      if (e.k && e.k !== 'boss' && e.k !== 'lanes' && e.c) { r.onSfx(e.c === 0x7fe8ff ? 'abGun' : 'enemyShot', { pan: r.pan(e.x, e.y), vol: 0.7 }); return true; }
      return false;
    }
    case 'state': {
      const col = STATE_COL[e.k] ?? 0xffffff;
      r.ring(e.x, e.y, 0.5, col, 0.25);
      if (e.id >= 0 && (e.x2 <= 1 || e.k === 'frozen')) r.dmgText(e.x, e.y, (e.z || 0) + 24, 0, hex(col), false, t(e.k === 'frozen' ? 'fx.frozen' : 'state.' + e.k), '#05060c', 0.85);
      if (e.x2 <= 1) r.onSfx('stateOn', { pan: r.pan(e.x, e.y), pitch: STATE_PITCH[e.k] ?? 1, vol: 0.5 });
      return true;
    }
    case 'combo': {
      const col = COMBO_COL[e.k] ?? 0xffd060;
      r.ring(e.x, e.y, 2, col, 0.45); r.ring(e.x, e.y, 1.2, 0xffffff, 0.3);
      for (let i = 0; i < (calm ? 10 : 26); i++) { const a = R() * TAU, sp = 80 + R() * 180; r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 60 + R() * 120, life: 0.5 + R() * 0.3, frame: e.k === 'shatter' ? 'fx/shard' : 'fx/spark', color: i % 3 ? col : 0xffffff, orient: e.k === 'shatter' ? 2 : 1, spin: 10, stretch: 1.2, grav: 200 }); }
      if (e.k === 'short_circuit' || e.k === 'creeping_current') for (let i = 0; i < 4; i++) { const a = R() * TAU; r.addBolt(e.x, e.y, 10, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, 2, col, 0.25, 1.5); }
      r.addLight(e.x, e.y, 110, col, 0.35);
      r.dmgText(e.x, e.y, e.z + 30, 0, hex(col), true, t('combo.' + e.k), '#05060c', 1.4);
      r.kick(SHAKE.heavy); r.aberrate(0.5);
      r.onSfx('combo', { pan: r.pan(e.x, e.y) });
      return true;
    }
    case 'mark': {
      r.parts.spawn({ x: e.x, y: e.y, z: (e.z || 0) + 8, life: 0.35, frame: 'fx/ring', color: P.cyanL, s0: 1.2, s1: 0.4, a0: 0.9 });
      return true;
    }
    case 'buff': r.ring(e.x, e.y, 0.9, P.cyan, 0.3); r.onSfx('charge', { vol: 0.4, pitch: 1.4 }); return true;
    case 'free': r.ring(e.x, e.y, 1.1, OWN.charged, 0.35); r.dmgText(e.x, e.y, 34, 0, '#e8ffff', false, t('fx.free'), '#1590b8', 1); r.onSfx('charge', { pitch: 1.6 }); return true;
    case 'noCharge': r.dmgText(e.x, e.y, 30, 0, '#9aa3ae', false, t('fx.noCharge'), '#05060c', 0.85); r.onSfx('error', { vol: 0.4 }); return true;
    case 'mixed': r.dmgText(e.x, e.y, 36, 0, '#3fe0ff', true, t('fx.mixed'), '#05060c', 1.2); r.ring(e.x, e.y, 1.4, P.cyan, 0.4); r.onSfx('rankUp', { pitch: 1.3 }); return true;
    case 'equip': return true;
    case 'itemDrop': {
      const col = RARITY[e.k as keyof typeof RARITY]?.color ?? 0xffffff, ri = RARITIES.indexOf(e.k as never);
      r.ring(e.x, e.y, 1 + ri * 0.3, col, 0.5);
      for (let i = 0; i < 10 + ri * 4; i++) r.parts.spawn({ x: e.x + (R() - 0.5) * 10, y: e.y + (R() - 0.5) * 10, vz: 80 + R() * 160, life: 0.6 + R() * 0.5, frame: 'fx/spark', color: col, orient: 1, stretch: 1, drag: 0.4 });
      r.addLight(e.x, e.y, 60 + ri * 15, col, 0.6);
      r.onSfx('itemDrop', { pitch: 1 + ri * 0.12, vol: 0.6 + ri * 0.08 });
      return true;
    }
    // Kamikaze-Piepen: x2 = 1 im Anflug (schneller), 0 beim Start
    case 'beep': r.fv.beep(e.id); r.ring(e.x, e.y, 0.35, FOE.hot, 0.14); r.addLight(e.x, e.y, 26, FOE.hot, 0.5); r.onSfx('stateOn', { pitch: 2.2, vol: 0.25 }); return true;
    // Explodierende Elite: Warnring ueber die Zuendzeit (v = Radius, x2 = Zeit)
    case 'eliteBlast': r.ring(e.x, e.y, e.v / 28, e.c || FOE.col, Math.max(0.2, e.x2), false); r.onSfx('charge', { pitch: 0.6, vol: 0.5 }); return true;
    // Rammer prallt gegen die Wand und ist betaeubt
    case 'ramStun': {
      r.ring(e.x, e.y, 0.8, 0xf0d0a0, 0.3); r.kick(SHAKE.light);
      for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2; r.parts.spawn({ x: e.x, y: e.y, z: e.z + 8, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, vz: 60 + R() * 60, life: 0.4, frame: 'fx/spark', color: 0xffe0a0, orient: 1, stretch: 1, drag: 0.5 }); }
      r.onSfx('block', { pitch: 0.7 }); return true;
    }
    case 'summon': r.ring(e.x, e.y, 0.9, OWN.col, 0.35); r.addLight(e.x, e.y, 50, OWN.col, 0.5); r.onSfx('abSummon'); return true;
    case 'summonEnd': r.ring(e.x, e.y, 0.5, 0x9aa3ae, 0.25); return true;
    default: return false;
  }
}
let lastText: ReturnType<Renderer['dmgText']> = null;
const STATE_PITCH: Record<string, number> = { burn: 0.8, shock: 1.4, frost: 1.7, corrosion: 0.9, concussion: 0.6, hack: 1.2, leak: 1.0, frozen: 2 };
const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');

/** sparks in the colour of the layer that was hit (design 2.6): shield ripples blue, armor chips fall, structure bleeds */
function layerSparks(r: Renderer, e: FxEvent, layer: 'shield' | 'armor' | 'structure', mine: boolean): void {
  const col = LAYER_COL[layer], v = Math.min(80, e.v), n = Math.min(14, 3 + Math.round(v / 6));
  const z = e.z || 10;
  if (layer === 'shield') {
    r.parts.spawn({ x: e.x, y: e.y, z, life: 0.2, frame: 'fx/hex', color: col, s0: 0.7, s1: 1.4, a0: 0.7 });
    for (let i = 0; i < n; i++) { const a = e.a + (R() - 0.5) * 2, sp = 70 + R() * 140; r.parts.spawn({ x: e.x, y: e.y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.18 + R() * 0.15, frame: 'fx/spark', color: i % 3 ? col : 0xffffff, orient: 1, stretch: 1.5, s0: 0.9 }); }
  } else if (layer === 'armor') {
    for (let i = 0; i < n; i++) { const a = e.a + (R() - 0.5) * 1.8, sp = 90 + R() * 180; r.parts.spawn({ x: e.x, y: e.y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: R() * 90, life: 0.22 + R() * 0.2, frame: 'fx/spark', color: i % 2 ? col : P.molten, orient: 1, stretch: 1.4, grav: 200 }); }
    for (let i = 0; i < Math.ceil(n / 3); i++) { const a = e.a + (R() - 0.5) * 2.2, sp = 40 + R() * 90; r.parts.spawn({ x: e.x, y: e.y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 70 + R() * 90, life: 0.6 + R() * 0.4, frame: 'fx/shard', color: R() < 0.5 ? col : P.graph4, s0: 1, s1: 0.8, orient: 2, spin: 12, grav: 420, add: false, drag: 0.3 }); }
  } else {
    for (let i = 0; i < n; i++) { const a = e.a + (R() - 0.5) * 1.6, sp = 100 + R() * 200; r.parts.spawn({ x: e.x, y: e.y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (R() - 0.3) * 100, life: 0.16 + R() * 0.16, frame: 'fx/spark', color: 0xffffff, orient: 1, stretch: 1.6 }); }
    // coolant droplets (team colour of the victim: KILN units bleed furnace coolant, Null cyan)
    const cool = mine ? P.cyan : P.hostile;
    for (let i = 0; i < Math.ceil(n / 2); i++) { const a = e.a + (R() - 0.5) * 1.4, sp = 50 + R() * 90; r.parts.spawn({ x: e.x, y: e.y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + R() * 80, life: 0.5 + R() * 0.3, frame: 'fx/dot', color: cool, s0: 1.2, s1: 0.6, grav: 380, drag: 0.4 }); }
  }
  if (mine) r.onSfx(layer === 'shield' ? 'hitShield' : 'hitArmor', { vol: 0.6 });
  else if (layer !== 'structure' && v > 4) r.onSfx(layer === 'shield' ? 'hitShield' : 'hitArmor', { pan: r.pan(e.x, e.y), vol: 0.45 });
}

/** The tear-off moment (design 7): zoom on the pair (camera), spark shower, the torn part spins away, slow motion */
function tearFx(r: Renderer, e: FxEvent, calm: boolean): void {
  const col = RARITY[RARITIES[e.v | 0] ?? 'normal']?.color ?? 0xffffff;
  const n = calm ? TEAR.calmSparks : TEAR.sparks;
  for (let i = 0; i < n; i++) {
    const a = e.a + (R() - 0.5) * 2.6, sp = 80 + R() * 260;
    r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + R() * 200, life: 0.5 + R() * 0.6, frame: 'fx/spark', color: i % 4 === 0 ? 0xffffff : i % 2 ? P.molten : P.hostile, orient: 1, stretch: 1.5, grav: 360, drag: 0.2 });
  }
  for (let i = 0; i < (calm ? 4 : 10); i++) { const a = R() * TAU; r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, vz: 30 + R() * 50, life: 0.7 + R() * 0.5, frame: 'fx/dot', color: P.hostile, s0: 1.4, s1: 0.6, grav: 300, drag: 0.4 }); }
  r.tornPart(e.x, e.y, e.z, e.a, col, e.id, e.x2 | 0);
  if (!calm) r.flash(0xffffff, 0.25);
  r.addLight(e.x, e.y, 120, col, 0.5);
  r.dmgText(e.x, e.y, e.z + 34, 0, hex(col), true, t('fx.tear'), '#05060c', 1.5);
  r.kick(SHAKE.tear); r.aberrate(calm ? 0 : 0.9);
  r.onSfx('tear', { pan: r.pan(e.x, e.y) }); r.onRumble(1, 260);
}
