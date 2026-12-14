/**
 * Ebenen-Generator: baut aus einer Arena-Beschreibung (src/data/arenas.ts) eine geschlossene, rechteckige
 * Fabrikhalle mit Deckungsblöcken, Lichtern, Startpunkt und Spawn-Punkten. Deterministisch über den Seed.
 */
import { Rng } from './rng';
import { Level, TILE, T_WALL, T_LOW, T_FREE, T_THIN, T_DOOR, M, type Prop } from './level';
import { arenaById, type ArenaDef } from '../data/arenas';

export interface GenOpts {
  seed: number;
  /** Arena-Id aus src/data/arenas.ts */
  arena: string;
}

/** Fussabdruck eines Requisits in Kacheln (Breite, Tiefe) und welche Kachel es setzt */
const PROP_FOOT: Record<string, [number, number, number]> = {
  crate: [1, 1, T_LOW], crate_hz: [1, 1, T_LOW], barrier: [1, 1, T_LOW], pipes: [1, 1, T_LOW], console: [1, 1, T_LOW],
  press: [2, 1, T_WALL], scrapbin: [2, 1, T_WALL], coolant: [1, 1, T_WALL], conveyor: [1, 1, T_WALL], pillar: [1, 1, T_WALL],
};

export function generateLevel(o: GenOpts): Level {
  return genArena(arenaById(o.arena), new Rng(o.seed));
}

/** Freie Requisite auf einer Kachel */
function placeProp(lv: Level, model: string, cx: number, cy: number, rot: number, rng: Rng): boolean {
  const f = PROP_FOOT[model] ?? [1, 1, 0];
  const horiz = Math.abs(Math.cos(rot)) > 0.5;
  const w = horiz ? f[0] : f[1], d = horiz ? f[1] : f[0];
  for (let y = cy; y < cy + d; y++) for (let x = cx; x < cx + w; x++) if (lv.t(x, y) !== T_FREE) return false;
  if (f[2]) lv.fillT(cx, cy, cx + w - 1, cy + d - 1, f[2]);
  lv.props.push({ model, x: (cx + w / 2) * TILE, y: (cy + d / 2) * TILE, rot, solid: !!f[2], v: rng.int(0, 3) });
  if (model === 'console') lv.lights.push({ x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE, r: 26, color: 0xff6a1f, kind: 'console', a: 0, flicker: 0, on: true });
  if (model === 'press') lv.lights.push({ x: (cx + w / 2) * TILE, y: (cy + d / 2) * TILE, r: 44, color: 0xff6a1f, kind: 'furnace', a: 0, flicker: 0.4, on: true });
  return true;
}

/** Geschlossene Halle: Aussenwände, Säulen, verstreute Deckung, Ring aus Spawn-Punkten */
function genArena(a: ArenaDef, rng: Rng): Level {
  const W = a.cols, H = a.rows;
  const lv = new Level(W, H);
  lv.theme = 'factory'; lv.fog = 0.15;
  // Boden: Beton am Rand, Warnband, Stahlplatten innen, Gitterrost in der Mitte
  lv.fillM(0, 0, W - 1, H - 1, M.concrete);
  lv.fillM(3, 3, W - 4, H - 4, M.hazard);
  lv.fillM(4, 4, W - 5, H - 5, M.plate);
  lv.fillM(Math.floor(W / 2) - 4, Math.floor(H / 2) - 3, Math.floor(W / 2) + 3, Math.floor(H / 2) + 2, M.grating);
  lv.fillT(0, 0, W - 1, 1, T_WALL); lv.fillT(0, H - 2, W - 1, H - 1, T_WALL); lv.fillT(0, 0, 1, H - 1, T_WALL); lv.fillT(W - 2, 0, W - 1, H - 1, T_WALL);
  const cx = W / 2, cy = H / 2;
  if (a.pillars) for (let i = 0; i < 4; i++) placeProp(lv, 'pillar', i % 2 ? 6 : W - 7, i < 2 ? 6 : H - 7, 0, rng);
  // Deckung: nicht in der Mitte (Startbereich) und nicht direkt an der Wand
  let placed = 0;
  for (let tries = 0; placed < a.coverCount && tries < a.coverCount * 30; tries++) {
    const x = rng.int(4, W - 6), y = rng.int(4, H - 6);
    if (Math.abs(x - cx) < 5 && Math.abs(y - cy) < 5) continue;
    let crowded = false;
    for (let dy = -2; dy <= 2 && !crowded; dy++) for (let dx = -2; dx <= 2; dx++) if (lv.t(x + dx, y + dy) !== T_FREE) { crowded = true; break; }
    if (crowded) continue;
    if (placeProp(lv, rng.pick(a.cover), x, y, rng.chance(0.5) ? 0 : Math.PI / 2, rng)) placed++;
  }
  wallProps(lv);
  // Hallenlampen im Kreis
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2;
    lv.lights.push({ x: (cx + Math.cos(an) * (W / 2 - 6)) * TILE, y: (cy + Math.sin(an) * (H / 2 - 6)) * TILE, r: 90, color: a.lights[i % a.lights.length], kind: 'lamp', a: 0, flicker: 0, on: true });
  }
  lv.sx = cx * TILE; lv.sy = (cy + 3) * TILE;
  lv.markers.push({ kind: 'center', x: cx * TILE, y: cy * TILE });
  for (let i = 0; i < a.spawns; i++) {
    const an = (i / a.spawns) * Math.PI * 2;
    lv.markers.push({ kind: 'spawn', x: (cx + Math.cos(an) * (W / 2 - 5)) * TILE, y: (cy + Math.sin(an) * (H / 2 - 5)) * TILE });
  }
  return lv;
}

/** Wände als Stack-Kacheln entlang aller Wand-Kacheln, die an Freiflächen grenzen */
export function wallProps(lv: Level): void {
  for (let y = 0; y < lv.rows; y++) for (let x = 0; x < lv.cols; x++) {
    const t = lv.t(x, y);
    if (t !== T_WALL && t !== T_THIN && t !== T_DOOR) continue;
    if (lv.props.some((p) => p.solid && Math.floor(p.x / TILE) === x && Math.floor(p.y / TILE) === y)) continue;
    let open = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = lv.t(x + dx, y + dy); if (n !== T_WALL && n !== T_THIN && n !== T_DOOR) open = true; }
    if (!open && t === T_WALL) continue;
    lv.props.push({ model: t === T_DOOR ? 'door' : t === T_THIN ? 'low' : (x + y) % 7 === 0 ? 'wall_vent' : 'wall', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, rot: 0, solid: true, v: t });
  }
}

export const isSolidProp = (p: Prop): boolean => !!p.solid;
