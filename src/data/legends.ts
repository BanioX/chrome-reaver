/**
 * Legendary properties (rote Legenden, A section 6): ModDef rows bound to a primary slot, potency (tier) 1..5.
 * Action damage (`dmg` of beam, blast, mine ...) is a MULTIPLIER of the carrying item's reference hit; buildKit
 * turns it into an absolute number (see src/core/kit.ts). Texts: name `leg.<id>`, effect text from describeMod.
 */
import type { ModDef } from '../core/types';

export const LEGENDS: readonly ModDef[] = [
  {
    // melee: the 5th chain hit (ender) fires a beam along aim
    id: 'beam_ender', kind: 'legend', slot: 'melee', tags: ['beam'],
    effects: [{ on: 'chainEnd', do: { a: 'beam', dmg: [1.5, 1.9, 2.3, 2.7, 3.2], range: [150, 165, 180, 195, 210], type: 'energy' } }],
  },
  {
    // legs: a dash leaves a mine
    id: 'dash_mine', kind: 'legend', slot: 'legs', tags: ['trap', 'movement'],
    effects: [{ on: 'dash', cond: { icd: 0.8 }, do: { a: 'mine', dmg: [1.4, 1.8, 2.2, 2.6, 3], r: [40, 44, 48, 52, 56], type: 'explosive', life: 6 } }],
  },
  {
    // head: crits mark the target, marked targets take more ranged damage
    id: 'crit_mark', kind: 'legend', slot: 'head', tags: ['projectile'],
    effects: [{ on: 'crit', do: { a: 'mark', dur: [3, 3.5, 4, 4.5, 5], bonus: [0.1, 0.125, 0.15, 0.175, 0.2], from: 'ranged' } }],
  },
  {
    // ranged: whirl abilities pull enemies in and end in an explosion
    id: 'whirl_vortex', kind: 'legend', slot: 'ranged', tags: ['whirl', 'area'],
    tagMods: [{
      tag: 'whirl',
      add: { pull: [60, 80, 100, 120, 140], radius: [6, 8, 10, 12, 14] },
      mul: { dmg: [1.05, 1.1, 1.15, 1.2, 1.25] },
      flags: ['pullEnd', 'explodeEnd'],
    }],
  },
];
const BY_ID = new Map<string, ModDef>(LEGENDS.map((m) => [m.id, m]));
export const findLegend = (id: string): ModDef | undefined => BY_ID.get(id);
