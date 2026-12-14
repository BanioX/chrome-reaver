/**
 * Ablauf eines Arena-Raums: Wellen über den WaveDirector, danach optional ein Boss. Sieg, wenn alles besiegt ist,
 * Niederlage, wenn die Spielerfigur fällt. Dazu Wertung und Ergebnis. Rein (kein Phaser, kein DOM).
 */
import type { World } from './world';
import { WaveDirector, type WaveSpec } from './waves';
import { spawnBoss } from './boss';
import type { SaveData } from './save';
import type { ItemSeed } from './types';
import type { FieldLoot } from './fieldloot';
import { autoSalvageOverflow, pickup } from './meta';

export interface ArenaSpec {
  waves: WaveSpec[];
  /** Boss nach der letzten Welle (Id aus src/data/bosses.ts) */
  boss?: string;
  /** Richtzeit in Sekunden für die Wertung */
  par: number;
  /** Endlos: Wellen laufen immer wieder durch (Stresstest, Vorführung) */
  loop?: boolean;
}

export interface ArenaResult {
  win: boolean; time: number; kills: number; maxCombo: number; style: number; perfects: number; finishers: number; counters: number;
  dmgTaken: number; dashes: number; launches: number; airHits: number; boss: boolean;
  rank: string; score: number; wave: number;
  /** eingesammelte Beute; bei Sieg samt allem, was noch lag */
  loot: { credits: number; scrap: number };
  /** aufgehobene Gegenstände (bei Sieg samt allem, was noch lag), Legenden-Splitter und Pity der Beute-Schicht */
  items?: ItemSeed[];
  shards?: number;
  pity?: Record<string, number>;
}

export class ArenaRun {
  readonly director: WaveDirector;
  timer = 0;
  win = false;
  lose = false;
  bossSpawned = false;
  bossDown = false;
  /** Beute-Schicht: würfelt die Beute-Wünsche der Welt und legt Gegenstände ins Feld (null = keine Gegenstände) */
  constructor(readonly w: World, readonly spec: ArenaSpec, readonly loot: FieldLoot | null = null) {
    this.director = new WaveDirector(spec.waves, !!spec.loop);
  }
  update(dt: number): void {
    const w = this.w;
    this.loot?.pump(w);
    if (this.win || this.lose) return;
    this.timer += dt;
    if (w.player.state === 'dead') { this.lose = true; return; }
    this.director.update(w, dt);
    if (!this.director.done) return;
    if (this.spec.boss && !this.bossSpawned) {
      if (w.alive > 0) return;
      const c = w.level.markersOf('center')[0] ?? { x: w.level.w / 2, y: w.level.h / 2 };
      this.bossSpawned = !!spawnBoss(w, this.spec.boss, c.x, c.y);
      if (!this.bossSpawned) this.bossDown = true;
      return;
    }
    if (this.bossSpawned && !this.bossDown) { if (w.enemies.some((e) => e.alive && e.boss)) return; this.bossDown = true; }
    if (w.alive === 0) this.win = true;
  }
  /** Anzeige: aktuelle Welle und Gesamtzahl, Boss läuft */
  view(): { wave: number; total: number; boss: boolean } {
    return { wave: Math.max(1, this.director.count), total: this.director.total, boss: this.bossSpawned && !this.bossDown };
  }
  /** Ende erreicht? Verloren zählt erst, wenn die Spielerfigur am Boden liegt (kurze Sterbe-Animation). */
  ended(): 'win' | 'lose' | null {
    const p = this.w.player;
    if (this.win) return 'win';
    if (this.lose && (p.state !== 'dead' || p.st > 1.6)) return 'lose';
    return null;
  }
  result(win: boolean): ArenaResult {
    const w = this.w, p = w.player;
    this.loot?.pump(w);
    if (win) w.sweepItems();
    const rate = rateArena({ time: this.timer, par: this.spec.par, dmgTaken: p.dmgTaken, maxHp: p.maxHp, style: p.styleTotal, maxCombo: p.maxCombo });
    return {
      win, time: this.timer, kills: w.kills, maxCombo: p.maxCombo, style: p.styleTotal, perfects: p.perfects, finishers: p.finishers, counters: p.counters,
      dmgTaken: p.dmgTaken, dashes: p.dashes, launches: p.launches, airHits: p.airHitsTotal, boss: this.bossDown && this.bossSpawned,
      rank: win ? rate.rank : 'D', score: win ? rate.score : 0, wave: this.director.count, loot: w.loot(win),
      items: w.takeFound(), shards: this.loot?.shards ?? 0, pity: this.loot ? { ...this.loot.pity } : undefined,
    };
  }
}

export interface RateInput { time: number; par: number; dmgTaken: number; maxHp: number; style: number; maxCombo: number; }
/** Wertung 0..100 und Rang D..S aus Zeit, erlittenem Schaden, Stil und längster Combo */
export function rateArena(r: RateInput): { score: number; rank: string } {
  let score = 0;
  score += Math.max(0, Math.min(1.2, r.par / Math.max(1, r.time))) * 30;
  score += Math.max(0, 25 - (r.dmgTaken / Math.max(1, r.maxHp)) * 25);
  score += Math.min(30, r.style / 400);
  score += Math.min(15, r.maxCombo / 4);
  const s = Math.round(score);
  return { score: s, rank: s >= 88 ? 'S' : s >= 72 ? 'A' : s >= 55 ? 'B' : s >= 38 ? 'C' : 'D' };
}

/** Ergebnis eines Kampfs in den Spielstand buchen: Lebenszahlen, Beute (auch bei Niederlage) und letzte Zeile für den Hangar. */
export function applyRun(save: SaveData, r: ArenaResult, realSeconds: number): SaveData {
  const s = structuredClone(save); // pure: (save, input) -> new save (design 1.8)
  const st = s.stats;
  st.runs++; if (r.win) st.wins++; else st.deaths++;
  if (r.boss) st.bosses++;
  st.kills += r.kills; st.finishers += r.finishers; st.perfects += r.perfects; st.counters += r.counters; st.dashes += r.dashes;
  st.launches += r.launches; st.airHits += r.airHits; st.maxCombo = Math.max(st.maxCombo, r.maxCombo); st.playTime += realSeconds;
  s.credits += r.loot.credits; s.scrap += r.loot.scrap;
  s.last = { win: r.win, time: r.time, kills: r.kills, rank: r.rank, credits: r.loot.credits, scrap: r.loot.scrap };
  // finds stay, win or lose (A section 7): items into the stash, shards and pity of the loot layer
  s.shards += r.shards ?? 0;
  if (r.pity) s.pity = { ...r.pity };
  let out = s;
  for (const it of r.items ?? []) out = pickup(out, it);
  // stash cap (design 4.5): the overflow beyond STASH_CAP is salvaged automatically
  return autoSalvageOverflow(out);
}
