import { describe, expect, it } from 'vitest';
import { Session } from '../../src/core/session';
import { fresh } from '../../src/core/save';
import { emptyIntent } from '../../src/core/intent';
import { rollItem, lootCtx } from '../../src/core/loot';
import { Rng } from '../../src/core/rng';

describe('mission result (result screen data)', () => {
  it('lists the finds of the mission, the rooms and the earnings; the finds stay in the stash', () => {
    const sv = fresh(1, 'normal'); sv.flags.firstMission = 1; sv.flags.firstLegend = 1;
    const s = Session.start(sv, { seed: 3 });
    const ctx = lootCtx('scrapyard', 1, 1), w = s.world, p = w.player;
    w.dropItem(rollItem({ base: 'hammer', maker: 'ferrox', rarity: 'rare' }, ctx, new Rng(5)), p.x + 200, p.y);
    w.dropItem(rollItem({ base: 'pulse', maker: 'nivex', rarity: 'normal' }, ctx, new Rng(6)), p.x - 200, p.y);
    w.creditsGot = 25;
    expect(s.result).toBeNull();
    p.shield = 0; p.armor = 0; p.structure = 1;
    w.hitPlayer(9999, p.x + 1, p.y, { kind: 0, idx: -1, gen: 0 } as never, 'melee', 0, 2);
    for (let i = 0; i < 400 && s.state === 'room'; i++) s.step(1 / 60, emptyIntent());
    const r = s.result!;
    expect(s.state).toBe('dead');
    expect(r.win).toBe(false);
    expect(r.rooms).toBe(1);
    expect(r.total).toBeGreaterThan(1);
    expect(r.credits).toBe(25);
    expect(r.finds.map((f) => f.unit).sort()).toEqual(['press_bolt', 'spark_pulse']);
    for (const f of r.finds) expect(s.save.stash.some((i) => i.uid === f.uid)).toBe(true);
  });
});
