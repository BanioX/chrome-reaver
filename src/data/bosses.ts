/**
 * Bosse. Jede Phase beginnt unter `below` Lebensanteil, hat eigene Angriffe, Tempo und Pause.
 * `expose` = Sekunden ohne Panzerung nach dem Angriff (die Lücke, die man nutzen soll).
 * Texte: b.<id>.name, b.<id>.p<phase> (Ansage beim Phasenwechsel) in src/i18n.
 * Platzhalter: ein Fabrikwächter, der die Boss-Maschine mit allen allgemeinen Angriffen zeigt.
 */
import type { LegacyBossDef as BossDef, BossAttack, FoeDef } from '../core/types';

const A = (kind: BossAttack['kind'], windup: number, dmg: number, o: Partial<BossAttack> = {}): BossAttack => ({ kind, windup, dmg, ...o });

export const BOSSES: BossDef[] = [
  { id: 'b_warden', hp: 4200, r: 20, art: 'boss_warden', credits: 300, scrap: 40, music: 'boss', armor: 0.35, range: 110, phases: [
    { below: 1, speed: 40, pause: 1.1, attacks: [A('charge', 0.9, 20, { expose: 2 }), A('aimed', 0.7, 8, { n: 5, speed: 230 }), A('summon', 0.8, 0, { n: 3, summon: 'slasher' }), A('slam', 1.0, 22, { r: 50, expose: 1.6 })] },
    { below: 0.6, speed: 46, pause: 0.9, attacks: [A('mines', 0.9, 14, { n: 6, r: 24 }), A('dashChain', 0.6, 14, { n: 3, expose: 1.2 }), A('beam', 1.0, 18, { r: 11 }), A('lanes', 1.0, 16, { n: 3, speed: 400 }), A('shieldUp', 0.8, 0, { n: 2, summon: 'repair_drone', expose: 2.5 })] },
    { below: 0.25, speed: 56, pause: 0.7, attacks: [A('spiral', 0.6, 10, { n: 32, speed: 130 }), A('laserGrid', 1.0, 18, { n: 4 }), A('nova', 0.9, 16, { r: 220, speed: 160 }), A('rain', 0.8, 14, { n: 12, r: 22 }), A('teleport', 0.5, 18, { r: 34 }), A('sweep', 0.9, 16, { n: 1, speed: 1.6, expose: 1.4 }), A('ring', 0.8, 10, { n: 16, speed: 120 }), A('grab', 0.9, 22, { r: 30, expose: 1.6 })] },
  ] },
];
export const bossById = (id: string): BossDef | undefined => BOSSES.find((b) => b.id === id);

/** Gegner-Daten, mit denen ein Boss in der Welt erscheint */
export function bossEnemyDef(b: BossDef): FoeDef {
  return { id: b.id, body: 'mech', ttk: 'boss', layers: { shield: 0.15, armor: 0.3, structure: 0.75 }, posture: 0, wears: [], finisher: 'none',
    ai: 'golem', role: 'boss', speed: 1, r: b.r, mass: 99, poise: 9999, attacks: [], art: b.art, humanoid: b.humanoid, xp: 200, credits: 0, boss: true };
}
