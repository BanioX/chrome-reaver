/**
 * Feste Einheiten (Zielbild R13, Teil 3.1a E-081, aufgeräumt in Teil 3.1b E-082, Entwurf docs/plan/UMBAU-PAKET-3.md):
 * jeder Fund ist genau eine dieser Zeilen. Name `u.<id>` (Deutsch und Englisch), Bild aus Grundform und Hersteller,
 * feste Werte, ein fester Effekt, bei Waffen zwei feste Fähigkeiten.
 *
 * - `power`: innere Stärke, ein Faktor auf den Treffer der Waffe und auf die mitwachsenden Grundwerte der Grundform
 *   (STAT_DEFS `scales`). Die Anzeige zeigt ihn nie, nur die Werte und die Pfeile im Vergleich.
 * - `bonus`: der feste Zahlen-Effekt («+9 % Haltungsschaden»).
 * - `fx`: der Effekt, der etwas tut (ModDef aus UNIT_FX unten, Teil 3.1b), bei den getragenen Waffen.
 *
 * Neue Einheit = neue Zeile; nie eine id umbenennen (Spielstand), sonst RENAMED.
 */
import type { ModDef, Stats } from '../core/types';
import { UNIT_POWER } from './balance';

export type UnitFrom = 'start' | 'worn' | 'boss';
export interface UnitDef {
  id: string;
  /** Grundform (src/data/bases.ts) */
  base: string;
  maker: string;
  /** zwei feste Fähigkeiten aus dem Pool der Grundform (Waffen; Signatur: die der Grundform) */
  abilities?: readonly string[];
  /** fester Zahlen-Effekt */
  bonus: Partial<Stats>;
  /** fester Effekt mit Wirkung (id in UNIT_FX) */
  fx?: string;
  /** woher: Start-Bau, von Gegnern getragen (Abriss, Tod, Kisten), Boss (Signatur) */
  from: UnitFrom;
  /** kann aus Kisten, Boss-Beute und Raum-Belohnungen kommen (nicht nur getragen) */
  drop: boolean;
  /** innere Stärke (Faktor, siehe oben) */
  power: number;
}

/**
 * Effekte mit Wirkung der getragenen Waffen (Teil 3.1b): gebaut aus den Bausteinen der Effekt-Maschine
 * (src/core/effects.ts). Schaden von Aktionen ist ein Faktor auf den Referenztreffer der Waffe (wie bei Fähigkeiten).
 * Text: `fx.<id>` (Name) und describeMod (Wirkung). Zwei gleiche Einheiten in beiden Händen zählen einmal.
 */
export const UNIT_FX: readonly ModDef[] = [
  // Rostschneide: jeder fünfte Nahkampftreffer schlägt eine Wuchtwelle (viel Haltung)
  { id: 'fx_rust_edge', kind: 'unit', tags: ['area'], effects: [{ on: 'meleeHit', cond: { n: 5 }, do: { a: 'blast', dmg: 0.9, r: 30, type: 'impact' } }] },
  // Glasklinge: Volltreffer im Nahkampf springen als Blitz auf zwei Gegner über
  { id: 'fx_glass_edge', kind: 'unit', tags: ['projectile'], effects: [{ on: 'crit', cond: { from: 'melee', icd: 0.3 }, do: { a: 'bolt', dmg: 0.8, jumps: 2, type: 'electric' } }] },
  // Pressbolzen: ein schwerer Hieb drückt eine Druckwelle um das Ziel
  { id: 'fx_press_bolt', kind: 'unit', tags: ['area'], effects: [{ on: 'heavyHit', do: { a: 'blast', dmg: 1.4, r: 44, type: 'impact' } }] },
  // Stossbär: wer taumelt, bekommt einen Schock
  { id: 'fx_shock_ram', kind: 'unit', tags: ['field'], effects: [{ on: 'stagger', do: { a: 'status', id: 'shock', t: 3 } }] },
  // Funkenpuls: jeder achte Schuss springt als Blitz weiter
  { id: 'fx_spark_pulse', kind: 'unit', tags: ['projectile'], effects: [{ on: 'rangedHit', cond: { n: 8 }, do: { a: 'bolt', dmg: 0.9, jumps: 1, type: 'electric' } }] },
  // Nietpuls: Treffer zersetzen mit 12 % den Panzer (Korrosion)
  { id: 'fx_rivet_pulse', kind: 'unit', tags: ['projectile'], effects: [{ on: 'rangedHit', cond: { chance: 0.12 }, do: { a: 'status', id: 'corrosion', t: 4 } }] },
  // Streukanone: ein Gegner, den die Waffe erledigt, platzt mit einer Explosion
  { id: 'fx_scatter_cannon', kind: 'unit', tags: ['area'], effects: [{ on: 'kill', cond: { from: 'ranged' }, do: { a: 'blast', dmg: 1.2, r: 40, type: 'explosive' } }] },
  // Splitterarm: ein Perfekt-Ausweichen schiesst eine Splittersalve
  { id: 'fx_splinter_arm', kind: 'unit', tags: ['projectile'], effects: [{ on: 'perfect', do: { a: 'shots', dmg: 0.7, count: 5, spread: 0.45, type: 'kinetic' } }] },
];

const { start: PS, worn: PW, boss: PB } = UNIT_POWER;
const W = (id: string, base: string, maker: string, abilities: string[], bonus: Partial<Stats>, from: UnitFrom = 'worn'): UnitDef =>
  ({ id, base, maker, abilities, bonus, fx: from === 'worn' ? `fx_${id}` : undefined, from, drop: from === 'worn', power: from === 'start' ? PS : PW });
const P = (maker: 'ferrox' | 'nivex', slot: string, id: string, bonus: Partial<Stats>): UnitDef =>
  ({ id, base: `${maker}_${slot}`, maker, bonus, from: 'worn', drop: true, power: PW });

export const UNITS: readonly UnitDef[] = [
  // Waffen: Start (nur der Zahlen-Effekt: der erste Fund einer Familie bringt die Wirkung)
  W('proto_blade', 'blade', 'ferrox', ['whirl_cut', 'storm_thrust'], { postureDmg: 0.09 }, 'start'),
  W('proto_pulse', 'pulse', 'nivex', ['burst_volley', 'stasis_mine'], { rangedDmg: 0.07 }, 'start'),
  // Waffen: getragen
  W('rust_edge', 'blade', 'ferrox', ['whirl_cut', 'leap_strike'], { postureDmg: 0.09 }),
  W('glass_edge', 'blade', 'nivex', ['leap_strike', 'blade_wave'], { critChance: 0.04 }),
  W('press_bolt', 'hammer', 'ferrox', ['quake', 'leap_smash'], { postureDmg: 0.09 }),
  W('shock_ram', 'hammer', 'nivex', ['hammer_whirl', 'shock_field'], { abilityDmg: 0.08 }),
  W('spark_pulse', 'pulse', 'nivex', ['burst_volley', 'overload_beam'], { critDmg: 0.19 }),
  W('rivet_pulse', 'pulse', 'ferrox', ['sentry_drone', 'stasis_mine'], { rangedDmg: 0.07 }),
  W('scatter_cannon', 'scatter', 'ferrox', ['slug_blast', 'recoil_jump'], { rangedDmg: 0.07 }),
  W('splinter_arm', 'scatter', 'nivex', ['shrapnel_mine', 'dragon_breath'], { abilityDmg: 0.08 }),
  // Signatur (Wirkung: die der Grundform, sig_shredder_fist)
  { id: 'shredder_fist', base: 'shredder_fist', maker: 'ferrox', bonus: { meleeDmg: 0.075, postureDmg: 0.1 }, from: 'boss', drop: false, power: PB },
  // Kern
  { id: 'emergency_reactor', base: 'reactor_mk1', maker: 'ferrox', bonus: { chargeGain: 0.085 }, from: 'start', drop: true, power: PS },
  // Körperteile (Ferrox: Panzer und Struktur; Nivex: Schild und Tempo)
  P('ferrox', 'head', 'rivet_head', { armor: 9 }),
  P('ferrox', 'torso', 'boiler_chest', { structure: 14 }),
  P('ferrox', 'arms', 'press_arms', { meleeDmg: 0.07 }),
  P('ferrox', 'legs', 'stomp_legs', { res_kinetic: 0.064 }),
  P('ferrox', 'back', 'stack_back', { abilityDmg: 0.08 }),
  P('nivex', 'head', 'glass_visor', { critChance: 0.038 }),
  P('nivex', 'torso', 'shell_chest', { shield: 11 }),
  P('nivex', 'arms', 'coil_arms', { attackSpeed: 0.054 }),
  P('nivex', 'legs', 'glide_legs', { speed: 7 }),
  P('nivex', 'back', 'spark_back', { shieldRegen: 4.3 }),
];

const BY_ID = new Map(UNITS.map((u) => [u.id, u]));
/** Einheit nach id oder undefined */
export const findUnit = (id: string): UnitDef | undefined => BY_ID.get(id);
const FX_BY_ID = new Map(UNIT_FX.map((m) => [m.id, m]));
/** Effekt mit Wirkung nach id */
export const findUnitFx = (id: string): ModDef | undefined => FX_BY_ID.get(id);
/**
 * Die Einheit, die ein Gegner mit dieser Grundform und diesem Hersteller trägt (Leitsatz): die getragene, sonst die
 * stärkste mit dieser Grundform und diesem Hersteller, sonst die stärkste mit dieser Grundform.
 */
export function wornUnit(base: string, maker: string): UnitDef | undefined {
  const same = UNITS.filter((u) => u.base === base);
  const exact = same.filter((u) => u.maker === maker);
  return exact.find((u) => u.from === 'worn' || u.from === 'boss')
    ?? [...exact].sort((a, b) => b.power - a.power)[0]
    ?? [...same].sort((a, b) => b.power - a.power)[0];
}
/** Die Start-Einheit einer Grundform und eines Herstellers (Umzug alter Funde, Simulation) */
export const startUnit = (base: string, maker?: string): UnitDef | undefined =>
  UNITS.find((u) => u.from === 'start' && u.base === base && (!maker || u.maker === maker));
/** Wie viele Stück einer Einheit man besitzen darf: Waffen zwei (eine je Hand), alles andere eins (R13) */
export const unitCap = (slot: string): number => (slot === 'melee' || slot === 'ranged' ? 2 : 1);
/** Schrott, wenn eine Einheit über die Grenze hinausgeht (Signatur mehr) */
export const UNIT_SCRAP = { unit: 4, signature: 30 } as const;
