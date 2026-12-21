import { describe, it, expect } from 'vitest';
import { parseSwitches } from '../../src/game/switches';
import { shortRenderer } from '../../src/render/quality';

describe('URL switches (query and hash, lead note H1)', () => {
  it('reads the query switches', () => {
    const s = parseSwitches('?play&seed=42&room=boss&safe&q=high', '');
    expect(s).toMatchObject({ play: true, bot: false, stress: false, safe: true, seed: 42, room: 'boss', q: 'high' });
  });
  it('reads the hash names of a host that passes no query', () => {
    expect(parseSwitches('', '#play').play).toBe(true);
    expect(parseSwitches('', '#bot').bot).toBe(true);
    expect(parseSwitches('', '#stress')).toMatchObject({ stress: true, q: null });
    expect(parseSwitches('', '#stress-low')).toMatchObject({ stress: true, q: 'low' });
    expect(parseSwitches('', '#stress-medium')).toMatchObject({ stress: true, q: 'medium' });
    expect(parseSwitches('', '#stress-high')).toMatchObject({ stress: true, q: 'high' });
  });
  it('the query wins over the hash', () => {
    expect(parseSwitches('?q=low', '#stress-high')).toMatchObject({ stress: true, q: 'low' });
  });
  it('ignores the names the host reserves and unknown names', () => {
    for (const h of ['#settings', '#sidebar', '#customize', '#upgrade', '#downloads', '#comment-12', '#play-high', '#stressx', '']) {
      const s = parseSwitches('', h);
      expect(s.play || s.bot || s.stress || s.q !== null).toBe(false);
    }
  });
  it('no switches without query and hash', () => {
    expect(parseSwitches('', '')).toEqual({ play: false, bot: false, stress: false, safe: false, q: null, seed: null, slot: null, room: null, hands: null });
  });
});

describe('short renderer name of the debug display', () => {
  it('keeps the chip and drops the noise', () => {
    expect(shortRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')).toBe('SwiftShader');
    expect(shortRenderer('Adreno (TM) 650')).toBe('Adreno 650');
    expect(shortRenderer('Apple GPU')).toBe('Apple GPU');
    expect(shortRenderer('')).toBe('?');
  });
  it('?hands= nennt die Waffen der rechten und linken Hand (Zielbild R1)', () => {
    expect(parseSwitches('?play&hands=blade,blade', '').hands).toEqual(['blade', 'blade']);
    expect(parseSwitches('?play&hands=fist, fist,x', '').hands).toEqual(['fist', 'fist']);
  });
});
