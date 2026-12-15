/**
 * Loot stingers (A§6, A§10): legendary = a low impact, then a minor-key rising arpeggio with a bright tail;
 * signature = the same with a fanfare fifth on top and a long shimmer. Both are vip (never dropped).
 */
import type { Sfx } from './api';
import type { Def } from './sfx';
import { thump } from './sfx';

export const SFX_P3: Pick<Record<Sfx, Def>, 'legend' | 'signature'> = {
  legend: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) {
    thump(s, o, t, 70 * p, 0.35 * v, 0.4);
    const notes = [440, 523, 659, 880];
    for (let i = 0; i < notes.length; i++) s.tone(o, t + 0.06 + i * 0.07, { type: 'square', f: notes[i] * p, dur: 0.22, vol: 0.035 * v, fl: 'lowpass', fq: 2600 });
    s.tone(o, t + 0.34, { type: 'triangle', f: 1760 * p, f2: 1720 * p, dur: 0.7, vol: 0.04 * v });
    s.noise(o, t + 0.3, { dur: 0.6, vol: 0.03 * v, fl: 'highpass', fq: 5000 });
    return 1.0;
  } },
  signature: { gap: 600, max: 1, vip: true, vr: 0, play(s, o, t, p, v) {
    thump(s, o, t, 55 * p, 0.4 * v, 0.5);
    const notes = [392, 523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) s.tone(o, t + 0.08 + i * 0.09, { type: 'square', f: notes[i] * p, dur: 0.3, vol: 0.035 * v, fl: 'lowpass', fq: 3000 });
    s.tone(o, t + 0.55, { type: 'sawtooth', f: 784 * p, dur: 0.9, vol: 0.02 * v, fl: 'lowpass', fq: 2200 });
    s.tone(o, t + 0.55, { type: 'triangle', f: 1175 * p, dur: 1.1, vol: 0.035 * v });
    s.noise(o, t + 0.5, { dur: 1.0, vol: 0.03 * v, fl: 'highpass', fq: 6000 });
    return 1.6;
  } },
};
