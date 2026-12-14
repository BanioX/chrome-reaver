/**
 * Nahkampfwaffen. Vorerst eine neutrale Klinge mit allen Hieben: 5er-Kette, schwerer Hieb (halten),
 * Hochschleudern, Luftkombo und Stampfer. Fähigkeiten kommen später über Merkmale aus der Ausrüstung.
 * Texte: melee.<id>.name in src/i18n.
 */
import type { AttackStep, MeleeDef } from '../core/types';

/** Hieb-Baustein: Werte, die nicht angegeben sind, kommen aus dem Standard */
const st = (anim: string, dur: number, hits: number[], range: number, arc: number, dmg: number, o: Partial<AttackStep> = {}): AttackStep => ({
  anim, dur, hits, range, arc, dmg, lunge: 10, knock: 50, stagger: 0.24, stop: 0.045, shake: 1, chainAt: 0.45, ...o,
});

/** Alle Hiebe aus Tempo, Reichweite und zusätzlichem Öffnungswinkel */
export function meleeSteps(speed: number, reach: number, arcAdd: number): Pick<MeleeDef, 'chain' | 'heavy' | 'launcher' | 'slam' | 'air'> {
  const s = speed, r = reach;
  return {
    chain: [
      st('atk1', 0.3 * s, [0.09 * s], 30 * r, 120 + arcAdd, 1.0, { lunge: 11 }),
      st('atk2', 0.3 * s, [0.09 * s], 30 * r, 120 + arcAdd, 1.05, { lunge: 11 }),
      st('atk3', 0.38 * s, [0.14 * s], 33 * r, 90 + arcAdd, 1.4, { lunge: 14, knock: 70, stop: 0.06, shake: 1.5 }),
      st('atk4', 0.34 * s, [0.1 * s], 40 * r, 40 + arcAdd / 2, 1.35, { lunge: 24, knock: 60 }),
      st('atk5', 0.52 * s, [0.12 * s, 0.26 * s], 36 * r, 360, 1.25, { lunge: 6, knock: 130, stagger: 0.4, stop: 0.08, shake: 2.2, chainAt: 0.9 }),
    ],
    heavy: st('heavy', 0.46 * s, [0.12 * s], 42 * r, 170 + arcAdd, 3.0, { lunge: 18, knock: 170, stagger: 0.7, stop: 0.11, shake: 3.2 }),
    launcher: st('launch', 0.42 * s, [0.12 * s], 32 * r, 120 + arcAdd, 1.2, { lunge: 8, knock: 10, stagger: 1.1, stop: 0.07, shake: 1.8, launch: 250 }),
    air: st('air', 0.27 * s, [0.08 * s], 32 * r, 150 + arcAdd, 1.0, { lunge: 4, knock: 15, stagger: 0.5, stop: 0.05, launch: 70, chainAt: 0.4 }),
    slam: st('slam', 0.42 * s, [0.16 * s], 42 * r, 360, 1.9, { lunge: 0, knock: 90, stagger: 0.8, stop: 0.1, shake: 3.4, smash: true }),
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
