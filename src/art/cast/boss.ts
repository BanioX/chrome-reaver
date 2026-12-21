/**
 * Boss Mahlwerk (design 5.3): a recycler mech on two treads with a grinder mouth in front. Three maskable parts are
 * baked as their own images in the SAME projection as the body, so they share the body anchor:
 *   claw (left shoulder, sweeps), hopper (back intake, lobs scrap, opens when exposed), fist (right arm, the
 *   signature: the player's shredder_fist model at 3x scale, signature trim).
 * Frame names:
 *   b/mahlwerk/<state>/<frame>/<dir>          body without parts (torn sockets glow where a part is missing)
 *   b/mahlwerk/<part>/<state>/<frame>/<dir>   part image, drawn at the body anchor; data.parts[part][2] = behind
 *   b/mahlwerk/torn/<part>/<dir>              part torn off (tumbling), b/mahlwerk/wreck/0/<dir>
 * Points per body frame (pt): weak_claw, weak_hopper, weak_fist (hit zones), mouth, top.
 */
import { Vox, col, glow, hash3, type V3, type Pose } from '../voxel';
import { P } from '../palette';
import { OFF } from '../parts/style';
import { poseInto, projectRel, type FigPart, type FigRig } from '../figure';
import { renderBody } from '../bake';
import { ART_RES, voxAtRes } from '../hires';
import { piece } from '../parts/registry';
import { xy, type Add } from './types';

export const BOSS_DIRS = 16;
export const BOSS_PARTS = ['claw', 'hopper', 'fist'] as const;
export type BossPart = (typeof BOSS_PARTS)[number];

interface Look { tread: number; mouth: number; hopperHot: boolean; clawHot: boolean; lights: 'on' | 'dim' | 'off'; }
const L0: Look = { tread: 0, mouth: 0, hopperHot: false, clawHot: false, lights: 'on' };
const lamp = (l: Look, rgb: number): number => (l.lights === 'off' ? col(OFF) : l.lights === 'dim' ? col(0x6a3014) : glow(rgb));

/** Upscale a voxel model by an integer factor. */
export function scaleVox(v: Vox, k: number): Vox {
  const o = new Vox(v.w * k, v.d * k, v.h * k);
  for (let z = 0; z < o.h; z++) for (let y = 0; y < o.d; y++) for (let x = 0; x < o.w; x++) o.data[x + y * o.w + z * o.w * o.d] = v.data[((x / k) | 0) + ((y / k) | 0) * v.w + ((z / k) | 0) * v.w * v.d];
  return o;
}

/** rust speckle of the old look; the round look (Teil 1.3) keeps the plates smooth */
const rust = (x: number, y: number, z: number, seed: number, p: number): boolean => !ART_RES.round && hash3(x, y, z, seed) < p;

const memo = new Map<string, Vox>();
const once = (k0: string, f: () => Vox): Vox => { const k = k0 + (ART_RES.round ? '/r' : ''); let v = memo.get(k); if (!v) { v = f(); memo.set(k, v); } return v; };

function hull(l: Look): Vox {
  return once(`hull/${JSON.stringify(l)}`, () => {
    const v = new Vox(42, 38, 26);
    const plate = (x: number, y: number, z: number) => col(rust(x, y, z, 3, 0.04) ? P.rust : z > 19 ? P.steel : z > 12 ? P.graph4 : P.graph3);
    // treads with moving cleats
    for (const [y0, y1] of [[0, 8], [29, 37]]) {
      v.box(2, y0, 0, 38, y1, 8, (x, _y, z) => col(z === 8 || z === 0 ? ((x + l.tread) % 4 < 2 ? P.graph4 : P.graph1) : P.graph1));
      v.box(4, y0 + 1, 2, 36, y1 - 1, 6, col(P.graph2));
      for (let x = 6; x <= 34; x += 7) v.cyl(x, (y0 + y1) / 2, 2.2, 2, 6, col(P.steel));
    }
    // hull block, chamfered top, hazard skirt
    v.box(5, 7, 7, 35, 30, 20, plate);
    v.box(8, 9, 21, 32, 28, 22, plate);
    for (let y = 8; y <= 29; y++) if (((y >> 1) & 1) === 0) v.set(35, y, 7, col(P.hazard)).set(35, y, 8, col(P.hazard));
    // grinder mouth: dark cavity, two rows of teeth, molten core (wider when open)
    const open = l.mouth;
    v.box(35, 10, 8, 40, 27, 17, col(P.graph1));
    v.box(36, 12, 10 - open, 40, 25, 15 + open, col(P.soot));
    for (let y = 12; y <= 25; y += 2) { v.set(40, y, 15 + open, col(P.steel)).set(40, y, 10 - open, col(P.steel)).set(39, y + 1, 14 + open, col(P.chromeD)); }
    v.box(36, 14, 11, 37, 23, 14, lamp(l, open ? P.molten : P.red));
    // visor band and chest lights
    v.box(36, 12, 18, 36, 25, 19, lamp(l, P.hostile));
    v.box(36, 17, 20, 36, 20, 20, lamp(l, P.hostileL));
    // exhaust stacks at the rear
    for (const y of [12, 25]) { v.cyl(5, y, 2, 20, 25, col(P.graph1)); v.set(5, y, 25, lamp(l, P.hostileD)); }
    // sockets: dark rings with glowing cable ends (visible where a part is torn)
    for (const [x, y, z] of [[20, 6, 18], [20, 31, 18], [11, 18, 22]] as const) { v.box(x - 2, y - 1, z - 2, x + 2, y + 1, z + 2, col(P.graph1)); v.set(x, y, z, lamp(l, P.molten)); }
    return v;
  });
}
const HULL_PIVOT: V3 = [21, 18.5, 0];
const SOCK = { shoulderL: [20, 5, 18] as V3, shoulderR: [20, 32, 18] as V3, back: [11, 18.5, 22] as V3, mouth: [41, 18.5, 12] as V3, top: [20, 18.5, 23] as V3 };

function claw(l: Look): Vox {
  return once(`claw/${l.clawHot}/${l.lights}`, () => {
    const v = new Vox(38, 18, 12);
    v.ell(4, 9, 6, 4, 4, 4, col(P.graph2)); // shoulder ball
    v.box(5, 6, 3, 22, 11, 9, (x, y, z) => col(rust(x, y, z, 5, 0.12) ? P.rust : z > 7 ? P.graph4 : P.graph3)); // beam
    for (let x = 7; x <= 20; x++) if (((x >> 1) & 1) === 0) v.set(x, 6, 9, col(P.hazard)).set(x, 11, 9, col(P.hazard));
    v.box(22, 4, 2, 26, 13, 10, col(P.graph2)); // wrist block
    // two heavy prongs, opened in y and hooked inwards, hot inner edges
    for (const side of [-1, 1] as const) for (let x = 26; x <= 37; x++) {
      const off = x < 32 ? x - 26 : 6 - (x - 32) * 1.4;
      const yc = Math.round(8.5 + side * (3 + off));
      v.box(x, yc - 1, 3, x, yc + 1, 9, col(x > 34 ? P.steel : P.graph4));
      v.box(x, yc - side * 2, 5, x, yc - side * 2, 7, l.clawHot ? lamp(l, P.molten) : col(P.graph1));
    }
    v.box(23, 7, 11, 25, 10, 11, lamp(l, P.hostile)); // joint light (weak point)
    return v;
  });
}

function hopper(l: Look): Vox {
  return once(`hopper/${l.hopperHot}/${l.lights}`, () => {
    const v = new Vox(18, 24, 14);
    for (let z = 0; z <= 13; z++) {
      const g = Math.round(z * 0.35), x0 = 4 - g, x1 = 13 + g, y0 = 5 - g, y1 = 18 + g;
      const c = (x: number, y: number) => col(z >= 12 ? ((x + y) % 4 < 2 ? P.hazard : P.graph1) : z % 4 === 0 ? P.graph4 : P.graph3);
      v.box(x0, y0, z, x1, y0, z, c).box(x0, y1, z, x1, y1, z, c).box(x0, y0, z, x0, y1, z, c).box(x1, y0, z, x1, y1, z, c);
    }
    v.box(4, 5, 0, 13, 18, 1, col(P.graph1));
    // inside: dark scrap, or a molten core when open/exposed (the weak point shows)
    v.box(5, 6, 2, 12, 17, 4, (x, y, z) => (l.hopperHot ? (hash3(x, y, z, 4) < 0.5 ? lamp(l, P.molten) : lamp(l, P.hostile)) : col(hash3(x, y, z, 4) < 0.4 ? P.rust : P.graph2)));
    return v;
  });
}
const HOPPER_PIVOT: V3 = [9, 12, 0];

function fistArm(l: Look): Vox {
  return once(`farm/${l.lights}`, () => {
    const v = new Vox(16, 10, 10);
    v.ell(3, 5, 5, 3.6, 3.6, 3.6, col(P.graph2));
    v.box(4, 2, 2, 15, 7, 7, (x, y, z) => col(rust(x, y, z, 6, 0.12) ? P.rust : P.graph3));
    v.box(8, 2, 7, 13, 7, 7, col(P.hazard));
    v.set(6, 5, 8, lamp(l, P.hostile));
    return v;
  });
}
const FIST_K = 3;
const fistPiece = () => piece('shredder_fist', 'weapon', { maker: 'ferrox', rarity: 'signature', hostile: true });
const FIST = (): Vox => once('fist' + ART_RES.tag, () => scaleVox(fistPiece().vox, FIST_K));
/** pivot (the grip) and weak point (the middle of the grinder drum, 4.5 voxels behind the face) of the 3x model */
const fistPivot = (): V3 => fistPiece().pivot.map((c) => c * FIST_K) as V3;
const fistWeak = (): V3 => { const p = fistPivot(); return [(fistPiece().sockets.tip[0] - 4.5 * ART_RES.k) * FIST_K, p[1], p[2]]; };
/** a point of the hand-built models at the current resolution (Teil 1.3) */
const K = (p: V3): V3 => [p[0] * ART_RES.k, p[1] * ART_RES.k, p[2] * ART_RES.k];
const KS = (s: Record<string, V3>): Record<string, V3> => { const o: Record<string, V3> = {}; for (const [n, p] of Object.entries(s)) o[n] = K(p); return o; };

/** Body poses per state: [hull lean], claw, hopper, arm joints. */
type J = Record<string, V3>;
interface Frame { j: J; lift?: number; look: Partial<Look>; }
const F = (j: J, look: Partial<Look> = {}, lift = 0): Frame => ({ j, look, lift });
const REST: J = { hull: [0, 0, 0], claw: [-30, 10, 0], hopper: [0, 0, 0], arm: [20, 20, 0], fist: [0, 0, 0] };
const with_ = (j: J): J => ({ ...REST, ...j });

export const BOSS_STATES: Record<string, Frame[]> = {
  idle: [F(with_({})), F(with_({ hull: [0, 2, 0], claw: [-28, 14, 0], arm: [20, 24, 0] }), {}, -0.5)],
  move: [0, 1, 2, 3].map((i) => F(with_({ hull: [0, 3, i % 2 ? 1 : -1], claw: [-30 + 6 * Math.sin(i * 1.57), 10, 0], arm: [20 - 6 * Math.sin(i * 1.57), 20, 0] }), { tread: i })),
  // the claw swings far back and glows: the cone sweep is coming
  sweepWindup: [F(with_({ hull: [-12, -2, 0], claw: [-95, -10, 0] }), { clawHot: true }), F(with_({ hull: [-18, -4, 0], claw: [-120, -15, 0] }), { clawHot: true })],
  sweep: [F(with_({ hull: [-4, 4, 0], claw: [-40, 5, 0] }), { clawHot: true }), F(with_({ hull: [12, 6, 0], claw: [20, 5, 0] }), { clawHot: true }), F(with_({ hull: [18, 4, 0], claw: [55, 5, 0] }))],
  // scrap lob: the hopper tips forward over the hull
  lob: [F(with_({ hopper: [0, 25, 0] }), { hopperHot: true }), F(with_({ hopper: [0, -40, 0], hull: [0, -3, 0] }), { hopperHot: true }), F(with_({ hopper: [0, -10, 0] }))],
  // suction: mouth wide open, hopper hot, leaning into the pull
  // the grinder drum turns: the second frame rolls the fist by half a tooth (10 teeth per rim, 18 degrees)
  suction: [F(with_({ hull: [0, 6, 0], claw: [-60, 0, 0], arm: [50, 10, 0] }), { mouth: 2, hopperHot: true }), F(with_({ hull: [0, 8, 0], claw: [-62, 0, 0], arm: [52, 10, 0], fist: [0, 0, 18] }), { mouth: 2, hopperHot: true, tread: 2 })],
  // wall charge: fist forward like a ram
  charge: [F(with_({ hull: [0, 10, 0], arm: [-5, -10, 0], claw: [-40, 30, 0] }), { tread: 1 }), F(with_({ hull: [0, 12, 0], arm: [-8, -14, 0], claw: [-40, 30, 0] }), { tread: 3 })],
  // after the wall impact: slumped, hopper open and glowing (reachable weak point)
  exposed: [F(with_({ hull: [0, 12, -6], claw: [-20, 50, 0], arm: [20, 50, 0], hopper: [0, -20, 0] }), { hopperHot: true, lights: 'dim' }, -1), F(with_({ hull: [0, 14, -8], claw: [-20, 54, 0], arm: [20, 54, 0], hopper: [0, -22, 0] }), { hopperHot: true, lights: 'dim' }, -1.4)],
  staggered: [F(with_({ hull: [6, 16, 10], claw: [-10, 60, 0], arm: [10, 60, 0] }), { lights: 'dim' }, -1.5), F(with_({ hull: [-6, 14, -10], claw: [-14, 62, 0], arm: [14, 62, 0] }), { lights: 'dim' }, -1.8)],
};

function rig(l: Look, draw: 'body' | BossPart): FigRig {
  const S = 112 * ART_RES.k;
  const d = (n: string) => draw === n || (draw === 'body' && n === 'hull');
  const R = voxAtRes;
  const parts: FigPart[] = [
    { name: 'hull', vox: R(hull(l)), pivot: K(HULL_PIVOT), sockets: KS(SOCK), draw: d('hull'), layer: 3 },
    { name: 'claw', vox: R(claw(l)), pivot: K([4, 9, 6]), parent: 'hull', socket: 'shoulderL', rest: [-30, 0, 0], sockets: KS({ weak: [24, 8.5, 11], mid: [18, 9, 6] }), draw: d('claw'), layer: 4 },
    { name: 'hopper', vox: R(hopper(l)), pivot: K(HOPPER_PIVOT), parent: 'hull', socket: 'back', sockets: KS({ weak: [9, 12, 4], mid: [9, 12, 7] }), draw: d('hopper'), layer: 4 },
    { name: 'arm', vox: R(fistArm(l)), pivot: K([3, 5, 5]), parent: 'hull', socket: 'shoulderR', rest: [30, 0, 0], sockets: KS({ hand: [15, 5, 4.5], mid: [10, 5, 5] }), draw: d('fist'), layer: 4 },
    { name: 'fist', vox: FIST(), pivot: fistPivot(), parent: 'arm', socket: 'hand', sockets: { weak: fistWeak() }, draw: d('fist'), layer: 5 },
  ];
  return { parts, size: [S, S, 48 * ART_RES.k], root: [S / 2, S / 2, 0] };
}

const angleOf = (d: number, n = BOSS_DIRS): number => (d / n) * Math.PI * 2;

export const BOSS_META = {
  id: 'mahlwerk', dirs: BOSS_DIRS, parts: [...BOSS_PARTS] as string[],
  states: {} as Record<string, number>,
  /** hit zone radius (px) of each weak point at scale 1 */
  weakR: { claw: 9, hopper: 11, fist: 10 } as Record<string, number>,
  frames: [] as string[],
};

export function bakeBoss(add: Add): void {
  const meta = BOSS_META;
  meta.frames.length = 0;
  const put: Add = (e) => { meta.frames.push(e.name); add(e); };
  for (const [state, frames] of Object.entries(BOSS_STATES)) {
    meta.states[state] = frames.length;
    frames.forEach((fr, fi) => {
      const l: Look = { ...L0, ...fr.look };
      const p: Pose = { j: fr.j, lift: fr.lift ?? 0 };
      for (let d = 0; d < BOSS_DIRS; d++) {
        const ang = angleOf(d);
        const br = rig(l, 'body');
        const posed = poseInto(br, p);
        const r = renderBody(posed.vox, ang, posed.cols, 0.4);
        const s = Math.sin(ang), c = Math.cos(ang);
        const depth = (q: V3) => (q[0] - br.size[0] / 2) * s + (q[1] - br.size[1] / 2) * c;
        const P2 = (n: string) => xy(projectRel(br.size, ang, posed.points[n]));
        const pt: Record<string, [number, number]> = { weak_claw: P2('claw.weak'), weak_hopper: P2('hopper.weak'), weak_fist: P2('fist.weak'), mouth: P2('hull.mouth'), top: P2('hull.top') };
        const hd = depth(posed.frames.hull.T);
        const parts: Record<string, [number, number, number]> = {};
        for (const part of BOSS_PARTS) parts[part] = [0, 0, depth(posed.points[(part === 'fist' ? 'arm' : part) + '.mid']) - hd < -3 * ART_RES.k ? 1 : 0];
        put({ name: `b/mahlwerk/${state}/${fi}/${d}`, img: r.img, ax: r.ax, ay: r.ay, data: { pt, parts } });
        for (const part of BOSS_PARTS) {
          const pr = rig(l, part);
          const pp = poseInto(pr, p);
          const q = renderBody(pp.vox, ang, pp.cols, 0.4);
          put({ name: `b/mahlwerk/${part}/${state}/${fi}/${d}`, img: q.img, ax: q.ax, ay: q.ay });
        }
      }
    });
  }
  // wreck: slumped, lights out, no parts
  const wl: Look = { ...L0, lights: 'off' };
  for (let d = 0; d < BOSS_DIRS; d++) {
    const posed = poseInto(rig(wl, 'body'), { j: with_({ hull: [0, 10, 14] }), lift: -2 });
    const r = renderBody(posed.vox, angleOf(d), posed.cols, 0.4);
    put({ name: `b/mahlwerk/wreck/0/${d}`, img: r.img, ax: r.ax, ay: r.ay });
  }
  // torn parts, tumbling (8 angles)
  for (const part of BOSS_PARTS) for (let d = 0; d < 8; d++) {
    const pr = rig(L0, part);
    const posed = poseInto(pr, { j: with_({ hull: [0, 0, 0], claw: [0, 50, 30], hopper: [0, 60, 20], arm: [0, 40, 30] }), lift: 4 });
    const ang = angleOf(d, 8);
    const r = renderBody(posed.vox, ang, posed.cols, 0.4);
    // anchor = the part's own centre (it flies on its own)
    const [mx, my] = projectRel(pr.size, ang, posed.points[(part === 'fist' ? 'arm' : part) + '.mid']);
    put({ name: `b/mahlwerk/torn/${part}/${d}`, img: r.img, ax: r.ax + mx, ay: r.ay + my });
  }
}
