/** Zwei Hände (Zielbild R1 bis R3, Teil 2.1): jede Waffe in jeder Hand, die leere Hand als Faust */
import { describe, expect, it } from 'vitest';
import { mkWorld, run, dummyAhead } from './helpers';
import { buildKit, emptyKitCtx } from '../../src/core/kit';
import { equip, kitCtxOf, pickupItem } from '../../src/core/meta';
import { fresh } from '../../src/core/save';
import { kitOf as saveKit, withHands } from '../../src/core/starter';
import { targetSlot } from '../../src/core/fieldswap';
import { addPosture } from '../../src/core/combat/posture';
import type { EquipSlot, Item } from '../../src/core/types';
import { DUAL_FIRE, WEAPON_BASE } from '../../src/data/balance';
import { ACTOR_PLAYER } from '../../src/core/types';

let uid = 500;
const mk = (base: string, slot: 'melee' | 'ranged', abilities: string[]): Item =>
  ({ uid: uid++, base, slot, maker: 'ferrox', rarity: 'normal', gs: 1, quality: 50, props: [], abilities });
const kitOf = (items: Partial<Record<EquipSlot, Item>>) => buildKit({ ...emptyKitCtx('shade'), items });
const blades = () => kitOf({ handR: mk('blade', 'melee', ['whirl_cut', 'storm_thrust']), handL: mk('blade', 'melee', ['whirl_cut', 'leap_strike']) });

/** Tippen mit einer Hand-Taste: rechts `attack`, links `fire` */
function tap(w: ReturnType<typeof mkWorld>, hand: 0 | 1, wait = 30): void {
  run(w, 1, hand === 0 ? { attack: true, attackP: true, ax: 1 } : { fire: true, fireP: true, ax: 1 });
  run(w, wait, { ax: 1 });
}

describe('Zwei Hände: Kit', () => {
  it('jede Waffe passt in jede Hand, leere Hände sind Fäuste', () => {
    const k = kitOf({ handR: mk('pulse', 'ranged', ['burst_volley']), handL: mk('blade', 'melee', ['whirl_cut']) });
    expect(k.hands[0].gun?.base).toBe('pulse');
    expect(k.hands[1].melee?.base).toBe('blade');
    const bare = buildKit(emptyKitCtx('shade'));
    expect(bare.hands.every((h) => h.fist && h.melee?.base === 'fist')).toBe(true);
    expect(bare.hands[0].melee!.dmg).toBeCloseTo(WEAPON_BASE.fist.dmg);
  });
  it('zwei Klingen tragen vier verschiedene Fähigkeiten (R5), die linke Hand ergänzt aus dem Pool', () => {
    const k = blades();
    expect(k.abilities.map((a) => a?.id)).toEqual(['whirl_cut', 'storm_thrust', 'blade_wave', 'leap_strike']);
    expect(k.abilities.map((a) => a?.hand)).toEqual([0, 0, 1, 1]);
  });
  it('die Faust nimmt ihre Stärke aus dem Arm-Teil (R2)', () => {
    const arms: Item = { uid: 900, base: 'nivex_arms', slot: 'arms', maker: 'nivex', rarity: 'normal', gs: 20, quality: 50, props: [] };
    const k = buildKit({ ...emptyKitCtx('shade'), items: { arms } });
    expect(k.hands[0].melee!.dmg).toBeGreaterThan(WEAPON_BASE.fist.dmg * 1.5);
    expect(k.abilities[0]!.dmg).toBeGreaterThan(buildKit(emptyKitCtx('shade')).abilities[0]!.dmg);
  });
  it('equip legt in eine gewählte Hand und räumt die andere; Waffen passen nicht in Körperplätze', () => {
    let s = fresh();
    s = equip(s, 1, 'handL'); // die Start-Klinge in die linke Hand: die rechte wird leer (Faust)
    expect(s.builds[0].equip).toEqual({ handL: 1, core: 3 });
    expect(equip(s, 1, 'head')).toBe(s);
    const r = pickupItem(s, { base: 'blade', slot: 'melee', maker: 'nivex', rarity: 'normal', gs: 1, quality: 50, props: [], abilities: ['blade_wave', 'whirl_cut'] });
    s = equip(r.save, r.uid, 'handR');
    const k = buildKit(kitCtxOf(s));
    expect(k.hands.map((h) => h.melee?.base)).toEqual(['blade', 'blade']);
  });
});

describe('Zwei Hände: Kampf', () => {
  it('Klinge und Klinge: beide Tasten schlagen, die Kette läuft über beide Hände', () => {
    const w = mkWorld({ kit: blades() });
    const e = dummyAhead(w);
    tap(w, 1, 6);
    expect(w.player.state).toBe('attack');
    expect(w.player.mHand).toBe(1);
    expect(w.player.chainIdx).toBe(0);
    run(w, 1, { attack: true, attackP: true, ax: 1 });
    run(w, 30, { ax: 1 });
    expect(w.player.mHand).toBe(0);
    expect(w.player.chainIdx).toBe(1);
    expect(w.player.shots).toBe(0);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it('Faust und Faust: der leere Bau schlägt mit beiden Händen und nutzt die Faust-Fähigkeiten', () => {
    const w = mkWorld({ kit: buildKit(emptyKitCtx('shade')) });
    const e = dummyAhead(w);
    tap(w, 0);
    const hp1 = e.hp;
    expect(hp1).toBeLessThan(e.maxHp);
    tap(w, 1);
    expect(e.hp).toBeLessThan(hp1);
    run(w, 1, { ab3: true, ax: 1 });
    expect(w.player.abCd[2]).toBeGreaterThan(0);
  });
  it('getauscht: Fernkampf rechts feuert mit der Taste der rechten Hand, Nahkampf links schlägt', () => {
    const w = mkWorld({ kit: kitOf({ handR: mk('pulse', 'ranged', ['burst_volley']), handL: mk('blade', 'melee', ['whirl_cut']) }) });
    dummyAhead(w);
    run(w, 30, { attack: true, attackP: true, ax: 1 });
    expect(w.player.shots).toBeGreaterThan(0);
    expect(w.player.state).not.toBe('attack');
    run(w, 10);
    tap(w, 1, 4);
    expect(w.player.state).toBe('attack');
    expect(w.player.mw?.base).toBe('blade');
  });
  it('Pulsgewehr und Schrotarm: jede Taste feuert ihre Waffe', () => {
    const w = mkWorld({ kit: kitOf({ handR: mk('scatter', 'ranged', ['slug_blast']), handL: mk('pulse', 'ranged', ['burst_volley']) }) });
    run(w, 20, { attack: true, attackP: true, ax: 1 });
    expect(w.player.gw?.base).toBe('scatter');
    const n = w.player.shots;
    expect(n).toBeGreaterThan(0);
    run(w, 5);
    run(w, 20, { fire: true, fireP: true, ax: 1 });
    expect(w.player.gw?.base).toBe('pulse');
    expect(w.player.shots).toBeGreaterThan(n);
  });
  it('zwei Fernkampfwaffen feuern zugleich, jede mit eigener Abklingzeit, zusammen mit DUAL_FIRE.rate (Teil 2.2)', () => {
    const kit = kitOf({ handR: mk('pulse', 'ranged', ['burst_volley']), handL: mk('pulse', 'ranged', ['burst_volley']) });
    const one = mkWorld({ kit }), two = mkWorld({ kit });
    run(one, 120, { fire: true, fireP: true, ax: 1 });
    run(two, 120, { attack: true, attackP: true, fire: true, fireP: true, ax: 1 });
    expect(two.player.fireMask).toBe(3);
    const r = two.player.shots / one.player.shots;
    expect(r).toBeGreaterThan(2 * DUAL_FIRE.rate - 0.25);
    expect(r).toBeLessThan(2 * DUAL_FIRE.rate + 0.25);
    // both muzzles: shots leave on both sides of the aim line
    const ys = new Set<number>();
    for (const q of two.projs) if (q.alive && q.owner === ACTOR_PLAYER) ys.add(Math.sign(Math.round(q.y - two.player.y)));
    expect(ys.size).toBeGreaterThan(1);
  });
  it('der Bau von heute (Nahkampf rechts, Fernkampf links) bleibt wie er war', () => {
    const w = mkWorld();
    dummyAhead(w);
    tap(w, 0, 4);
    expect(w.player.state).toBe('attack');
    run(w, 40);
    run(w, 20, { fire: true, fireP: true, ax: 1 });
    expect(w.player.shots).toBeGreaterThan(0);
    expect(w.player.mHand).toBe(0);
  });
});

describe('Zwei Hände: ?hands=', () => {
  it('withHands legt Waffen in beide Hände, fist lässt eine Hand leer', () => {
    const k = saveKit(withHands(fresh(), ['blade', 'blade']));
    expect(k.hands.map((h) => h.melee?.base)).toEqual(['blade', 'blade']);
    expect(k.hands[0].melee!.item).not.toBe(k.hands[1].melee!.item);
    const f = saveKit(withHands(fresh(), ['fist', 'fist']));
    expect(f.hands.every((h) => h.fist)).toBe(true);
    const g = saveKit(withHands(fresh(), ['pulse', 'hammer']));
    expect(g.hands[0].gun?.base).toBe('pulse');
    expect(g.hands[1].melee?.base).toBe('hammer');
  });
});

describe('Zwei Hände: Befunde der zweiten Sicht', () => {
  it('rechts halten und links tippen ist ein Tipp der linken Hand, kein schwerer Hieb', () => {
    const w = mkWorld({ kit: blades() });
    dummyAhead(w);
    run(w, 1, { attack: true, attackP: true, ax: 1 });
    run(w, 40, { attack: true, ax: 1 }); // rechts gehalten: schwerer Hieb lädt
    run(w, 60, { ax: 1 });
    run(w, 1, { attack: true, fire: true, fireP: true, ax: 1 });
    run(w, 2, { attack: true, ax: 1 });
    expect(w.player.mHand).toBe(1);
    expect(w.player.state).toBe('attack');
  });
  it('zwei Fernkampfwaffen: der Abriss geht auch ohne Nahkampfwaffe (keine Hand ist Faust)', () => {
    const w = mkWorld({ kit: kitOf({ handR: mk('scatter', 'ranged', ['slug_blast']), handL: mk('pulse', 'ranged', ['burst_volley']) }) });
    expect(w.player.mw).toBeNull();
    run(w, 30);
    const e = dummyAhead(w, 'slasher', 20);
    addPosture(w, e, e.postureMax, null);
    run(w, 1, { interact: true });
    expect(w.player.state).toBe('finisher');
  });
  it('ein Fund geht in die Hand mit derselben Art, sonst in eine leere Hand', () => {
    let s = withHands(fresh(), ['pulse', 'fist']);
    expect(targetSlot(s, 'ranged')).toBe('handR');
    expect(targetSlot(s, 'melee')).toBe('handL');
    s = withHands(fresh(), ['blade', 'pulse']);
    expect(targetSlot(s, 'melee')).toBe('handR');
    expect(targetSlot(s, 'head')).toBe('head');
  });
});
