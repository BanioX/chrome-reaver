/**
 * Room generator (design 4.2): a seeded, closed rectangular arena per room kind and zone. Wall ring (2 tiles), entry
 * door in the near (bottom) wall, 1 to 3 exit doors in the far (top) wall (one per door of the mission node), cover
 * (crates: low and destructible; coolant tanks: solid, explode; pillars: solid) and hazards (conveyor strips, presses)
 * as plain data the renderer draws from the cast props. Pure: no world, no DOM.
 *
 * Tiles: see level.ts. Doors are T_DOOR in the inner wall row while closed and T_FREE when open (the outer row stays
 * wall, so an open door is a recess: the door frame the player stands in).
 */
import { Rng } from './rng';
import { Level, M, TILE, T_DOOR, T_FREE, T_LOW, T_WALL } from './level';
import { wallProps } from './levelgen';
import type { MissionNode, RewardPreview, RoomKind } from './types';
import { COVER_HP, DOOR_W, HALL, ROOM_GEN } from '../data/balance';

export type CoverKind = 'crate' | 'tank' | 'pillar';
export type HazardKind = 'conveyor' | 'press';
export type RoomPropKind = CoverKind | HazardKind;

/** One cover block or hazard of a room (tile rect cx, cy, tw, th; centre x, y in px) */
export interface RoomProp {
  id: number;
  kind: RoomPropKind;
  cx: number; cy: number; tw: number; th: number;
  x: number; y: number;
  /** destructible cover: hit points (0 = indestructible) */
  hp: number; maxHp: number;
  alive: boolean;
  /** conveyor: push direction along x (+1 / -1) */
  dir: number;
  /** press: cycle timer (s) and state 0 idle, 1 telegraph, 2 crush */
  t: number; state: number;
  /** last player swing that hit this prop (one hit per swing) */
  swing: number;
}
/** A door of the room: the entry (never opens) or an exit to mission node `node` */
export interface Door {
  id: number;
  side: 'entry' | 'exit';
  /** left tile of the door in the inner wall row, width DOOR_W */
  cx: number; cy: number;
  /** centre of the door frame (px) */
  x: number; y: number;
  /** target node id (-1 for the entry) */
  node: number;
  kind: RoomKind | null;
  reward: RewardPreview | null;
  open: boolean;
  /** standing in the frame: 0..1 of DOOR_ENTER_T */
  fill: number;
}
export interface RoomLayout {
  kind: RoomKind;
  zone: string;
  seed: number;
  level: Level;
  props: RoomProp[];
  doors: Door[];
  /** drop pod landing points */
  pods: { x: number; y: number }[];
  /** conveyor gates in the side walls (enemies roll in): position and inward direction */
  gates: { x: number; y: number; a: number }[];
  /** cache room: the container (opened by interact) */
  container: { x: number; y: number; open: boolean } | null;
  /** boss room (Schredderhalle): belt lanes and the grinder mouth (src/core/shredhall.ts runs them) */
  hall: HallLayout | null;
}
/**
 * One belt lane of the Schredderhalle (px rect). vy = current belt speed along y (negative = toward the grinder at
 * the top wall); `next` = announced speed that takes over when `announce` (s) reaches 0.
 */
export interface BeltLane { id: number; x0: number; x1: number; y0: number; y1: number; vy: number; next: number; announce: number }
export interface HallLayout {
  lanes: BeltLane[];
  /** grinder mouth: px rect along the back wall; the lip is the strip y0..y1 in front of it */
  mouth: { x0: number; x1: number; y0: number; y1: number };
  /** seconds the player has spent in the lip (grace GRINDER_GRACE_T, then damage), grinder tick timers */
  grace: number; tickP: number; tickE: number;
}

/** Exit target of a door: node id plus what the door shows */
export interface ExitSpec { node: number; kind: RoomKind; reward: RewardPreview }

/** Generator parameters per kind (fight for kinds without own row) */
const genOf = (kind: RoomKind): (typeof ROOM_GEN)[keyof typeof ROOM_GEN] =>
  kind === 'elite' || kind === 'cache' || kind === 'boss' ? ROOM_GEN[kind] : kind === 'guardian' ? ROOM_GEN.elite : ROOM_GEN.fight;

/** Exits of a mission node (the graph gives the targets) */
export const exitsOf = (node: MissionNode, nodes: readonly MissionNode[]): ExitSpec[] =>
  node.next.map((id) => { const n = nodes.find((x) => x.id === id)!; return { node: id, kind: n.kind, reward: n.reward }; });

const range = (rng: Rng, r: readonly [number, number]): number => rng.int(r[0], r[1]);

/** Build the room of a mission node (same inputs = same room) */
export function generateRoom(kind: RoomKind, zone: string, seed: number, exits: readonly ExitSpec[]): RoomLayout {
  const rng = new Rng(seed);
  const g = genOf(kind);
  const W = range(rng, g.cols), H = range(rng, g.rows);
  const lv = new Level(W, H);
  lv.theme = 'factory'; lv.fog = 0.15;
  lv.fillM(0, 0, W - 1, H - 1, M.concrete);
  lv.fillM(3, 3, W - 4, H - 4, M.hazard);
  lv.fillM(4, 4, W - 5, H - 5, M.plate);
  lv.fillT(0, 0, W - 1, 1, T_WALL); lv.fillT(0, H - 2, W - 1, H - 1, T_WALL); lv.fillT(0, 0, 1, H - 1, T_WALL); lv.fillT(W - 2, 0, W - 1, H - 1, T_WALL);
  const hall = kind === 'boss' ? buildHall(lv, W, H) : null;
  // reserved tiles: no cover or hazard there (lanes, start, centre)
  const res = new Uint8Array(W * H);
  const reserve = (x0: number, y0: number, x1: number, y1: number): void => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) res[y * W + x] = 1;
  };
  const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
  const doors: Door[] = [];
  // entry: bottom wall, centred
  const ex = midX - (DOOR_W >> 1);
  lv.fillT(ex, H - 2, ex + DOOR_W - 1, H - 2, T_DOOR);
  doors.push({ id: 0, side: 'entry', cx: ex, cy: H - 2, x: (ex + DOOR_W / 2) * TILE, y: (H - 1.5) * TILE, node: -1, kind: null, reward: null, open: false, fill: 0 });
  reserve(midX - 4, H - 8, midX + 4, H - 3);
  // exits: top wall, evenly spaced
  for (let i = 0; i < exits.length; i++) {
    const dx = Math.round((W * (i + 1)) / (exits.length + 1)) - (DOOR_W >> 1);
    lv.fillT(dx, 1, dx + DOOR_W - 1, 1, T_DOOR);
    lv.fillM(dx - 1, 2, dx + DOOR_W, 3, M.hazard);
    doors.push({ id: doors.length, side: 'exit', cx: dx, cy: 1, x: (dx + DOOR_W / 2) * TILE, y: 1.5 * TILE, node: exits[i].node, kind: exits[i].kind, reward: { ...exits[i].reward }, open: false, fill: 0 });
    reserve(dx - 2, 2, dx + DOOR_W + 1, 6);
  }
  reserve(midX - 3, midY - 3, midX + 2, midY + 2);
  if (hall) reserve(0, 0, W - 1, H - 1);
  const props: RoomProp[] = [];
  const fits = (x: number, y: number, w: number, h: number, pad: number): boolean => {
    if (x < 3 || y < 3 || x + w > W - 3 || y + h > H - 3) return false;
    for (let yy = y - pad; yy < y + h + pad; yy++) for (let xx = x - pad; xx < x + w + pad; xx++) {
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      if (res[yy * W + xx] || lv.t(xx, yy) !== T_FREE) return false;
    }
    return true;
  };
  const add = (kind: RoomPropKind, x: number, y: number, w: number, h: number): RoomProp => {
    const hp = kind === 'crate' ? COVER_HP.crate : kind === 'tank' ? COVER_HP.tank : 0;
    const p: RoomProp = { id: props.length, kind, cx: x, cy: y, tw: w, th: h, x: (x + w / 2) * TILE, y: (y + h / 2) * TILE, hp, maxHp: hp, alive: true, dir: 1, t: 0, state: 0, swing: -1 };
    props.push(p);
    return p;
  };
  const place = (kind: RoomPropKind, n: number, w: number, h: number, pad: number): void => {
    for (let k = 0, tries = 0; k < n && tries < 80; tries++) {
      const x = rng.int(3, W - 3 - w), y = rng.int(3, H - 3 - h);
      if (!fits(x, y, w, h, pad)) continue;
      const p = add(kind, x, y, w, h);
      if (kind === 'conveyor') { p.dir = rng.chance(0.5) ? 1 : -1; lv.fillM(x, y, x + w - 1, y + h - 1, M.grating); reserve(x, y - 1, x + w - 1, y + h); }
      else if (kind === 'press') { p.t = rng.range(0, 2); lv.fillM(x, y, x + w - 1, y + h - 1, M.slag); reserve(x - 1, y - 1, x + w, y + h); }
      else lv.fillT(x, y, x + w - 1, y + h - 1, kind === 'crate' ? T_LOW : T_WALL);
      k++;
    }
  };
  // hazards first (they need room), then cover
  place('conveyor', range(rng, g.conveyors), rng.int(8, 12), 2, 1);
  place('press', range(rng, g.presses), 2, 2, 1);
  place('pillar', range(rng, g.pillars), 1, 1, 2);
  place('tank', range(rng, g.tanks), 1, 1, 2);
  // crates come in small clusters of 1 to 3
  for (let n = range(rng, g.crates), tries = 0; n > 0 && tries < 60; tries++) {
    const x = rng.int(3, W - 5), y = rng.int(3, H - 5), horiz = rng.chance(0.5), len = Math.min(n, rng.int(1, 3));
    const w = horiz ? len : 1, h = horiz ? 1 : len;
    if (!fits(x, y, w, h, 1)) continue;
    for (let i = 0; i < len; i++) { const cx = horiz ? x + i : x, cy = horiz ? y : y + i; add('crate', cx, cy, 1, 1); lv.setT(cx, cy, T_LOW); }
    n -= len;
  }
  for (const p of props) {
    const model = p.kind === 'tank' ? 'coolant' : p.kind === 'conveyor' ? 'belt' : p.kind;
    lv.props.push({ model, x: p.x, y: p.y, rot: p.kind === 'conveyor' && p.dir < 0 ? Math.PI : 0, solid: p.kind === 'crate' || p.kind === 'tank' || p.kind === 'pillar', v: rng.int(0, 3), id: p.id });
  }
  wallProps(lv);
  // door props carry the door id (1000 + id) so the renderer can show state, kind icon and reward
  for (const q of lv.props) {
    if (q.model !== 'door') continue;
    const cx = Math.floor(q.x / TILE), cy = Math.floor(q.y / TILE);
    const d = doors.find((o) => o.cy === cy && cx >= o.cx && cx < o.cx + DOOR_W);
    if (d) q.id = 1000 + d.id;
  }
  // lights: lamp ring plus a warm light on every press
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2;
    lv.lights.push({ x: (midX + Math.cos(an) * (W / 2 - 6)) * TILE, y: (midY + Math.sin(an) * (H / 2 - 6)) * TILE, r: 90, color: i % 2 ? 0xff7a2a : 0x9fb8d8, kind: 'lamp', a: 0, flicker: 0, on: true });
  }
  for (const p of props) if (p.kind === 'press') lv.lights.push({ x: p.x, y: p.y, r: 44, color: 0xff6a1f, kind: 'furnace', a: 0, flicker: 0.4, on: true, id: p.id });
  lv.sx = midX * TILE; lv.sy = (H - 5) * TILE;
  lv.markers.push({ kind: 'center', x: midX * TILE, y: midY * TILE });
  // drop pod points: free tiles away from the start
  const pods: { x: number; y: number }[] = [];
  for (let tries = 0; pods.length < g.pods && tries < g.pods * 40; tries++) {
    const x = rng.int(4, W - 5), y = rng.int(4, H - 9);
    if (!fits(x - 1, y - 1, 3, 3, 0)) continue;
    const px = (x + 0.5) * TILE, py = (y + 0.5) * TILE;
    if (pods.some((o) => Math.abs(o.x - px) + Math.abs(o.y - py) < 5 * TILE)) continue;
    pods.push({ x: px, y: py });
    lv.markers.push({ kind: 'spawn', x: px, y: py });
  }
  // conveyor gates: one in each side wall (fight and elite rooms), opened only while a gate wave rolls in
  const gates: { x: number; y: number; a: number }[] = [];
  if (kind === 'fight' || kind === 'elite') {
    gates.push({ x: 2.5 * TILE, y: midY * TILE, a: 0 }, { x: (W - 2.5) * TILE, y: midY * TILE, a: Math.PI });
    lv.fillM(2, midY - 1, 5, midY, M.grating); lv.fillM(W - 6, midY - 1, W - 3, midY, M.grating);
    for (const q of gates) lv.markers.push({ kind: 'gate', x: q.x, y: q.y, a: q.a });
  }
  const container = kind === 'cache' ? { x: midX * TILE, y: midY * TILE, open: false } : null;
  if (container) lv.props.push({ model: 'cache', x: container.x, y: container.y, rot: 0, solid: false, v: 0, id: 900 });
  return { kind, zone, seed, level: lv, props, doors, pods, gates, container, hall };
}

/** Schredderhalle: HALL.lanes belt lanes from the back wall down to HALL.bottom tiles above the entry wall, the
 * grinder mouth along the back wall over the whole lane block (floor: grating lanes, slag lip) */
function buildHall(lv: Level, W: number, H: number): HallLayout {
  const total = HALL.lanes * HALL.laneW + (HALL.lanes - 1) * HALL.gap;
  const left = Math.floor((W - total) / 2);
  const lanes: BeltLane[] = [];
  for (let i = 0; i < HALL.lanes; i++) {
    const x = left + i * (HALL.laneW + HALL.gap);
    lv.fillM(x, 2, x + HALL.laneW - 1, H - HALL.bottom, M.grating);
    const vy = HALL.speed[0] * HALL.pattern[0][i];
    lanes.push({ id: i, x0: x * TILE, x1: (x + HALL.laneW) * TILE, y0: 2 * TILE, y1: (H - HALL.bottom + 1) * TILE, vy, next: vy, announce: 0 });
  }
  lv.fillM(left, 2, left + total - 1, 3, M.slag);
  lv.markers.push({ kind: 'grinder', x: (left + total / 2) * TILE, y: 2 * TILE });
  return { lanes, mouth: { x0: left * TILE, x1: (left + total) * TILE, y0: 2 * TILE, y1: 2 * TILE + HALL.grinder.lip }, grace: 0, tickP: 0, tickE: 0 };
}

/** Open or close an exit door (tiles, door props, level.version) */
export function setDoor(room: RoomLayout, d: Door, open: boolean): void {
  if (d.side === 'entry' || d.open === open) return;
  d.open = open;
  room.level.fillT(d.cx, d.cy, d.cx + DOOR_W - 1, d.cy, open ? T_FREE : T_DOOR);
  for (const q of room.level.props) if (q.id === 1000 + d.id) q.v = open ? T_FREE : T_DOOR;
  room.level.version++;
}

/** Remove a destroyed cover block: free its tiles, drop its level prop, bump level.version */
export function removeCover(room: RoomLayout, p: RoomProp): void {
  if (!p.alive) return;
  p.alive = false; p.hp = 0;
  room.level.fillT(p.cx, p.cy, p.cx + p.tw - 1, p.cy + p.th - 1, T_FREE);
  const i = room.level.props.findIndex((q) => q.id === p.id && q.model !== 'door');
  if (i >= 0) room.level.props.splice(i, 1);
  room.level.version++;
}

/** Is (x, y) inside the frame of door d (the recess plus one tile in front)? */
export const inDoorFrame = (d: Door, x: number, y: number): boolean =>
  x >= d.cx * TILE && x < (d.cx + DOOR_W) * TILE && y >= d.cy * TILE && y < (d.cy + 2) * TILE;
