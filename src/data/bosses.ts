/**
 * Bosses (design 5.3). Phase 2 has one: Mahlwerk, the recycler mech of the Schredderhalle.
 * - phases: `at` = structure share where the phase starts (no skipping), `attacks` = ids of MAHLWERK_ATK, `abilities`
 *   = abilities it casts itself through the shared executor (telegraphed).
 * - parts: weak points in the order of BOSS_PARTS bits (claw 1, hopper 2, fist 4), part ids of the cast manifest
 *   (docs/ART_SPEC.md: b/mahlwerk/<part>/...). claw and hopper are free weak points; the fist is the signature (P3).
 * Texts: b.<id>.name, b.<id>.desc, b.<id>.p1/p2 (phase banners), boss.part.<part>, radio lines radio.<id>.<pre|post>.<n>
 * (src/i18n/world_*.ts). Numbers: MAHLWERK, MAHLWERK_WEAK, MAHLWERK_ATK, HALL in balance.ts.
 */
import type { BossDef, FoeDef, GearRef, PartDef } from '../core/types';
import { MAHLWERK, MAHLWERK_WEAK, BOSS_PHASES } from './balance';

export type BossAtkId = 'sweep' | 'lob' | 'surge' | 'maelstrom' | 'suction' | 'drones' | 'wallCharge' | 'shrapnel' | 'rush' | 'headbutt' | 'fistSlam';
/** Attack -> part it needs (torn part = attack gone) */
export const ATK_NEEDS: Partial<Record<BossAtkId, 'claw' | 'hopper' | 'fist'>> = { sweep: 'claw', suction: 'hopper', drones: 'hopper', fistSlam: 'fist' };

export const MAHLWERK_DEF: BossDef = {
  id: 'mahlwerk', kind: 'boss', zone: 'scrapyard',
  phases: [
    { at: BOSS_PHASES[0], attacks: ['sweep', 'lob', 'surge', 'sweep', 'lob'], abilities: ['maelstrom'], arena: 'pull' },
    { at: BOSS_PHASES[1], attacks: ['suction', 'drones', 'wallCharge', 'lob', 'sweep'], abilities: ['maelstrom'], arena: 'split' },
    { at: BOSS_PHASES[2], attacks: ['shrapnel', 'rush', 'headbutt', 'lob', 'fistSlam'], arena: 'rush' },
  ],
  parts: ['claw', 'hopper', 'fist'],
  sig: 'shredder_fist',
  radio: { pre: 'radio.mahlwerk.pre', post: 'radio.mahlwerk.post' },
};
export const BOSSES: readonly BossDef[] = [MAHLWERK_DEF];
export const bossById = (id: string): BossDef | undefined => BOSSES.find((b) => b.id === id);

/** Weak points: PartDef with bit, capability (attack ids) and hit zone (x = angle around the facing, y unused) */
export const BOSS_PARTS: Readonly<Record<'claw' | 'hopper' | 'fist', PartDef>> = {
  claw: { id: 'claw', bit: 1, wears: 'arms', removes: ['sweep'], weak: { x: MAHLWERK_WEAK.claw.ang, y: 0, r: MAHLWERK_WEAK.claw.r, posture: MAHLWERK_WEAK.claw.posture } },
  hopper: { id: 'hopper', bit: 2, wears: 'back', removes: ['suction', 'drones'], weak: { x: MAHLWERK_WEAK.hopper.ang, y: 0, r: MAHLWERK_WEAK.hopper.r, posture: MAHLWERK_WEAK.hopper.posture } },
  fist: { id: 'fist', bit: 4, wears: 'melee', removes: ['fistSlam'], weak: { x: MAHLWERK_WEAK.fist.ang, y: 0, r: MAHLWERK_WEAK.fist.r, posture: MAHLWERK_WEAK.fist.posture } },
};
/** What a torn weak point drops (rare at least, rolled by rollDrop 'bossTear'); the fist drops the signature */
export const BOSS_PART_GEAR: Readonly<Record<string, GearRef>> = {
  claw: { base: 'ferrox_arms', maker: 'ferrox', rarity: 'rare' },
  hopper: { base: 'ferrox_back', maker: 'ferrox', rarity: 'rare' },
  fist: { base: 'shredder_fist', maker: 'ferrox', rarity: 'signature' },
};

/** Radio lines before and after the fight: speaker (kiln orange, null cyan), text key, delay (s) after the trigger */
export interface RadioLine { who: 'kiln' | 'null'; key: string; at: number }
export const BOSS_RADIO: Readonly<Record<string, { pre: readonly RadioLine[]; post: readonly RadioLine[] }>> = {
  mahlwerk: {
    pre: [{ who: 'kiln', key: 'radio.mahlwerk.pre.0', at: 0 }, { who: 'null', key: 'radio.mahlwerk.pre.1', at: 2.6 }, { who: 'kiln', key: 'radio.mahlwerk.pre.2', at: 5 }],
    post: [{ who: 'null', key: 'radio.mahlwerk.post.0', at: 0.8 }, { who: 'kiln', key: 'radio.mahlwerk.post.1', at: 3.4 }],
  },
};

/** Enemy row the boss appears with in the world (pools from enemyHp('boss') x layers). `art` = placeholder look of
 * the inherited renderer until the cast art (b/mahlwerk/...) is wired in. */
export function bossEnemyDef(b: BossDef): FoeDef {
  return {
    id: b.id, body: 'mech', ttk: 'boss', layers: { ...MAHLWERK.layers }, posture: 0, wears: [], finisher: 'none',
    ai: 'boss', role: 'boss', speed: 1, r: MAHLWERK.r, mass: MAHLWERK.mass, poise: 9999, attacks: [], art: 'boss_warden', xp: 200, credits: 0, boss: true,
  };
}
