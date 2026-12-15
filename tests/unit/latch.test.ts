import { describe, it, expect } from 'vitest';
import { EdgeLatch } from '../../src/input/latch';

/** a frame of the game loop: `ticks` logic ticks, each tick sees hit() of the key; edges clear only on a tick frame */
function frame(l: EdgeLatch<string>, ticks: number, seen: boolean[], key = 'dash'): void {
  const edge = l.hit(key);
  for (let i = 0; i < ticks; i++) seen.push(i === 0 && edge);
  l.endFrame(ticks > 0);
}

describe('EdgeLatch (input edges survive frames without a tick)', () => {
  it('a press polled on a frame without a tick reaches exactly one tick', () => {
    const l = new EdgeLatch<string>(), seen: boolean[] = [];
    l.press('dash');
    frame(l, 0, seen); frame(l, 0, seen); frame(l, 1, seen); frame(l, 1, seen); frame(l, 2, seen);
    expect(seen.filter(Boolean).length).toBe(1);
    expect(seen[0]).toBe(true);
  });
  it('a held key does not repeat its edge, but stays held', () => {
    const l = new EdgeLatch<string>(), seen: boolean[] = [];
    l.press('dash'); frame(l, 1, seen);
    l.press('dash'); // auto repeat of the browser
    frame(l, 1, seen); frame(l, 0, seen); frame(l, 1, seen);
    expect(seen.filter(Boolean).length).toBe(1);
    expect(l.held('dash')).toBe(true);
  });
  it('press and release inside one frame both arrive', () => {
    const l = new EdgeLatch<string>();
    l.press('attack'); l.release('attack');
    expect(l.held('attack')).toBe(false);
    l.endFrame(false);
    expect(l.hit('attack')).toBe(true);
    expect(l.rel('attack')).toBe(true);
    l.endFrame(true);
    expect(l.hit('attack') || l.rel('attack')).toBe(false);
  });
  it('the pause toggle acts once per press, also across frames without a tick', () => {
    const l = new EdgeLatch<string>();
    let toggles = 0;
    l.press('pause');
    for (let f = 0; f < 4; f++) { if (l.take('pause')) toggles++; l.endFrame(f === 3); }
    expect(toggles).toBe(1);
    l.release('pause'); l.endFrame(true);
    l.press('pause');
    if (l.take('pause')) toggles++;
    expect(toggles).toBe(2);
  });
  it('focus loss releases held keys', () => {
    const l = new EdgeLatch<string>();
    l.press('up'); l.endFrame(true); l.releaseAll();
    expect(l.held('up')).toBe(false);
    expect(l.rel('up')).toBe(true);
  });
});
