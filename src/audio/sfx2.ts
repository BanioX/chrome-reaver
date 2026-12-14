/**
 * Sound hooks of phase 2 (design 7): one simple, distinct synth sound per new fx event. Real sound design follows
 * in a later phase. Layers: shield = glassy ping, armor = metal clank; parry = bright bell + clang; reflect = quick
 * up-zip; stagger = falling grind; tear = metal tearing (noise sweep + screech); guns: pulse = short zip, charged =
 * fat zap with a sub; ability families by weapon (blade hiss, hammer boom, gun burst, beam hum, field crackle,
 * trap click, summon chirp, fire roar); states = short pitched blip; combo = two-tone hit; drops = rising chime.
 */
import type { Sfx } from './api';
import type { Def } from './sfx';
import { crackle, shards, zap, thump } from './sfx';

const VR = 0.06;
export const SFX_P2: Pick<Record<Sfx, Def>, 'hitShield' | 'hitArmor' | 'parry' | 'reflect' | 'stagger' | 'tear' | 'shot' | 'chargedShot' | 'chargeFull' | 'abBlade' | 'abHammer' | 'abGun' | 'abBeam' | 'abField' | 'abTrap' | 'abSummon' | 'abFire' | 'stateOn' | 'combo' | 'equip' | 'itemDrop'> = {
  hitShield: { gap: 45, max: 3, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sine', f: 2400 * p, f2: 1700 * p, dur: 0.12, vol: 0.05 * v });
    s.tone(o, t, { type: 'triangle', f: 3600 * p, dur: 0.06, vol: 0.025 * v });
    return 0.13;
  } },
  hitArmor: { gap: 45, max: 3, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 520 * p, dur: 0.07, vol: 0.04 * v, fl: 'bandpass', fq: 1400, Q: 4 });
    s.tone(o, t, { type: 'square', f: 760 * p, dur: 0.05, vol: 0.03 * v, fl: 'bandpass', fq: 2100, Q: 4 });
    s.noise(o, t, { dur: 0.04, vol: 0.06 * v, fl: 'bandpass', fq: 2500, Q: 1.2 });
    return 0.08;
  } },
  parry: { gap: 80, max: 2, vip: true, vr: 0.02, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sine', f: 1760 * p, dur: 0.5, vol: 0.07 * v });
    s.tone(o, t, { type: 'sine', f: 2637 * p, dur: 0.35, vol: 0.04 * v });
    s.tone(o, t, { type: 'square', f: 1250 * p, dur: 0.08, vol: 0.05 * v, fl: 'bandpass', fq: 2600, Q: 3 });
    thump(s, o, t, 140 * p, 0.2 * v, 0.12);
    return 0.5;
  } },
  reflect: { gap: 40, max: 3, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sawtooth', f: 600 * p, f2: 3200 * p, dur: 0.09, vol: 0.04 * v, fl: 'highpass', fq: 500 });
    zap(s, o, t + 0.02, 4000 * p, v, 0.04);
    return 0.1;
  } },
  stagger: { gap: 100, max: 2, vip: true, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sawtooth', f: 420 * p, f2: 90 * p, dur: 0.45, vol: 0.07 * v, fl: 'lowpass', fq: 1800, fq2: 300 });
    s.noise(o, t, { dur: 0.3, vol: 0.06 * v, fl: 'bandpass', fq: 900, fq2: 300, Q: 1.5 });
    crackle(s, o, t + 0.05, 6, 0.3, v, p);
    thump(s, o, t, 90 * p, 0.25 * v, 0.3);
    return 0.48;
  } },
  tear: { gap: 150, max: 2, vip: true, vr: 0.03, play(s, o, t, p, v) {
    // metal tearing: a screech that bends down, a ripping noise sweep and a heavy sub
    s.tone(o, t, { type: 'sawtooth', f: 1900 * p, f2: 380 * p, dur: 0.5, vol: 0.05 * v, fl: 'bandpass', fq: 2200, fq2: 700, Q: 5 });
    s.tone(o, t + 0.03, { type: 'square', f: 1300 * p, f2: 260 * p, dur: 0.42, vol: 0.03 * v, fl: 'bandpass', fq: 1600, Q: 6 });
    s.noise(o, t, { dur: 0.55, vol: 0.13 * v, a: 0.01, fl: 'bandpass', fq: 4200, fq2: 500, Q: 0.9 });
    shards(s, o, t + 0.18, 8, 0.03, 500 * p, 2800 * p, v, 0.4);
    thump(s, o, t, 70 * p, 0.32 * v, 0.45);
    return 0.6;
  } },
  shot: { gap: 35, max: 4, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 2600 * p, f2: 700 * p, dur: 0.05, vol: 0.035 * v, fl: 'bandpass', fq: 2200, Q: 1.4 });
    s.noise(o, t, { dur: 0.03, vol: 0.04 * v, fl: 'highpass', fq: 3000 });
    return 0.06;
  } },
  chargedShot: { gap: 50, max: 3, vr: 0.03, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sawtooth', f: 1800 * p, f2: 200 * p, dur: 0.16, vol: 0.07 * v, fl: 'lowpass', fq: 5000, fq2: 800 });
    zap(s, o, t, 5200 * p, v * 1.4, 0.06);
    thump(s, o, t, 120 * p, 0.2 * v, 0.12);
    s.noise(o, t, { dur: 0.08, vol: 0.08 * v, fl: 'highpass', fq: 2500 });
    return 0.17;
  } },
  chargeFull: { gap: 400, max: 1, vr: 0.01, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'triangle', f: 1320 * p, dur: 0.08, vol: 0.04 * v });
    s.tone(o, t + 0.06, { type: 'triangle', f: 1980 * p, dur: 0.14, vol: 0.045 * v });
    return 0.2;
  } },
  abBlade: { gap: 60, max: 3, vr: VR, play(s, o, t, p, v) {
    s.noise(o, t, { dur: 0.25, vol: 0.13 * v, a: 0.02, fl: 'bandpass', fq: 1200 * p, fq2: 6000 * p, Q: 1.6 });
    s.tone(o, t, { type: 'sawtooth', f: 900 * p, f2: 2600 * p, dur: 0.2, vol: 0.035 * v, fl: 'highpass', fq: 800 });
    crackle(s, o, t + 0.04, 4, 0.15, v, p);
    return 0.26;
  } },
  abHammer: { gap: 80, max: 2, vr: VR, play(s, o, t, p, v) {
    thump(s, o, t, 80 * p, 0.35 * v, 0.4);
    s.noise(o, t, { dur: 0.35, vol: 0.12 * v, fl: 'lowpass', fq: 2000, fq2: 200 });
    s.tone(o, t, { type: 'square', f: 180 * p, f2: 60 * p, dur: 0.3, vol: 0.04 * v, fl: 'lowpass', fq: 600 });
    return 0.42;
  } },
  abGun: { gap: 60, max: 3, vr: VR, play(s, o, t, p, v) {
    for (let i = 0; i < 3; i++) s.tone(o, t + i * 0.035, { type: 'square', f: (2400 - i * 300) * p, f2: 600 * p, dur: 0.05, vol: 0.035 * v, fl: 'bandpass', fq: 2000, Q: 1.3 });
    thump(s, o, t, 150 * p, 0.12 * v, 0.1);
    return 0.16;
  } },
  abBeam: { gap: 200, max: 1, vr: 0.02, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sawtooth', f: 110 * p, dur: 0.9, vol: 0.05 * v, a: 0.05, fl: 'lowpass', fq: 1200 });
    s.tone(o, t, { type: 'sine', f: 880 * p, f2: 1320 * p, dur: 0.9, vol: 0.03 * v, a: 0.05 });
    crackle(s, o, t + 0.1, 8, 0.7, v, p);
    return 0.95;
  } },
  abField: { gap: 150, max: 2, vr: VR, play(s, o, t, p, v) {
    crackle(s, o, t, 14, 0.4, v * 1.3, p);
    s.tone(o, t, { type: 'square', f: 60 * p, dur: 0.4, vol: 0.04 * v, fl: 'lowpass', fq: 400 });
    zap(s, o, t, 3000 * p, v, 0.08);
    return 0.42;
  } },
  abTrap: { gap: 80, max: 2, vr: VR, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 1800 * p, dur: 0.02, vol: 0.04 * v, a: 0.0005 });
    s.tone(o, t + 0.07, { type: 'square', f: 2400 * p, dur: 0.02, vol: 0.04 * v, a: 0.0005 });
    s.tone(o, t + 0.02, { type: 'sine', f: 600 * p, f2: 300 * p, dur: 0.1, vol: 0.05 * v });
    return 0.12;
  } },
  abSummon: { gap: 150, max: 1, vr: VR, play(s, o, t, p, v) {
    for (let i = 0; i < 4; i++) s.tone(o, t + i * 0.05, { type: 'triangle', f: (900 + i * 300) * p, dur: 0.05, vol: 0.035 * v });
    return 0.25;
  } },
  abFire: { gap: 120, max: 2, vr: VR, play(s, o, t, p, v) {
    s.noise(o, t, { dur: 0.6, vol: 0.14 * v, a: 0.05, fl: 'lowpass', fq: 1500 * p, fq2: 600, rate: 0.6 });
    s.noise(o, t, { dur: 0.4, vol: 0.05 * v, fl: 'bandpass', fq: 3000, Q: 0.8 });
    return 0.6;
  } },
  stateOn: { gap: 60, max: 3, vr: 0.02, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'triangle', f: 700 * p, f2: 1000 * p, dur: 0.07, vol: 0.035 * v });
    return 0.08;
  } },
  combo: { gap: 120, max: 2, vip: true, vr: 0.02, play(s, o, t, p, v) {
    thump(s, o, t, 100 * p, 0.25 * v, 0.25);
    s.tone(o, t, { type: 'square', f: 660 * p, dur: 0.1, vol: 0.04 * v, fl: 'lowpass', fq: 3000 });
    s.tone(o, t + 0.08, { type: 'square', f: 990 * p, dur: 0.16, vol: 0.04 * v, fl: 'lowpass', fq: 3000 });
    crackle(s, o, t + 0.05, 6, 0.2, v, p);
    return 0.26;
  } },
  equip: { gap: 200, max: 1, vip: true, vr: 0.01, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'square', f: 300 * p, dur: 0.04, vol: 0.04 * v, fl: 'bandpass', fq: 1200, Q: 3 });
    s.tone(o, t + 0.05, { type: 'triangle', f: 880 * p, f2: 1760 * p, dur: 0.18, vol: 0.04 * v });
    crackle(s, o, t + 0.04, 5, 0.15, v, p);
    return 0.25;
  } },
  itemDrop: { gap: 120, max: 2, vip: true, vr: 0.01, play(s, o, t, p, v) {
    s.tone(o, t, { type: 'sine', f: 880 * p, dur: 0.3, vol: 0.04 * v });
    s.tone(o, t + 0.07, { type: 'sine', f: 1320 * p, dur: 0.35, vol: 0.035 * v });
    s.tone(o, t + 0.14, { type: 'triangle', f: 1760 * p, dur: 0.4, vol: 0.03 * v });
    return 0.5;
  } },
};
