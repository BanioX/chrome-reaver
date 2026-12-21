/**
 * Feste Einheiten (Zielbild R13, Teil 3.1a, E-081, Entwurf docs/plan/UMBAU-PAKET-3.md): jeder Fund ist genau eine
 * dieser Zeilen. Name `u.<id>` (Deutsch und Englisch), Bild aus Grundform und Hersteller, feste Werte, ein fester
 * Effekt (heute eine feste Eigenschaft), bei Waffen zwei feste Fähigkeiten.
 *
 * Naht: `power` und `quality` sind innere Zahlen. unitSeed() in src/core/units.ts macht daraus einen Gegenstand der
 * alten Form (GS = power), damit Bau, Kampfwerte, Bot und Simulation unverändert rechnen. Die Anzeige zeigt sie nie.
 * Neue Einheit = neue Zeile; nie eine id umbenennen (Spielstand), sonst RENAMED.
 */
export type UnitFrom = 'start' | 'worn' | 'boss';
export interface UnitDef {
  id: string;
  /** Grundform (src/data/bases.ts) */
  base: string;
  maker: string;
  /** zwei feste Fähigkeiten aus dem Pool der Grundform (Waffen; Signatur: die der Grundform) */
  abilities?: readonly string[];
  /** der feste Effekt: Eigenschaften mit festem Wert im Bereich (0..1) */
  effect: readonly { prop: string; roll: number }[];
  /** woher: Start-Bau, von Gegnern getragen (Abriss, Tod, Kisten), Boss (Signatur) */
  from: UnitFrom;
  /** kann aus Kisten, Boss-Beute und Raum-Belohnungen kommen (nicht nur getragen) */
  drop: boolean;
  /** innere Stärke (Naht: GS der alten Rechnung) */
  power: number;
  /** innere Güte 0..100 (Naht) */
  quality: number;
}

const W = (id: string, base: string, maker: string, abilities: string[], prop: string, from: UnitFrom = 'worn', power = 3): UnitDef =>
  ({ id, base, maker, abilities, effect: [{ prop, roll: 0.6 }], from, drop: from === 'worn', power, quality: from === 'start' ? 50 : 60 });
const P = (maker: 'ferrox' | 'nivex', slot: string, id: string, prop: string): UnitDef =>
  ({ id, base: `${maker}_${slot}`, maker, effect: [{ prop, roll: 0.6 }], from: 'worn', drop: true, power: 3, quality: 60 });

export const UNITS: readonly UnitDef[] = [
  // Waffen: Start
  W('proto_blade', 'blade', 'ferrox', ['whirl_cut', 'storm_thrust'], 'p_posture_dmg', 'start', 1),
  W('proto_pulse', 'pulse', 'nivex', ['burst_volley', 'stasis_mine'], 'p_ranged_dmg', 'start', 1),
  // Waffen: getragen
  W('rust_edge', 'blade', 'ferrox', ['whirl_cut', 'leap_strike'], 'p_posture_dmg'),
  W('glass_edge', 'blade', 'nivex', ['leap_strike', 'blade_wave'], 'p_crit_chance'),
  W('press_bolt', 'hammer', 'ferrox', ['quake', 'leap_smash'], 'p_posture_dmg'),
  W('shock_ram', 'hammer', 'nivex', ['hammer_whirl', 'shock_field'], 'p_ability_dmg'),
  W('spark_pulse', 'pulse', 'nivex', ['burst_volley', 'overload_beam'], 'p_crit_dmg'),
  W('rivet_pulse', 'pulse', 'ferrox', ['sentry_drone', 'stasis_mine'], 'p_ranged_dmg'),
  W('scatter_cannon', 'scatter', 'ferrox', ['slug_blast', 'recoil_jump'], 'p_ranged_dmg'),
  W('splinter_arm', 'scatter', 'nivex', ['shrapnel_mine', 'dragon_breath'], 'p_ability_dmg'),
  // Signatur
  { id: 'shredder_fist', base: 'shredder_fist', maker: 'ferrox', effect: [{ prop: 'p_melee_dmg', roll: 0.7 }, { prop: 'p_posture_dmg', roll: 0.7 }], from: 'boss', drop: false, power: 5, quality: 70 },
  // Kern
  { id: 'emergency_reactor', base: 'reactor_mk1', maker: 'ferrox', effect: [{ prop: 'p_charge_gain', roll: 0.5 }], from: 'start', drop: true, power: 1, quality: 50 },
  // Körperteile (Ferrox: Panzer und Struktur; Nivex: Schild und Tempo)
  P('ferrox', 'head', 'rivet_head', 'p_armor'),
  P('ferrox', 'torso', 'boiler_chest', 'p_structure'),
  P('ferrox', 'arms', 'press_arms', 'p_melee_dmg'),
  P('ferrox', 'legs', 'stomp_legs', 'p_res_kinetic'),
  P('ferrox', 'back', 'stack_back', 'p_ability_dmg'),
  P('nivex', 'head', 'glass_visor', 'p_crit_chance'),
  P('nivex', 'torso', 'shell_chest', 'p_shield'),
  P('nivex', 'arms', 'coil_arms', 'p_attack_speed'),
  P('nivex', 'legs', 'glide_legs', 'p_speed'),
  P('nivex', 'back', 'spark_back', 'p_shield_regen'),
];

const BY_ID = new Map(UNITS.map((u) => [u.id, u]));
/** Einheit nach id oder undefined */
export const findUnit = (id: string): UnitDef | undefined => BY_ID.get(id);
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
/** Wie viele Stück einer Einheit man besitzen darf: Waffen zwei (eine je Hand), alles andere eins (R13) */
export const unitCap = (slot: string): number => (slot === 'melee' || slot === 'ranged' ? 2 : 1);
/** Schrott, wenn eine Einheit über die Grenze hinausgeht (Signatur mehr) */
export const UNIT_SCRAP = { unit: 4, signature: 30 } as const;
