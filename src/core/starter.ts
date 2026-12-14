/**
 * The kit of a save's active build (design 1.6) and the starter kit of a new save. The game, the bot, the sim and
 * the tests build the player kit only through here: buildKit(kitCtxOf(save)).
 */
import type { Kit } from './types';
import { buildKit } from './kit';
import { kitCtxOf } from './meta';
import { fresh, type SaveData } from './save';

/** Kit of the active build of a save */
export const kitOf = (save: SaveData): Kit => buildKit(kitCtxOf(save));
/** Kit of a fresh save (starter build: blade, pulse, reactor_mk1, frame shade) */
export const starterKit = (): Kit => kitOf(fresh());
