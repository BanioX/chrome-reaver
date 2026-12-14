/**
 * Zone look of the slice (design 3.9): the scrap yard hall of KILN. Dark ground, bright figures.
 *   p/floor/<material>/<v>          flat floor tile TILE x TILE (seen from above), anchor = top-left corner
 *   p/belt/<frame>                  conveyor tile moving towards +x (4 frames scroll), anchor = top-left; rotate for
 *                                   other directions (flat)
 *   p/arrow/<state>                 direction arrow light on a belt (off, on), points +x, anchor = centre
 *   p/wall/<kind>/<step>            wall pieces (plate, pillar, vent, low), 4 rotation steps, anchor = ground point
 *   p/press/<state>/0               press (up, mid, down) and p/presszone/0/0 its crush zone (flat, anchor centre)
 *   p/scrap/<v>/<step>              scrap piles (3 variants, 4 steps)
 *   p/grinder/<frame>/0             grinder mouth of the boss arena (back wall, 4 frames)
 *   p/cache/<closed|open>/0         cache container
 *   p/door/<closed|open|locked>/0   door frame in the far wall; data.pt.icon = where the reward icon sits
 *   r/<fight|elite|cache|boss>      reward icons of the room kinds (REWARD x REWARD, anchor centre)
 *   fx/elite_glow, fx/elite_ring    elite overlay (white, tint furnace orange), fx/weak (weak point reticle)
 */
import { Canvas2, Img, Vox, col, glow, hash3 } from '../voxel';
import { P } from '../palette';
import { renderStackTrimmed, outlineTrim } from '../raster';
import { INK } from '../bake';
import { projectRel } from '../figure';
import { xy, type Add } from './types';

export const TILE = 32;
export const REWARD = 20;
export const FLOORS = ['plate', 'grate', 'concrete', 'hazard', 'slag', 'sand'] as const;
export const WALLS = ['plate', 'pillar', 'vent', 'low'] as const;

const shade = (rgb: number, k: number): number => {
  const f = (s: number) => Math.max(0, Math.min(255, Math.round(((rgb >> s) & 255) * k)));
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

/** Flat floor tile: base colour with seams, wear and material details. */
function floor(m: (typeof FLOORS)[number], v: number): Img {
  const c = new Canvas2(TILE, TILE);
  const T = TILE;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const h = hash3(x, y, v, 11 + m.length);
    let rgb: number;
    switch (m) {
      case 'plate': rgb = x % 16 === 0 || y % 16 === 0 ? P.night0 : (x % 16 === 15 || y % 16 === 15) ? P.night3 : h < 0.06 ? P.night3 : P.night2; if ((x % 16 === 3 || x % 16 === 12) && (y % 16 === 3 || y % 16 === 12)) rgb = P.graph3; break;
      case 'grate': { const bar = x % 4 === 0 || y % 4 === 0; const glowR = Math.max(0, 1 - Math.hypot(x - 16, y - 16) / 22); rgb = bar ? P.graph2 : shade(P.redD, 0.25 + glowR * 0.5); break; }
      case 'concrete': rgb = h < 0.1 ? P.concreteL : h > 0.95 ? P.night1 : P.concrete; if (y === 0 || x === 0) rgb = P.night1; break;
      case 'hazard': rgb = ((x + y + v * 4) >> 3) % 2 ? P.hazardD : P.night1; if (h < 0.08) rgb = P.night2; break;
      case 'slag': rgb = h < 0.012 ? P.hostileD : h < 0.3 ? P.slag : shade(P.slag, 0.7); break;
      default: rgb = h < 0.15 ? 0x4a4033 : h < 0.5 ? 0x3a342c : P.concrete; // sand blown over concrete
    }
    c.fill(x, y, 1, 1, rgb);
  }
  return c;
}

/** Conveyor tile, frame f: rubber belt with cross ribs moving +x, steel rails on both sides. */
function belt(f: number): Img {
  const c = new Canvas2(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    let rgb: number = (x + f * 2) % 8 < 2 ? P.graph2 : P.graph1;
    if (y < 3 || y >= TILE - 3) rgb = y === 1 || y === TILE - 2 ? P.graph4 : P.graph3;
    if ((y === 3 || y === TILE - 4)) rgb = P.night0;
    if ((y < 3 || y >= TILE - 3) && (x + f * 2) % 8 === 0) rgb = P.hazard;
    c.fill(x, y, 1, 1, rgb);
  }
  return c;
}

function arrow(on: boolean): Img {
  const c = new Canvas2(14, 14);
  const rgb = on ? P.hostileL : P.graph3;
  for (let i = 0; i < 2; i++) { const x0 = 2 + i * 5; c.lineTo(x0, 2, x0 + 5, 7, rgb, 255, 2).lineTo(x0 + 5, 7, x0, 12, rgb, 255, 2); }
  if (on) c.glowDisc(7, 7, 7, P.hostile, 70, 1.5);
  return c;
}

// ------------------------------------------------------------------------------------------- stacks
const plate = (seed: number, a: number, b: number, rust = 0.08) => (x: number, y: number, z: number) => col(hash3(x, y, z, seed) < rust ? P.rust : z % 6 === 0 ? b : a);

function wall(kind: (typeof WALLS)[number]): Vox {
  switch (kind) {
    case 'plate': { const v = new Vox(16, 8, 26); v.box(0, 0, 0, 15, 7, 25, plate(1, P.graph2, P.graph1)); for (let x = 1; x < 16; x += 3) v.box(x, 7, 2, x, 7, 23, col(P.graph3)); v.box(0, 7, 0, 15, 7, 2, col(P.hazardD)); return v; }
    case 'pillar': { const v = new Vox(10, 10, 32); v.box(0, 0, 0, 9, 9, 31, col(P.graph3)); v.box(2, 0, 2, 7, 9, 29, col(P.graph1)); v.box(0, 0, 28, 9, 9, 31, col(P.graph4)); for (let z = 4; z < 28; z += 6) v.box(0, 3, z, 9, 6, z + 2, col(P.graph2)); return v; }
    case 'vent': { const v = new Vox(16, 8, 26); v.box(0, 0, 0, 15, 7, 25, plate(2, P.graph2, P.graph1)); v.box(2, 7, 4, 13, 7, 15, (x, _y, z) => (z % 2 ? col(P.graph1) : x % 3 === 0 ? col(P.graph3) : glow(shade(P.red, 0.8)))); return v; }
    default: { const v = new Vox(16, 8, 9); v.box(0, 0, 0, 15, 7, 8, col(P.concreteL)); v.box(0, 0, 8, 15, 7, 8, (x) => col(((x >> 1) & 1) ? P.hazard : P.night1)); return v; }
  }
}

function press(state: 'up' | 'mid' | 'down'): Vox {
  const v = new Vox(26, 26, 40);
  // four corner posts, cross head on top, the ram block moves down
  for (const [x, y] of [[0, 0], [22, 0], [0, 22], [22, 22]]) v.box(x, y, 0, x + 3, y + 3, 39, col(P.graph3)), v.box(x, y, 0, x + 3, y + 3, 3, col(P.hazard));
  v.box(0, 0, 34, 25, 25, 39, plate(4, P.graph2, P.graph4));
  v.box(10, 10, 32, 15, 15, 33, glow(P.hostile));
  const zb = state === 'up' ? 22 : state === 'mid' ? 12 : 1;
  v.box(4, 4, zb, 21, 21, zb + 9, plate(5, P.graph4, P.steel, 0.05));
  v.box(4, 4, zb, 21, 21, zb, state === 'up' ? col(P.graph1) : glow(state === 'down' ? P.molten : P.hostile)); // hot face
  v.box(11, 11, zb + 10, 14, 14, 33, col(P.chromeD)); // piston
  return v;
}

function scrap(vi: number): Vox {
  const v = new Vox(24, 24, 14);
  for (let i = 0; i < 26 + vi * 6; i++) {
    const h = (k: number) => hash3(i, vi, k, 21);
    const x = 3 + Math.floor(h(0) * 17), y = 3 + Math.floor(h(1) * 17), r = Math.hypot(x - 12, y - 12);
    const z = Math.max(0, Math.floor((12 - r) * 0.9 + h(2) * 2));
    const w = 1 + Math.floor(h(3) * 4), d = 1 + Math.floor(h(4) * 3);
    const c = [P.graph3, P.rust, P.graph4, P.steel, P.graph2, P.hazardD][Math.floor(h(5) * 6)];
    v.box(x, y, Math.max(0, z - 2), Math.min(23, x + w), Math.min(23, y + d), Math.min(13, z), col(c));
  }
  if (vi === 2) v.set(12, 12, 13, glow(P.hostile)); // a dead unit's eye in the pile
  return v;
}

function grinder(f: number): Vox {
  const v = new Vox(20, 64, 30);
  v.box(0, 0, 0, 19, 63, 29, plate(6, P.graph1, P.graph2));
  v.box(8, 4, 3, 19, 59, 22, col(P.soot));
  // two counter-rotating teeth rollers (frame f turns them), molten glow in the throat
  for (const [zc, dir] of [[16, 1], [8, -1]] as const) for (let y = 6; y <= 57; y++) {
    const a = ((y + f * 2 * dir) % 6 + 6) % 6;
    v.box(14, y, zc - 2, 18, y, zc + 2, col(a < 2 ? P.steel : P.graph3));
    if (a === 0) v.box(19, y, zc - 3, 19, y, zc + 3, col(P.chrome));
  }
  v.box(9, 6, 11, 12, 57, 13, glow(f % 2 ? P.molten : P.hostile));
  v.box(19, 0, 24, 19, 63, 27, (_x, y) => col(((y >> 2) & 1) ? P.hazard : P.night1));
  for (let y = 4; y < 60; y += 8) v.box(19, y, 26, 19, y + 1, 26, glow(P.red));
  return v;
}

function cache(open: boolean): Vox {
  const v = new Vox(22, 16, 18);
  v.box(0, 0, 0, 21, 15, 11, plate(7, P.graph3, P.graph2));
  v.box(0, 0, 0, 21, 15, 1, col(P.graph1));
  for (const x of [0, 21]) v.box(x, 0, 2, x, 15, 10, col(P.graph4));
  v.box(21, 3, 4, 21, 12, 6, (_x, y) => col(((y >> 1) & 1) ? P.hazard : P.night1));
  if (open) {
    v.box(2, 2, 10, 19, 13, 11, glow(P.molten)); // light from inside
    v.box(0, 0, 12, 1, 15, 17, plate(8, P.graph4, P.graph3)); // lid swung up at the back
  } else {
    v.box(0, 0, 12, 21, 15, 13, plate(8, P.graph4, P.graph3));
    v.box(9, 6, 14, 12, 9, 14, glow(P.hostile)); // lock light
  }
  return v;
}

function door(state: 'closed' | 'open' | 'locked'): Vox {
  const v = new Vox(10, 34, 34);
  v.box(0, 0, 0, 9, 4, 33, col(P.graph3)).box(0, 29, 0, 9, 33, 33, col(P.graph3)).box(0, 0, 28, 9, 33, 33, col(P.graph2));
  v.box(9, 0, 0, 9, 4, 27, (_x, _y, z) => col(((z >> 2) & 1) ? P.hazard : P.night1)).box(9, 29, 0, 9, 33, 27, (_x, _y, z) => col(((z >> 2) & 1) ? P.hazard : P.night1));
  // icon plate above the opening (the reward icon is drawn on it)
  v.box(9, 11, 29, 9, 22, 33, col(P.night0));
  const lamp = state === 'locked' ? glow(P.hostile) : state === 'open' ? glow(P.cyan) : col(P.graph4);
  v.box(9, 5, 30, 9, 6, 31, lamp).box(9, 27, 30, 9, 28, 31, lamp);
  if (state !== 'open') for (let y = 5; y <= 28; y++) v.box(3, y, 0, 5, y, 27, col(y % 4 === 0 ? P.graph1 : state === 'locked' ? P.graph3 : P.graph4));
  else v.box(0, 5, 0, 9, 28, 0, glow(shade(P.cyan, 0.35)));
  return v;
}

/** Reward pictograms in steel, chrome and furnace orange (never rarity colours). */
function reward(kind: string): Img {
  const c = new Canvas2(REWARD, REWARD);
  c.circle(10, 10, 9.5, P.night0).ring(10, 10, 9.5, 1.5, kind === 'boss' ? P.hostile : P.graph4);
  switch (kind) {
    case 'fight': c.lineTo(5, 15, 15, 5, P.chromeL, 255, 2).lineTo(5, 5, 15, 15, P.chrome, 255, 2).fill(9, 9, 2, 2, P.hostile); break;
    case 'elite': c.lineTo(4, 13, 7, 6, P.chromeL, 255, 2).lineTo(7, 6, 10, 11, P.chromeL, 255, 2).lineTo(10, 11, 13, 6, P.chromeL, 255, 2).lineTo(13, 6, 16, 13, P.chromeL, 255, 2); for (const x of [6, 10, 14]) c.fill(x - 1, 15, 2, 2, P.hostile); break;
    case 'cache': c.fill(5, 8, 10, 7, P.graph4).fill(5, 6, 10, 2, P.chrome).fill(9, 10, 2, 2, P.molten); break;
    default: for (let x = 4; x <= 14; x += 2) { c.fill(x, 5, 2, 3, P.chromeL); c.fill(x, 12, 2, 3, P.chromeL); } c.fill(5, 9, 10, 2, P.hostile);
  }
  return c;
}

export const PROP_META = {
  tile: TILE, floors: [...FLOORS] as string[], floorVariants: 2, walls: [...WALLS] as string[], steps: 4, beltFrames: 4, grinderFrames: 4,
  rewards: ['fight', 'elite', 'cache', 'boss'],
  frames: [] as string[],
};

export function bakeProps(add: Add): void {
  PROP_META.frames.length = 0;
  const put: Add = (e) => { PROP_META.frames.push(e.name); add(e); };
  const stack = (name: string, v: Vox, ang = 0, pts?: Record<string, [number, number, number]>) => {
    const r = renderStackTrimmed(v, ang, { outline: INK, ao: 0.4 });
    const pt: Record<string, [number, number]> = {};
    const size: [number, number, number] = [v.w, v.d, v.h];
    for (const [k, p] of Object.entries(pts ?? {})) pt[k] = xy(projectRel(size, ang, p));
    put({ name, img: r.img, ax: r.ax, ay: r.ay, data: pts ? { pt } : undefined });
  };
  for (const m of FLOORS) for (let v = 0; v < 2; v++) put({ name: `p/floor/${m}/${v}`, img: floor(m, v), ax: 0, ay: 0 });
  for (let f = 0; f < 4; f++) put({ name: `p/belt/${f}`, img: belt(f), ax: 0, ay: 0 });
  for (const on of [false, true]) put({ name: `p/arrow/${on ? 'on' : 'off'}`, img: arrow(on), ax: 7, ay: 7 });
  for (const w of WALLS) { const v = wall(w); for (let s = 0; s < 4; s++) stack(`p/wall/${w}/${s}`, v, (s * Math.PI) / 2); }
  for (const st of ['up', 'mid', 'down'] as const) stack(`p/press/${st}/0`, press(st), 0);
  {
    const z = new Canvas2(28, 28);
    for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) if (x < 2 || y < 2 || x > 25 || y > 25) z.fill(x, y, 1, 1, ((x + y) >> 2) & 1 ? P.hazard : P.night0); else z.fill(x, y, 1, 1, P.red, 40);
    put({ name: 'p/presszone/0/0', img: z, ax: 14, ay: 14 });
  }
  for (let vi = 0; vi < 3; vi++) { const v = scrap(vi); for (let s = 0; s < 4; s++) stack(`p/scrap/${vi}/${s}`, v, (s * Math.PI) / 2); }
  // the grinder faces the camera (+x of the model turned to screen down)
  for (let f = 0; f < 4; f++) stack(`p/grinder/${f}/0`, grinder(f), Math.PI / 2);
  for (const o of [false, true]) stack(`p/cache/${o ? 'open' : 'closed'}/0`, cache(o), Math.PI / 2);
  for (const st of ['closed', 'open', 'locked'] as const) stack(`p/door/${st}/0`, door(st), Math.PI / 2, { icon: [9.5, 16.5, 31] });
  for (const k of PROP_META.rewards) put({ name: `r/${k}`, img: reward(k), ax: REWARD / 2, ay: REWARD / 2 });
  // elite overlay and weak point reticle (white: the renderer tints them)
  const g = new Canvas2(48, 48); g.glowDisc(24, 24, 23, 0xffffff, 120, 1.8);
  put({ name: 'fx/elite_glow', img: g, ax: 24, ay: 24 });
  const ring = new Canvas2(40, 20);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot((x + 0.5 - 20) / 19, (y + 0.5 - 10) / 9); if (d <= 1 && d >= 0.82) ring.fill(x, y, 1, 1, 0xffffff, Math.round(255 * (1 - Math.abs(d - 0.91) * 8))); }
  put({ name: 'fx/elite_ring', img: ring, ax: 20, ay: 10 });
  const w = new Canvas2(17, 17);
  w.ring(8.5, 8.5, 7.5, 1.5, 0xffffff);
  for (const [x0, y0, x1, y1] of [[8, 0, 8, 4], [8, 13, 8, 16], [0, 8, 4, 8], [13, 8, 16, 8]]) w.lineTo(x0, y0, x1, y1, 0xffffff, 255, 1);
  w.fill(7, 7, 3, 3, 0xffffff);
  put({ name: 'fx/weak', img: outlineTrim(w, INK).img, ax: 9.5, ay: 9.5 });
}
