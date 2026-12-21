/** Items, bases and weapon moves (design 1.2). */
import type { DmgType, Rarity, SlotId, StatusId } from './ids';
import type { Stats, StatId } from './stats';

/**
 * Scaled number: a plain number, a list by tier 1..5 (index = tier - 1), or a tier base plus growth per rank
 * (star cores: tier = stars, rank = core rank). Resolved once at kit build by `scaled()` in src/core/mods.ts.
 */
export type ScaledNum = number | readonly number[] | { base: readonly number[]; perRank: number };

export interface MeleeMoves {
  poseClass: '1h' | '2h' | 'dual' | 'fist' | 'polearm' | 'whip';
  /** 5 move ids (AttackStep data); the 5th is the ender (replaceable by mastery later) */
  chain: string[];
  heavy: string; launcher: string; air: string[]; slam: string;
  hold?: 'heavy' | 'channel';
}

export interface GunDef {
  poseClass: 'gun1h' | 'gun2h' | 'armgun' | 'shoulder';
  /** phase 2 implements 'auto' (and 'burst' for enemies) */
  mode: 'auto' | 'burst' | 'charge' | 'channel' | 'cone' | 'chain' | 'lob' | 'homing' | 'deploy';
  /** shots per second */
  rate: number;
  pellets: number;
  /** spread half-angle (rad), bloom added per shot, its cap and decay per second */
  spread: number; bloom: number; bloomMax: number; bloomDecay: number;
  /** visual recoil, kick = push-back of the shooter (px/s) */
  recoil: number; kick: number;
  /** damage and posture of one shot (posture per shot, not per pellet) at gs 1 */
  dmg: number; posture: number; dmgType: DmgType;
  proj: { speed: number; life: number; r: number; pierce: number; kind: string };
  /**
   * strong round (E-048, STRONG_ROUND): charge per round, damage multiplier, rounds per second while the charge lasts
   * (instead of `rate`) and posture multiplier
   */
  chargeCost: number; chargedMul: number; chargedRate: number; chargedPosture: number;
  chargeT?: number; chain?: { jumps: number; r: number }; homing?: number;
  cone?: { angle: number; range: number; tick: number };
  status?: { id: StatusId; chance: number; t: number };
  deploy?: string;
}

/** Base of an item (src/data/melee.ts, ranged.ts, parts.ts, cores.ts, secondary.ts) */
export interface BaseDef {
  id: string; slot: SlotId; family?: string;
  /** art model id; makers restyle it */
  model: string;
  /** weapons: melee = right side, ranged = left side (or shoulder) */
  mount?: 'hand' | 'forearm' | 'shoulder' | 'back';
  /** at item level 1; scaled with gs where STAT_DEFS says so, and by quality */
  stats: Partial<Stats>;
  /** weapons: 4-6 ability ids, a find rolls ABILITIES_PER_WEAPON */
  abilityPool?: string[];
  melee?: MeleeMoves; gun?: GunDef;
  /** cores: fixed ExoDef id (phase 4), never rolled */
  exo?: string;
  /** signature base: fixed abilities (no roll) + ModDef id */
  sig?: { from: string; abilities: string[]; mod?: string };
  /** phase 5 */
  mastery?: { lvl: number; ability?: string; ender?: string }[];
}

export interface Item {
  uid: number; base: string; slot: SlotId; maker: string; rarity: Rarity;
  /** item level (Gegenstandsstufe), no cap */
  gs: number;
  /** integer 0..100: scales ONLY base stats (lerp Q_MIN..Q_MAX) */
  quality: number;
  /** property values come ONLY from roll 0..1 inside the range at gs */
  props: { id: string; roll: number }[];
  /** rolled from abilityPool (signature: copied from base.sig) */
  abilities?: string[];
  /** potency 1..5 */
  legend?: { id: string; tier: number };
  /** phase 3; effective legend = imprint ?? legend; needs LEGENDS[id].slot === slot */
  imprint?: { id: string; tier: number };
  /** phase 3 (secondary parts) */
  set?: string;
  /** phase 3: star-core uids, 0 = empty */
  sockets?: number[];
  locked?: boolean; reforged?: number; seen?: boolean;
  /** feste Einheit (src/data/units.ts, Teil 3.1a): Name, Werte und Effekt kommen aus ihrer Zeile */
  unit?: string;
}

/** Property definition (src/data/props.ts) */
export interface PropDef {
  id: string; stat: StatId;
  /** value range at gs 1; the item value is lerp(min, max, roll) (x power(gs) when `scales`) */
  range: readonly [number, number];
  scales: boolean;
  slots: SlotId[];
  weight: number;
}
