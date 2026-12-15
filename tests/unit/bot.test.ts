import { describe, expect, it } from 'vitest';
import { campaign } from '../../src/core/simrun';
import { botSkill } from '../../src/core/bot';
import { BOT_SKILLS, BOT_SKILL_IDS } from '../../src/data/bot';
import { FIRST_TEAR_TARGET } from '../../src/data/balance';

describe('bot: plays like a human', () => {
  it('reacts no faster than 0.22 s at every level, numeric skills interpolate', () => {
    for (const id of BOT_SKILL_IDS) expect(BOT_SKILLS[id].react).toBeGreaterThanOrEqual(0.22);
    expect(botSkill(0.4).react).toBeCloseTo(BOT_SKILLS.novice.react);
    expect(botSkill(0.9).timing).toBeCloseTo(BOT_SKILLS.good.timing);
    expect(botSkill(2).react).toBeGreaterThanOrEqual(0.22);
    expect(botSkill('average')).toBe(BOT_SKILLS.average);
  });
});

describe('bot: the first mission', () => {
  for (const seed of [1, 2, 3]) {
    it(`the average mixed bot wins the first mission (seed ${seed}), first tear and first equip within ${FIRST_TEAR_TARGET} s`, () => {
      const c = campaign('average', 'mixed', seed, 1);
      expect(c.missions[0].first).toBe(true);
      expect(c.missions[0].win).toBe(true);
      expect(c.missions[0].boss).toBeGreaterThan(0);
      expect(c.firstTear).toBeGreaterThanOrEqual(0);
      expect(c.firstTear).toBeLessThanOrEqual(FIRST_TEAR_TARGET);
      expect(c.firstEquip).toBeGreaterThanOrEqual(0);
      expect(c.firstEquip).toBeLessThanOrEqual(FIRST_TEAR_TARGET);
    });
  }

  it('the melee and the ranged profile both finish the first mission (seed 4)', () => {
    expect(campaign('average', 'melee', 4, 1).missions[0].win).toBe(true);
    expect(campaign('average', 'ranged', 4, 1).missions[0].win).toBe(true);
  });
});

describe('simulation', () => {
  it('is deterministic: the same campaign twice gives the same numbers', () => {
    const a = campaign('novice', 'mixed', 7, 1), b = campaign('novice', 'mixed', 7, 1);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(a.dmgCharged).toBeLessThanOrEqual(a.dmgBy[1] + 1e-6);
  });
});
