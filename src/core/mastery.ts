/**
 * Mastery of the weapon families (Zielbild R5, Teil 3.3), pure: levels from XP, what is unlocked, the chosen branch of
 * the fork, and which family a hit belongs to. Data: src/data/mastery.ts; numbers: MASTERY_XP in balance.ts.
 */
import type { Hit, MasteryState, ModDef, SaveDataV2 } from './types';
import { ABILITIES } from '../data/abilities';
import { MELEE_BASES, RANGED_BASES, FIST_BASE } from '../data/weapons';
import { MASTERY, MASTERY_FAMILIES, MASTERY_MAX, masteryDef, masteryFamilyOf, type ForkPick, type MasteryFamily, type MasteryReward } from '../data/mastery';
import { MASTERY_XP } from '../data/balance';

type Mastered = Pick<SaveDataV2, 'mastery'>;

/** Family index per ability (its own family, whatever hand casts it), -1 none */
const ABILITY_FAM = Int8Array.from(ABILITIES.map((a) => {
  const b = [...MELEE_BASES, ...RANGED_BASES, FIST_BASE].find((x) => (x.sig?.abilities ?? x.abilityPool ?? []).includes(a.id));
  const f = b ? masteryFamilyOf(b.id) : null;
  return f ? MASTERY_FAMILIES.indexOf(f) : -1;
}));
/** MASTERY_FAMILIES index of the weapon behind a hit; effects (procs) and the environment belong to none */
export const hitFam = (h: Hit): number => (h.fam >= 0 ? h.fam : h.ability >= 0 ? ABILITY_FAM[h.ability] : -1);

export function levelOf(xp: number): number {
  let l = 1;
  while (l < MASTERY_MAX && xp >= MASTERY_XP[l]) l++;
  return l;
}
export const masteryLevel = (s: Mastered, f: MasteryFamily): number => levelOf(s.mastery[f]?.xp ?? 0);
/** Share of the way from this level to the next (1 at the highest) */
export function levelShare(xp: number): number {
  const l = levelOf(xp);
  return l >= MASTERY_MAX ? 1 : (xp - MASTERY_XP[l - 1]) / (MASTERY_XP[l] - MASTERY_XP[l - 1]);
}
/** What level `lvl` (2 to 5) gives */
export const rewardAt = (f: MasteryFamily, lvl: number): MasteryReward => masteryDef(f).at[lvl - 2];
export const FORK_LEVEL = MASTERY[0].at.findIndex((r) => r.t === 'fork') + 2;
export const forkOf = (s: Mastered, f: MasteryFamily): ForkPick => s.mastery[f]?.fork ?? 'a';

/** Mods, chain ender and growth of a family at its state (what buildKit applies to the hand that holds it) */
export function masteryPerks(f: MasteryFamily, st: MasteryState | undefined): { level: number; mods: ModDef[]; ender: boolean; grow: number } {
  const level = levelOf(st?.xp ?? 0), mods: ModDef[] = [];
  let ender = false;
  for (let l = 2; l <= level; l++) {
    const r = rewardAt(f, l);
    if (r.t === 'mod') mods.push(r.mod);
    else if (r.t === 'fork') mods.push(st?.fork === 'b' ? r.b : r.a);
    else if (r.t === 'ender') ender = true;
  }
  return { level, mods, ender, grow: masteryDef(f).grow.v * (level - 1) };
}
/** Level of the family that unlocks an ability, or 0 */
export function abilityLevel(ability: string): { f: MasteryFamily; level: number } | null {
  for (const m of MASTERY) { const k = m.at.findIndex((r) => r.t === 'ability' && r.id === ability); if (k >= 0) return { f: m.id, level: k + 2 }; }
  return null;
}
export const masteryUnlocks = (s: Mastered, ability: string): boolean => {
  const a = abilityLevel(ability);
  return !!a && masteryLevel(s, a.f) >= a.level;
};
/** Choose a branch of the fork (free, any time once it is open); no change = the same save */
export function chooseFork(s: SaveDataV2, f: MasteryFamily, pick: ForkPick): SaveDataV2 {
  if (masteryLevel(s, f) < FORK_LEVEL || forkOf(s, f) === pick) return s;
  const o = structuredClone(s);
  o.mastery[f] = { ...o.mastery[f], fork: pick };
  return o;
}
/** Only known families, finite XP and valid branches stay (load) */
export function sanitizeMastery(raw: unknown): Record<string, MasteryState> {
  const out: Record<string, MasteryState> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const f of MASTERY_FAMILIES) {
    const r = (raw as Record<string, unknown>)[f] as Partial<MasteryState> | undefined;
    if (!r || typeof r !== 'object' || typeof r.xp !== 'number' || !Number.isFinite(r.xp) || r.xp <= 0) continue;
    out[f] = { xp: r.xp, ...(r.fork === 'a' || r.fork === 'b' ? { fork: r.fork } : {}) };
  }
  return out;
}
/** Book XP of the world into the save (in place, called every tick by the session); returns families that rose a level */
export function bookXp(s: Mastered, xp: Float64Array): MasteryFamily[] | null {
  let up: MasteryFamily[] | null = null;
  for (let i = 0; i < xp.length; i++) {
    if (xp[i] <= 0) continue;
    const f = MASTERY_FAMILIES[i], m = (s.mastery[f] ??= { xp: 0 }), was = levelOf(m.xp);
    m.xp += xp[i]; xp[i] = 0;
    if (levelOf(m.xp) > was) (up ??= []).push(f);
  }
  return up;
}
