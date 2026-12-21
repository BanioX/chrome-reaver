import { describe, expect, it } from 'vitest';
import { fresh, migrate, SAVE_VERSION, type SaveData } from '../../src/core/save';
import { equip, pickupItem, unequip } from '../../src/core/meta';
import { unitItem } from '../../src/core/units';
import { kitOf } from '../../src/core/starter';
import { abilityOptions, chooseAbility, unitSheet } from '../../src/core/bench';
import { defaultRing, ringOptions, ringReset, ringSet, sanitizeRing } from '../../src/core/ring';
import { RING_FIELDS, RING_FIELD_IDS, RING_SIZE } from '../../src/data/ring';
import { UNITS } from '../../src/data/units';
import { has, tl } from '../../src/i18n';
import { unitText } from '../../src/core/fieldswap';

const ids = (s: SaveData): (string | undefined)[] => kitOf(s).abilities.map((a) => a?.id);
/** a save that has found these units (uids 4, 5, ...) */
const withUnits = (...u: string[]): SaveData => u.reduce((s, x) => pickupItem(s, unitItem(x)).save, fresh());

describe('Werkbank: Fähigkeiten wählen (Teil 3.2, R5)', () => {
  it('ohne Wahl gelten die zwei Fähigkeiten der Einheit; Gesperrtes lässt sich nicht wählen', () => {
    const s = fresh();
    expect(ids(s)).toEqual(['whirl_cut', 'storm_thrust', 'burst_volley', 'stasis_mine']);
    expect(abilityOptions(s, 'handR').map((o) => [o.id, o.unlocked, o.at])).toEqual([['whirl_cut', true, 0], ['storm_thrust', true, 1], ['leap_strike', false, -1], ['blade_wave', false, -1]]);
    expect(chooseAbility(s, 'handR', 0, 'leap_strike')).toBe(s);
    expect(chooseAbility(s, 'handR', 0, 'quake')).toBe(s);
  });
  it('ein Fund schaltet seine Fähigkeiten für die ganze Familie frei, auch wenn er später Schrott wird', () => {
    let s = withUnits('rust_edge');
    s = chooseAbility(s, 'handR', 1, 'leap_strike');
    expect(ids(s).slice(0, 2)).toEqual(['whirl_cut', 'leap_strike']);
    expect(s.abPick).toEqual({ u1: ['whirl_cut', 'leap_strike'] });
    const gone = { ...s, stash: s.stash.filter((i) => i.unit !== 'rust_edge') };
    expect(abilityOptions(gone, 'handR').find((o) => o.id === 'leap_strike')?.unlocked).toBe(true);
  });
  it('die Wahl gehört der Waffe: sie wandert mit in die andere Hand, die andere Waffe behält ihre eigenen', () => {
    let s = chooseAbility(withUnits('rust_edge'), 'handR', 1, 'leap_strike');
    s = equip(s, 1, 'handL');
    expect(ids(s).slice(2)).toEqual(['whirl_cut', 'leap_strike']);
    s = equip(s, 4, 'handL');
    expect(s.stash.find((i) => i.uid === 1)?.abilities).toEqual(['whirl_cut', 'storm_thrust']);
    expect(ids(s).slice(2)).toEqual(['whirl_cut', 'leap_strike']);
  });
  it('was schon auf einem Knopf liegt, tauscht den Platz, auch mit der anderen Hand; nie doppelt', () => {
    let s = chooseAbility(fresh(), 'handR', 0, 'storm_thrust');
    expect(ids(s).slice(0, 2)).toEqual(['storm_thrust', 'whirl_cut']);
    s = equip(equip(withUnits('rust_edge', 'glass_edge'), 4, 'handR'), 5, 'handL');
    expect(new Set(ids(s)).size).toBe(4);
    const [a, b, c, d] = ids(s) as string[];
    const t = chooseAbility(s, 'handR', 0, d);
    expect(ids(t)).toEqual([d, b, c, a]);
    expect(kitOf(migrate(JSON.parse(JSON.stringify(t)))).abilities.map((x) => x?.id)).toEqual([d, b, c, a]);
  });
  it('die Faust kennt ihre vier von Anfang an, je Hand; eine Signatur hat feste', () => {
    let s = unequip(fresh(), 'handR');
    expect(abilityOptions(s, 'handR').every((o) => o.unlocked)).toBe(true);
    s = chooseAbility(s, 'handR', 0, 'fist_flurry');
    expect(ids(s).slice(0, 2)).toEqual(['fist_flurry', 'ground_pound']);
    expect(s.abPick).toEqual({ handR: ['fist_flurry', 'ground_pound'] });
    s = equip(withUnits('shredder_fist'), 4, 'handR');
    expect(abilityOptions(s, 'handR')).toEqual([]);
    expect(chooseAbility(s, 'handR', 0, 'whirl_cut')).toBe(s);
  });
});

describe('Werkbank: das Blatt (R6)', () => {
  it('Ausgerüstetes zeigt Werte ohne Vergleich, ein Fund Werte, Vergleich und Kraft', () => {
    const s = withUnits('rust_edge', 'rivet_head');
    const eq = unitSheet(s, s.stash[0], 'handR', 'de');
    expect(eq).toMatchObject({ equipped: true, pct: 0, abilities: ['whirl_cut', 'storm_thrust'], fx: null });
    expect(eq.rows.every((r) => r.was === null && r.dir === 0)).toBe(true);
    const f = unitSheet(s, s.stash.find((i) => i.unit === 'rust_edge')!, 'handR', 'de');
    expect(f.pct).toBeGreaterThan(0);
    expect(f.fx).toBeTruthy();
    expect(f.rows.find((r) => r.key === 'hit')).toMatchObject({ dir: 1 });
    // ein Teil für einen leeren Platz: alles ist Gewinn
    const h = unitSheet(s, s.stash.find((i) => i.unit === 'rivet_head')!, 'head', 'de');
    expect(h.rows.length).toBeGreaterThan(0);
    expect(h.rows.every((r) => r.was === 0 && r.dir === 1)).toBe(true);
  });
  it('das Blatt sagt genau, was das Anlegen tut: Kraft und Werte stimmen mit dem Bau danach überein', () => {
    const s = withUnits('press_bolt');
    for (const slot of ['handR', 'handL'] as const) {
      const it = s.stash.find((i) => i.unit === 'press_bolt')!, sh = unitSheet(s, it, slot, 'de');
      const after = kitOf(equip(s, it.uid, slot)), m = after.hands[slot === 'handR' ? 0 : 1].melee!;
      expect(sh.rows.find((r) => r.key === 'hit')?.value).toBeCloseTo(m.dmg * after.stats.meleeDmg, 6);
      expect(sh.abilities).toEqual(ids(equip(s, it.uid, slot)).slice(slot === 'handR' ? 0 : 2, slot === 'handR' ? 2 : 4));
    }
  });
  it('eine Waffe aus der anderen Hand ist gekennzeichnet; die leere Hand hat ihr eigenes Blatt', () => {
    const s = fresh();
    expect(unitSheet(s, s.stash[1], 'handR', 'de')).toMatchObject({ otherHand: true, equipped: false });
    const fist = unitSheet(s, null, 'handR', 'de');
    expect(fist).toMatchObject({ item: null, equipped: false, abilities: ['rocket_jab', 'ground_pound'] });
    expect(unitSheet(unequip(s, 'handR'), null, 'handR', 'de').equipped).toBe(true);
  });
  it('jede Einheit mit Wirkung sagt sie in einem kurzen Satz (Versuch R9: das Blatt in drei Sekunden)', () => {
    for (const u of UNITS) {
      const it = { ...unitItem(u.id), uid: 1 };
      for (const l of ['de', 'en'] as const) {
        const tx = unitText(it, l);
        if (u.fx || u.from === 'boss') { expect(tx).toBe(tl(l, `u.${u.id}.fx`)); expect(tx!.split(' ').length, tx!).toBeLessThanOrEqual(9); } else expect(tx).toBeNull();
      }
    }
  });
  it('weniger Abklingzeit ist besser', () => {
    const s = withUnits('spark_back');
    expect(unitSheet(s, s.stash[3], 'back', 'de').rows.find((r) => r.key === 'dashCd')?.dir).toBe(1);
  });
});

describe('Rad: Schnellwahl als Daten (docs/plan/RINGMENU.md)', () => {
  it('acht Felder mit je acht Plätzen, jedes mit Namen und Text', () => {
    expect(RING_FIELDS.map((f) => f.id)).toEqual([...RING_FIELD_IDS]);
    const r = fresh().ring;
    for (const f of RING_FIELDS) { expect(r[f.id]).toHaveLength(RING_SIZE); expect(has('ring.' + f.id)).toBe(true); expect(has(`ring.${f.id}.desc`)).toBe(true); }
    expect(r.handR.slice(0, 3)).toEqual(['proto_blade', 'fist', 'proto_pulse']);
    expect(r.handL.slice(0, 3)).toEqual(['proto_pulse', 'fist', 'proto_blade']);
    expect(r.program.slice(0, 5)).toEqual(['ab0', 'ab1', 'ab2', 'ab3', null]);
    expect(r.guard.every((x) => x === null)).toBe(true);
  });
  it('der erste Fund einer Waffe nimmt einen freien Platz, der zweite nicht noch einen; Teile nie', () => {
    const s = withUnits('rust_edge', 'rust_edge', 'rivet_head');
    expect(s.ring.handR.filter((x) => x === 'rust_edge')).toHaveLength(1);
    expect(s.ring.handL).toContain('rust_edge');
    expect(s.ring.handR).not.toContain('rivet_head');
    // herausgenommen bleibt draussen, auch wenn noch ein Stück kommt
    const out = ringSet(s, 'handR', s.ring.handR.indexOf('rust_edge'), null);
    expect(pickupItem(out, unitItem('rust_edge')).save.ring.handR).not.toContain('rust_edge');
  });
  it('mehr als acht Waffen: der Rest bleibt an der Werkbank', () => {
    const s = withUnits(...UNITS.filter((u) => u.abilities).map((u) => u.id));
    expect(s.ring.handR.every((x) => x !== null)).toBe(true);
    expect(ringOptions(s, 'handR').length).toBeGreaterThan(RING_SIZE);
  });
  it('legen, tauschen, herausnehmen, zurücksetzen; Unbekanntes und geschlossene Felder ändern nichts', () => {
    const s = fresh();
    let r = ringSet(s, 'handR', 4, 'fist');
    expect(r.ring.handR.slice(0, 5)).toEqual(['proto_blade', null, 'proto_pulse', null, 'fist']);
    r = ringSet(r, 'handR', 0, 'fist');
    expect(r.ring.handR.slice(0, 5)).toEqual(['fist', null, 'proto_pulse', null, 'proto_blade']);
    r = ringSet(r, 'handR', 0, null);
    expect(r.ring.handR[0]).toBeNull();
    expect(s.ring.handR[0]).toBe('proto_blade');
    expect(ringReset(r).ring).toEqual(s.ring);
    for (const bad of [ringSet(s, 'handR', 0, 'rust_edge'), ringSet(s, 'handR', 9, 'fist'), ringSet(s, 'guard', 0, 'fist'), ringSet(s, 'program', 0, 'fist')]) expect(bad).toBe(s);
  });
});

describe('Spielstand Version 6: Werkbank (Teil 3.2, E-084)', () => {
  /** ein Stand in Version 5: ohne Wahl und ohne Rad */
  const v5 = (): Record<string, unknown> => {
    const s = JSON.parse(JSON.stringify(equip(withUnits('rust_edge', 'scatter_cannon', 'rivet_head'), 4, 'handR'))) as Record<string, unknown>;
    s.version = 5; delete s.ring; delete s.abPick;
    return s;
  };
  it('Umzug 5 -> 6: Standard aus den ausgerüsteten Händen, der Sammlung und den Fähigkeiten; sonst bleibt alles', () => {
    const raw = v5(), m = migrate(raw);
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.abPick).toEqual({});
    expect(m.ring.handR).toEqual(['rust_edge', 'fist', 'proto_blade', 'proto_pulse', 'scatter_cannon', null, null, null]);
    expect(m.ring.handL.slice(0, 2)).toEqual(['proto_pulse', 'fist']);
    expect(m.ring.program.slice(0, 4)).toEqual(['ab0', 'ab1', 'ab2', 'ab3']);
    expect(m.stash).toEqual(raw.stash);
    expect(m.builds).toEqual(raw.builds);
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
  it('eine eigene Wahl überlebt das Laden, Kaputtes fällt weg, ohne den Rest zu verlieren', () => {
    const s = chooseAbility(ringSet(withUnits('rust_edge'), 'handR', 5, 'fist'), 'handR', 1, 'leap_strike');
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
    const raw = JSON.parse(JSON.stringify(s));
    raw.abPick = { u1: ['quake', 'whirl_cut'], u99: ['whirl_cut', 'leap_strike'], handR: ['shock_palm', 'fist_flurry'], handL: ['shock_palm', 'shock_palm'], u2: 'x' };
    raw.ring.handR = ['fist', 'fist', 'nix', 7, 'proto_blade', 'shock_ram'];
    raw.ring.program = 'kaputt'; raw.ring.guard = ['fist'];
    const m = migrate(raw);
    expect(m.abPick).toEqual({ handR: ['shock_palm', 'fist_flurry'] });
    expect(m.ring.handR).toEqual(['fist', null, null, null, 'proto_blade', null, null, null]);
    expect(m.ring.program).toEqual(defaultRing(m).program);
    expect(m.ring.guard).toEqual(new Array(RING_SIZE).fill(null));
    expect(sanitizeRing(null, m)).toEqual(defaultRing(m));
  });
});
