/**
 * Kampf-Bot: spielt die Spielerfigur für Simulation, Balance-Tests, Trailer und Vorführung.
 * Geht auf den nächsten Gegner zu, schlägt Ketten, weicht Ausholbewegungen per Dash aus (Perfekt-Ausweichen),
 * nutzt Aufwärts- und Abwärtshieb und setzt Finisher.
 * skill 0..1: wie gut der Bot reagiert (Reaktionszeit, Fehler).
 */
import { abilityCost } from './abilities';
import type { World } from './world';
import type { Intent } from './intent';
import { emptyIntent } from './intent';
import type { Enemy } from './entities';
import { TILE, T_FREE } from './level';
import { atkOf } from './ai';
import { finishable } from './combat/posture';

export class Bot {
  private i: Intent = emptyIntent();
  private holdT = 0;
  private dodgeCd = 0;
  private wander = 0;
  private hitCount = 0;
  /** Flussfeld vom Ziel aus (Wegsuche um Wände) */
  private field: Int16Array | null = null;
  private fieldTile = -1;
  private fieldT = -9;
  private dir = [0, 0];
  private queue: Int32Array | null = null;
  constructor(public skill = 0.8, private seed = 1) {}
  private rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** Richtung zu (tx, ty) um Wände herum; nah und frei: direkt */
  private steer(w: World, tx: number, ty: number): number[] {
    const p = w.player, L = w.level, out = this.dir;
    const d = Math.hypot(tx - p.x, ty - p.y) || 1;
    out[0] = (tx - p.x) / d; out[1] = (ty - p.y) / d;
    if (d < 40) return out;
    const goal = Math.floor(ty / TILE) * L.cols + Math.floor(tx / TILE);
    if (goal < 0 || goal >= L.tiles.length) return out;
    if (!this.field || this.field.length !== L.tiles.length) this.field = new Int16Array(L.tiles.length);
    if (goal !== this.fieldTile || w.time - this.fieldT > 1.5) {
      this.fieldTile = goal; this.fieldT = w.time;
      const f = this.field; f.fill(32767);
      const q = this.queue && this.queue.length === L.tiles.length ? this.queue : (this.queue = new Int32Array(L.tiles.length));
      let h = 0, t = 0;
      f[goal] = 0; q[t++] = goal;
      while (h < t) {
        const c = q[h++], cx = c % L.cols, cy = (c / L.cols) | 0, nd = f[c] + 1;
        for (let k = 0; k < 4; k++) {
          const nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
          const n = ny * L.cols + nx;
          if (L.tiles[n] !== T_FREE || f[n] <= nd) continue;
          f[n] = nd; q[t++] = n;
        }
      }
    }
    const f = this.field, cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE);
    let best = f[cy * L.cols + cx] ?? 32767, bx = 0, by = 0;
    if (best <= 1) return out;
    for (let k = 0; k < 8; k++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
      if (k >= 4 && (L.tiles[cy * L.cols + nx] !== 0 || L.tiles[ny * L.cols + cx] !== 0)) continue;
      const v = f[ny * L.cols + nx];
      if (v < best) { best = v; bx = dx; by = dy; }
    }
    if (bx || by) {
      const x2 = (cx + bx + 0.5) * TILE, y2 = (cy + by + 0.5) * TILE, d2 = Math.hypot(x2 - p.x, y2 - p.y) || 1;
      out[0] = (x2 - p.x) / d2; out[1] = (y2 - p.y) / d2;
    }
    return out;
  }

  /** Minimal ability use (the real bot comes later): one button per tick, cooldown and charge respected */
  private abilities(w: World, i: Intent, d: number, threats: number): void {
    const p = w.player, ab = p.kit.abilities;
    for (let k = 0; k < 4; k++) {
      const a = ab[k];
      if (!a || p.abCd[k] > 0) continue;
      const ranged = a.src === 1;
      const want = ranged ? d > 50 && d < Math.max(140, a.range + 60) && (p.charge >= abilityCost(w, a) || p.freeRanged) && this.rnd() < 0.06
        : d < 60 && (threats > 0 || this.rnd() < 0.03);
      if (!want) continue;
      if (k === 0) i.ab1 = true; else if (k === 1) i.ab2 = true; else if (k === 2) i.ab3 = true; else i.ab4 = true;
      return;
    }
  }

  think(w: World, dt: number): Intent {
    const i = this.i, p = w.player;
    i.attackP = i.attackR = i.launcher = i.slam = i.dash = i.interact = i.fireP = false;
    i.fire = false;
    i.ab1 = i.ab2 = i.ab3 = i.ab4 = false; i.abHeld = 0;
    i.point = false; i.ax = i.ay = 0;
    this.dodgeCd -= dt;
    // Ziel: nächster bedrohlicher Gegner
    let best: Enemy | null = null, bd = 1e9, threats = 0;
    for (const e of w.enemies) {
      if (!e.alive || e.def.role === 'special' || e.spawnT > 0) continue;
      let d = Math.hypot(e.x - p.x, e.y - p.y);
      // hinter einer Wand: zählt als weit weg (sonst läuft der Bot gegen die Wand statt zum Ziel)
      if (d < 320 && !w.level.los(p.x, p.y, e.x, e.y)) d += 160;
      if ((e.state === 'windup' || e.state === 'active') && d < 70 + (atkOf(e)?.range ?? 20)) threats++;
      const score = d - (e.def.priority ? 60 : 0) - (e.staggerT > 0 ? 40 : 0);
      if (score < bd) { bd = score; best = e; }
    }
    // Projektile in der Nähe
    for (const q of w.projs) if (q.alive && q.team === 0 && Math.hypot(q.x - p.x, q.y - p.y) < 28) threats++;
    if (!best) { i.mx = Math.cos(this.wander += dt * 0.5) * 0.3; i.my = Math.sin(this.wander) * 0.3; i.attack = false; return i; }
    const dx = best.x - p.x, dy = best.y - p.y, d = Math.hypot(dx, dy) || 1;
    i.ax = dx / d; i.ay = dy / d;
    // Ausweichen: kurz bevor ein Treffer kommt (Perfekt-Fenster)
    if (threats > 0 && this.dodgeCd <= 0 && p.dashCharges > 0 && this.rnd() < this.skill * 0.35) {
      i.dash = true; this.dodgeCd = 0.5;
      // seitlich am Gegner vorbei
      const side = this.rnd() < 0.5 ? 1 : -1;
      i.mx = -dy / d * side; i.my = dx / d * side;
      return i;
    }
    const reach = 26;
    if (d > reach) {
      if (d > 60) { const st = this.steer(w, best.x, best.y); i.mx = st[0]; i.my = st[1]; } else { i.mx = dx / d; i.my = dy / d; }
      i.attack = false;
      if (d > 110 && p.dashCharges > 1 && this.rnd() < 0.02) i.dash = true;
      // spend the charge melee built (charged shots) while closing in or backing off
      const g = p.kit.gun;
      if (g && d < 220 && w.level.los(p.x, p.y, best.x, best.y) && (p.charge >= g.def.chargeCost || d > 90)) i.fire = true;
    } else {
      // im Kampf: leicht seitlich bewegen
      i.mx = (dx / d) * 0.15; i.my = (dy / d) * 0.15;
      i.attackP = true;
      this.hitCount++;
      // schwerer Hieb ab und zu (halten)
      this.holdT = this.hitCount % 11 === 0 ? 0.5 : Math.max(0, this.holdT - dt);
      i.attack = this.holdT > 0;
      if (this.hitCount % 17 === 0) i.launcher = true;
      if (p.state === 'air' && this.hitCount % 5 === 0) i.slam = true;
    }
    // abilities: melee ones in the crowd, ranged ones spend the charge from mid range
    if (p.state === 'move' || p.state === 'attack') this.abilities(w, i, d, threats);
    // Finisher, wenn möglich
    if (finishable(best) && d < 40 + best.r) { i.attackP = true; i.attack = false; i.launcher = i.slam = false; i.ab1 = i.ab2 = i.ab3 = i.ab4 = false; }
    return i;
  }
}
