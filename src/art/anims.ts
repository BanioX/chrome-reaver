/**
 * Animations as data (design 3.3), in three frame sets:
 *  - LOWER (pelvis + legs): idle, run. Backpedal = run played in reverse (twist rule, renderer side).
 *  - UPPER per melee pose class (idle, run arms, atk1-atk5, heavyCharge, heavy) and per ranged pose class
 *    (idle, run arms, aim, shoot). Root = virtual hip; `lean` tilts the upper body about the waist.
 *  - FULL (whole body): dash, hurt, death, launch, air1, air2, slam, finisher, cast.
 * Joint angles [yaw, pitch, roll] in degrees. Arms and legs hang down; pitch < 0 swings them forward, roll > 0
 * swings the right limb outwards (left limb: roll < 0 outwards). Positive torso yaw turns the right shoulder back.
 * Weapon joints: `melee` (right hand; with the arm at pitch a, melee pitch p gives the blade elevation -(a + p)),
 * `ranged` (left hand, the gun lies along the forearm; joint pitch tilts it). Forearm mounts follow the forearm.
 */
import { lerpPose, type Pose, type V3 } from './voxel';
import type { MeleeClass, RangedClass } from './look';

type J = Record<string, V3>;
const pose = (j: J, lift = 0, lean: V3 = [0, 0, 0]): Pose => ({ j, lift, lean });

export interface AnimDef {
  keys: Pose[];
  /** in-between frames per key pair (one number for all pairs, or one per pair) */
  sub?: number | readonly number[];
  /** idle-style ping-pong */
  pingpong?: boolean;
  /** FULL: first frame that shows the trophy in the left hand (finisher) */
  trophyFrom?: number;
}

/** Use bits per frame: which weapons are in hand by default (else holstered), trophy in the left hand. */
export const USE = { melee: 1, ranged: 2, trophy: 4 } as const;

export function expand(def: AnimDef): Pose[] {
  const keys = def.keys;
  if (keys.length < 2 || !def.sub) return def.pingpong ? keys : keys;
  const out: Pose[] = [];
  for (let i = 0; i < keys.length - 1; i++) {
    const sub = typeof def.sub === 'number' ? def.sub : def.sub[i] ?? 1;
    for (let s = 0; s < sub; s++) out.push(lerpPose(keys[i], keys[i + 1], s / sub));
  }
  out.push(keys[keys.length - 1]);
  return def.pingpong ? [...out, ...out.slice(1, -1).reverse()] : out;
}

// ------------------------------------------------------------------------------------------- LOWER
const LEGS: J = { legL: [0, -8, -4], legR: [0, 8, 4] };
const runKeys: Pose[] = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2, sw = Math.sin(a);
  runKeys.push(pose({ legL: [0, -42 * sw, -3], legR: [0, 42 * sw, 3] }, Math.abs(Math.cos(a)) * 1.2, [0, 6, 0]));
}
export const LOWER: Record<'idle' | 'run', AnimDef> = {
  idle: { keys: [pose(LEGS), pose(LEGS, -0.6)], sub: 2, pingpong: true },
  run: { keys: runKeys },
};
export const RUN_FRAMES = runKeys.length;

/** Upper run arms in sync with the lower run: arm swing opposite to the legs, `fixed` joints held. */
function runArms(base: J, swingR: number, swingL: number): Pose[] {
  const out: Pose[] = [];
  for (let i = 0; i < RUN_FRAMES; i++) {
    const sw = Math.sin((i / RUN_FRAMES) * Math.PI * 2);
    const j: J = { ...base, torso: [(base.torso?.[0] ?? 0) - 6 * sw, (base.torso?.[1] ?? 0) + 4, 0] };
    if (swingR) j.armR = [base.armR[0], base.armR[1] - swingR * sw, base.armR[2]];
    if (swingL) j.armL = [base.armL[0], base.armL[1] + swingL * sw, base.armL[2]];
    out.push(pose(j));
  }
  return out;
}
const idle2 = (j: J): AnimDef => ({ keys: [pose(j), pose({ ...j, torso: [j.torso[0], j.torso[1] + 3, 0], head: [j.head[0], j.head[1] + 2, 0] })], sub: 2, pingpong: true });

// ------------------------------------------------------------------------------------------- UPPER: melee
/** one-hand blade: fast, light, wide horizontal arcs; blade along the forearm (melee pitch 90) while striking */
const B_IDLE: J = { torso: [12, 6, 0], head: [-12, -4, 0], armR: [0, -35, 20], melee: [-10, 60, 0], armL: [0, -25, -18], ranged: [0, -20, 0] };
const slash = (dir: number, lowY = 0): Pose[] => [
  pose({ torso: [45 * dir, 8, 0], head: [-35 * dir, -4, 0], armR: [0, -80 + lowY, dir > 0 ? 80 : -60], melee: [0, 90, 0], armL: [0, -20, -25] }),
  pose({ torso: [-5 * dir, 14, 0], head: [0, -6, 0], armR: [0, -90 + lowY, 6], melee: [0, 90, 0], armL: [0, 20, -30] }, 0, [0, 6, 0]),
  pose({ torso: [-45 * dir, 12, 0], head: [30 * dir, -6, 0], armR: [0, -82 + lowY, dir > 0 ? -55 : 85], melee: [0, 92, 0], armL: [0, 30, -35] }, 0, [0, 4, 0]),
];
const BLADE: Record<string, AnimDef> = {
  idle: idle2(B_IDLE),
  run: { keys: runArms({ ...B_IDLE, armR: [0, -20, 16], melee: [0, 80, 0] }, 35, 40) },
  atk1: { keys: slash(1), sub: 2 },
  atk2: { keys: slash(-1, 12), sub: 2 },
  atk3: { keys: [ // overhead cut
    pose({ torso: [10, -10, 0], head: [0, 8, 0], armR: [0, -175, 12], melee: [0, 55, 0], armL: [0, -30, -25] }, 0, [0, -4, 0]),
    pose({ torso: [0, 18, 0], head: [0, -10, 0], armR: [0, -85, 8], melee: [0, 95, 0], armL: [0, 10, -25] }, 0, [0, 8, 0]),
    pose({ torso: [-5, 26, 0], head: [0, -14, 0], armR: [0, -40, 10], melee: [0, 85, 0], armL: [0, 25, -25] }, 0, [0, 10, 0]),
  ], sub: 2 },
  atk4: { keys: [ // thrust
    pose({ torso: [40, 4, 0], head: [-35, 0, 0], armR: [0, 30, 30], melee: [0, -30, 0], armL: [0, -50, -10] }),
    pose({ torso: [-25, 18, 0], head: [20, -10, 0], armR: [0, -92, -6], melee: [0, 92, 0], armL: [0, 35, -20] }, 0, [0, 12, 0]),
    pose({ torso: [-20, 16, 0], head: [15, -8, 0], armR: [0, -86, -2], melee: [0, 88, 0], armL: [0, 25, -20] }, 0, [0, 8, 0]),
  ], sub: 2 },
  atk5: { keys: [ // spin ender: full turn with the blade out at shoulder height
    pose({ torso: [110, 10, 0], head: [-60, -4, 0], armR: [0, -85, 85], melee: [0, 90, 0], armL: [0, -30, -60] }),
    pose({ torso: [0, 12, 0], head: [0, -6, 0], armR: [0, -85, 85], melee: [0, 90, 0], armL: [0, -30, -60] }, 0, [0, 6, 0]),
    pose({ torso: [-120, 12, 0], head: [0, -6, 0], armR: [0, -85, 85], melee: [0, 90, 0], armL: [0, -30, -60] }, 0, [0, 6, 0]),
    pose({ torso: [-235, 10, 0], head: [-20, -6, 0], armR: [0, -80, 60], melee: [0, 92, 0], armL: [0, -20, -40] }, 0, [0, 4, 0]),
  ], sub: [1, 1, 2] },
  heavyCharge: { keys: [
    pose({ torso: [70, 22, 0], head: [-55, -10, 0], armR: [0, 30, 60], melee: [0, -20, 0], armL: [0, -60, -10] }, 0, [0, 6, 0]),
    pose({ torso: [74, 24, 0], head: [-58, -10, 0], armR: [0, 34, 62], melee: [0, -22, 0], armL: [0, -64, -10] }, 0, [0, 7, 0]),
  ] },
  heavy: { keys: [
    pose({ torso: [70, 22, 0], head: [-55, -10, 0], armR: [0, 30, 60], melee: [0, -20, 0], armL: [0, -60, -10] }, 0, [0, 6, 0]),
    pose({ torso: [-30, 20, 0], head: [20, -8, 0], armR: [0, -90, 4], melee: [0, 90, 0], armL: [0, 30, -40] }, 0, [0, 14, 0]),
    pose({ torso: [-85, 16, 0], head: [50, -8, 0], armR: [0, -80, -60], melee: [0, 92, 0], armL: [0, 40, -40] }, 0, [0, 10, 0]),
  ], sub: [1, 3] },
};

/** two-hand hammer: slow, heavy; deep wind-up, a held peak, a fast strike, a long follow-through */
const H_IDLE: J = { torso: [20, 8, 0], head: [-20, -4, 0], armR: [0, -60, 12], melee: [10, -85, 0], armL: [0, -55, 28], ranged: [0, -20, 0] };
const hammerSwing = (wind: J, peak: J, hit: J, follow: J, leanHit = 14): AnimDef => ({
  keys: [pose(wind, 0, [0, -4, 0]), pose(peak, 0, [0, -6, 0]), pose(hit, 0, [0, leanHit, 0]), pose(follow, 0, [0, leanHit + 2, 0])],
  sub: [2, 1, 2],
});
const HAMMER: Record<string, AnimDef> = {
  idle: idle2(H_IDLE),
  run: { keys: runArms({ ...H_IDLE, torso: [10, 10, 0] }, 12, 10) },
  atk1: hammerSwing( // diagonal overhead smash
    { torso: [30, -8, 0], head: [-20, 6, 0], armR: [0, -160, 30], armL: [0, -150, 12], melee: [0, 30, 0] },
    { torso: [36, -14, 0], head: [-24, 8, 0], armR: [0, -172, 26], armL: [0, -160, 10], melee: [0, 18, 0] },
    { torso: [-10, 30, 0], head: [0, -14, 0], armR: [0, -70, 6], armL: [0, -66, 22], melee: [0, 100, 0] },
    { torso: [-20, 34, 0], head: [6, -16, 0], armR: [0, -36, 4], armL: [0, -32, 20], melee: [0, 96, 0] }),
  atk2: hammerSwing( // flat sweep right to left
    { torso: [60, 10, 0], head: [-45, -4, 0], armR: [0, -80, 85], armL: [0, -82, 60], melee: [0, 90, 0] },
    { torso: [72, 10, 0], head: [-55, -4, 0], armR: [0, -82, 95], armL: [0, -84, 68], melee: [0, 90, 0] },
    { torso: [-10, 16, 0], head: [5, -6, 0], armR: [0, -90, 2], armL: [0, -90, 30], melee: [0, 90, 0] },
    { torso: [-72, 14, 0], head: [50, -6, 0], armR: [0, -80, -70], armL: [0, -80, -30], melee: [0, 92, 0] }, 10),
  atk3: hammerSwing( // backhand sweep left to right
    { torso: [-60, 10, 0], head: [45, -4, 0], armR: [0, -80, -60], armL: [0, -82, -40], melee: [0, 90, 0] },
    { torso: [-70, 10, 0], head: [52, -4, 0], armR: [0, -82, -66], armL: [0, -84, -46], melee: [0, 90, 0] },
    { torso: [10, 16, 0], head: [-5, -6, 0], armR: [0, -90, 10], armL: [0, -90, 34], melee: [0, 90, 0] },
    { torso: [70, 14, 0], head: [-50, -6, 0], armR: [0, -80, 85], armL: [0, -80, 70], melee: [0, 92, 0] }, 10),
  atk4: hammerSwing( // rising uppercut swing
    { torso: [25, 24, 0], head: [-15, -10, 0], armR: [0, 40, 20], armL: [0, 30, 30], melee: [0, 20, 0] },
    { torso: [30, 28, 0], head: [-18, -12, 0], armR: [0, 46, 22], armL: [0, 36, 32], melee: [0, 16, 0] },
    { torso: [0, -10, 0], head: [0, 8, 0], armR: [0, -125, 10], armL: [0, -118, 28], melee: [0, 90, 0] },
    { torso: [-5, -16, 0], head: [0, 12, 0], armR: [0, -160, 10], armL: [0, -152, 26], melee: [0, 100, 0] }, -6),
  atk5: hammerSwing( // ender: huge overhead slam into the ground
    { torso: [10, -18, 0], head: [-6, 10, 0], armR: [0, -170, 12], armL: [0, -165, 10], melee: [0, 25, 0] },
    { torso: [12, -24, 0], head: [-6, 14, 0], armR: [0, -178, 10], armL: [0, -172, 8], melee: [0, 12, 0] },
    { torso: [0, 40, 0], head: [0, -20, 0], armR: [0, -48, 6], armL: [0, -44, 22], melee: [0, 115, 0] },
    { torso: [0, 44, 0], head: [0, -22, 0], armR: [0, -40, 6], armL: [0, -36, 22], melee: [0, 112, 0] }, 20),
  heavyCharge: { keys: [
    pose({ torso: [75, 16, 0], head: [-60, -8, 0], armR: [0, 35, 40], armL: [0, 10, 55], melee: [0, -5, 0] }, 0, [0, 6, 0]),
    pose({ torso: [80, 18, 0], head: [-62, -8, 0], armR: [0, 38, 42], armL: [0, 12, 57], melee: [0, -8, 0] }, 0, [0, 7, 0]),
  ] },
  heavy: { keys: [ // hammer whirl: one heavy turn with the head out
    pose({ torso: [100, 12, 0], head: [-60, -4, 0], armR: [0, -85, 80], armL: [0, -85, 60], melee: [0, 90, 0] }, 0, [0, 4, 0]),
    pose({ torso: [-20, 12, 0], head: [0, -6, 0], armR: [0, -85, 80], armL: [0, -85, 60], melee: [0, 90, 0] }, 0, [0, 8, 0]),
    pose({ torso: [-140, 12, 0], head: [0, -6, 0], armR: [0, -85, 80], armL: [0, -85, 60], melee: [0, 90, 0] }, 0, [0, 8, 0]),
    pose({ torso: [-250, 14, 0], head: [-20, -6, 0], armR: [0, -70, 50], armL: [0, -70, 40], melee: [0, 95, 0] }, 0, [0, 10, 0]),
  ], sub: [2, 2, 2] },
};

/** forearm fist (signature shredder fist): boxer guard, punches; the fist follows the right forearm */
const F_IDLE: J = { torso: [18, 8, 0], head: [-15, -4, 0], armR: [0, -60, 12], armL: [0, -50, -16], ranged: [0, -10, 0] };
const punch = (wind: J, hit: J, back: J): AnimDef => ({ keys: [pose(wind), pose(hit, 0, [0, 8, 0]), pose(back, 0, [0, 4, 0])], sub: [2, 2] });
const FIST: Record<string, AnimDef> = {
  idle: idle2(F_IDLE),
  run: { keys: runArms(F_IDLE, 25, 25) },
  atk1: punch({ torso: [24, 6, 0], head: [-15, -4, 0], armR: [0, -40, 16], armL: [0, -50, -16] }, { torso: [-18, 10, 0], head: [10, -6, 0], armR: [0, -92, 0], armL: [0, -30, -20] }, { torso: [0, 8, 0], head: [0, -4, 0], armR: [0, -72, 6], armL: [0, -45, -16] }),
  atk2: punch({ torso: [45, 8, 0], head: [-30, -4, 0], armR: [0, -80, 75], armL: [0, -50, -16] }, { torso: [-30, 12, 0], head: [20, -6, 0], armR: [0, -90, -8], armL: [0, -20, -24] }, { torso: [-45, 10, 0], head: [30, -6, 0], armR: [0, -80, -45], armL: [0, -20, -24] }),
  atk3: punch({ torso: [25, 22, 0], head: [-15, -10, 0], armR: [0, 20, 20], armL: [0, -50, -16] }, { torso: [-10, -10, 0], head: [0, 10, 0], armR: [0, -150, 10], armL: [0, -20, -20] }, { torso: [-10, -12, 0], head: [0, 12, 0], armR: [0, -165, 8], armL: [0, -20, -20] }),
  atk4: punch({ torso: [30, 6, 0], head: [-20, -4, 0], armR: [0, -50, 16], armL: [0, -60, -14] }, { torso: [-22, 12, 0], head: [12, -6, 0], armR: [0, -95, -2], armL: [0, -30, -20] }, { torso: [-10, 10, 0], head: [6, -4, 0], armR: [0, -62, 10], armL: [0, -45, -16] }),
  atk5: { keys: [ // ender: overhead hammer fist
    pose({ torso: [0, -12, 0], head: [0, 8, 0], armR: [0, -175, 12], armL: [0, -60, -20] }, 0, [0, -4, 0]),
    pose({ torso: [0, 30, 0], head: [0, -14, 0], armR: [0, -60, 6], armL: [0, -20, -20] }, 0, [0, 14, 0]),
    pose({ torso: [0, 36, 0], head: [0, -16, 0], armR: [0, -42, 6], armL: [0, -15, -20] }, 0, [0, 16, 0]),
  ], sub: [3, 1] },
  heavyCharge: { keys: [ // suction: fist forward, braced backwards
    pose({ torso: [-6, -10, 0], head: [0, 6, 0], armR: [0, -95, 4], armL: [0, -40, -30] }, 0, [0, -8, 0]),
    pose({ torso: [-6, -12, 0], head: [0, 7, 0], armR: [0, -95, -4], armL: [0, -42, -32] }, 0, [0, -9, 0]),
  ] },
  heavy: { keys: [ // grind: shaking forward push
    pose({ torso: [-10, 14, 0], head: [6, -8, 0], armR: [0, -90, 6], armL: [0, -40, -30] }, 0, [0, 10, 0]),
    pose({ torso: [-6, 16, 0], head: [4, -8, 0], armR: [0, -95, -6], armL: [0, -40, -30] }, 0, [0, 11, 0]),
    pose({ torso: [-12, 14, 0], head: [6, -8, 0], armR: [0, -87, 8], armL: [0, -40, -30] }, 0, [0, 10, 0]),
    pose({ torso: [-8, 16, 0], head: [4, -8, 0], armR: [0, -93, -4], armL: [0, -40, -30] }, 0, [0, 12, 0]),
  ] },
};
export const MELEE_SETS: Record<MeleeClass, Record<string, AnimDef>> = { '1h': BLADE, '2h': HAMMER, fist: FIST };

// ------------------------------------------------------------------------------------------- UPPER: ranged
/** right arm relaxed (melee holstered), the left hand holds or wears the gun */
const G_IDLE: J = { torso: [-10, 4, 0], head: [8, -4, 0], armR: [0, -12, 14], melee: [0, 80, 0], armL: [0, -38, -8], ranged: [0, -20, 0] };
const AIM: J = { torso: [25, 4, 0], head: [-22, -4, 0], armR: [0, -20, 22], melee: [0, 80, 0], armL: [-25, -90, 0], ranged: [0, 0, 0] };
const GUN: Record<string, AnimDef> = {
  idle: idle2(G_IDLE),
  run: { keys: runArms({ ...G_IDLE, armL: [0, -45, -8] }, 35, 6) },
  aim: { keys: [pose(AIM)] },
  shoot: { keys: [
    pose({ ...AIM, torso: [25, -2, 0], armL: [-25, -100, 0], ranged: [0, -10, 0] }),
    pose({ ...AIM, torso: [25, 1, 0], armL: [-25, -94, 0], ranged: [0, -4, 0] }),
    pose(AIM),
  ] },
};
const A_IDLE: J = { torso: [-10, 4, 0], head: [8, -4, 0], armR: [0, -12, 14], melee: [0, 80, 0], armL: [0, -40, -12] };
const ARMGUN: Record<string, AnimDef> = {
  idle: idle2(A_IDLE),
  run: { keys: runArms({ ...A_IDLE, armL: [0, -50, -10] }, 35, 6) },
  aim: { keys: [pose(AIM)] },
  shoot: { keys: [ // strong kick
    pose({ ...AIM, torso: [28, -10, 0], head: [-22, 4, 0], armL: [-25, -122, 0] }, 0, [0, -6, 0]),
    pose({ ...AIM, torso: [26, -3, 0], armL: [-25, -104, 0] }, 0, [0, -2, 0]),
    pose(AIM),
  ] },
};
export const RANGED_SETS: Record<RangedClass, Record<string, AnimDef>> = { gun1h: GUN, armgun: ARMGUN };

// ------------------------------------------------------------------------------------------- FULL
const FULL_STAND: J = { legL: [0, -26, -7], legR: [0, 22, 7] };
export const FULL: Record<string, AnimDef> = {
  dash: { keys: [
    pose({ torso: [0, 24, 0], head: [0, -22, 0], armL: [0, 70, -14], armR: [0, 70, 16], melee: [0, -50, 0], ranged: [0, -20, 0], legL: [0, -55, -4], legR: [0, 50, 4] }, 1, [0, 18, 0]),
    pose({ torso: [0, 20, 0], head: [0, -18, 0], armL: [0, 60, -14], armR: [0, 60, 16], melee: [0, -40, 0], ranged: [0, -20, 0], legL: [0, -40, -4], legR: [0, 40, 4] }, 0.6, [0, 14, 0]),
  ], sub: 1 },
  hurt: { keys: [
    pose({ torso: [0, -24, 0], head: [0, 20, 0], armR: [0, -40, 40], armL: [0, -40, -40], melee: [0, 40, 0], legL: [0, -20, -4], legR: [0, 10, 4] }, 0, [0, -10, 0]),
    pose({ torso: [0, -8, 0], head: [0, 6, 0], armR: [0, -25, 25], armL: [0, -25, -25], melee: [0, 60, 0], legL: [0, -14, -4], legR: [0, 10, 4] }, 0, [0, -4, 0]),
  ], sub: 1 },
  death: { keys: [
    pose({ torso: [0, -30, 0], head: [0, 20, 0], armR: [0, -60, 50], armL: [0, -60, -50], melee: [0, 40, 0], legL: [0, -10, -4], legR: [0, 10, 4] }, -1, [0, -20, 0]),
    pose({ torso: [0, -10, 0], head: [0, 10, 0], armR: [0, -90, 70], armL: [0, -90, -70], melee: [0, 40, 0], legL: [0, -60, -4], legR: [0, -60, 4] }, -6, [0, -50, 0]),
    pose({ torso: [0, 0, 0], head: [0, 0, 0], armR: [0, -170, 80], armL: [0, -170, -80], melee: [0, 40, 0], legL: [0, -80, -4], legR: [0, -80, 4] }, -9, [0, -85, 0]),
  ], sub: [1, 2] },
  launch: { keys: [
    pose({ torso: [10, 30, 0], head: [0, -18, 0], armR: [0, -10, 20], armL: [0, 20, -20], melee: [0, 70, 0], legL: [0, -40, -6], legR: [0, 30, 6] }, -2),
    pose({ torso: [0, -10, 0], head: [0, 10, 0], armR: [0, -150, 10], armL: [0, -30, -30], melee: [0, 100, 0], legL: [0, -10, -6], legR: [0, 20, 6] }, 1.5),
    pose({ torso: [0, -16, 0], head: [0, 12, 0], armR: [0, -175, 10], armL: [0, -40, -30], melee: [0, 95, 0], legL: [0, -30, -6], legR: [0, 10, 6] }, 3),
  ], sub: 1 },
  air1: { keys: [
    pose({ torso: [40, 0, 0], armR: [0, -80, 75], armL: [0, -30, -40], melee: [0, 90, 0], legL: [0, -60, -10], legR: [0, -20, 10] }, 2),
    pose({ torso: [-40, 10, 0], armR: [0, -90, -40], armL: [0, 20, -40], melee: [0, 90, 0], legL: [0, -50, -10], legR: [0, -30, 10] }, 2),
  ], sub: 2 },
  air2: { keys: [
    pose({ torso: [-40, 10, 0], armR: [0, -90, -40], armL: [0, 20, -40], melee: [0, 90, 0], legL: [0, -50, -10], legR: [0, -30, 10] }, 2),
    pose({ torso: [0, 30, 0], armR: [0, -40, 10], armL: [0, 20, -30], melee: [0, 90, 0], legL: [0, -70, -10], legR: [0, -60, 10] }, 2.5),
  ], sub: 2 },
  slam: { keys: [
    pose({ torso: [0, -20, 0], armR: [0, -175, 10], armL: [0, -160, -10], melee: [0, 40, 0], legL: [0, -60, -6], legR: [0, -40, 6] }, 3),
    pose({ torso: [0, 40, 0], head: [0, -20, 0], armR: [0, -50, 10], armL: [0, -40, -10], melee: [0, 120, 0], legL: [0, -60, -10], legR: [0, 40, 10] }, -2.5),
    pose({ torso: [0, 44, 0], head: [0, -22, 0], armR: [0, -30, 14], armL: [0, -20, -14], melee: [0, 115, 0], legL: [0, -70, -14], legR: [0, 50, 14] }, -3),
  ], sub: [2, 1] },
  finisher: { keys: [
    pose({ ...FULL_STAND, torso: [20, 24, 0], head: [-10, -12, 0], armL: [-20, -100, -6], armR: [0, -30, 30], melee: [0, 75, 0] }, -0.6, [0, 8, 0]), // grab
    pose({ ...FULL_STAND, torso: [50, 10, 0], head: [-30, -4, 0], armL: [0, 25, -45], armR: [0, -60, 40], melee: [0, 60, 0] }, -0.6), // tear
    pose({ ...FULL_STAND, torso: [0, -8, 0], head: [0, 12, 0], armL: [0, -170, -12], armR: [0, -30, 30], melee: [0, 75, 0], trophy: [0, 0, 0] }, 0), // raise the part
  ], sub: [2, 3], trophyFrom: 1 },
  cast: { keys: [
    pose({ ...FULL_STAND, torso: [0, -10, 0], head: [0, 8, 0], armR: [0, -130, 20], armL: [0, -130, -20], melee: [0, 90, 0] }, 0, [0, -6, 0]),
    pose({ ...FULL_STAND, torso: [0, 16, 0], head: [0, -8, 0], armR: [0, -88, 10], armL: [0, -88, -10], melee: [0, 90, 0] }, 0, [0, 10, 0]),
  ], sub: 2 },
};
