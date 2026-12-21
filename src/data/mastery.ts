/**
 * Meisterschaft der Waffenfamilien (Zielbild R5, Teil 3.3, E-085): sie gehört der Familie im Spielstand, nie dem
 * einzelnen Fund, und steigt durch Benutzen (Schaden, den die Familie macht: `MASTERY_XP` in balance.ts). Eine Familie
 * hinzufügen heisst eine Zeile füllen.
 *
 * - `grow`: ein kleiner Wert je Stufe über 1 (gedeckelt durch die höchste Stufe), nur für die Hand mit dieser Familie.
 * - `at`: was Stufe 2 bis 5 freischaltet: eine Fähigkeit der Familie, einen Griff (Effekt mit Wirkung), die Gabelung
 *   (A oder B, jederzeit kostenlos umstellbar, ohne Wahl gilt A) oder ein anderes Ende der Kette.
 *
 * Effekte mit `cond.fam` zählen nur Treffer dieser Familie. Texte: `ms.<id>` (Name) und `ms.<id>.d` (ein kurzer Satz).
 */
import type { ModDef } from '../core/types';
import { MASTERY_GROW } from './balance';

export const MASTERY_FAMILIES = ['fist', 'blade', 'hammer', 'pulse', 'scatter'] as const;
export type MasteryFamily = (typeof MASTERY_FAMILIES)[number];
export const MASTERY_MAX = 5;
export type ForkPick = 'a' | 'b';

export type MasteryReward =
  | { t: 'ability'; id: string }
  | { t: 'mod'; mod: ModDef }
  | { t: 'fork'; a: ModDef; b: ModDef }
  /** Nahkampf: der fünfte Hieb wird zu `<basis>.finale`; Fernkampf: die letzte starke Kugel einer Entladung trifft viel härter */
  | { t: 'ender'; id: string };

export interface MasteryDef {
  id: MasteryFamily;
  grow: { k: 'tempo' | 'dmg' | 'posture'; v: number };
  /** Stufe 2, 3, 4, 5 */
  at: readonly [MasteryReward, MasteryReward, MasteryReward, MasteryReward];
}
type Fx = NonNullable<ModDef['effects']>[number];
const mod = (id: string, tags: ModDef['tags'], ...effects: Fx[]): ModDef => ({ id, kind: 'mastery', tags, effects });

export const MASTERY: readonly MasteryDef[] = [
  {
    // die Faust kennt ihre vier Fähigkeiten von Anfang an; statt Fähigkeiten bekommt sie zwei Griffe
    id: 'fist', grow: { k: 'dmg', v: MASTERY_GROW.fist },
    at: [
      { t: 'mod', mod: mod('ms_fist_grip', [], { on: 'finisher', cond: { fam: 'fist' }, do: { a: 'shield', pct: 0.35 } }) },
      {
        t: 'fork',
        a: mod('ms_fist_a', ['area'], { on: 'meleeHit', cond: { fam: 'fist', n: 3 }, do: { a: 'blast', dmg: 3.4, r: 40, type: 'impact' } }),
        b: mod('ms_fist_b', [], { on: 'meleeHit', cond: { fam: 'fist', n: 4 }, do: { a: 'cdCut', s: 0.5 } }),
      },
      { t: 'mod', mod: mod('ms_fist_pull', [], { on: 'heavyHit', cond: { fam: 'fist' }, do: { a: 'pull', r: 90, force: 200 } }) },
      { t: 'ender', id: 'ms_fist_end' },
    ],
  },
  {
    id: 'blade', grow: { k: 'tempo', v: MASTERY_GROW.blade },
    at: [
      { t: 'ability', id: 'leap_strike' },
      {
        t: 'fork',
        a: mod('ms_blade_a', ['projectile'], { on: 'meleeHit', cond: { fam: 'blade', n: 3 }, do: { a: 'bolt', dmg: 1.3, jumps: 1, type: 'kinetic' } }),
        b: mod('ms_blade_b', [], { on: 'meleeHit', cond: { fam: 'blade', n: 4 }, do: { a: 'status', id: 'leak', t: 4 } }),
      },
      { t: 'ability', id: 'blade_wave' },
      { t: 'ender', id: 'ms_blade_end' },
    ],
  },
  {
    id: 'hammer', grow: { k: 'posture', v: MASTERY_GROW.hammer },
    at: [
      { t: 'ability', id: 'hammer_whirl' },
      {
        t: 'fork',
        a: mod('ms_hammer_a', ['area'], { on: 'heavyHit', cond: { fam: 'hammer' }, do: { a: 'blast', dmg: 1.2, r: 60, type: 'impact', delay: 0.35 } }),
        b: mod('ms_hammer_b', [], { on: 'heavyHit', cond: { fam: 'hammer' }, do: { a: 'pull', r: 110, force: 240 } }),
      },
      { t: 'ability', id: 'shock_field' },
      { t: 'ender', id: 'ms_hammer_end' },
    ],
  },
  {
    id: 'pulse', grow: { k: 'dmg', v: MASTERY_GROW.pulse },
    at: [
      { t: 'ability', id: 'sentry_drone' },
      {
        t: 'fork',
        a: mod('ms_pulse_a', ['projectile'], { on: 'rangedHit', cond: { fam: 'pulse', n: 10 }, do: { a: 'bolt', dmg: 0.7, jumps: 2, type: 'electric' } }),
        b: mod('ms_pulse_b', [], { on: 'rangedHit', cond: { fam: 'pulse', n: 6 }, do: { a: 'mark', dur: 4, bonus: 0.2, from: 'melee' } }),
      },
      { t: 'ability', id: 'overload_beam' },
      { t: 'ender', id: 'ms_pulse_end' },
    ],
  },
  {
    id: 'scatter', grow: { k: 'dmg', v: MASTERY_GROW.scatter },
    at: [
      { t: 'ability', id: 'shrapnel_mine' },
      {
        t: 'fork',
        a: mod('ms_scatter_a', ['area'], { on: 'rangedHit', cond: { fam: 'scatter', n: 10 }, do: { a: 'blast', dmg: 0.8, r: 40, type: 'explosive' } }),
        b: mod('ms_scatter_b', [], { on: 'rangedHit', cond: { fam: 'scatter', chance: 0.08 }, do: { a: 'status', id: 'burn', t: 4 } }),
      },
      { t: 'ability', id: 'dragon_breath' },
      { t: 'ender', id: 'ms_scatter_end' },
    ],
  },
];
export const masteryDef = (f: MasteryFamily): MasteryDef => MASTERY[MASTERY_FAMILIES.indexOf(f)];
export const isMasteryFamily = (x: string): x is MasteryFamily => (MASTERY_FAMILIES as readonly string[]).includes(x);

/** Familie einer Waffen-Grundform; die Signatur-Faust zählt zur Faust (Entwurf Paket 2) */
export function masteryFamilyOf(base: string): MasteryFamily | null {
  const f = base === 'shredder_fist' ? 'fist' : base;
  return isMasteryFamily(f) ? f : null;
}
export const MASTERY_MODS: readonly ModDef[] = MASTERY.flatMap((m) => m.at.flatMap((r) => (r.t === 'mod' ? [r.mod] : r.t === 'fork' ? [r.a, r.b] : [])));
