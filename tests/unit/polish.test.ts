/**
 * Rules of the stage POLISH (playtest findings 3, 6, 7 and lead note H5): perfect dodge once per dash and a tighter
 * window, the lighter room 3 and the faster breaking elite of the first mission.
 */
import { describe, expect, it } from 'vitest';
import { mkWorld, run } from './helpers';
import { perfectDodge } from '../../src/core/combat/dodge';
import { RoomRun, tuneFirstElite } from '../../src/core/room';
import { Session } from '../../src/core/session';
import { fresh } from '../../src/core/save';
import { ACTOR_NONE } from '../../src/core/types';
import { FIRST_ELITE_TUNE, PERFECT_WARN, POSTURE_DMG, ROOM_BUDGET } from '../../src/data/balance';
import { FIRST_ELITE, FIRST_MISSION } from '../../src/data/missions';

/** slasher at 20 px; dash `lead` s before its windup ends; perfect dodges afterwards */
function dashAt(lead: number): number {
  const w = mkWorld(), p = w.player;
  const e = w.spawnEnemy('slasher', p.x + 20, p.y, { spawnT: 0 })!;
  let dashed = false;
  for (let t = 0; t < 60 * 8 && !dashed; t++) {
    if (e.state === 'windup' && e.wind - e.st <= lead) { run(w, 1, { dash: true, my: 1 }); dashed = true; } else run(w, 1);
  }
  expect(dashed).toBe(true);
  run(w, 40);
  return p.perfects;
}

describe('perfect dodge (H5)', () => {
  it('counts at most once per dash', () => {
    const w = mkWorld(), p = w.player;
    p.dashes = 1;
    perfectDodge(w, ACTOR_NONE);
    p.perfectLock = 0;
    perfectDodge(w, ACTOR_NONE);
    expect(p.perfects).toBe(1);
    p.dashes = 2; p.perfectLock = 0;
    perfectDodge(w, ACTOR_NONE);
    expect(p.perfects).toBe(2);
  });
  it('a dash well inside the window is perfect, a dash too early is not', () => {
    expect(dashAt(0.08)).toBe(1);
    expect(dashAt(PERFECT_WARN.before + 0.15)).toBe(0);
  });
});

describe('first mission curve (D4)', () => {
  it('room 3 (both doors) is light: two waves', () => {
    const light = FIRST_MISSION.filter((r) => r.layer === 2);
    expect(light.length).toBe(2);
    expect(light.every((r) => r.script === 'first_light')).toBe(true);
    expect(ROOM_BUDGET.light.waves).toBe(2);
    const s = Session.start(fresh(1, 'normal'), { seed: 1 });
    const node = s.graph.nodes.find((n) => n.layer === 2)!;
    const r = new RoomRun(s.world, s.layout, node);
    expect(r.view().total).toBe(2);
  });
  it('the scripted elite attacks more often and a blade chain plus one heavy hit breaks its posture', () => {
    const w = mkWorld(), p = w.player;
    const e = w.spawnEnemy(FIRST_ELITE.kind, p.x + 30, p.y, { spawnT: 0, elite: true, affixes: [FIRST_ELITE.affix], variant: FIRST_ELITE.variant })!;
    const full = e.postureMax;
    tuneFirstElite(e);
    expect(e.cdMul).toBeCloseTo(FIRST_ELITE_TUNE.cd);
    expect(e.postureMax).toBeCloseTo(full * FIRST_ELITE_TUNE.posture);
    // five chain hits and one heavy hit (data numbers) reach the meter
    expect(5 * POSTURE_DMG.chain + POSTURE_DMG.heavy).toBeGreaterThanOrEqual(e.postureMax);
    expect(5 * POSTURE_DMG.chain + POSTURE_DMG.heavy).toBeLessThan(full);
  });
});
