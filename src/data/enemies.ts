/**
 * Gegner der Roboterfabrik: acht kämpfende Arten plus Trainingspuppe.
 * Texte: e.<id>.name / .desc in src/i18n.
 */
import type { LegacyEnemyDef as EnemyDef, AffixId } from '../core/types';

const E = (d: Omit<EnemyDef, 'poise' | 'armor' | 'mass'> & Partial<Pick<EnemyDef, 'poise' | 'armor' | 'mass'>>): EnemyDef => ({ poise: 0, armor: 0, mass: 1, ...d });

export const ENEMIES: EnemyDef[] = [
  E({ id: 'drone', ai: 'swarm', role: 'swarm', hp: 12, speed: 88, r: 4, mass: 0.4, fly: true, hover: 7, attacks: [{ kind: 'melee', windup: 0.32, range: 12, cd: 1.1, dmg: 4 }], art: 'drone', xp: 2, credits: 1 }),
  E({ id: 'slasher', ai: 'melee', role: 'grunt', hp: 34, speed: 50, r: 6, attacks: [{ kind: 'melee', windup: 0.5, range: 18, cd: 1.6, dmg: 9 }], art: 'slasher', humanoid: true, xp: 4, credits: 2 }),
  E({ id: 'gunner', ai: 'ranged', role: 'ranged', hp: 30, speed: 42, r: 6, attacks: [{ kind: 'shot', windup: 0.6, range: 150, cd: 2.2, dmg: 6, speed: 160 }], art: 'gunner', humanoid: true, xp: 6, credits: 3 }),
  E({ id: 'sniper', ai: 'sniper', role: 'sniper', hp: 26, speed: 34, r: 6, fly: true, hover: 12, attacks: [{ kind: 'laser', windup: 1.25, range: 280, cd: 3.6, dmg: 22 }], art: 'sniper', xp: 8, credits: 4 }),
  E({ id: 'bomber', ai: 'bomber', role: 'bomber', hp: 18, speed: 96, r: 6, mass: 0.7, attacks: [{ kind: 'explode', windup: 0.6, range: 16, cd: 1, dmg: 24, r: 36 }], art: 'bomber', xp: 4, credits: 2 }),
  E({ id: 'shieldguard', ai: 'shield', role: 'shield', hp: 70, speed: 38, r: 8, mass: 1.8, poise: 12, shield: true, attacks: [{ kind: 'melee', windup: 0.7, range: 22, cd: 2, dmg: 14 }], art: 'shieldguard', humanoid: true, xp: 10, credits: 5 }),
  E({ id: 'mech', ai: 'mech', role: 'heavy', hp: 260, speed: 30, r: 13, mass: 6, armor: 0.35, poise: 30, attacks: [{ kind: 'burst', windup: 0.8, range: 200, cd: 3, dmg: 8, n: 5, speed: 190 }, { kind: 'slam', windup: 0.9, range: 36, cd: 4, dmg: 20, r: 42 }], art: 'mech', xp: 30, credits: 18 }),
  E({ id: 'pylon', ai: 'relay', role: 'support', hp: 60, speed: 0, r: 8, mass: 99, poise: 99, attacks: [], art: 'pylon', xp: 10, credits: 6 }),
  // Sonderfigur
  E({ id: 'dummy', ai: 'dummy', role: 'special', hp: 999999, speed: 0, r: 8, mass: 3, attacks: [], art: 'crate', xp: 0, credits: 0 }),
];

export const enemyById = (id: string): EnemyDef => {
  const e = ENEMIES.find((x) => x.id === id);
  if (!e) throw new Error('Gegner fehlt: ' + id);
  return e;
};
export const COMBAT_ENEMIES = ENEMIES.filter((e) => e.role !== 'special');

/** Elite-Affixe: Werte, die auf den Gegner wirken */
export const AFFIXES: Record<AffixId, { hp: number; speed: number; armor: number; color: number }> = {
  fast: { hp: 1.2, speed: 1.5, armor: 0, color: 0x4dff9a },
  armored: { hp: 1.6, speed: 0.9, armor: 0.3, color: 0x8b93a8 },
  exploding: { hp: 1.3, speed: 1.1, armor: 0, color: 0xff8a2a },
  shielded: { hp: 1.4, speed: 1, armor: 0.1, color: 0x3fa8ff },
  vampiric: { hp: 1.5, speed: 1, armor: 0, color: 0x9b5cff },
};
export const AFFIX_IDS = Object.keys(AFFIXES) as AffixId[];
