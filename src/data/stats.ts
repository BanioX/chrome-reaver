/**
 * Stat definitions (design 1.1). Stacking rules:
 * - 'add': value = base + sum of contributions (percent stats like meleeDmg have base 1, +0.1 = +10 %).
 * - 'mul': value = base * product of (1 + contribution) (dmgTaken, chargeCost, spread, recoil, range).
 * Then soft cap (above `knee`, the excess counts `k`), then clamp to [min, cap]; applied ONCE at the end of buildKit.
 * `scales`: the base stat of an item grows with the power of its unit (src/data/units.ts). Display name: t(`stat.<id>`).
 * Numbers (bases, caps) come from balance.ts.
 */
import { BASE_STAT_IDS, DMG_TYPES, STATUS_IDS, TAGS, type StatId, type Stats } from '../core/types';
import {
  CHARGE_MAX, CRIT_CHANCE, CRIT_DMG, PERFECT_WINDOW, PLAYER_DASH, PLAYER_POOLS, PLAYER_SPEED, STAT_CAPS, STAT_SOFT,
  COUNTER_WINDOW, AIM_ASSIST, COUNTER_MUL,
} from './balance';

export type StatFmt = 'int' | 'pct' | 'mul' | 'sec' | 'perSec' | 'px';
export type StatGroup = 'defense' | 'offense' | 'resource' | 'mobility' | 'aim' | 'summon' | 'loot' | 'tag';
export interface StatDef {
  id: StatId;
  base: number;
  stack: 'add' | 'mul';
  fmt: StatFmt;
  scales: boolean;
  cap?: number; min?: number;
  soft?: { knee: number; k: number };
  group: StatGroup;
}

const D = (id: StatId, group: StatGroup, base: number, fmt: StatFmt, o: Partial<StatDef> = {}): StatDef =>
  ({ id, base, stack: 'add', fmt, scales: false, group, ...o });
const MUL = { stack: 'mul' as const };

const plain: Record<(typeof BASE_STAT_IDS)[number], StatDef> = {
  structure: D('structure', 'defense', PLAYER_POOLS.structure, 'int', { scales: true, min: 1 }),
  shield: D('shield', 'defense', PLAYER_POOLS.shield, 'int', { scales: true, min: 0 }),
  armor: D('armor', 'defense', PLAYER_POOLS.armor, 'int', { scales: true, min: 0 }),
  shieldRegen: D('shieldRegen', 'defense', PLAYER_POOLS.shieldRegen, 'perSec', { scales: true, min: 0 }),
  shieldDelay: D('shieldDelay', 'defense', PLAYER_POOLS.shieldDelay, 'sec', { min: 0.5 }),
  repair: D('repair', 'defense', 0, 'perSec', { scales: true, min: 0 }),
  lifesteal: D('lifesteal', 'defense', 0, 'pct', { min: 0, cap: 0.2 }),
  dmgTaken: D('dmgTaken', 'defense', 1, 'mul', { ...MUL, min: STAT_CAPS.dmgTaken }),
  meleeDmg: D('meleeDmg', 'offense', 1, 'pct', { min: 0 }),
  rangedDmg: D('rangedDmg', 'offense', 1, 'pct', { min: 0 }),
  abilityDmg: D('abilityDmg', 'offense', 1, 'pct', { min: 0 }),
  critChance: D('critChance', 'offense', CRIT_CHANCE, 'pct', { min: 0, cap: STAT_CAPS.critChance }),
  critDmg: D('critDmg', 'offense', CRIT_DMG, 'mul', { min: 1 }),
  attackSpeed: D('attackSpeed', 'offense', 1, 'pct', { min: 0.5, cap: STAT_CAPS.attackSpeed }),
  fireRate: D('fireRate', 'offense', 1, 'pct', { min: 0.5, cap: STAT_CAPS.fireRate }),
  postureDmg: D('postureDmg', 'offense', 1, 'pct', { min: 0 }),
  statusPower: D('statusPower', 'offense', 1, 'pct', { min: 0 }),
  statusChance: D('statusChance', 'offense', 0, 'pct', { min: 0, cap: 1 }),
  finisherDmg: D('finisherDmg', 'offense', 1, 'pct', { min: 0 }),
  counterDmg: D('counterDmg', 'offense', COUNTER_MUL, 'mul', { min: 1 }),
  eliteDmg: D('eliteDmg', 'offense', 0, 'pct'),
  bossDmg: D('bossDmg', 'offense', 0, 'pct'),
  dmgVs_stagger: D('dmgVs_stagger', 'offense', 0, 'pct'),
  dmgVs_marked: D('dmgVs_marked', 'offense', 0, 'pct'),
  chargeMax: D('chargeMax', 'resource', CHARGE_MAX, 'int', { min: 10 }),
  chargeGain: D('chargeGain', 'resource', 1, 'pct', { min: 0 }),
  chargeRegen: D('chargeRegen', 'resource', 0, 'perSec', { min: 0 }),
  chargeCost: D('chargeCost', 'resource', 1, 'mul', { ...MUL, min: STAT_CAPS.chargeCost }),
  perfectChargeMul: D('perfectChargeMul', 'resource', 1, 'mul', { min: 1 }),
  cdr: D('cdr', 'resource', 0, 'pct', { min: 0, cap: STAT_CAPS.cdr }),
  ultGain: D('ultGain', 'resource', 1, 'pct', { min: 0 }),
  exoDur: D('exoDur', 'resource', 1, 'pct', { min: 0.5 }),
  speed: D('speed', 'mobility', PLAYER_SPEED, 'px', { min: 40, soft: STAT_SOFT.speed }),
  dashCharges: D('dashCharges', 'mobility', PLAYER_DASH.charges, 'int', { min: 1, cap: 5 }),
  dashCd: D('dashCd', 'mobility', PLAYER_DASH.cd, 'sec', { min: 0.3 }),
  dashDist: D('dashDist', 'mobility', PLAYER_DASH.dist, 'px', { min: 30 }),
  perfectWindow: D('perfectWindow', 'mobility', PERFECT_WINDOW, 'sec', { min: 0.05, cap: 0.4 }),
  counterWindow: D('counterWindow', 'mobility', COUNTER_WINDOW, 'sec', { min: 0.05, cap: 0.5 }),
  spread: D('spread', 'aim', 1, 'mul', { ...MUL, min: 0.2 }),
  recoil: D('recoil', 'aim', 1, 'mul', { ...MUL, min: 0.1 }),
  aimAssist: D('aimAssist', 'aim', AIM_ASSIST.cone, 'pct', { min: 0, cap: 1 }),
  range: D('range', 'aim', 1, 'mul', { ...MUL, min: 0.5 }),
  summonDmg: D('summonDmg', 'summon', 1, 'pct', { min: 0 }),
  summonDur: D('summonDur', 'summon', 1, 'pct', { min: 0.25 }),
  summonCount: D('summonCount', 'summon', 0, 'int', { min: 0, cap: 6 }),
  summonInherit: D('summonInherit', 'summon', 0, 'pct', { min: 0, cap: STAT_CAPS.summonInherit }),
  magnet: D('magnet', 'loot', 1, 'pct', { min: 0.5 }),
  creditFind: D('creditFind', 'loot', 1, 'pct', { min: 0 }),
  scrapFind: D('scrapFind', 'loot', 1, 'pct', { min: 0 }),
  jetPower: D('jetPower', 'mobility', 1, 'pct', { min: 0.5, cap: 2 }),
};

function build(): StatDef[] {
  const out: StatDef[] = BASE_STAT_IDS.map((id) => plain[id]);
  for (const t of DMG_TYPES) out.push(D(`res_${t}`, 'defense', 0, 'pct', { min: -1, cap: STAT_CAPS.res }));
  for (const t of DMG_TYPES) out.push(D(`dmg_${t}`, 'offense', 0, 'pct'));
  for (const s of STATUS_IDS) out.push(D(`dmgVs_${s}`, 'offense', 0, 'pct'));
  for (const s of STATUS_IDS) out.push(D(`statusStacks_${s}`, 'offense', 1, 'mul', { ...MUL, min: 1 }));
  for (const g of TAGS) out.push(D(`tag_${g}_dmg`, 'tag', 0, 'pct'));
  for (const g of TAGS) out.push(D(`tag_${g}_cdr`, 'tag', 0, 'pct', { min: 0, cap: STAT_CAPS.cdr }));
  return out;
}
/** All stat definitions in a stable order */
export const STAT_DEFS: readonly StatDef[] = build();
export const STAT_IDS: readonly StatId[] = STAT_DEFS.map((d) => d.id);
const BY_ID = new Map<StatId, StatDef>(STAT_DEFS.map((d) => [d.id, d]));
export const statDef = (id: StatId): StatDef => {
  const d = BY_ID.get(id);
  if (!d) throw new Error('unknown stat: ' + id);
  return d;
};
export const isStatId = (id: string): id is StatId => BY_ID.has(id as StatId);

/** Fresh stats record with every base value (start of buildKit, casterStats of enemies) */
export function baseStats(): Stats {
  const s = {} as Stats;
  for (const d of STAT_DEFS) s[d.id] = d.base;
  return s;
}
/** Soft cap and clamp of one value (end of buildKit) */
export function capStat(d: StatDef, v: number): number {
  if (d.soft && v > d.soft.knee) v = d.soft.knee + (v - d.soft.knee) * d.soft.k;
  if (d.min !== undefined && v < d.min) v = d.min;
  if (d.cap !== undefined && v > d.cap) v = d.cap;
  return v;
}
/** Display value of a stat: '120', '+15 %', 'x1.2', '4.0 s', '20/s', '78 px' (signless for 'int') */
export function fmtStat(d: StatDef, v: number): string {
  switch (d.fmt) {
    case 'int': return String(Math.round(v));
    case 'pct': return `${v >= 0 ? '+' : ''}${Math.round(v * 100)} %`;
    case 'mul': return `x${v.toFixed(2).replace(/\.?0+$/, '')}`;
    case 'sec': return `${v.toFixed(1)} s`;
    case 'perSec': return `${Math.round(v * 10) / 10}/s`;
    case 'px': return `${Math.round(v)} px`;
  }
}
