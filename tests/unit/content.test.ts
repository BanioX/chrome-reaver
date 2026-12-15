import { describe, expect, it } from 'vitest';
import { MELEE } from '../../src/data/melee';
import { ENEMIES, COMBAT_ENEMIES } from '../../src/data/enemies';
import { BOSSES, bossEnemyDef } from '../../src/data/bosses';
import { ARENAS, ARENA_WAVES, TEST_RUN } from '../../src/data/arenas';
import { STACKS } from '../../src/art/models';
import { HUMANOIDS } from '../../src/art/cast/enemies';
import { DRONES } from '../../src/art/cast/drones';
import { BOSS_META } from '../../src/art/cast/boss';
import { generateLevel } from '../../src/core/levelgen';
import { T_WALL, TILE } from '../../src/core/level';

describe('Inhalte', () => {
  it('eine Nahkampfwaffe: Klinge mit Kombo-Kette und schwerem Hieb', () => {
    expect(MELEE.map((m) => m.id)).toEqual(['blade']);
    expect(MELEE[0].chain.length).toBeGreaterThan(0);
    expect(MELEE[0].heavy).toBeTruthy();
  });
  it('höchstens 8 Gegner (plus Übungsziel) und ein Boss (Mahlwerk), alle mit Grafik', () => {
    const real = ENEMIES.filter((e) => e.id !== 'dummy');
    expect(real.length).toBeLessThanOrEqual(8);
    expect(new Set(ENEMIES.map((e) => e.id)).size).toBe(ENEMIES.length);
    expect(BOSSES.length).toBe(1);
    // art = the kind of the cast atlas (src/art/cast); the training dummy keeps an old stack
    for (const e of ENEMIES) expect(e.id === 'dummy' ? !!STACKS[e.art] : e.art === e.id && !!(HUMANOIDS[e.id] || DRONES[e.id]), e.id).toBe(true);
    for (const b of BOSSES) expect(bossEnemyDef(b).art).toBe(BOSS_META.id);
    expect(COMBAT_ENEMIES.some((e) => e.id === 'dummy')).toBe(false);
  });
  it('Wellen und Testlauf verweisen nur auf vorhandene Gegner, Boss und Arena', () => {
    for (const w of ARENA_WAVES) for (const [id] of w.groups) expect(ENEMIES.some((e) => e.id === id), id).toBe(true);
    expect(BOSSES.some((b) => b.id === TEST_RUN.boss)).toBe(true);
    expect(ARENAS.some((a) => a.id === TEST_RUN.arena)).toBe(true);
  });
  it('Arena-Erzeugung ist deterministisch, geschlossen und rechteckig, der Start ist frei', () => {
    const a = generateLevel({ seed: 9, arena: 'test_hall' });
    const b = generateLevel({ seed: 9, arena: 'test_hall' });
    expect(a.tiles).toEqual(b.tiles);
    expect(a.t(Math.floor(a.sx / TILE), Math.floor(a.sy / TILE))).not.toBe(T_WALL);
    for (let x = 0; x < a.cols; x++) { expect(a.t(x, 0)).toBe(T_WALL); expect(a.t(x, a.rows - 1)).toBe(T_WALL); }
    for (let y = 0; y < a.rows; y++) { expect(a.t(0, y)).toBe(T_WALL); expect(a.t(a.cols - 1, y)).toBe(T_WALL); }
    const c = generateLevel({ seed: 10, arena: 'test_hall' });
    expect(c.tiles).not.toEqual(a.tiles);
  });
});
