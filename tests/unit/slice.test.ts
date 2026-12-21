/**
 * Acceptance of the slice (design 0, A§14) through the session, the way a player meets it: a fresh save, the fixed
 * first mission, an average bot (human reaction times, misses). Game time counts the fixed ticks.
 * - the scatter arm of the first elite is torn off and equipped within 300 s;
 * - Teil 3.1a (R13): the finds are fixed units (no rarity), at least six different ones in the first mission;
 * - the first boss kill yields the signature, it is equipped in the same fight and stays on the body afterwards.
 * The browser parts (title -> combat in 2 taps, the hangar doll) are in tests/e2e/flow.spec.ts.
 */
import { describe, expect, it } from 'vitest';
import { Session } from '../../src/core/session';
import { fresh } from '../../src/core/save';
import { Bot } from '../../src/core/bot';
import { MissionBot } from '../../src/core/botmission';
import { kitOf } from '../../src/core/starter';
import { bodyLook } from '../../src/core/kit';
import { kitCtxOf } from '../../src/core/meta';

const STEP = 1 / 60;

interface Run { s: Session; tearEquip: number; legend: number; sigDrop: number; sigEquip: number; bossDead: number }

function firstMission(seed: number): Run {
  const s = Session.start(fresh(1, 'normal'), { seed });
  const mb = new MissionBot(new Bot('average', seed, 'mixed'), seed + 7);
  const r: Run = { s, tearEquip: -1, legend: -1, sigDrop: -1, sigEquip: -1, bossDead: -1 };
  let t = 0;
  for (; t < 1500 && s.state === 'room'; t += STEP) {
    s.step(STEP, mb.think(s, STEP));
    for (const e of s.takeEvents()) {
      if (e.type === 'equip' && e.base === 'scatter' && r.tearEquip < 0) r.tearEquip = t;
      if (e.type === 'equip' && e.rarity === 'signature' && r.sigEquip < 0) r.sigEquip = t;
    }
    if (r.legend < 0 && s.world.fieldItems.some((f) => f.alive && f.seed?.rarity === 'legendary')) r.legend = t;
    if (r.legend < 0 && s.save.stash.some((i) => i.rarity === 'legendary')) r.legend = t;
    if (r.sigDrop < 0 && s.world.fieldItems.some((f) => f.alive && f.seed?.rarity === 'signature')) r.sigDrop = t;
    if (r.bossDead < 0 && s.node.kind === 'boss' && (s.save.kills['boss:mahlwerk'] ?? 0) > 0) r.bossDead = t;
  }
  return r;
}

describe('slice acceptance (session, average bot, first mission)', () => {
  const runs = [firstMission(1), firstMission(2)];
  if (process.env.SLICE_LOG) for (const r of runs) console.log('slice', r.tearEquip.toFixed(0), r.legend.toFixed(0), r.sigDrop.toFixed(0), r.sigEquip.toFixed(0), r.bossDead.toFixed(0));

  it('tears the scatter arm off the first elite and equips it within 300 s of game time', () => {
    for (const r of runs) { expect(r.tearEquip).toBeGreaterThan(0); expect(r.tearEquip).toBeLessThan(300); }
  });

  it('finds only fixed units, at least six different ones in the first mission (Teil 3.1a, R13)', () => {
    for (const r of runs) {
      const st = r.s.save.stash;
      expect(st.every((i) => !!i.unit && (i.rarity === 'normal' || i.rarity === 'signature'))).toBe(true);
      expect(new Set(st.map((i) => i.unit)).size).toBeGreaterThanOrEqual(6);
      expect(r.legend).toBe(-1);
    }
  });

  it('the first boss kill yields the signature, equipped in the same fight, and it stays on the body', () => {
    for (const r of runs) {
      expect(r.s.state).toBe('won');
      expect(r.sigDrop).toBeGreaterThan(0);
      // equipped while the boss still stood (the fight goes on without the fist)
      expect(r.sigEquip).toBeGreaterThan(r.sigDrop - 1e-6);
      expect(r.bossDead).toBeGreaterThan(r.sigEquip);
      const save = r.s.save;
      const b = save.builds[save.activeBuild];
      const uid = b.equip.handR;
      expect(save.stash.find((i) => i.uid === uid)?.base).toBe('shredder_fist');
      // the hangar draws the look of the active build: the fist is part of it, its two abilities are in the kit
      const look = bodyLook(kitCtxOf(save).frame, kitCtxOf(save).items);
      expect(JSON.stringify(look)).toContain('shredder_fist');
      const kit = kitOf(save);
      expect(kit.abilities.filter((a) => a && a.item === uid).length).toBe(2);
    }
  });
});
