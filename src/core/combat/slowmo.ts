/**
 * Slow motion (design 1.4): SLOWMO_SLOTS request slots { scale, t }; the effective global scale is the minimum of
 * the active slots. Times run in real seconds (not slowed). The enemy-only slow after a perfect dodge is separate
 * (Player.overclock).
 */
import type { World } from '../world';

/** Request slow motion; returns the slot (to cancel it early) or -1 if every slot holds a stronger request */
export function requestSlow(w: World, scale: number, t: number): number {
  const s = w.slowScale, l = w.slowLeft;
  let best = -1;
  for (let i = 0; i < s.length; i++) if (l[i] <= 0) { best = i; break; }
  if (best < 0) {
    // weakest (highest scale), then shortest slot gives way
    let ws = -1, wt = 1e9;
    for (let i = 0; i < s.length; i++) if (s[i] > ws || (s[i] === ws && l[i] < wt)) { ws = s[i]; wt = l[i]; best = i; }
    if (ws < scale) return -1;
  }
  s[best] = scale; l[best] = t;
  updateSlow(w, 0);
  return best;
}
export function cancelSlow(w: World, slot: number): void {
  if (slot < 0 || slot >= w.slowLeft.length) return;
  w.slowLeft[slot] = 0;
  updateSlow(w, 0);
}
/** Count down (real dt) and recompute w.slow */
export function updateSlow(w: World, dt: number): void {
  let m = 1;
  const s = w.slowScale, l = w.slowLeft;
  for (let i = 0; i < s.length; i++) {
    if (l[i] <= 0) continue;
    l[i] -= dt;
    if (l[i] > 0 && s[i] < m) m = s[i];
  }
  w.slow = m;
}
/** Clear every request */
export function clearSlow(w: World): void { w.slowLeft.fill(0); w.slow = 1; }
