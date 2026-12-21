/**
 * Flying KILN units as sprite stacks (design 5.1): the ram drone (a flying battering ram whose prow and chevron
 * lights show the charge direction) and the small repair drone (round, with a beam emitter under its nose).
 * Frame names: e/<kind>/0/0/<anim>/<frame>/<dir> (16 directions), wreck e/<kind>/0/0/wreck/0/<dir>.
 * Anchor = ground point under the drone (it hovers above it); pt.beam / pt.prow relative to the anchor.
 */
import { Vox, col, glow, hash3, type V3 } from '../voxel';
import { P } from '../palette';
import { OFF } from '../parts/style';
import type { renderStackTrimmed } from '../raster';
import { poseInto, projectRel, type FigRig } from '../figure';
import { renderBody } from '../bake';
import { ART_RES, voxAtRes } from '../hires';
import { xy, type Add } from './types';

export const DRONE_DIRS = 16;
type Lights = 'off' | 'dim' | 'on' | 'hot';
/** rust speckle of the old look; the round look (Teil 1.3) keeps the plates smooth */
const rust = (x: number, y: number, z: number, seed: number, p: number): boolean => !ART_RES.round && hash3(x, y, z, seed) < p;
const lit = (l: Lights, on: number, hot = on): number => (l === 'off' ? col(OFF) : l === 'dim' ? col(0x6a3014) : l === 'hot' ? glow(hot) : glow(on));

/** Ram drone, front = +x. `l` = light level of prow, chevrons and thrusters. */
function ramDrone(l: Lights, flame: number): Vox {
  const v = new Vox(30, 17, 11);
  const plate = (x: number, y: number, z: number) => col(rust(x, y, z, 7, 0.12) ? P.rust : z > 6 ? P.graph3 : P.graph2);
  // hull: tapered wedge
  for (let x = 5; x <= 21; x++) { const w = 3 + Math.round((x - 5) * 0.28); v.box(x, 8 - w, 2, x, 8 + w, 7, plate); }
  v.box(8, 4, 8, 19, 12, 8, col(P.graph4)); // spine plate
  // hazard bands on the flanks
  for (let x = 9; x <= 17; x++) if (((x >> 1) & 1) === 0) { v.set(x, 3, 5, col(P.hazard)); v.set(x, 13, 5, col(P.hazard)); }
  // chevrons pointing forward (charge direction)
  for (const cx of [11, 15, 19]) for (let k = 0; k <= 3; k++) { v.set(cx - k, 8 - k, 9, lit(l, P.hostile, P.molten)); v.set(cx - k, 8 + k, 9, lit(l, P.hostile, P.molten)); }
  // ram prow: heavy iron block with teeth, glowing edge
  v.box(22, 1, 1, 25, 15, 8, (x, y, z) => col(rust(x, y, z, 9, 0.2) ? P.rust : P.graph4));
  for (let y = 1; y <= 15; y += 2) v.box(26, y, 2, 28, y, 7, col(P.steel));
  v.box(29, 2, 3, 29, 14, 6, lit(l, P.red, P.molten));
  v.box(26, 1, 4, 26, 15, 5, lit(l, P.hostileD, P.hostile));
  // eye under the spine, looking forward
  v.box(21, 6, 7, 21, 10, 7, lit(l === 'off' ? 'off' : 'on', P.hostile));
  // side fins and thrusters
  v.box(10, 0, 4, 14, 1, 5, col(P.graph3)).box(10, 15, 4, 14, 16, 5, col(P.graph3));
  for (const y of [5, 11]) {
    v.cyl(3, y, 2.2, 3, 6, col(P.graph1));
    for (let f = 0; f < flame; f++) v.set(2 - f, y, 4, f === 0 ? lit(l, P.molten) : lit(l, P.hostile));
    v.set(2, y, 5, lit(l, P.hostile));
  }
  return v;
}

/** Repair drone, front = +x: a round shell on four little rotor arms, beam emitter under the nose. */
function repairDrone(l: Lights, beam: boolean, spin: number): Vox {
  const v = new Vox(21, 21, 12);
  const c = 10;
  v.ell(c, c, 6, 5.6, 5.6, 4.2, (_x, _y, z) => col(z >= 8 ? P.steel : z >= 6 ? P.graph4 : P.graph3));
  // ring of furnace lights round the equator (priority target: it must catch the eye)
  for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; v.set(Math.round(c + Math.cos(t) * 5.6), Math.round(c + Math.sin(t) * 5.6), 6, a % 2 ? col(P.hazard) : lit(l === 'off' ? 'off' : 'on', P.hostile)); }
  v.box(c - 1, c - 1, 10, c + 1, c + 1, 10, col(P.chrome));
  v.set(c, c, 11, lit(l === 'off' ? 'off' : 'on', P.hostile)); // top lamp
  // rotor arms + discs
  for (const [ax, ay] of [[2, 2], [18, 2], [2, 18], [18, 18]] as const) {
    v.line(c, c, 7, ax, ay, 8, col(P.graph2));
    for (let a = 0; a < 3; a++) { const t = spin + (a * Math.PI * 2) / 3; v.set(Math.round(ax + Math.cos(t) * 1.8), Math.round(ay + Math.sin(t) * 1.8), 9, col(P.chromeD)); }
    v.set(ax, ay, 9, col(P.graph1));
  }
  // emitter: a lens on a short boom under the nose
  v.box(14, 9, 1, 16, 11, 3, col(P.graph1));
  v.box(17, 9, 1, 17, 11, 3, lit(beam ? 'hot' : l, beam ? P.molten : P.hostile, P.molten));
  v.set(17, 10, 2, lit(beam ? 'hot' : l, P.molten, 0xfff0d0));
  return v;
}

interface DroneState { anim: string; frames: { vox: Vox; rot: V3; lift: number }[]; }

function ramStates(): DroneState[] {
  return [
    { anim: 'idle', frames: [{ vox: ramDrone('on', 2), rot: [0, 0, 0], lift: 12 }, { vox: ramDrone('on', 1), rot: [0, 0, 0], lift: 13 }] },
    { anim: 'move', frames: [{ vox: ramDrone('on', 3), rot: [0, 8, 0], lift: 12 }, { vox: ramDrone('on', 2), rot: [0, 8, 0], lift: 12 }] },
    // windup: nose down, prow and chevrons molten hot (the line charge is coming)
    { anim: 'windup', frames: [{ vox: ramDrone('hot', 1), rot: [0, 12, 0], lift: 11 }, { vox: ramDrone('hot', 3), rot: [0, 16, 0], lift: 10 }] },
    { anim: 'attack', frames: [{ vox: ramDrone('hot', 3), rot: [0, 10, 0], lift: 9 }] },
    { anim: 'hurt', frames: [{ vox: ramDrone('dim', 1), rot: [0, -12, 10], lift: 12 }] },
    // stunned against a wall: tilted, lights dim
    { anim: 'stagger', frames: [{ vox: ramDrone('dim', 0), rot: [0, -20, 28], lift: 6 }, { vox: ramDrone('dim', 0), rot: [10, -16, -24], lift: 6 }] },
    { anim: 'death', frames: [{ vox: ramDrone('dim', 0), rot: [0, 20, 40], lift: 6 }, { vox: ramDrone('off', 0), rot: [0, 10, 70], lift: 3 }] },
  ];
}
function repairStates(): DroneState[] {
  return [
    { anim: 'idle', frames: [{ vox: repairDrone('on', false, 0), rot: [0, 0, 0], lift: 16 }, { vox: repairDrone('on', false, 0.8), rot: [0, 0, 0], lift: 17 }] },
    { anim: 'move', frames: [{ vox: repairDrone('on', false, 0.4), rot: [0, 10, 0], lift: 16 }, { vox: repairDrone('on', false, 1.2), rot: [0, 10, 0], lift: 16 }] },
    // heal: nose tilts down to its patient, emitter white hot
    { anim: 'windup', frames: [{ vox: repairDrone('hot', true, 0), rot: [0, 14, 0], lift: 16 }, { vox: repairDrone('hot', true, 0.8), rot: [0, 14, 0], lift: 16 }] },
    { anim: 'attack', frames: [{ vox: repairDrone('hot', true, 0.4), rot: [0, 18, 0], lift: 15 }] },
    { anim: 'hurt', frames: [{ vox: repairDrone('dim', false, 0), rot: [0, -14, 12], lift: 16 }] },
    { anim: 'stagger', frames: [{ vox: repairDrone('dim', false, 0.2), rot: [0, -10, 30], lift: 9 }, { vox: repairDrone('dim', false, 1), rot: [0, 10, -30], lift: 9 }] },
    { anim: 'death', frames: [{ vox: repairDrone('dim', false, 0), rot: [0, 30, 40], lift: 6 }, { vox: repairDrone('off', false, 0), rot: [0, 0, 60], lift: 2 }] },
  ];
}

export const DRONES: Record<string, () => DroneState[]> = { ram_drone: ramStates, repair_drone: repairStates };

function shot(src: Vox, rot: V3, lift0: number, ang: number, pts0: Record<string, V3>): { img: ReturnType<typeof renderStackTrimmed>['img']; ax: number; ay: number; pt: Record<string, [number, number]> } {
  const k = ART_RES.k, vox = voxAtRes(src), lift = lift0 * k;
  const pts: Record<string, V3> = {};
  for (const [n, p] of Object.entries(pts0)) pts[n] = [p[0] * k, p[1] * k, p[2] * k];
  const R = Math.ceil(Math.hypot(vox.w, vox.d, vox.h) / 2) + 2;
  const S = 2 * R;
  const pivot: V3 = [vox.w / 2, vox.d / 2, vox.h / 2];
  const rig: FigRig = { parts: [{ name: 'b', vox, pivot, sockets: pts }], size: [S, S, S + lift], root: [R, R, R + lift - R + vox.h / 2] };
  const posed = poseInto(rig, { j: { b: rot } });
  const r = renderBody(posed.vox, ang, posed.cols, 0.35);
  const pt: Record<string, [number, number]> = {};
  for (const k of Object.keys(pts)) pt[k] = xy(projectRel(rig.size, ang, posed.points['b.' + k]));
  return { img: r.img, ax: r.ax, ay: r.ay, pt };
}

export function bakeDrones(add: Add): Record<string, Record<string, number>> {
  const counts: Record<string, Record<string, number>> = {};
  for (const [kind, states] of Object.entries(DRONES)) {
    const anims: Record<string, number> = {};
    const list = states();
    const pts: Record<string, V3> = kind === 'ram_drone' ? { prow: [29, 8.5, 4.5], top: [14, 8.5, 9] } : { beam: [17.5, 10.5, 2.5], top: [10.5, 10.5, 11] };
    for (const st of list) {
      anims[st.anim] = st.frames.length;
      st.frames.forEach((f, fi) => {
        for (let d = 0; d < DRONE_DIRS; d++) {
          const s = shot(f.vox, f.rot, f.lift, (d / DRONE_DIRS) * Math.PI * 2, pts);
          add({ name: `e/${kind}/0/0/${st.anim}/${fi}/${d}`, img: s.img, ax: s.ax, ay: s.ay, data: { pt: s.pt } });
        }
      });
    }
    const wreck = kind === 'ram_drone' ? ramDrone('off', 0) : repairDrone('off', false, 0);
    for (let d = 0; d < DRONE_DIRS; d++) {
      const s = shot(wreck, [0, 0, kind === 'ram_drone' ? 12 : 20], 0, (d / DRONE_DIRS) * Math.PI * 2, {});
      add({ name: `e/${kind}/0/0/wreck/0/${d}`, img: s.img, ax: s.ax, ay: s.ay });
    }
    anims.wreck = 1;
    counts[kind] = anims;
  }
  return counts;
}
