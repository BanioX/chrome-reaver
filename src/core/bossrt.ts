/**
 * Runtime state of a boss (Enemy.bossRt), read by the renderer and the HUD. Pure data, no imports of the world.
 *
 * mode: 'enter' (drops in, untouchable) | 'idle' (walks, turns, picks the next attack) | 'windup' (telegraph of
 * `atk`) | 'active' (the attack runs) | 'recover' | 'exposed' (after a wall charge hit: hopper open from every side)
 * | 'stagger' (a weak point meter broke, or the forced P3 stagger: finisher prompt on `prompt`) | 'phase' (phase
 * change roar, nearly invulnerable) | 'dying'.
 * Part index 0 claw, 1 hopper, 2 fist (= bit 1 << index in Enemy.partMask).
 */
export type BossMode = 'enter' | 'idle' | 'windup' | 'active' | 'recover' | 'exposed' | 'stagger' | 'phase' | 'dying';
export const BOSS_PART_IDS = ['claw', 'hopper', 'fist'] as const;
export type BossPartId = (typeof BOSS_PART_IDS)[number];

export class BossRt {
  id = '';
  /** 0..2 */
  phase = 0;
  mode: BossMode = 'enter';
  /** seconds in the current mode */
  t = 0;
  /** running or last attack id (MAHLWERK_ATK key), '' none */
  atk = '';
  /** windup length of the running attack (s) */
  wind = 0;
  /** posture meter per part and its max (max 0 = not a weak point now) */
  readonly meter = new Float32Array(3);
  readonly meterMax = new Float32Array(3);
  /** seconds since the last meter hit per part (drain after WEAK_DRAIN.delay) */
  readonly meterT = new Float32Array(3);
  readonly staggers = new Uint8Array(3);
  /** part index with the finisher prompt while staggered, -1 none */
  prompt = -1;
  /** seconds left of the stagger / expose */
  left = 0;
  /** attack aim: target point, direction, counters */
  tx = 0; ty = 0; dir = 0; n = 0; tick = 0; sx = 0; sy = 0;
  /** hit the player already in this attack (single-hit attacks) */
  hit = false;
  /** rotation index in the phase's attack list, cooldown to the next attack */
  next = 0;
  cd = 1.5;
  /** maelstrom: seconds until the boss may cast it again */
  abCd = 6;
  /** the signature tear happened (fist gone) and whether the signature dropped is decided by the loot layer */
  fistTorn = false;
  /** P3 forced stagger done */
  forced = false;
  /** belt event (surge / rush) running: seconds left */
  beltT = 0;
}
