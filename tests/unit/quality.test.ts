import { describe, it, expect } from 'vitest';
import { qualityFor, AutoQuality, TIERS, AUTO_Q, QUALITIES } from '../../src/render/quality';
import { migrateSettings, freshSettings } from '../../src/core/save';

describe('render quality start tier', () => {
  it('software rasterizers start at low', () => {
    expect(qualityFor('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', null)).toBe('low');
    expect(qualityFor('llvmpipe (LLVM 15.0.7, 256 bits)', null, true)).toBe('low');
  });
  it('a real GPU or an unknown string: desktop high, touch medium', () => {
    expect(qualityFor('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', null)).toBe('high');
    expect(qualityFor('Apple GPU', null)).toBe('high');
    expect(qualityFor('', null)).toBe('high');
    expect(qualityFor('Adreno (TM) 650', null, true)).toBe('medium');
  });
  it('the URL switch ?q= wins', () => {
    expect(qualityFor('SwiftShader', 'high')).toBe('high');
    expect(qualityFor('Adreno (TM) 650', 'low', true)).toBe('low');
    expect(qualityFor('Apple GPU', 'medium')).toBe('medium');
    expect(qualityFor('SwiftShader', 'bogus')).toBe('low');
  });
  it('tiers get cheaper from high to low', () => {
    for (let i = 1; i < QUALITIES.length; i++) {
      const a = TIERS[QUALITIES[i - 1]], b = TIERS[QUALITIES[i]];
      expect(b.particles).toBeLessThanOrEqual(a.particles);
      expect(b.projLights).toBeLessThanOrEqual(a.projLights);
      expect(b.bloomSteps).toBeLessThanOrEqual(a.bloomSteps);
      expect(b.rimCrowd).toBeLessThanOrEqual(a.rimCrowd);
    }
    expect(TIERS.low.filters).toBe(false);
    expect(TIERS.medium.chroma).toBe(false);
    // the rooms of the game never reach the crowd size: their enemies always keep the rim
    expect(TIERS.low.rimCrowd).toBeGreaterThan(12);
  });
});

/** feed `sec` seconds of frames of `ms`; returns the tier changes */
function run(c: AutoQuality, ms: number, sec: number, distorted = false): string[] {
  const out: string[] = [];
  for (let t = 0; t < sec * 1000; t += ms) { const q = c.frame(ms, distorted); if (q) out.push(q); }
  return out;
}

describe('automatic quality controller', () => {
  it('stays at 60 fps', () => {
    const c = new AutoQuality('high');
    expect(run(c, 16.7, 20)).toEqual([]);
    expect(c.tier).toBe('high');
  });
  it('steps one tier down after 3 s above 20 ms, then waits at least 5 s', () => {
    const c = new AutoQuality('high');
    const ch: string[] = [];
    let t = 0, first = -1, second = -1;
    for (; t < 20000; t += 30) { const q = c.frame(30, false); if (q) { ch.push(q); if (first < 0) first = t; else if (second < 0) second = t; } }
    expect(ch).toEqual(['medium', 'low']);
    expect(first).toBeGreaterThanOrEqual(AUTO_Q.windowMs - 30);
    expect(first).toBeLessThan(AUTO_Q.windowMs + AUTO_Q.checkMs + 30);
    expect(second - first).toBeGreaterThanOrEqual(AUTO_Q.gapMs - 30);
  });
  it('the median decides: short spikes do not step down', () => {
    const c = new AutoQuality('high');
    for (let i = 0; i < 2000; i++) expect(c.frame(i % 3 === 0 ? 60 : 12, false)).toBeNull();
  });
  it('never on distorted frames (pause, finisher, slow motion, staging)', () => {
    const c = new AutoQuality('medium');
    expect(run(c, 50, 30, true)).toEqual([]);
    // a distorted frame restarts the window: 2 s slow, one distorted frame, 2 s slow = no change
    run(c, 30, 2); c.frame(30, true);
    expect(run(c, 30, 2)).toEqual([]);
    expect(c.tier).toBe('medium');
  });
  it('never up during a mission; one up after a good mission, at most to the device tier', () => {
    const c = new AutoQuality('low', 'medium');
    c.missionStart();
    expect(run(c, 8, 30)).toEqual([]);
    expect(c.tier).toBe('low');
    expect(c.missionEnd()).toBe('medium');
    c.missionStart(); run(c, 8, 30);
    expect(c.missionEnd()).toBeNull();
    expect(c.tier).toBe('medium');
  });
  it('no step up after a slow or short mission', () => {
    const c = new AutoQuality('low', 'high');
    c.missionStart(); run(c, 18, 30);
    expect(c.missionEnd()).toBeNull();
    c.missionStart(); run(c, 10, 2);
    expect(c.missionEnd()).toBeNull();
    // a mission with a step down never steps up at its end
    const d = new AutoQuality('high');
    d.missionStart(); run(d, 30, 5); run(d, 8, 60);
    expect(d.tier).toBe('medium');
    expect(d.missionEnd()).toBeNull();
  });
  it('a remembered tier above the device tier starts at the device tier', () => {
    expect(new AutoQuality('high', 'low').tier).toBe('low');
    expect(new AutoQuality('low', 'high').tier).toBe('low');
  });
});

describe('quality setting', () => {
  it('defaults to automatic and survives old settings', () => {
    expect(freshSettings().quality).toBe('auto');
    const old = { ...freshSettings() } as Record<string, unknown>;
    delete old.quality;
    expect(migrateSettings(old).quality).toBe('auto');
    expect(migrateSettings({ ...freshSettings(), quality: 'low' }).quality).toBe('low');
  });
});
