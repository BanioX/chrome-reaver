import { describe, expect, it } from 'vitest';
import { buildMission, firstMissionGraph, isFirstMission, missionSpecFor, nodeOf } from '../../src/core/mission';
import { fresh } from '../../src/core/save';
import { FIRST_MISSION_SEED } from '../../src/data/missions';
import type { MissionGraph, MissionSpec } from '../../src/core/types';

const spec = (seed: number): MissionSpec => ({ zone: 'scrapyard', mode: 'campaign', threat: 1, orders: [], seed });
const layers = (g: MissionGraph): number[][] => {
  const out: number[][] = [];
  for (const n of g.nodes) (out[n.layer] ??= []).push(n.id);
  return out;
};

describe('mission graph (design 4.1)', () => {
  it('first mission of a new save is fixed', () => {
    const s = fresh(1, 'normal');
    expect(isFirstMission(s)).toBe(true);
    const sp = missionSpecFor(s, 123);
    expect(sp.seed).toBe(FIRST_MISSION_SEED);
    const g = firstMissionGraph(sp);
    expect(g).toEqual(firstMissionGraph(missionSpecFor(s, 999)));
    const kinds = layers(g).map((l) => l.map((id) => nodeOf(g, id).kind));
    expect(kinds).toEqual([['fight'], ['elite'], ['fight', 'fight'], ['cache'], ['fight', 'elite'], ['boss']]);
    expect(nodeOf(g, 0).next).toEqual([1]);
    expect(nodeOf(g, 1).script).toBe('first_elite');
    expect(nodeOf(g, 1).next).toHaveLength(2);
    expect(nodeOf(g, 2).reward).not.toEqual(nodeOf(g, 3).reward);
    expect(nodeOf(g, 4).script).toBe('first_cache');
    expect(nodeOf(g, 4).reward.kind).toBe('items'); // Teil 3.1a: no legendaries any more, the cache door shows items
  });

  it('later missions are seeded, reproducible and layered', () => {
    const s = { ...fresh(1, 'normal'), flags: { firstMission: 1, firstLegend: 1 } };
    expect(isFirstMission(s)).toBe(false);
    const a = buildMission(spec(77)), b = buildMission(spec(77));
    expect(a).toEqual(b);
    let differs = false;
    for (let sd = 1; sd < 30; sd++) {
      const g = buildMission(spec(sd));
      const ls = layers(g);
      expect(ls).toHaveLength(6);
      expect(ls[0]).toHaveLength(1);
      expect(nodeOf(g, ls[5][0]).kind).toBe('boss');
      for (let l = 1; l < 5; l++) {
        expect(ls[l].length).toBeGreaterThanOrEqual(2);
        expect(ls[l].length).toBeLessThanOrEqual(3);
      }
      for (const n of g.nodes) {
        if (n.layer < 5) expect(n.next.length).toBeGreaterThan(0);
        for (const nx of n.next) expect(nodeOf(g, nx).layer).toBe(n.layer + 1);
        expect(['fight', 'elite', 'cache', 'boss']).toContain(n.kind);
      }
      expect(g.nodes.filter((n) => n.kind === 'cache').length).toBeLessThanOrEqual(1);
      if (JSON.stringify(g) !== JSON.stringify(a)) differs = true;
    }
    expect(differs).toBe(true);
  });

  it('long missions get a guardian in the middle', () => {
    const g = buildMission(spec(5), 11);
    const ls = layers(g);
    expect(ls).toHaveLength(11);
    expect(nodeOf(g, ls[5][0]).kind).toBe('guardian');
    expect(ls[5]).toHaveLength(1);
  });
});
