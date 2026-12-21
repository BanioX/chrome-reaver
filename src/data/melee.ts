/**
 * Nahkampf-Hiebe (Daten der Kampf-Kette A): je Waffenbasis ein Satz Hiebe mit den Ids aus MeleeMoves
 * (atk1..atk5, heavy, launch, air, slam). Die Welt liest sie über `movesOf(base)` und Kit.melee.moves.
 * `dmg` ist der Faktor auf den Treffer der Waffe (Kit.melee.dmg), `posture` der Haltungsschaden aus POSTURE_DMG
 * (die Welt multipliziert mit Kit.melee.postureMul, Hammer x2).
 * MELEE (MeleeDef) bleibt für Wiki und Design-Dokument, bis die Basen als BaseDef vorliegen.
 * Texte: melee.<id>.name in src/i18n.
 */
import type { AttackStep, MeleeDef } from '../core/types';
import { POSTURE_DMG } from './balance';

/** Hieb-Baustein: Werte, die nicht angegeben sind, kommen aus dem Standard */
const st = (anim: string, dur: number, hits: number[], range: number, arc: number, dmg: number, o: Partial<AttackStep> = {}): AttackStep => ({
  anim, dur, hits, range, arc, dmg, lunge: 10, knock: 50, stagger: 0.24, stop: 0.045, shake: 1, chainAt: 0.45, posture: POSTURE_DMG.chain, ...o,
});

/** Alle Hiebe aus Tempo, Reichweite, zusätzlichem Öffnungswinkel und Wucht (Hitstop/Beben) */
export function meleeSteps(speed: number, reach: number, arcAdd: number, weight = 1): Pick<MeleeDef, 'chain' | 'heavy' | 'launcher' | 'slam' | 'air'> {
  const s = speed, r = reach, k = weight;
  return {
    chain: [
      st('atk1', 0.3 * s, [0.09 * s], 30 * r, 120 + arcAdd, 0.68, { lunge: 11, stop: 0.045 * k, shake: k, chainAt: 0.8 }),
      st('atk2', 0.3 * s, [0.09 * s], 30 * r, 120 + arcAdd, 0.72, { lunge: 11, stop: 0.045 * k, shake: k, chainAt: 0.8 }),
      st('atk3', 0.38 * s, [0.14 * s], 33 * r, 90 + arcAdd, 0.95, { lunge: 14, knock: 70, stop: 0.06 * k, shake: 1.5 * k, chainAt: 0.8 }),
      st('atk4', 0.34 * s, [0.1 * s], 40 * r, 40 + arcAdd / 2, 0.9, { lunge: 24, knock: 60, stop: 0.045 * k, shake: k, chainAt: 0.8 }),
      st('atk5', 0.52 * s, [0.12 * s, 0.26 * s], 36 * r, 360, 0.85, { lunge: 6, knock: 130, stagger: 0.4, stop: 0.08 * k, shake: 2.2 * k, chainAt: 0.9 }),
    ],
    heavy: st('heavy', 0.46 * s, [0.12 * s], 42 * r, 170 + arcAdd, 3.0, { lunge: 18, knock: 170, stagger: 0.7, stop: 0.11 * k, shake: 3.2 * k, posture: POSTURE_DMG.heavy }),
    launcher: st('launch', 0.42 * s, [0.12 * s], 32 * r, 120 + arcAdd, 1.2, { lunge: 8, knock: 10, stagger: 1.1, stop: 0.07 * k, shake: 1.8 * k, launch: 250, posture: POSTURE_DMG.launcher }),
    air: st('air', 0.27 * s, [0.08 * s], 32 * r, 150 + arcAdd, 1.0, { lunge: 4, knock: 15, stagger: 0.5, stop: 0.05 * k, launch: 70, chainAt: 0.4, posture: POSTURE_DMG.air }),
    slam: st('slam', 0.42 * s, [0.16 * s], 42 * r, 360, 1.9, { lunge: 0, knock: 90, stagger: 0.8, stop: 0.1 * k, shake: 3.4 * k, smash: true, posture: POSTURE_DMG.slam }),
  };
}

export const MELEE: MeleeDef[] = [
  { id: 'blade', dmg: 15, speed: 1, reach: 1, crit: 0.05, color: 0x5fe8ff, ...meleeSteps(1, 1, 20) },
];

export const meleeById = (id: string): MeleeDef => {
  const m = MELEE.find((x) => x.id === id);
  if (!m) throw new Error('Nahkampfwaffe fehlt: ' + id);
  return m;
};

/** Hiebe einer Basis nach Hieb-Id (MeleeMoves.chain/heavy/launcher/air/slam) */
export type MoveSet = Readonly<Record<string, AttackStep>>;
function toSet(family: string, m: Pick<MeleeDef, 'chain' | 'heavy' | 'launcher' | 'slam' | 'air'>, finale: AttackStep): MoveSet {
  const o: Record<string, AttackStep> = { [`${family}.finale`]: finale };
  const put = (s: AttackStep, alias?: string): void => { o[s.anim] = s; o[`${family}.${s.anim}`] = s; if (alias) o[`${family}.${alias}`] = s; };
  for (const s of m.chain) put(s);
  // the heavy also answers to the base's own heavy id (shredder_fist: '.grind', src/data/weapons.ts)
  put(m.heavy, 'grind'); put(m.launcher); put(m.air); put(m.slam);
  return o;
}
/**
 * Das andere Ende der Kette ab Meisterschaft Stufe 5 (src/data/mastery.ts), Id `<basis>.finale`, mit vorhandenen
 * Bewegungen: Klinge ein langer Stoss durch die Reihe, Hammer ein Einschlag über Kopf, der die Haltung bricht, Faust ein
 * Haken, der Gegner in die Luft hebt.
 */
const FINALE = {
  blade: st('atk4', 0.46, [0.12], 74, 50, 2.6, { lunge: 46, knock: 120, stagger: 0.4, stop: 0.08, shake: 2.2, chainAt: 0.85 }),
  hammer: st('heavy', 0.56, [0.2], 54, 360, 2.4, { lunge: 10, knock: 150, stagger: 0.6, stop: 0.14, shake: 4, chainAt: 0.9, posture: POSTURE_DMG.heavy }),
  fist: st('atk5', 0.48, [0.14], 36, 150, 2.4, { lunge: 14, knock: 12, stagger: 0.9, stop: 0.1, shake: 2.6, chainAt: 0.85, launch: 230 }),
} as const;
/**
 * Hiebe je Waffenbasis, je unter der kurzen Id (`atk1`) und der Id der Basis (`blade.atk1`, MeleeMoves aus buildKit). Das Tempo der Kette kommt zur Laufzeit aus Kit.melee.speed (Hammer langsamer),
 * hier nur Form, Reichweite und Wucht: Klinge schnell und eng, Hammer weite Bögen und schwerer Hitstop,
 * Schredderfaust kurze, wuchtige Faustschläge.
 */
export const MOVE_SETS: Readonly<Record<string, MoveSet>> = {
  blade: toSet('blade', meleeSteps(1, 1, 20), FINALE.blade),
  hammer: toSet('hammer', meleeSteps(1, 1.2, 50, 1.6), FINALE.hammer),
  shredder_fist: toSet('shredder_fist', meleeSteps(1, 0.9, 30, 1.4), FINALE.fist),
  // Faust der leeren Hand (R2): kurze, schnelle Schläge mit etwas mehr Wucht als die Klinge
  fist: toSet('fist', meleeSteps(1, 0.85, 10, 1.15), FINALE.fist),
};
/** Hiebe einer Basis (unbekannte Basis: Klinge) */
export const movesOf = (base: string): MoveSet => MOVE_SETS[base] ?? MOVE_SETS.blade;
