/**
 * The six KILN factory units of the slice (design 5.1) plus the training dummy (tests, codex: role 'special').
 * What an enemy wears is what you fight and what drops: weapon attacks derive from the worn base
 * (ENEMY_ATTACKS[family]); variants, makers and tear order follow the cast manifest (docs/ART_SPEC.md, 'Besetzung').
 * Texts: e.<id>.name / .desc in src/i18n/world_*.ts. Numbers: src/data/balance.ts.
 */
import type { EnemyAttack, EnemyVariant, FoeDef, GearRef, PartDef, SlotId } from '../core/types';
import { DMG_TYPES } from '../core/types';
import {
  DUAL_WEAR, ENEMY_ATK, ENEMY_FIRE_RATE_MUL, ENEMY_RECOVER, KAMIKAZE, POSTURE_MAX, RAM, WEAPON_BASE, ZONE_WEAR, type TtkClass,
} from './balance';
import { AFFIX_COLOR } from './elites';

const TY = (t: (typeof DMG_TYPES)[number]): number => DMG_TYPES.indexOf(t);
const MAKERS = ['ferrox', 'nivex'] as const;
type BodySlot = 'head' | 'torso' | 'arms' | 'legs' | 'back';
/** a body part slot worn in the maker of the variant (`<maker>_<slot>`) */
const body = (slot: BodySlot): { slot: SlotId; pool: string[] } => ({ slot, pool: MAKERS.map((m) => `${m}_${slot}`) });

type Row = Omit<FoeDef, 'poise' | 'attacks' | 'species'> & Partial<Pick<FoeDef, 'poise' | 'attacks'>>;
const E = (d: Row): FoeDef => ({ poise: 0, attacks: [], ...d });

/** Attacks of the kinds themselves (not from a worn weapon) */
const RAM_CHARGE: EnemyAttack = { id: 'ram', kind: 'charge', windup: RAM.windup, range: RAM.range, cd: RAM.cd, dmg: RAM.dmg, speed: RAM.speed, type: TY('impact') };
const BLAST: EnemyAttack = { id: 'blast', kind: 'explode', windup: KAMIKAZE.fuse, range: KAMIKAZE.arm, cd: 1, dmg: KAMIKAZE.dmg, r: KAMIKAZE.r, type: TY('explosive'), friendly: true, unblockable: true };

export const ENEMIES: readonly FoeDef[] = [
  E({ id: 'slasher', body: 'humanoid', ttk: 'normal', layers: { shield: 0, armor: 0.3, structure: 0.7 }, posture: POSTURE_MAX.normal,
    ai: 'melee', wears: [{ slot: 'melee', pool: ['blade', 'hammer'] }, body('torso'), body('head')], parts: ['weapon_r', 'torso', 'head'],
    finisher: 'tear', mass: 1, speed: 60, r: 6, art: 'slasher', humanoid: true, xp: 4, credits: 2, role: 'grunt' }),
  E({ id: 'gunner', body: 'humanoid', ttk: 'normal', layers: { shield: 0.25, armor: 0.1, structure: 0.7 }, posture: POSTURE_MAX.normal,
    ai: 'ranged', wears: [{ slot: 'ranged', pool: ['pulse', 'scatter'] }, body('back'), body('head')], parts: ['weapon_l', 'back', 'head'],
    finisher: 'tear', mass: 1, speed: 48, r: 6, art: 'gunner', humanoid: true, xp: 5, credits: 3, role: 'ranged' }),
  E({ id: 'ram_drone', body: 'drone', ttk: 'normal', layers: { shield: 0, armor: 0.4, structure: 0.6 }, posture: POSTURE_MAX.normal,
    ai: 'ram', wears: [], finisher: 'kill', mass: 1.2, speed: 72, r: 7, fly: true, hover: 8, attacks: [RAM_CHARGE],
    art: 'ram_drone', xp: 4, credits: 2, role: 'charger' }),
  E({ id: 'shield_guard', body: 'humanoid', ttk: 'tough', layers: { shield: 0, armor: 0.4, structure: 0.5 }, posture: POSTURE_MAX.tough,
    ai: 'guard', wears: [{ slot: 'melee', pool: ['blade'] }, body('arms'), body('head')], parts: ['weapon_r', 'shield_arm', 'head'],
    finisher: 'tear', mass: 1.8, speed: 40, r: 8, poise: 12, shield: true, art: 'shield_guard', humanoid: true, xp: 8, credits: 4, role: 'shield' }),
  E({ id: 'kamikaze', body: 'humanoid', ttk: 'normal', layers: { shield: 0, armor: 0, structure: 0.45 }, posture: POSTURE_MAX.normal,
    ai: 'kamikaze', wears: [body('legs')], parts: ['charge'], finisher: 'tear', mass: 0.7, speed: 100, r: 6, attacks: [BLAST],
    art: 'kamikaze', xp: 3, credits: 2, role: 'bomber' }),
  E({ id: 'repair_drone', body: 'drone', ttk: 'normal', layers: { shield: 0.4, armor: 0, structure: 0.5 }, posture: POSTURE_MAX.normal,
    ai: 'repair', wears: [], finisher: 'kill', mass: 0.8, speed: 62, r: 6, fly: true, hover: 12, priority: true,
    art: 'repair_drone', xp: 5, credits: 3, role: 'support' }),
  // training dummy: tests and the codex only, never in waves
  E({ id: 'dummy', body: 'mech', ttk: 'boss', layers: { shield: 0, armor: 0, structure: 100 }, posture: 0, ai: 'dummy', wears: [],
    finisher: 'none', mass: 3, speed: 0, r: 8, art: 'crate', xp: 0, credits: 0, role: 'special' }),
];
const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));
export const findEnemy = (id: string): FoeDef | undefined => BY_ID.get(id);
export const enemyById = (id: string): FoeDef => {
  const e = BY_ID.get(id);
  if (!e) throw new Error('Gegner fehlt: ' + id);
  return e;
};
/** combat kinds (no dummy) = the zone roster */
export const COMBAT_ENEMIES = ENEMIES.filter((e) => e.role !== 'special');
export const ENEMY_IDS = COMBAT_ENEMIES.map((e) => e.id);

/**
 * Parts (tear order = parts bar order, weapon arm first; bit = 1 << index, the art mask is the number of tears).
 * `removes` = attack ids (EnemyAttack.id) or capabilities lost on tear: 'armor' / 'shield' empty that pool,
 * 'guard' drops the front shield, 'sensors' stops aim tracking during windups, 'blast' disarms the charge.
 */
export const PARTS: Readonly<Record<string, PartDef>> = {
  weapon_r: { id: 'weapon_r', bit: 1, wears: 'melee', removes: ['blade', 'hammer'] },
  weapon_l: { id: 'weapon_l', bit: 1, wears: 'ranged', removes: ['pulse', 'scatter'] },
  torso: { id: 'torso', bit: 2, wears: 'torso', removes: ['armor'] },
  back: { id: 'back', bit: 2, wears: 'back', removes: ['shield'] },
  shield_arm: { id: 'shield_arm', bit: 2, wears: 'arms', removes: ['guard'] },
  head: { id: 'head', bit: 4, wears: 'head', removes: ['sensors'] },
  charge: { id: 'charge', bit: 1, removes: ['blast'] },
};

/** Gun timing: shots at ENEMY_FIRE_RATE_MUL x the player's rate */
const gunGap = (fam: 'pulse' | 'scatter'): number => 1 / (WEAPON_BASE[fam].rate * ENEMY_FIRE_RATE_MUL);
const gunCd = (fam: 'pulse' | 'scatter', n: number, gap: number): number =>
  Math.max(0.6, gunGap(fam) * n - ENEMY_ATK[fam].windup - gap * (n - 1) - ENEMY_RECOVER);

/** Enemy attacks per worn weapon family (design 5.1) */
export const ENEMY_ATTACKS: Readonly<Record<string, readonly EnemyAttack[]>> = (() => {
  const b = ENEMY_ATK.blade, b2 = ENEMY_ATK.blade2, h = ENEMY_ATK.hammer, p = ENEMY_ATK.pulse, s = ENEMY_ATK.scatter;
  const pg = gunGap('pulse');
  return {
    blade: [{ id: 'blade', kind: 'melee', windup: b.windup, range: b.range, arc: b.arc, cd: b.cd, dmg: b.dmg, n: b.n, gap: b.gap, type: TY('energy') }],
    // two blades: the flurry keeps the id 'blade', so tearing the weapon arm disarms it like one blade
    'blade+blade': [{ id: 'blade', kind: 'melee', windup: b2.windup, range: b2.range, arc: b2.arc, cd: b2.cd, dmg: b2.dmg, n: b2.n, gap: b2.gap, type: TY('energy') }],
    hammer: [{ id: 'hammer', kind: 'melee', windup: h.windup, range: h.range, r: h.r, arc: Math.PI, cd: h.cd, dmg: h.dmg, type: TY('impact') }],
    pulse: [{ id: 'pulse', kind: 'burst', windup: p.windup, range: p.range, cd: gunCd('pulse', p.n, pg), dmg: p.dmg, n: p.n, gap: pg, speed: p.speed, type: TY('energy') }],
    scatter: [{ id: 'scatter', kind: 'cone', windup: s.windup, range: s.range, cd: gunCd('scatter', 1, 0), dmg: s.dmg, n: s.n, arc: s.arc, speed: s.speed, type: TY('kinetic') }],
  };
})();

/** Combat profile of a spawned enemy: the def, raised to the elite class for elites */
export interface CombatProfile {
  ttk: TtkClass;
  layers: { shield: number; armor: number; structure: number };
  /** posture meter max (0 = never staggers) */
  posture: number;
  finisher: 'tear' | 'kill' | 'none';
  wears: readonly { slot: SlotId; pool: string[] }[];
  parts?: readonly string[];
}
const NORMAL_PROF = new Map<string, CombatProfile>();
const ELITE_PROF = new Map<string, CombatProfile>();
for (const d of ENEMIES) {
  const p: CombatProfile = { ttk: d.ttk, layers: d.layers, posture: d.posture, finisher: d.finisher, wears: d.wears, parts: d.parts };
  NORMAL_PROF.set(d.id, p);
  ELITE_PROF.set(d.id, d.ttk === 'boss' || d.ttk === 'guardian' ? p : { ...p, ttk: 'elite', posture: d.posture > 0 ? POSTURE_MAX.elite : 0 });
}
export const profileOf = (def: FoeDef, elite: boolean): CombatProfile =>
  (elite ? ELITE_PROF : NORMAL_PROF).get(def.id) ?? { ttk: def.ttk, layers: def.layers, posture: def.posture, finisher: def.finisher, wears: def.wears, parts: def.parts };

/**
 * Prebaked variants per kind (ids as in the cast manifest): makers outer, weapon pool inner; every body part in the
 * maker of the variant. Gear is aligned with `wears` (weapon first). Elites wear at least rare gear.
 * Two-weapon variants (DUAL_WEAR, Teil 2.3) follow after them: the second weapon is one more gear entry after the
 * `wears` ones (offhand, `offhandOf`); it belongs to the weapon part and drops with it.
 */
export interface VariantRow extends EnemyVariant { attacks: readonly EnemyAttack[]; weight: number }
function bake(d: FoeDef, rarity: GearRef['rarity']): VariantRow[] {
  const out: VariantRow[] = [];
  const weapons = d.wears[0] && (d.wears[0].slot === 'melee' || d.wears[0].slot === 'ranged') ? d.wears[0].pool : [null];
  if (!d.wears.length) return [{ id: 0, kind: d.id, gear: [], attacks: d.attacks, weight: 1 }];
  for (const maker of MAKERS) for (const wpn of weapons) {
    const gear: GearRef[] = d.wears.map((w, i) => ({ base: i === 0 && wpn ? wpn : `${maker}_${w.slot}`, maker, rarity }));
    const attacks = wpn ? [...(ENEMY_ATTACKS[wpn] ?? []), ...d.attacks] : d.attacks;
    out.push({ id: out.length, kind: d.id, gear, attacks, weight: ZONE_WEAR.scrapyard[gear[0].base] ?? 1 });
  }
  for (const dw of DUAL_WEAR[d.id] ?? []) {
    const gear: GearRef[] = [...d.wears.map((w, i) => ({ base: i === 0 ? dw.base : `${dw.maker}_${w.slot}`, maker: dw.maker, rarity })), { base: dw.base, maker: dw.maker, rarity }];
    out.push({ id: out.length, kind: d.id, gear, attacks: [...(ENEMY_ATTACKS[`${dw.base}+${dw.base}`] ?? []), ...d.attacks], weight: dw.weight });
  }
  return out;
}
/** Index of the second weapon (offhand) in an enemy's gear, -1 when it carries one weapon (Teil 2.3) */
export const offhandOf = (wears: readonly unknown[], gear: readonly unknown[]): number => (gear.length > wears.length ? wears.length : -1);
const NORMAL_V = new Map<string, VariantRow[]>();
const ELITE_V = new Map<string, VariantRow[]>();
for (const d of ENEMIES) { NORMAL_V.set(d.id, bake(d, 'normal')); ELITE_V.set(d.id, bake(d, 'rare')); }
const NONE: VariantRow[] = [{ id: 0, kind: '', gear: [], attacks: [], weight: 1 }];
/** ENEMY_VARIANTS[kind] of design 1.5 (elites: rare gear) */
export const variantsOf = (id: string, elite: boolean): readonly VariantRow[] => (elite ? ELITE_V : NORMAL_V).get(id) ?? NONE;

/** Inherited renderer interface: tint per Elite-Eigenschaft (`AFFIXES[id].color`) */
export const AFFIXES: Readonly<Record<string, { color: number }>> = Object.fromEntries(Object.entries(AFFIX_COLOR).map(([k, c]) => [k, { color: c }]));

/** Only kinds with a parts bar of at least two parts become elites (drones and the kamikaze stay normal) */
export const canBeElite = (def: FoeDef): boolean => (def.parts?.length ?? 0) >= 2;
