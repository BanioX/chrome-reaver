/**
 * Wegsuche über ein BFS-Flow-Field (Teil 2.4, aus dem Bot herausgelöst): Abstand in Kacheln von einem oder mehreren
 * Zielen über freie Kacheln (4 Nachbarn), dazu der Schritt zur besten Nachbarkachel (8 Nachbarn, keine Ecke durch eine
 * Wand). Nutzen: der Bot (Ziel: ein Punkt), der blaue Wegweiser (Ziele: die offenen Ausgangstüren), später 3b.4.
 * Kennt weder Phaser noch DOM.
 */
import { TILE, T_FREE, type Level } from './level';
import type { RoomLayout } from './roomgen';
import { DOOR_W } from '../data/balance';

/** "nicht erreichbar" */
export const FAR = 32767;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

export class FlowField {
  /** Abstand je Kachel (FAR = nicht erreichbar) */
  field: Int16Array = new Int16Array(0);
  private queue: Int32Array = new Int32Array(0);
  private cols = 0; private rows = 0;

  /** Feld neu rechnen: Abstand 0 auf jeder Zielkachel (Index), dann Breitensuche über freie Kacheln */
  build(L: Level, goals: readonly number[]): void {
    const n = L.tiles.length;
    if (this.field.length !== n) { this.field = new Int16Array(n); this.queue = new Int32Array(n); }
    this.cols = L.cols; this.rows = L.rows;
    const f = this.field, q = this.queue;
    f.fill(FAR);
    let h = 0, t = 0;
    for (const g of goals) if (g >= 0 && g < n && f[g] !== 0) { f[g] = 0; q[t++] = g; }
    while (h < t) {
      const c = q[h++], cx = c % L.cols, cy = (c / L.cols) | 0, nd = f[c] + 1;
      for (let k = 0; k < 4; k++) {
        const nx = cx + DX[k], ny = cy + DY[k];
        if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
        const m = ny * L.cols + nx;
        if (L.tiles[m] !== T_FREE || f[m] <= nd) continue;
        f[m] = nd; q[t++] = m;
      }
    }
  }

  /** Abstand der Kachel unter (x, y) in Kacheln (FAR = nicht erreichbar) */
  dist(x: number, y: number): number {
    const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return FAR;
    return this.field[cy * this.cols + cx];
  }

  /**
   * Richtung (Einheitsvektor in out) von (x, y) zur Mitte der besten Nachbarkachel; false, wenn es keinen Schritt
   * gibt (am Ziel, Abstand höchstens `stop`, oder nicht erreichbar). out bleibt dann unverändert.
   */
  step(L: Level, x: number, y: number, out: number[], stop = 0): boolean {
    const f = this.field, cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return false;
    let best = f[cy * this.cols + cx], bx = 0, by = 0;
    if (best <= stop) return false;
    for (let k = 0; k < 8; k++) {
      const nx = cx + DX[k], ny = cy + DY[k];
      if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
      if (k >= 4 && (L.tiles[cy * this.cols + nx] !== 0 || L.tiles[ny * this.cols + cx] !== 0)) continue;
      const v = f[ny * this.cols + nx];
      if (v < best) { best = v; bx = DX[k]; by = DY[k]; }
    }
    if (!bx && !by) return false;
    const x2 = (cx + bx + 0.5) * TILE, y2 = (cy + by + 0.5) * TILE, d2 = Math.hypot(x2 - x, y2 - y) || 1;
    out[0] = (x2 - x) / d2; out[1] = (y2 - y) / d2;
    return true;
  }

  /** Weg als Kachelfolge von (x, y) bis zum Ziel (Tests, Wegweiser-Spur), höchstens `max` Schritte */
  path(L: Level, x: number, y: number, max = 256): number[] {
    const out: number[] = [], f = this.field;
    let cx = Math.floor(x / TILE), cy = Math.floor(y / TILE);
    for (let s = 0; s < max; s++) {
      const c = cy * this.cols + cx;
      out.push(c);
      let best = f[c], bx = 0, by = 0;
      if (best === 0 || best === FAR) break;
      for (let k = 0; k < 8; k++) {
        const nx = cx + DX[k], ny = cy + DY[k];
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
        if (k >= 4 && (L.tiles[cy * this.cols + nx] !== 0 || L.tiles[ny * this.cols + cx] !== 0)) continue;
        const v = f[ny * this.cols + nx];
        if (v < best) { best = v; bx = DX[k]; by = DY[k]; }
      }
      if (!bx && !by) break;
      cx += bx; cy += by;
    }
    return out;
  }
}

/** Zielkacheln aller offenen Ausgangstüren eines Raums (Wegweiser), in out */
export function exitGoals(room: RoomLayout, out: number[]): number[] {
  out.length = 0;
  const L = room.level;
  for (const d of room.doors) {
    if (d.side !== 'exit' || !d.open) continue;
    for (let k = 0; k < DOOR_W; k++) out.push(d.cy * L.cols + d.cx + k);
  }
  return out;
}
