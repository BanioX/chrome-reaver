/**
 * Animations as data, split into lower (pelvis, legs) and upper (torso, head, arms, weapons) sets.
 * Joint angles [yaw, pitch, roll] in degrees, conventions of the base code: arms pitch < 0 swings forward,
 * roll > 0 to the right/outside for the right arm (< 0 outside for the left arm); `melee` joint: yaw turns the
 * weapon horizontally, pitch raises/lowers the tip; `ranged` sits along the forearm (rest pitch 90), its joint
 * only tilts it. Positive torso yaw turns the right shoulder back / the left shoulder forward.
 * Root lift is meaningful only in the lower half: the upper half is glued to the lower half's waist at runtime.
 */
import { lerpPose, type Pose, type V3 } from './voxel';

type J = Record<string, V3>;
const pose = (j: J, lift = 0, lean: V3 = [0, 0, 0]): Pose => ({ j, lift, lean });

export interface AnimDef {
  keys: Pose[];
  /** in-between frames per key pair (lerpPose) */
  sub?: number;
  /** idle-style ping-pong */
  pingpong?: boolean;
  /** upper: weapons stowed on the back in this animation */
  stow?: readonly ('ranged' | 'melee')[];
  /** upper: extra props */
  extras?: readonly string[];
  /** upper: lower animation used when the animation drives the whole body (same direction for both halves) */
  lower?: string;
  /** bake group for the progressive order */
  group: 'base' | 'attack' | 'rest';
}

export function expand(def: AnimDef): Pose[] {
  const keys = def.keys, sub = def.sub ?? 0;
  if (keys.length < 2 || sub === 0) return keys;
  const out: Pose[] = [];
  for (let i = 0; i < keys.length - 1; i++) for (let s = 0; s <= sub; s++) if (s < sub || i === keys.length - 2) out.push(lerpPose(keys[i], keys[i + 1], s / sub));
  return def.pingpong ? [...out, ...out.slice(1, -1).reverse()] : out;
}

// ------------------------------------------------------------------------------------------- lower
const LEGS_STANCE: J = { legL: [0, -6, -4], legR: [0, 8, 4] };
const run: Pose[] = [];
for (let i = 0; i < 8; i++) {
  const sw = Math.sin((i / 8) * Math.PI * 2);
  run.push(pose({ legL: [0, -40 * sw, -3], legR: [0, 40 * sw, 3] }, Math.abs(Math.cos((i / 8) * Math.PI * 2)) * 1.2, [0, 4, 0]));
}
export const LOWER_ANIMS: Record<string, AnimDef> = {
  idle: { keys: [pose(LEGS_STANCE), pose(LEGS_STANCE, -0.6)], sub: 2, pingpong: true, group: 'base' },
  run: { keys: run, group: 'base' },
  stance: { keys: [pose({ legL: [0, -28, -6], legR: [0, 24, 6] }, -0.6)], group: 'attack' },
  dash: { keys: [pose({ legL: [0, -50, -4], legR: [0, 50, 4] }, 1, [0, 10, 0]), pose({ legL: [0, -30, -4], legR: [0, 36, 4] }, 0.5, [0, 6, 0])], group: 'rest' },
};

// ------------------------------------------------------------------------------------------- upper
const STANCE: J = { torso: [0, 6, 0], head: [0, -4, 0], armL: [0, -25, -10], ranged: [0, -20, 0], armR: [0, -30, 18], melee: [-20, 70, 0] };
const AIM: J = { torso: [25, 4, 0], head: [-22, -4, 0], armL: [-25, -90, 0], ranged: [0, 0, 0], armR: [0, -20, 24], melee: [-20, 70, 0] };

/** one-hand slash: wind-up, hit, recover (base code). side +1 right to left, -1 left to right */
function slash(side: number, height = 0, twist = 50): Pose[] {
  return [
    pose({ torso: [twist * side, 10, 0], head: [-20 * side, -6, 0], armR: [0, -70 + height, 60 * side + 10], armL: [0, -10, -30], melee: [70 * side, 10 - height / 2, 0] }, 0, [10 * side, 0, 0]),
    pose({ torso: [-10 * side, 16, 0], head: [0, -8, 0], armR: [0, -90 + height, 10], armL: [0, 20, -30], melee: [-10 * side, 0, 0] }, 0, [-5 * side, 6, 0]),
    pose({ torso: [-twist * side, 14, 0], head: [10 * side, -6, 0], armR: [0, -70 + height, -40 * side + 10], armL: [0, 30, -30], melee: [-70 * side, 6, 0] }, 0, [-12 * side, 4, 0]),
  ];
}
const overhead: Pose[] = [
  pose({ torso: [0, -12, 0], head: [0, 6, 0], armR: [0, -170, 10], armL: [0, -150, -12], melee: [0, -60, 0] }),
  pose({ torso: [0, 26, 0], head: [0, -16, 0], armR: [0, -70, 8], armL: [0, -60, -10], melee: [0, 30, 0] }),
  pose({ torso: [0, 30, 0], head: [0, -18, 0], armR: [0, -30, 10], armL: [0, -20, -10], melee: [0, 70, 0] }),
];
const thrust: Pose[] = [
  pose({ torso: [30, 4, 0], armR: [0, 20, 30], armL: [0, -40, -20], melee: [0, -10, 0] }),
  pose({ torso: [-15, 22, 0], head: [0, -12, 0], armR: [0, -92, 6], armL: [0, 40, -20], melee: [0, 0, 0] }, 0, [0, 8, 0]),
  pose({ torso: [-10, 18, 0], armR: [0, -86, 6], armL: [0, 30, -20], melee: [0, 0, 0] }),
];
const spin: Pose[] = [
  pose({ torso: [90, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], melee: [60, 0, 0] }),
  pose({ torso: [-90, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], melee: [60, 0, 0] }),
  pose({ torso: [-170, 10, 0], armR: [0, -80, 70], armL: [0, -20, -60], melee: [40, 0, 0] }),
];
const heavyCharge: Pose[] = [
  pose({ torso: [60, 20, 0], head: [-40, -10, 0], armR: [0, 40, 50], armL: [0, -50, -10], melee: [0, -40, 0] }),
  pose({ torso: [64, 22, 0], head: [-44, -10, 0], armR: [0, 44, 54], armL: [0, -54, -10], melee: [0, -44, 0] }),
];
const heavy: Pose[] = [
  pose({ torso: [20, 22, 0], armR: [0, -80, 50], armL: [0, 20, -40], melee: [50, 0, 0] }, 0, [0, 10, 0]),
  pose({ torso: [-60, 24, 0], head: [30, -10, 0], armR: [0, -90, -20], armL: [0, 40, -40], melee: [-60, 0, 0] }, 0, [0, 12, 0]),
  pose({ torso: [-80, 20, 0], head: [40, -8, 0], armR: [0, -70, -50], armL: [0, 40, -40], melee: [-80, 10, 0] }),
];
/** two-hand hammer: both arms on the shaft, raise behind the head, smash down in front, recover */
const hammerSwing: Pose[] = [
  pose({ torso: [10, 4, 0], head: [0, -4, 0], armR: [-10, -40, 14], armL: [30, -60, -4], melee: [10, 40, 0] }),
  pose({ torso: [0, -14, 0], head: [0, 8, 0], armR: [0, -165, 8], armL: [8, -150, -4], melee: [0, -70, 0] }, 0, [0, -4, 0]),
  pose({ torso: [0, 28, 0], head: [0, -16, 0], armR: [0, -75, 8], armL: [8, -62, -4], melee: [0, 36, 0] }, 0, [0, 8, 0]),
  pose({ torso: [0, 32, 0], head: [0, -18, 0], armR: [0, -40, 10], armL: [8, -30, -4], melee: [0, 45, 0] }, 0, [0, 8, 0]),
];
const hammerCharge: Pose[] = [
  pose({ torso: [70, 16, 0], head: [-50, -8, 0], armR: [0, 30, 40], armL: [40, -10, -10], melee: [0, -30, 0] }),
  pose({ torso: [76, 18, 0], head: [-54, -8, 0], armR: [0, 36, 44], armL: [44, -6, -10], melee: [0, -34, 0] }),
];
const hammerHeavy: Pose[] = [
  pose({ torso: [30, 18, 0], armR: [0, -80, 50], armL: [40, -70, -10], melee: [50, 0, 0] }, 0, [0, 8, 0]),
  pose({ torso: [-50, 20, 0], head: [30, -10, 0], armR: [0, -90, -10], armL: [-10, -80, -10], melee: [-40, 0, 0] }, 0, [0, 10, 0]),
  pose({ torso: [-90, 16, 0], head: [40, -8, 0], armR: [0, -80, -40], armL: [-40, -70, -10], melee: [-80, 10, 0] }),
];
const finisher: Pose[] = [
  pose({ torso: [20, 24, 0], head: [-10, -12, 0], armL: [-20, -100, -6], armR: [0, -40, 30], melee: [-20, 70, 0] }, 0, [0, 8, 0]), // grab
  pose({ torso: [50, 10, 0], head: [-30, -4, 0], armL: [0, 25, -45], armR: [0, -60, 40], melee: [-20, 60, 0] }), // tear
  pose({ torso: [0, -8, 0], head: [0, 12, 0], armL: [0, -170, -12], armR: [0, -30, 30], melee: [-20, 70, 0] }), // raise the part
];

const COMMON: Record<string, AnimDef> = {
  idle: { keys: [pose(STANCE), pose({ ...STANCE, torso: [0, 9, 0], armR: [0, -26, 18], head: [0, -2, 0] })], sub: 2, pingpong: true, group: 'base' },
  aim: { keys: [pose(AIM)], group: 'base' },
  shoot: { keys: [pose({ ...AIM, torso: [25, -2, 0], armL: [-25, -78, 0], ranged: [0, -10, 0] }), pose({ ...AIM, torso: [25, 1, 0], armL: [-25, -84, 0], ranged: [0, -4, 0] }), pose(AIM)], group: 'attack' },
  hurt: { keys: [pose({ torso: [0, -24, 0], head: [0, 20, 0], armR: [0, -40, 40], armL: [0, -40, -40], melee: [0, 40, 0] }, 0, [0, -10, 0])], lower: 'idle', group: 'rest' },
  dash: { keys: [pose({ torso: [0, 40, 0], head: [0, -30, 0], armL: [0, 80, -14], armR: [0, 80, 16], melee: [0, -80, 0], ranged: [0, -20, 0] }, 0, [0, 10, 0])], lower: 'dash', group: 'rest' },
  finisher: { keys: finisher, stow: ['ranged'], extras: ['trophy'], lower: 'stance', group: 'rest' },
};
const BLADE: Record<string, AnimDef> = {
  atk1: { keys: slash(1, 0), lower: 'stance', group: 'attack' },
  atk2: { keys: slash(-1, 10), lower: 'stance', group: 'attack' },
  atk3: { keys: overhead, lower: 'stance', group: 'attack' },
  atk4: { keys: thrust, lower: 'stance', group: 'attack' },
  atk5: { keys: spin, lower: 'stance', group: 'attack' },
  heavyCharge: { keys: heavyCharge, lower: 'stance', group: 'attack' },
  heavy: { keys: heavy, lower: 'stance', group: 'attack' },
};
const HAMMER: Record<string, AnimDef> = {
  atk1: { keys: hammerSwing, stow: ['ranged'], lower: 'stance', group: 'attack' },
  heavyCharge: { keys: hammerCharge, stow: ['ranged'], lower: 'stance', group: 'attack' },
  heavy: { keys: hammerHeavy, stow: ['ranged'], lower: 'stance', group: 'attack' },
};
export const MELEE_SETS: Record<string, Record<string, AnimDef>> = { blade: BLADE, hammer: HAMMER };

/** Upper animation set for a melee weapon class (common + class attacks). */
export function upperAnims(meleeClass: string | null): Record<string, AnimDef> {
  return { ...COMMON, ...(meleeClass ? MELEE_SETS[meleeClass] ?? {} : {}) };
}
