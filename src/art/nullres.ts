/**
 * Teil 1.2 (E-071): Null is baked in Fassung D2 - runde Rezepte und neue Proportionen bei zweifacher Aufloesung,
 * dicke Tusche, weiches Licht, Randlicht aus - with Null's own materials (darker iron, no rust grain). Enemies and
 * every other image stay at k = 1 until Teil 1.3. The hangar doll is baked finer (DOLL_RES), so it stays sharp at
 * its size on screen.
 */
import type { ArtRes } from './hires';
import { ROUND_PROP, roundRecipe } from './parts/round';

type Res = Partial<Omit<ArtRes, 'tag'>> & { tag: string };

/** Null in the game (runtime atlas, starter atlas): Fassung D2. */
export const NULL_RES: Res = { k: 2, smooth: true, stack: { soft: 4, ink: 3, crease: 5, edge: 2 }, prop: ROUND_PROP, recipe: roundRecipe, round: true, tag: 'n2' };

/** Hangar doll: the same look at k = 4 (ink, light and creases scale with k). */
export const DOLL_RES: Res = { k: 4, smooth: true, stack: { soft: 8, ink: 6, crease: 10, edge: 4 }, prop: ROUND_PROP, recipe: roundRecipe, round: true, tag: 'n4' };

/**
 * Teil 1.3: the KILN units, their weapons and the boss Mahlwerk in the same look (Fassung D2, E-073). Same settings
 * as Null with a wider edge light (they are stored shrunk, CAST_SHRINK); the materials come from ROUND_MAKERS (dark iron, white ceramic), the team light stays furnace orange.
 */
export const CAST_RES: Res = { ...NULL_RES, stack: { ...NULL_RES.stack, edge: 3 }, tag: 'c2' };
