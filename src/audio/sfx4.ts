/**
 * Sounds of the stage POLISH (D1, D3): tearSnap = the short tear of a normal enemy (a dry metal snap with a click and
 * a small sub, about 0.15 s); tearLand = the torn part lands as the pickup (a short clink); switchMelee = drawing the
 * blade after shots (a rising steel ring with a hiss); switchRanged = ENTLADEN, the first strong round of a discharge
 * (a servo chirp and a click); chargedShot2 = the layer under a strong round that makes it clearly heavier than a
 * plain one (a deep thump and a falling saw); chargeEmpty = LEER, the magazine runs dry (two dry clicks, no tone).
 * Same synth building blocks and level range as sfx2.
 */
import type { Sfx } from './api';
import type { Def } from './sfx';
import { shards, thump } from './sfx';

export const SFX_P4: Pick<Record<Sfx, Def>, 'tearSnap' | 'tearLand' | 'switchMelee' | 'switchRanged' | 'chargedShot2' | 'chargeEmpty'> = {
  tearSnap: { gap: 60, max: 3, vip: true, vr: 0.05, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 1500 * p, f2: 420 * p, dur: 0.09, vol: 0.045 * v, fl: 'bandpass', fq: 2000, Q: 4 });
    s.noise(o, t, { dur: 0.12, vol: 0.11 * v, a: 0.002, fl: 'bandpass', fq: 3800, fq2: 900, Q: 1.1 });
    shards(s, o, t + 0.04, 4, 0.02, 900 * p, 3200 * p, v, 0.3);
    thump(s, o, t, 90 * p, 0.22 * v, 0.14);
    return 0.16;
  } },
  tearLand: { gap: 80, max: 2, vr: 0.04, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'triangle', f: 2100 * p, dur: 0.07, vol: 0.035 * v });
    s.tone(o, t + 0.04, { type: 'triangle', f: 2900 * p, dur: 0.09, vol: 0.025 * v });
    thump(s, o, t, 130 * p, 0.1 * v, 0.06);
    return 0.13;
  } },
  switchMelee: { gap: 250, max: 1, vr: 0.02, play(s, o, t, p, v) {
    s.noise(o, t, { dur: 0.14, vol: 0.06 * v, a: 0.01, fl: 'bandpass', fq: 2500 * p, fq2: 7000 * p, Q: 2 });
    s.tone(o, t + 0.03, { type: 'sine', f: 1900 * p, f2: 2500 * p, dur: 0.22, vol: 0.04 * v });
    s.tone(o, t + 0.03, { type: 'sine', f: 3800 * p, dur: 0.12, vol: 0.015 * v });
    return 0.26;
  } },
  switchRanged: { gap: 250, max: 1, vr: 0.02, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 420 * p, f2: 980 * p, dur: 0.09, vol: 0.03 * v, fl: 'bandpass', fq: 1400, Q: 3 });
    s.tone(o, t + 0.09, { type: 'square', f: 1600 * p, dur: 0.03, vol: 0.035 * v, fl: 'bandpass', fq: 2400, Q: 4 });
    s.noise(o, t + 0.09, { dur: 0.03, vol: 0.05 * v, fl: 'highpass', fq: 3000 });
    return 0.14;
  } },
  chargedShot2: { gap: 90, max: 2, vr: 0.03, play(s, o, t, p, v) {
    thump(s, o, t, 62 * p, 0.3 * v, 0.22);
    s.tone(o, t, { type: 'sawtooth', f: 300 * p, f2: 70 * p, dur: 0.22, vol: 0.055 * v, fl: 'lowpass', fq: 1100 });
    s.noise(o, t, { dur: 0.1, vol: 0.06 * v, fl: 'bandpass', fq: 900, Q: 1.2 });
    return 0.23;
  } },
  chargeEmpty: { gap: 300, max: 1, vr: 0.02, play(s, o, t, p, v) {
    s.noise(o, t, { dur: 0.018, vol: 0.09 * v, fl: 'highpass', fq: 3500 });
    s.tone(o, t, { type: 'square', f: 1900 * p, dur: 0.012, vol: 0.03 * v, fl: 'bandpass', fq: 2600, Q: 5 });
    s.noise(o, t + 0.07, { dur: 0.014, vol: 0.06 * v, fl: 'highpass', fq: 4200 });
    return 0.1;
  } },
};
