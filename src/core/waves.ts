/**
 * Wellen-Regie für Kampfräume: schickt Gegner in Wellen aus den Spawn-Punkten, steigert Menge und Arten.
 * Rein (kein Phaser).
 */
import type { World } from './world';
import type { AffixId } from './types';
import { AFFIX_IDS } from '../data/elites';

export interface WaveSpec {
  /** [Gegner-Id, Anzahl, immer Elite] */
  groups: [string, number, boolean?][];
  /** Elite-Wahrscheinlichkeit 0..1 */
  elite?: number;
  /** Pause nach der Welle (s), wenn nicht alle tot sind */
  delay?: number;
}

export class WaveDirector {
  wave = -1;
  /** gestartete Wellen insgesamt (im Endlos-Modus läuft die Liste mehrfach durch) */
  count = 0;
  t = 0;
  done = false;
  /** noch zu spawnen (gestaffelt) */
  private queue: { id: string; elite: boolean }[] = [];
  private spawnT = 0;
  constructor(readonly waves: WaveSpec[], readonly loop = false) {}
  get total(): number { return this.waves.length; }
  update(w: World, dt: number): void {
    if (this.done) return;
    this.t += dt;
    // gestaffelt spawnen
    if (this.queue.length) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 0.12;
        const q = this.queue.shift()!;
        this.spawnOne(w, q.id, q.elite);
      }
      return;
    }
    const alive = w.alive;
    const cur = this.waves[this.wave];
    if (this.wave < 0 || alive === 0 || (cur && this.t > (cur.delay ?? 40))) this.next(w);
  }
  next(w: World): void {
    this.wave++;
    this.t = 0;
    if (this.wave >= this.waves.length) {
      if (!this.loop) { this.done = true; return; }
      this.wave = 0;
    }
    this.count++;
    const spec = this.waves[this.wave];
    const scale = 1 + (this.loop ? Math.floor(w.time / 60) * 0.15 : 0);
    for (const [id, n, el] of spec.groups) for (let i = 0; i < Math.round(n * scale); i++) this.queue.push({ id, elite: !!el || w.rng.chance(spec.elite ?? 0) });
    // mischen, damit Arten gemeinsam auftauchen
    for (let i = this.queue.length - 1; i > 0; i--) { const j = w.rng.int(0, i); [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]]; }
    w.fx.emit('text', w.player.x, w.player.y, 0, this.count, 'wave');
  }
  private spawnOne(w: World, id: string, elite: boolean): void {
    const pts = w.level.markersOf('spawn');
    if (!pts.length) return;
    // Spawn-Punkt ausserhalb der Sicht bevorzugen, aber nicht zu weit
    const p = w.player;
    let best = pts[0], bs = -1e9;
    for (let k = 0; k < 6; k++) {
      const c = pts[w.rng.int(0, pts.length - 1)];
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      const s = (d > 140 ? 100 : d) - Math.abs(d - 220) * 0.3 + w.rng.range(0, 40);
      if (s > bs) { bs = s; best = c; }
    }
    const out = [0, 0];
    if (!w.level.freeNear(best.x, best.y, 40, out, () => w.rng.next())) return;
    const affixes: AffixId[] = elite ? [AFFIX_IDS[w.rng.int(0, AFFIX_IDS.length - 1)]] : [];
    w.spawnEnemy(id, out[0], out[1], { affixes, spawnT: 0.5 });
  }
}
