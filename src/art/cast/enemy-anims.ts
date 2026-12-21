/**
 * Animations of the humanoid KILN units (full rig, one image set, 8 directions). Every attack has a WINDUP that
 * reads from above: the weapon goes far behind the body or up over the head, the gun comes up level.
 * Joint conventions as in src/art/anims.ts (arms hang down, pitch < 0 swings forward, right roll > 0 outwards).
 */
import type { Pose, V3 } from '../voxel';

type J = Record<string, V3>;
const P = (j: J, lift = 0, lean: V3 = [0, 0, 0]): Pose => ({ j, lift, lean });

/** Animation names of every humanoid unit, in manifest order. */
export const ENEMY_ANIMS = ['idle', 'move', 'windup', 'attack', 'hurt', 'stagger', 'death'] as const;
export type EnemyAnim = (typeof ENEMY_ANIMS)[number];
/** pose class of a unit: the worn weapon decides (shield and charge are their own) */
export type EnemyClass = '1h' | '2h' | 'gun1h' | 'armgun' | 'shield' | 'charge';

const ST: J = { legL: [0, -8, -4], legR: [0, 8, 4] };
/** walk cycle legs, 4 frames */
const walk = (i: number, amp = 34): J => {
  const sw = Math.sin((i / 4) * Math.PI * 2);
  return { legL: [0, -amp * sw, -3], legR: [0, amp * sw, 3] };
};
const walkLift = (i: number): number => Math.abs(Math.cos((i / 4) * Math.PI * 2)) * 1;

/** shield stays upright and faces forward: counter-rotate the forearm pitch */
const sh = (j: J): J => (j.armL ? { ...j, shield: [0, -j.armL[1], -j.armL[2]] } : j);

function common(cls: EnemyClass): { hurt: Pose[]; stagger: Pose[]; death: Pose[] } {
  const keep: J = cls === 'shield' ? { shield: [0, 40, 20] } : {};
  return {
    hurt: [P({ ...ST, ...keep, torso: [0, -24, 0], head: [0, 20, 0], armR: [0, -40, 40], armL: [0, -40, -40], melee: [0, 40, 0], legL: [0, -20, -4], legR: [0, 10, 4] }, 0, [0, -10, 0])],
    // slumped: bent forward, head down, arms dangling, knees giving way; second frame sways
    stagger: [
      P({ torso: [10, 38, 0], head: [-10, 30, 0], armR: [0, 6, 22], armL: [0, 10, -18], melee: [0, 60, 0], ranged: [0, 40, 0], legL: [0, -30, -8], legR: [0, 18, 10], ...keep }, -1.6, [0, 12, 0]),
      P({ torso: [-12, 44, 6], head: [12, 34, 0], armR: [0, 12, 14], armL: [0, 4, -26], melee: [0, 60, 0], ranged: [0, 40, 0], legL: [0, -24, -8], legR: [0, 22, 10], ...keep }, -2, [0, 14, -4]),
    ],
    death: [
      P({ torso: [0, -30, 0], head: [0, 20, 0], armR: [0, -60, 50], armL: [0, -60, -50], melee: [0, 40, 0], legL: [0, -10, -4], legR: [0, 10, 4], ...keep }, -1, [0, -20, 0]),
      P({ torso: [0, -10, 0], head: [0, 10, 0], armR: [0, -90, 70], armL: [0, -90, -70], melee: [0, 40, 0], legL: [0, -60, -4], legR: [0, -60, 4], ...keep }, -6, [0, -50, 0]),
      P({ torso: [0, 0, 0], head: [0, 0, 0], armR: [0, -170, 80], armL: [0, -170, -80], melee: [0, 40, 0], legL: [0, -80, -4], legR: [0, -80, 4], ...keep }, -9, [0, -85, 0]),
    ],
  };
}

function idle(j: J, lean: V3 = [0, 0, 0]): Pose[] {
  return [P({ ...ST, ...j }, 0, lean), P({ ...ST, ...j, torso: [j.torso[0], j.torso[1] + 4, 0], head: [j.head[0], j.head[1] + 3, 0] }, -0.4, lean)];
}
function move(j: (i: number) => J, lean: V3, amp = 34): Pose[] {
  return [0, 1, 2, 3].map((i) => P({ ...walk(i, amp), ...j(i) }, walkLift(i), lean));
}
const swing = (i: number): number => Math.sin((i / 4) * Math.PI * 2);

/** Poses per pose class and animation. */
export function enemyPoses(cls: EnemyClass): Record<EnemyAnim, Pose[]> {
  const c = common(cls);
  switch (cls) {
    case '1h': { // slasher with blade: rushes, wide horizontal slash
      const I: J = { torso: [14, 8, 0], head: [-14, -4, 0], armR: [0, -40, 24], melee: [-10, 65, 0], armL: [0, -30, -20] };
      return {
        idle: idle(I), ...c,
        move: move((i) => ({ ...I, torso: [10 - 6 * swing(i), 16, 0], armR: [0, -30, 30], melee: [0, 75, 0], armL: [0, -20 + 30 * swing(i), -18] }), [0, 12, 0], 40),
        windup: [
          P({ ...ST, legL: [0, -30, -6], legR: [0, 24, 8], torso: [55, 2, 0], head: [-45, -4, 0], armR: [0, -95, 95], melee: [0, 90, 0], armL: [0, -70, -30] }, -0.5, [0, -4, 0]),
          P({ ...ST, legL: [0, -34, -6], legR: [0, 28, 8], torso: [70, -2, 0], head: [-58, -4, 0], armR: [0, -100, 110], melee: [0, 92, 0], armL: [0, -80, -36] }, -0.8, [0, -6, 0]),
        ],
        attack: [
          P({ ...ST, legL: [0, -40, -6], legR: [0, 30, 6], torso: [10, 14, 0], head: [-6, -6, 0], armR: [0, -92, 30], melee: [0, 90, 0], armL: [0, 10, -30] }, 0, [0, 10, 0]),
          P({ ...ST, legL: [0, -44, -6], legR: [0, 34, 6], torso: [-45, 14, 0], head: [30, -6, 0], armR: [0, -84, -60], melee: [0, 92, 0], armL: [0, 30, -35] }, 0, [0, 12, 0]),
          P({ ...ST, legL: [0, -40, -6], legR: [0, 30, 6], torso: [-55, 12, 0], head: [40, -6, 0], armR: [0, -50, -40], melee: [0, 80, 0], armL: [0, 20, -30] }, 0, [0, 8, 0]),
        ],
      };
    }
    case '2h': { // slasher with hammer: slow overhead smash
      const I: J = { torso: [16, 10, 0], head: [-16, -4, 0], armR: [0, -36, 34], melee: [-10, 58, 0], armL: [0, -34, -22] };
      return {
        idle: idle(I), ...c,
        move: move((i) => ({ ...I, torso: [16 - 4 * swing(i), 14, 0] }), [0, 8, 0], 30),
        windup: [
          P({ ...ST, legL: [0, -20, -8], legR: [0, 16, 8], torso: [24, -10, 0], head: [-18, 8, 0], armR: [0, -160, 30], armL: [0, -150, 12], melee: [0, 30, 0] }, 0, [0, -6, 0]),
          P({ ...ST, legL: [0, -24, -8], legR: [0, 18, 8], torso: [30, -18, 0], head: [-22, 12, 0], armR: [0, -175, 26], armL: [0, -165, 10], melee: [0, 15, 0] }, 0.4, [0, -10, 0]),
        ],
        attack: [
          P({ ...ST, legL: [0, -34, -8], legR: [0, 26, 8], torso: [6, 20, 0], head: [-4, -10, 0], armR: [0, -110, 10], armL: [0, -104, 18], melee: [0, 100, 0] }, -0.5, [0, 10, 0]),
          P({ ...ST, legL: [0, -40, -8], legR: [0, 30, 8], torso: [-10, 32, 0], head: [0, -14, 0], armR: [0, -66, 6], armL: [0, -62, 22], melee: [0, 100, 0] }, -1.5, [0, 16, 0]),
          P({ ...ST, legL: [0, -40, -8], legR: [0, 30, 8], torso: [-16, 34, 0], head: [6, -16, 0], armR: [0, -40, 4], armL: [0, -36, 20], melee: [0, 96, 0] }, -1.5, [0, 16, 0]),
        ],
      };
    }
    case 'gun1h':
    case 'armgun': { // gunner: keeps distance and strafes; windup = gun up and steady, attack = recoil
      const I: J = { torso: [-10, 4, 0], head: [8, -4, 0], armR: [0, -12, 14], armL: [-10, -58, -30], ranged: [0, -8, 0] };
      const AIM: J = { torso: [28, 4, 0], head: [-24, -4, 0], armR: [0, -30, 28], armL: [-28, -90, 0], ranged: [0, 0, 0] };
      const kick = cls === 'armgun' ? 1.4 : 1;
      return {
        idle: idle(I), ...c,
        move: move((i) => ({ ...I, armL: [-10, -60, -6], ranged: [0, -10, 0], armR: [0, -12 + 25 * swing(i), 14] }), [0, 4, 0], 30),
        windup: [
          P({ ...ST, legL: [0, -18, -10], legR: [0, 14, 10], ...AIM, armL: [-28, -80, 0] }, -0.3, [0, -2, 0]),
          P({ ...ST, legL: [0, -22, -12], legR: [0, 16, 12], ...AIM, torso: [32, 0, 0] }, -0.8, [0, -4, 0]),
        ],
        attack: [
          P({ ...ST, legL: [0, -22, -12], legR: [0, 16, 12], ...AIM, torso: [30, -8 * kick, 0], armL: [-28, -90 - 14 * kick, 0] }, -0.8, [0, -6 * kick, 0]),
          P({ ...ST, legL: [0, -22, -12], legR: [0, 16, 12], ...AIM, torso: [30, -3, 0], armL: [-28, -96, 0] }, -0.8, [0, -2, 0]),
          P({ ...ST, legL: [0, -22, -12], legR: [0, 16, 12], ...AIM }, -0.8),
        ],
      };
    }
    case 'shield': { // shield guard: wall of iron in front, short blade jab past the shield
      const I: J = sh({ torso: [10, 6, 0], head: [-8, -2, 0], armL: [-20, -60, -10], armR: [0, -30, 20], melee: [0, 70, 0] });
      return {
        idle: idle(I), ...c,
        move: move(() => I, [0, 4, 0], 22),
        windup: [
          P({ ...ST, legL: [0, -26, -8], legR: [0, 20, 8], ...sh({ torso: [40, 4, 0], head: [-30, -2, 0], armL: [-10, -50, -20], armR: [0, -60, 70], melee: [0, 90, 0] }) }, -0.6, [0, -4, 0]),
          P({ ...ST, legL: [0, -30, -8], legR: [0, 24, 8], ...sh({ torso: [55, 2, 0], head: [-40, -2, 0], armL: [-10, -44, -24], armR: [0, -70, 95], melee: [0, 90, 0] }) }, -0.9, [0, -6, 0]),
        ],
        attack: [
          P({ ...ST, legL: [0, -40, -8], legR: [0, 30, 8], ...sh({ torso: [-10, 14, 0], head: [6, -6, 0], armL: [-30, -80, -6], armR: [0, -90, 20], melee: [0, 90, 0] }) }, -0.4, [0, 12, 0]),
          P({ ...ST, legL: [0, -44, -8], legR: [0, 34, 8], ...sh({ torso: [-20, 16, 0], head: [10, -6, 0], armL: [-30, -86, -6], armR: [0, -96, 6], melee: [0, 92, 0] }) }, -0.4, [0, 14, 0]),
          P({ ...ST, legL: [0, -40, -8], legR: [0, 30, 8], ...sh({ torso: [0, 10, 0], head: [0, -4, 0], armL: [-24, -70, -8], armR: [0, -50, 20], melee: [0, 80, 0] }) }, -0.2, [0, 8, 0]),
        ],
      };
    }
    case 'charge': { // kamikaze puppet: twitchy, runs bent forward, spreads its arms and leaps
      const I: J = { torso: [0, 14, 0], head: [10, 16, 8], armR: [0, -20, 30], armL: [0, -30, -34] };
      return {
        idle: [P({ ...ST, ...I }), P({ ...ST, ...I, head: [-12, 10, -8], armR: [0, -36, 26], armL: [0, -14, -30] }, -0.4)],
        ...c,
        move: move((i) => ({ torso: [8 * swing(i), 26, 0], head: [0, -10, 0], armR: [0, 50 * swing(i) + 20, 30], armL: [0, -50 * swing(i) + 20, -30] }), [0, 18, 0], 48),
        windup: [
          P({ legL: [0, -40, -16], legR: [0, 30, 16], torso: [0, 30, 0], head: [0, -20, 0], armR: [0, -20, 90], armL: [0, -20, -90] }, -2.4, [0, 8, 0]),
          P({ legL: [0, -46, -18], legR: [0, 36, 18], torso: [0, 36, 0], head: [0, -26, 0], armR: [0, -40, 110], armL: [0, -40, -110] }, -3, [0, 10, 0]),
        ],
        attack: [
          P({ legL: [0, 30, -6], legR: [0, 50, 6], torso: [0, 30, 0], head: [0, -24, 0], armR: [0, -150, 30], armL: [0, -150, -30] }, 3, [0, 30, 0]),
          P({ legL: [0, 40, -6], legR: [0, 60, 6], torso: [0, 36, 0], head: [0, -26, 0], armR: [0, -165, 20], armL: [0, -165, -20] }, 4, [0, 40, 0]),
          P({ legL: [0, -10, -10], legR: [0, 20, 10], torso: [0, 40, 0], head: [0, -20, 0], armR: [0, -110, 40], armL: [0, -110, -40] }, 1, [0, 30, 0]),
        ],
      };
    }
  }
}
