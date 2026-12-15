/**
 * The three contextual hints of the first mission (design 4.1), dismissed by doing the thing:
 * 'hold'   hold = heavy (shown once the player has fought a few seconds; done by a heavy attack),
 * 'tear'   staggered enemy + melee = tear it off (shown while an enemy near the player is staggered; done by a finisher),
 * 'charge' fire spends the charge that melee builds (shown from the first time the charge is full, before 'hold', and
 *          then whenever charge is built; done by a charged shot; E-039).
 * Done hints are stored in save.flags ('hint.<id>' = 1). Texts: i18n keys 'hint.<id>' (world_de / world_en).
 * Pure: reads the world, no DOM.
 */
import type { World } from './world';

export const HINT_IDS = ['hold', 'tear', 'charge'] as const;
export type HintId = (typeof HINT_IDS)[number];
export const hintFlag = (id: HintId): string => `hint.${id}`;

/** Fight time before the hold hint shows (s); reach of the tear hint (px) */
const HOLD_AFTER = 4, TEAR_REACH = 140, CHARGE_SHOWN = 20;

export class Hints {
  /** the hint to show now (i18n key 'hint.<id>'), or null */
  active: HintId | null = null;
  /** hints done (by doing) */
  readonly done = new Set<HintId>();
  private fight = 0;
  private finishers = 0;
  private charged = 0;
  /** the charge was full once (the charge hint is relevant from then on) */
  private chargeFull = false;
  /** `enabled` = first mission; `done` = hints already done in the save */
  constructor(public enabled: boolean, done: readonly HintId[] = []) { for (const d of done) this.done.add(d); }

  /** Per step while a room fights; returns the hint that was just done (the session writes the flag) or null */
  update(w: World, dt: number): HintId | null {
    if (!this.enabled) { this.active = null; return null; }
    const p = w.player;
    this.fight += dt;
    let justDone: HintId | null = null;
    const finish = (id: HintId): void => { if (!this.done.has(id)) { this.done.add(id); justDone = id; } };
    if (p.state === 'heavy') finish('hold');
    if (p.finishers > this.finishers) finish('tear');
    if (p.chargedShots > this.charged) finish('charge');
    this.finishers = p.finishers; this.charged = p.chargedShots;
    if (this.active && this.done.has(this.active)) this.active = null;
    // what is relevant now (first not-done hint whose condition holds); a shown hint stays until done or irrelevant
    let want: HintId | null = null;
    if (!this.done.has('tear') && staggeredNear(w, TEAR_REACH)) want = 'tear';
    if (p.charge >= p.stats.chargeMax - 1e-6) this.chargeFull = true;
    if (want === null && !this.done.has('charge') && this.chargeFull && p.charge >= CHARGE_SHOWN) want = 'charge';
    if (want === null && !this.done.has('hold') && this.fight >= HOLD_AFTER && w.alive > 0) want = 'hold';
    this.active = want;
    return justDone;
  }
}

function staggeredNear(w: World, r: number): boolean {
  const p = w.player;
  for (let i = 0; i < w.enemies.length; i++) {
    const e = w.enemies[i];
    if (e.alive && e.staggerT > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < r * r) return true;
  }
  return false;
}
