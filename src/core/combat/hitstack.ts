/**
 * Nested hit records. `world.hit` is the hit of the outermost damage call; anything that deals damage from INSIDE a
 * damage call (effects, states, combinations, ability ticks that kill and fire triggers) takes its own record from
 * this stack, so the outer hit is never overwritten. Depth is bounded (HIT_DEPTH): deeper nesting is dropped,
 * which is also a hard stop for runaway recursion.
 */
import { newHit, resetHit, type Hit } from '../types';
import { HIT_DEPTH } from '../../data/balance';

const STACK: Hit[] = Array.from({ length: HIT_DEPTH }, () => newHit());
let depth = 0;
/** Hits refused because the stack was full (tests, debug) */
export let hitOverflow = 0;

/** A reset hit record, or null when the nesting is too deep. Always pair with popHit() when non-null. */
export function pushHit(): Hit | null {
  if (depth >= HIT_DEPTH) { hitOverflow++; return null; }
  return resetHit(STACK[depth++]);
}
export function popHit(): void { if (depth > 0) depth--; }
/** Current nesting depth (tests) */
export const hitDepth = (): number => depth;
