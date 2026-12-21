/**
 * The kit of a save's active build (design 1.6) and the starter kit of a new save. The game, the bot, the sim and
 * the tests build the player kit only through here: buildKit(kitCtxOf(save)).
 */
import { HAND_SLOTS, type Kit } from './types';
import { buildKit } from './kit';
import { equip, kitCtxOf, pickupItem, unequip } from './meta';
import { findBase } from '../data/bases';
import { startUnit, wornUnit } from '../data/units';
import { fresh, type SaveData } from './save';
import { unitSeed } from './units';

/** Kit of the active build of a save */
export const kitOf = (save: SaveData): Kit => buildKit(kitCtxOf(save));
/** Kit of a fresh save (starter build: blade, pulse, reactor_mk1, frame shade) */
export const starterKit = (): Kit => kitOf(fresh());

/**
 * Both hands of the active build from weapon base ids, right hand first (`?hands=blade,blade`, tests, bot):
 * 'fist' (or an unknown id) empties the hand. Default: a weapon comes from the stash when one of that base is free,
 * else its fixed unit is added (Teil 3.1b): the start unit of that base (Prototyp-Klinge, Prototyp-Puls), otherwise
 * the unit enemies wear (Ferrox first). `worn` (the five builds of the simulation): every hand gets the unit enemies
 * wear, a second weapon of the same family the other maker's (two blades = Rostschneide and Glasklinge), so every
 * family is compared as it is found.
 */
export function withHands(save: SaveData, hands: readonly string[], worn = false): SaveData {
  let s = save;
  for (const h of HAND_SLOTS) s = unequip(s, h);
  const makers: string[] = [];
  HAND_SLOTS.forEach((h, i) => {
    const b = findBase(hands[i] ?? 'fist');
    if (!b || (b.slot !== 'melee' && b.slot !== 'ranged')) return;
    const eq = s.builds[s.activeBuild].equip;
    const used = new Set(Object.values(eq));
    let uid = worn ? 0 : s.stash.find((it) => it.base === b.id && !used.has(it.uid))?.uid ?? 0;
    if (!uid) {
      const maker = worn && makers.includes(b.id + ':ferrox') ? 'nivex' : 'ferrox';
      const u = (worn ? undefined : startUnit(b.id)) ?? wornUnit(b.id, maker);
      if (!u) return;
      makers.push(b.id + ':' + maker);
      const r = pickupItem(s, unitSeed(u));
      s = r.save; uid = r.uid;
    }
    s = equip(s, uid, h);
  });
  return s;
}
