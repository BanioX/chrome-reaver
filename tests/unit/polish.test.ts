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
import { FINISHER_SHORT, FIRST_ELITE_TUNE, PERFECT_WARN, ROOM_BUDGET, SWITCH, TEAR_LAND } from '../../src/data/balance';
import { fullTear, startFinisher } from '../../src/core/combat/finisher';
import { StagingQueue } from '../../src/core/staging';
import { switchMode } from '../../src/core/combat/charge';
import { fireShot } from '../../src/core/combat/gun';
import { emptyIntent } from '../../src/core/intent';
import { FIRST_ELITE, FIRST_MISSION } from '../../src/data/missions';
import { pillarCovers } from '../../src/render/feel';

const STEP_T = 1 / 60;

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
    run(w, 30);
    p.structure = p.structureMax = 1e7;
    const e = w.spawnEnemy(FIRST_ELITE.kind, p.x + 16, p.y, { spawnT: 0, elite: true, affixes: [FIRST_ELITE.affix], variant: FIRST_ELITE.variant })!;
    const full = e.postureMax;
    tuneFirstElite(e);
    expect(e.cdMul).toBeCloseTo(FIRST_ELITE_TUNE.cd);
    expect(e.postureMax).toBeCloseTo(full * FIRST_ELITE_TUNE.posture);
    // a five-hit blade chain, then one held heavy hit, against an elite that stands still
    let broke = false;
    for (let k = 0; k < 60 * 5 && !broke; k++) {
      e.atkCd = 99; e.x = p.x + 16; e.y = p.y; e.vx = e.vy = 0; e.state = 'idle';
      const i = emptyIntent(); i.point = true; i.px = p.x + 40; i.py = p.y;
      if (k < 100) { i.attack = k % 2 === 0; i.attackP = k % 6 === 0; } else { const q = k - 200; i.attack = q >= 0 && q < 40; i.attackP = q === 0; }
      w.step(STEP_T, i);
      broke = e.staggerT > 0;
    }
    expect(broke).toBe(true);
  });
});

describe('tear-off in two sizes (D1b, E-037)', () => {
  const tearOn = (elite: boolean): { w: ReturnType<typeof mkWorld>; staged: string[]; full: number } => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    const e = w.spawnEnemy('slasher', p.x + 24, p.y, { spawnT: 0, elite })!;
    e.staggerT = 2; e.posture = e.postureMax;
    let h = w.fx.head;
    startFinisher(w, e);
    const q = new StagingQueue();
    const staged: string[] = [];
    let full = -1;
    for (let i = 0; i < 60; i++) {
      run(w, 1);
      for (let k = h; k < w.fx.head; k++) {
        const ev = w.fx.ev[k % w.fx.ev.length];
        if (ev.type === 'finisher') { full = ev.c; if (ev.c === 1) q.push('finisher', ev.x, ev.y, null, ev.k); }
        if (ev.type === 'tearoff') q.push(ev.c === 1 ? 'tear' : 'snap', ev.x, ev.y, null, ev.k);
      }
      h = w.fx.head;
      q.update(w, STEP_T);
      if (q.current && !staged.includes(q.current.kind)) staged.push(q.current.kind);
    }
    return { w, staged, full };
  };
  it('a normal enemy gets the snap: no slow motion, no camera focus, a short freeze', () => {
    const { w, staged, full } = tearOn(false);
    expect(full).toBe(0);
    expect(staged).toEqual(['snap']);
    expect(w.player.tears).toBe(1);
    expect(fullTear(w.enemies[0])).toBe(false);
    expect(FINISHER_SHORT.hitstop).toBeGreaterThanOrEqual(0.06);
    expect(FINISHER_SHORT.hitstop).toBeLessThanOrEqual(0.08);
  });
  it('an elite gets the full moment: finisher step, then the tear step', () => {
    const { staged, full } = tearOn(true);
    expect(full).toBe(1);
    expect(staged).toEqual(['finisher', 'tear']);
  });
  it('the torn part always drops and lands away from the player (TEAR_LAND)', () => {
    const { w } = tearOn(false);
    // the pickup appears once the flying part lands (TEAR_LAND.delay), not before
    const at = w.dropQ[w.dropTail % w.dropQ.length].at;
    expect(at).toBeGreaterThanOrEqual(TEAR_LAND.delay.short);
    expect(w.takeDrop(at - 0.01)).toBeNull();
    const d = w.takeDrop(at);
    expect(d && d.kind).toBe('tear');
    const p = w.player, e = w.enemies[0];
    expect(Math.hypot(d!.x - p.x, d!.y - p.y)).toBeGreaterThan(Math.hypot(e.x - p.x, e.y - p.y));
  });
});

describe('weapon switch moment (D3, E-039)', () => {
  it('fires once per change of mode and not after a long pause', () => {
    const w = mkWorld(), p = w.player;
    const n = (): number => { let c = 0; for (let k = 0; k < w.fx.head; k++) if (w.fx.ev[k % w.fx.ev.length].type === 'switch') c++; return c; };
    switchMode(w, 1); switchMode(w, 1);
    expect(n()).toBe(0);
    switchMode(w, 2); switchMode(w, 2); switchMode(w, 2);
    expect(n()).toBe(1);
    switchMode(w, 1);
    expect(n()).toBe(2);
    expect(p.switches).toBe(2);
    w.time += SWITCH.window + 1;
    switchMode(w, 2);
    expect(n()).toBe(2);
  });
  it('a real shot after melee hits emits it', () => {
    const w = mkWorld(), p = w.player;
    run(w, 30);
    switchMode(w, 1);
    fireShot(w);
    expect(p.switches).toBe(1);
  });
});

describe('hint order (D3)', () => {
  it('the charge hint wins over the hold hint once the charge has been full', () => {
    const s = Session.start(fresh(1, 'normal'));
    for (let i = 0; i < 60 * 5; i++) s.step(STEP_T, emptyIntent());
    expect(s.hints.active).toBe('hold');
    s.world.player.charge = s.world.player.stats.chargeMax;
    s.hints.update(s.world, STEP_T);
    expect(s.hints.active).toBe('charge');
  });
});

describe('staging pillar and the player (H7)', () => {
  it('thins out only while the player stands in its column behind the base', () => {
    expect(pillarCovers(0, -40, 170)).toBe(true);
    expect(pillarCovers(10, -150, 170)).toBe(true);
    expect(pillarCovers(0, 20, 170)).toBe(false); // in front of the base: the player sorts over the pillar
    expect(pillarCovers(60, -40, 170)).toBe(false); // beside it
    expect(pillarCovers(0, -260, 170)).toBe(false); // above its top
  });
});
