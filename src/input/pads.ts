/**
 * Gamepads, guarded: inside an embedded frame the permissions policy can make navigator.getGamepads() throw.
 * Then the pad is switched off for the session instead of throwing every frame.
 */
const NONE: readonly (Gamepad | null)[] = [];
let denied = false;

/** connected pads, or an empty list when the API is missing or refused */
export function gamepads(): ArrayLike<Gamepad | null> {
  if (denied || typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return NONE;
  try { return navigator.getGamepads() ?? NONE; } catch { denied = true; return NONE; }
}
/** first connected pad or null */
export function firstPad(): Gamepad | null {
  const ps = gamepads();
  for (let k = 0; k < ps.length; k++) { const p = ps[k]; if (p && p.connected) return p; }
  return null;
}
