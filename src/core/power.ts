/**
 * Kit power (design 1.6): one pure metric for the compare card arrows, the bot's item choice, the sim and later
 * "equip best". Formula (all numbers from balance.ts):
 *
 * - typeMul(type) = (1 + dmg_<type>) x layerAvg(type), layerAvg = sum of vs.layers share x LAYER_MUL[type][layer]
 *   divided by the share sum; crit = 1 + critChance x (critDmg - 1); vsMul = 1 + eliteDmg (elite) + bossDmg (boss).
 * - melee chain dps = melee.dmg x (REF_DPS / blade hit) / melee.speed x attackSpeed x meleeDmg x typeMul
 *   (so a gs 1 blade at quality 50 deals REF_DPS before stats).
 * - shot dps = gun.dmg x pellets x rate x fireRate x rangedDmg x typeMul.
 * - weapon dps = per hand (Teil 2.3: both hands, a fist is a melee hand), time-weighted by POWER_MIX among the
 *   hands; two melee hands alternate (every step a hand swap: / HAND_SWAP.tempo); two guns fire together at
 *   DUAL_FIRE.rate each when that beats one at a time.
 * - ability dps = sum over equipped abilities of hits per cast x (dmg + then.dmg) x abilityDmg x (1 + tag dmg) x
 *   typeMul / effective cooldown (cd x (1 - cdr - tag cdr), at least 0.5 cd); hits per cast = dur / tick for
 *   ticking abilities, count for shots, else 1.
 * - dps = (weapon dps + ability dps) x crit x vsMul.
 * - ehp = (structure + shield + armor + (shieldRegen + repair) x POWER_EHP_REGEN_T) / dmgTaken / (1 - mean res).
 * - score = dps^POWER_SCORE_DPS_EXP x ehp^(1 - POWER_SCORE_DPS_EXP): strictly monotonic in both, so an item that
 *   is better in every number never lowers the score.
 */
import { DMG_TYPES, LAYER_MUL, TAGS, homeSlot, tagBit, type CompiledAbility, type EquipSlot, type Item, type Kit, type KitCtx, type KitHand, type StatId } from './types';
import {
  DUAL_FIRE, HAND_SWAP, POWER_EHP_REGEN_T, POWER_MIX, POWER_REF_LAYERS, POWER_SCORE_DPS_EXP, REF_DPS, WEAPON_BASE, type TtkClass,
} from '../data/balance';
import { STAT_DEFS } from '../data/stats';
import { buildKit } from './kit';

/** What the kit is measured against */
export interface EnemyProfile {
  ttk: TtkClass;
  gs: number;
  /** share of the HP budget per layer (EnemyDef.layers) */
  layers: { shield: number; armor: number; structure: number };
  elite?: boolean; boss?: boolean;
}
export interface KitPower {
  /** sustained damage per second against the profile (melee chain + shots + abilities, layers applied) */
  dps: number;
  /** effective HP (pools / dmgTaken, resistances averaged over the zone's damage types) */
  ehp: number;
  /** single comparable number (higher = better) */
  score: number;
}

/** Reference enemy of the compare card and the bot: a normal enemy with mixed layers */
export const REF_ENEMY: EnemyProfile = { ttk: 'normal', gs: 1, layers: { ...POWER_REF_LAYERS } };

function typeMul(kit: Kit, type: number, vs: EnemyProfile): number {
  const l = vs.layers, tot = l.shield + l.armor + l.structure || 1;
  const avg = (l.shield * LAYER_MUL[type * 3] + l.armor * LAYER_MUL[type * 3 + 1] + l.structure * LAYER_MUL[type * 3 + 2]) / tot;
  return (1 + kit.stats[`dmg_${DMG_TYPES[type]}` as StatId]) * avg;
}

function abilityDps(kit: Kit, a: CompiledAbility, vs: EnemyProfile): number {
  const ticking = a.tick > 0 && a.dur > 0;
  const hits = ticking ? a.dur / a.tick : Math.max(1, a.count);
  let tagDmg = 0, tagCdr = 0;
  for (let i = 0; i < TAGS.length; i++) {
    if (!(a.tags & tagBit(TAGS[i]))) continue;
    tagDmg += kit.stats[`tag_${TAGS[i]}_dmg` as StatId];
    tagCdr += kit.stats[`tag_${TAGS[i]}_cdr` as StatId];
  }
  const perCast = (hits * a.dmg + (a.then?.dmg ?? 0)) * kit.stats.abilityDmg * (1 + tagDmg) * typeMul(kit, a.dmgType, vs);
  const cd = Math.max(a.cd * 0.5, a.cd * (1 - kit.stats.cdr - tagCdr), 0.1);
  return perCast / cd;
}

export function kitPower(kit: Kit, vs: EnemyProfile = REF_ENEMY): KitPower {
  const s = kit.stats;
  const handDps = (h: KitHand): number => {
    const m = h.melee, g = h.gun;
    if (m) return m.dmg * (REF_DPS / WEAPON_BASE.blade.dmg) / m.speed * s.attackSpeed * s.meleeDmg * typeMul(kit, m.dmgType, vs);
    return g ? g.dmg * g.def.pellets * g.def.rate * s.fireRate * s.rangedDmg * typeMul(kit, g.dmgType, vs) : 0;
  };
  const [h0, h1] = kit.hands, d0 = handDps(h0), d1 = handDps(h1);
  const w0 = h0.melee ? POWER_MIX.melee : POWER_MIX.ranged, w1 = h1.melee ? POWER_MIX.melee : POWER_MIX.ranged;
  let weapon = (d0 * w0 + d1 * w1) / (w0 + w1);
  if (h0.melee && h1.melee) weapon /= HAND_SWAP.tempo;
  else if (h0.gun && h1.gun) weapon = Math.max(weapon, (d0 + d1) * DUAL_FIRE.rate);
  let abil = 0;
  for (const a of kit.abilities) if (a) abil += abilityDps(kit, a, vs);
  const crit = 1 + s.critChance * (s.critDmg - 1);
  const vsMul = 1 + (vs.elite ? s.eliteDmg : 0) + (vs.boss ? s.bossDmg : 0);
  const dps = (weapon + abil) * crit * vsMul;

  let res = 0;
  for (const t of DMG_TYPES) res += s[`res_${t}` as StatId];
  res /= DMG_TYPES.length;
  const pools = s.structure + s.shield + s.armor + (s.shieldRegen + s.repair) * POWER_EHP_REGEN_T;
  const ehp = pools / s.dmgTaken / Math.max(0.05, 1 - res);
  const score = Math.pow(Math.max(dps, 1e-6), POWER_SCORE_DPS_EXP) * Math.pow(Math.max(ehp, 1e-6), 1 - POWER_SCORE_DPS_EXP);
  return { dps, ehp, score };
}

/** One stat line of the compare card */
export interface StatDelta { stat: StatId; from: number; to: number }
export interface ItemCompare {
  /** the slot the item goes into */
  slot: Item['slot'];
  /** final stats that change (in STAT_DEFS order) */
  deltas: StatDelta[];
  from: KitPower; to: KitPower;
  /** to.score - from.score (green/red arrow) */
  scoreDelta: number;
}

/** Compare equipping `item` (in its slot) against the current context: stat deltas and power before/after */
export function compareItems(ctx: KitCtx, item: Item, vs: EnemyProfile = REF_ENEMY, slot: EquipSlot = homeSlot(item.slot)): ItemCompare {
  const a = buildKit(ctx);
  const b = buildKit({ ...ctx, items: { ...ctx.items, [slot]: item } });
  const deltas: StatDelta[] = [];
  for (const d of STAT_DEFS) {
    const x = a.stats[d.id], y = b.stats[d.id];
    if (Math.abs(x - y) > 1e-9) deltas.push({ stat: d.id, from: x, to: y });
  }
  const from = kitPower(a, vs), to = kitPower(b, vs);
  return { slot: item.slot, deltas, from, to, scoreDelta: to.score - from.score };
}
