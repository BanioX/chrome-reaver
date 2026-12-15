/**
 * The floor of a room as one canvas (1 px = 1 world px), painted from the cast floor tiles of the zone look
 * (design 3.9, scrap yard): steel plates in the middle, a hazard band, concrete with sand drifts at the edge,
 * gratings under belts and gates, slag under presses. Walls are near black, contact shadows run along them.
 * A cast tile (32 px) covers 2 x 2 world tiles; each world tile takes its quarter, so the pattern stays whole.
 */
import type Phaser from 'phaser';
import { Level, TILE, M, T_WALL, T_LOW, T_DOOR, T_THIN } from '../core/level';
import { hash3 } from '../art/voxel';
import { CAST } from './cast';

const FLOOR: Record<number, string> = { [M.plate]: 'plate', [M.grating]: 'grate', [M.concrete]: 'concrete', [M.hazard]: 'hazard', [M.slag]: 'slag' };
/** floor brightness before the light map multiplies it (dark ground, bright figures) */
const LIFT = 'brightness(1.05) saturate(0.8)';

export function paintGround(sc: Phaser.Scene, lv: Level): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = lv.w; cv.height = lv.h;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#07080c'; ctx.fillRect(0, 0, cv.width, cv.height);
  const wallish = (t: number): boolean => t === T_WALL || t === T_THIN;
  ctx.filter = LIFT;
  for (let cy = 0; cy < lv.rows; cy++) for (let cx = 0; cx < lv.cols; cx++) {
    const t = lv.t(cx, cy);
    if (wallish(t)) continue;
    let mat = FLOOR[lv.mat[cy * lv.cols + cx]] ?? 'plate';
    // scrap yard: sand drifts over the concrete edge
    if (mat === 'concrete' && hash3(cx >> 1, cy >> 1, 31) < 0.45) mat = 'sand';
    if (t === T_DOOR) mat = 'grate';
    const v = hash3(cx >> 1, cy >> 1, 17) < 0.5 ? 0 : 1;
    const f = sc.textures.getFrame(CAST, `p/floor/${mat}/${v}`);
    if (!f) continue;
    const qx = (cx & 1) * TILE, qy = (cy & 1) * TILE;
    ctx.drawImage(f.source.image as CanvasImageSource, f.cutX + qx, f.cutY + qy, TILE, TILE, cx * TILE, cy * TILE, TILE, TILE);
  }
  ctx.filter = 'none';
  // contact shadows along walls and under low cover
  for (let cy = 0; cy < lv.rows; cy++) for (let cx = 0; cx < lv.cols; cx++) {
    const t = lv.t(cx, cy);
    if (wallish(t)) continue;
    const x = cx * TILE, y = cy * TILE;
    if (t === T_LOW) { ctx.fillStyle = 'rgba(4,5,8,0.35)'; ctx.fillRect(x, y, TILE, TILE); }
    const shade = (x0: number, y0: number, x1: number, y1: number, w: number, h: number): void => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(4,5,8,0.7)'); g.addColorStop(1, 'rgba(4,5,8,0)');
      ctx.fillStyle = g; ctx.fillRect(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, w, h);
    };
    if (wallish(lv.t(cx, cy - 1))) shade(x, y, x, y + 12, TILE, 12);
    if (wallish(lv.t(cx - 1, cy))) shade(x, y, x + 8, y, 8, TILE);
    if (wallish(lv.t(cx + 1, cy))) shade(x + TILE, y, x + TILE - 8, y, 8, TILE);
  }
  return cv;
}
