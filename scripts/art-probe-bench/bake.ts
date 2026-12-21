/** Bildprobe: one measurement (warm-up look, whole look, part swap). Runs in the page or in the Worker. */
import { setArtRes } from '../../src/art/hires';
import { bakeLook, bakeSet } from '../../src/art/bake';
import { STARTER_LOOK, makerLook, part } from '../../src/art/looks';
import { FASSUNGEN, type FassungId } from '../art-probe-def';

export interface ProbeTimes { id: FassungId; fullMs: number; swapMs: number; swapFullMs: number; }
const WARM = makerLook('nivex', 'hammer', 'scatter');
const SWAP = { ...STARTER_LOOK, parts: { ...STARTER_LOOK.parts, head: part('shade_head', 'ferrox') } };

export function bakeFassung(id: FassungId): ProbeTimes {
  setArtRes({ ...FASSUNGEN[id].res, tag: 'w' + id });
  bakeLook(WARM);
  let t = performance.now();
  bakeLook(STARTER_LOOK);
  const fullMs = performance.now() - t;
  t = performance.now();
  bakeSet(SWAP, 'melee:1h'); bakeSet(SWAP, 'ranged:gun1h'); // Stand und Lauf beider Haltungen: das neue Bild steht
  const swapMs = performance.now() - t;
  t = performance.now();
  bakeSet(SWAP, 'melee:1h+'); bakeSet(SWAP, 'ranged:gun1h+'); bakeSet(SWAP, 'full');
  const swapFullMs = performance.now() - t;
  setArtRes({});
  return { id, fullMs: Math.round(fullMs), swapMs: Math.round(swapMs), swapFullMs: Math.round(swapFullMs) };
}
