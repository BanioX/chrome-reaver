import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { PICKUP_MAGNET, PICKUP_LIFE } from '../../src/core/world';
import { applyRun, type ArenaResult } from '../../src/core/arena';
import { fresh } from '../../src/core/save';
import { POOL, STASH_CAP } from '../../src/data/balance';
import { unequippedCount } from '../../src/core/meta';

const res = (o: Partial<ArenaResult> = {}): ArenaResult => ({ win: true, time: 100, kills: 40, maxCombo: 0, style: 0, perfects: 0, finishers: 0, counters: 0, dmgTaken: 0, dashes: 0, launches: 0, airHits: 0, boss: false, rank: 'B', score: 50, wave: 4, loot: { credits: 0, scrap: 0 }, ...o });

describe('Beute einsammeln', () => {
  it('Magnet holt Beute ein, auch wenn die Spielerfigur davonläuft', () => {
    const w = mkWorld();
    const p = w.player;
    w.drop('credits', p.x + PICKUP_MAGNET / 2, p.y, 5);
    run(w, 30); // Sperrzeit abwarten, Magnet greift
    // Spielerfigur läuft volle Pulle weg: die Münze muss trotzdem ankommen
    for (let i = 0; i < 240 && w.creditsGot === 0; i++) run(w, 1, { mx: -1 });
    expect(w.creditsGot).toBeGreaterThanOrEqual(5);
    expect(w.pickups.some((q) => q.alive)).toBe(false);
  });
  it('Schrott und Heilung werden gutgeschrieben', () => {
    const w = mkWorld();
    const p = w.player;
    p.structure = p.structureMax - 20;
    p.stats.repair = 0;
    w.drop('scrap', p.x + 20, p.y, 2);
    w.drop('hp', p.x - 20, p.y, 14);
    run(w, 90);
    expect(w.scrapGot).toBe(2);
    expect(p.hp).toBe(p.maxHp - 6);
  });
  it('Liegengelassene Beute verfällt, bei Sieg zählt sie trotzdem', () => {
    const w = mkWorld();
    const p = w.player;
    w.drop('credits', p.x + 600, p.y + 600, 7);
    expect(w.loot(false).credits).toBe(0);
    expect(w.loot(true).credits).toBe(Math.round(7 * p.stats.creditFind));
    run(w, Math.ceil((PICKUP_LIFE + 1) * 60));
    expect(w.pickups.some((q) => q.alive)).toBe(false);
    expect(w.loot(true).credits).toBe(0);
  });
  it('Spielstand verbucht die Beute bei Sieg und Niederlage', () => {
    const a = applyRun(fresh(), res({ loot: { credits: 0, scrap: 0 } }), 60);
    const b = applyRun(fresh(), res({ loot: { credits: 80, scrap: 3 } }), 60);
    expect(b.credits - a.credits).toBe(80);
    expect(b.scrap - a.scrap).toBe(3);
    const lost = applyRun(fresh(), res({ win: false, rank: 'D', loot: { credits: 33, scrap: 1 } }), 30);
    expect(lost.credits).toBe(33);
    expect(lost.scrap).toBe(1);
    expect(lost.stats.runs).toBe(1);
    expect(lost.stats.deaths).toBe(1);
    expect(lost.last?.win).toBe(false);
  });
  it('applyRun keeps the stash cap (auto-salvage of the overflow)', () => {
    const seed = { base: 'blade', slot: 'melee' as const, maker: 'ferrox', rarity: 'normal' as const, gs: 1, quality: 50, props: [] };
    const items = Array.from({ length: STASH_CAP + 10 }, () => ({ ...seed }));
    const out = applyRun(fresh(), res({ loot: { credits: 0, scrap: 0 }, items }), 5);
    expect(unequippedCount(out)).toBeLessThanOrEqual(STASH_CAP);
    expect(out.scrap).toBeGreaterThan(0);
  });
  it('applyRun is pure: the input save stays unchanged', () => {
    const s = fresh();
    const before = JSON.stringify(s);
    const out = applyRun(s, res({ loot: { credits: 50, scrap: 2 } }), 5);
    expect(JSON.stringify(s)).toBe(before);
    expect(out).not.toBe(s);
    expect(out.credits).toBe(50);
  });
});

describe('full field item pool', () => {
  it('a drop into a full pool goes straight to the bag, never lost', () => {
    const w = mkWorld();
    const p = w.player;
    const seed = { base: 'blade', slot: 'melee' as const, maker: 'ferrox', rarity: 'normal' as const, gs: 1, quality: 50, props: [] };
    const n = POOL.items + 12;
    for (let i = 0; i < n; i++) w.dropItem({ ...seed, gs: i + 1 }, p.x + 300, p.y + 300);
    const lying = w.fieldItems.filter((q) => q.alive).length;
    expect(lying + w.found.length).toBe(n);
  });
});
