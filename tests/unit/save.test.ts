import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateItem } from '../../src/core/items';
import { unitItem } from '../../src/core/units';
import { fresh, migrate, migrateSettings, freshSettings, SAVE_VERSION, SETTINGS_VERSION } from '../../src/core/save';

describe('Spielstand', () => {
  it('Version 6, neuer Stand hat Startwerte', () => {
    expect(SAVE_VERSION).toBe(6);
    const s = fresh(1, 'hard');
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.slot).toBe(1);
    expect(s.difficulty).toBe('hard');
    expect(s.name).toBe('Null');
    expect(s.credits).toBe(0);
    expect(s.scrap).toBe(0);
    expect(s.last).toBeNull();
  });
  it('Müll und leere Eingaben ergeben einen frischen Stand', () => {
    expect(migrate(null).version).toBe(SAVE_VERSION);
    expect(migrate('kaputt').name).toBe('Null');
    expect(migrate({ difficulty: 'unbekannt' }).difficulty).toBe('normal');
  });
  it('Stand ohne neue Felder wird ergänzt, Fortschritt bleibt', () => {
    const old = { version: 1, credits: 1234, scrap: 5, stats: { kills: 50 } };
    const m = migrate(old, 2);
    expect(m.credits).toBe(1234);
    expect(m.scrap).toBe(5);
    expect(m.slot).toBe(2);
    expect(m.stats.kills).toBe(50);
    expect(m.stats.runs).toBe(0);
  });
  it('Einstellungen: fehlende Tasten werden ergänzt', () => {
    const s = migrateSettings({ version: SETTINGS_VERSION, music: 0.2, keys: { attack: ['KeyK'] } });
    expect(s.music).toBe(0.2);
    expect(s.keys.attack).toEqual(['KeyK']);
    expect(s.keys.dash).toEqual(freshSettings().keys.dash);
  });
  it('Einstellungen vor Version 3: eigene Tasten bleiben, Konflikte mit der neuen Belegung fallen weg', () => {
    const s = migrateSettings({ version: 2, music: 0.4, keys: { dash: ['Space', 'Mouse2'], interact: ['KeyF'], up: ['KeyI', 'ArrowUp'], attack: ['Mouse0', 'KeyH'] } });
    expect(s.keys.dash).not.toContain('Mouse2');
    expect(s.keys.dash).toContain('Space');
    expect(s.keys.fire).toContain('Mouse2');
    expect(s.keys.interact).toEqual(freshSettings().keys.interact);
    expect(s.keys.ab4).toContain('KeyF');
    expect(s.keys.up).toEqual(['KeyI', 'ArrowUp']);
    expect(s.keys.attack).toEqual(['Mouse0', 'KeyH']);
    expect(s.keys.ab1).toEqual(freshSettings().keys.ab1);
    expect(s.music).toBe(0.4);
    // keine Taste liegt doppelt
    const all = Object.values(s.keys).flat().filter((c) => c);
    expect(new Set(all).size).toBe(all.length);
  });
  it('Einstellungen Version 3 → 4: neue Schalter mit Standardwert', () => {
    const s = migrateSettings({ version: 3, keys: { fire: ['Mouse2'] } });
    expect(s.autoCharged).toBe(true);
    expect(s.autoFire).toBe(false);
    expect(s.rumble).toBe(true);
    expect(s.keys.fire).toEqual(['Mouse2']);
  });
  it('Einstellungen Version 1 → 2: alter Regen-Schalter fällt weg, der Rest bleibt', () => {
    const s = migrateSettings({ version: 1, rain: false, lights: false, music: 0.3 });
    expect(s.version).toBe(SETTINGS_VERSION);
    expect(SETTINGS_VERSION).toBe(6);
    expect('rain' in s).toBe(false);
    expect(s.lights).toBe(false);
    expect(s.music).toBe(0.3);
  });
  it('Einstellungen Version 4 → 5: Ziel-Linien der Gegner neu und aus, eine Wahl bleibt (E-077)', () => {
    expect(freshSettings().aimLines).toBe(false);
    const s = migrateSettings({ version: 4, music: 0.5, colorblind: true });
    expect(s.version).toBe(SETTINGS_VERSION);
    expect(s.aimLines).toBe(false);
    expect(s.colorblind).toBe(true);
    expect(migrateSettings({ version: 5, aimLines: true }).aimLines).toBe(true);
    expect(migrateSettings({ version: 5, aimLines: 'ja' }).aimLines).toBe(false);
  });
  it('Einstellungen Version 5 → 6 (Teil 2.4): Auto-Hilfsziel aus, Wegweiser an, Autopilot aus, Fähigkeiten-Knopf 0', () => {
    const f = freshSettings();
    expect([f.autoTarget, f.guide, f.autopilot, f.touchAbility, f.autoFire]).toEqual([false, true, false, 0, false]);
    const s = migrateSettings({ version: 5, music: 0.4, aimLines: true, autoFire: true });
    expect(s.version).toBe(6);
    expect([s.autoTarget, s.guide, s.autopilot, s.touchAbility]).toEqual([false, true, false, 0]);
    // earlier choices stay
    expect(s.music).toBe(0.4); expect(s.aimLines).toBe(true); expect(s.autoFire).toBe(true);
    // stored choices stay, broken values fall back
    const k = migrateSettings({ version: 6, autoTarget: true, guide: false, autopilot: true, touchAbility: 3 });
    expect([k.autoTarget, k.guide, k.autopilot, k.touchAbility]).toEqual([true, false, true, 3]);
    const b = migrateSettings({ version: 6, autoTarget: 'ja', guide: 1, touchAbility: 9 });
    expect([b.autoTarget, b.guide, b.touchAbility]).toEqual([false, true, 0]);
  });
});

describe('Spielstand Version 2 (Design 1.8)', () => {
  const v1 = JSON.parse(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'));
  it('fresh(): Startbau als echte Gegenstaende im Lager, in Bau 0 angelegt', () => {
    const s = fresh();
    expect(s.stash.map((i) => i.base)).toEqual(['blade', 'pulse', 'reactor_mk1']);
    for (const it of s.stash) expect(validateItem(it)).toEqual([]);
    expect(s.stash[0].abilities).toEqual(['whirl_cut', 'storm_thrust']);
    expect(s.stash[1].abilities).toEqual(['burst_volley', 'stasis_mine']);
    expect(s.builds.length).toBe(5);
    expect(s.builds[0].equip).toEqual({ handR: 1, handL: 2, core: 3 });
    expect(s.nextUid).toBe(4);
    expect(s.flags).toEqual({ firstMission: 0 });
    // Teil 3.1b: a find is only uid and unit (plus copies of base, slot, maker, abilities)
    expect(s.stash[0]).toEqual({ ...unitItem('proto_blade'), uid: 1 });
    expect(s.run).toBeNull();
  });
  it('Umzug aus Version 1 (Fixture): Fortschritt bleibt, Startbau kommt dazu', () => {
    const m = migrate(v1, 1);
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.slot).toBe(1);
    expect(m.name).toBe('Rost');
    expect(m.difficulty).toBe('hard');
    expect(m.credits).toBe(1234);
    expect(m.scrap).toBe(56);
    expect(m.stats.kills).toBe(321);
    expect(m.last?.rank).toBe('A');
    expect(m.stash.length).toBe(3);
    expect(m.builds[0].equip.handR).toBe(1);
    expect('shards' in m).toBe(false);
  });
  it('Rundreise: speichern und laden ergibt denselben Stand', () => {
    const s = fresh(2);
    s.sigMiss = { 'sig:mahlwerk': 2 };
    s.kills = { gunner: 4 };
    s.stash.push({ ...unitItem('shock_ram'), uid: 9, seen: true });
    s.nextUid = 10;
    const back = migrate(JSON.parse(JSON.stringify(s)), 2);
    expect(back).toEqual(s);
  });
  it('Kaputter Stand: falsche Typen, unbekannte Ids und Verweise werden bereinigt', () => {
    const s = JSON.parse(JSON.stringify(fresh()));
    s.credits = 'viel'; s.scrap = -5; s.activeBuild = 99; s.kills = { a: 'x', b: 3 }; s.flags = { firstMission: 1 };
    s.rank = { melee: 3, flying: 9 };
    s.stash.push({ uid: 7, base: 'unbekannt', slot: 'melee' });
    s.stash.push({ uid: 8, base: 'blade', slot: 'melee', maker: 'weg', rarity: 'rare', gs: 0, quality: 140,
      props: [{ id: 'p_alt', roll: 0.5 }, { id: 'p_melee_dmg', roll: 2 }], abilities: ['whirl_cut', 'gibts_nicht', 'whirl_cut'], legend: { id: 'beam_ender', tier: 9 } });
    s.stash.push({ uid: 8, base: 'hammer' });
    s.stash.push('kaputt');
    s.builds[1] = { name: 'B', frame: 'nix', equip: { melee: 7, ranged: 1, legs: 8 }, cores: [] };
    s.builds[2] = null;
    s.nextUid = 2;
    s.run = { node: 3 };
    const m = migrate(s);
    expect(m.credits).toBe(0);
    expect(m.scrap).toBe(0);
    expect(m.activeBuild).toBe(4);
    expect(m.kills).toEqual({ b: 3 });
    expect(m.flags).toEqual({ firstMission: 1 });
    // stray keys of the old dice never come back (Teil 3.1b)
    expect('rank' in m).toBe(false);
    expect(m.stash.map((i) => i.uid)).toEqual([1, 2, 3, 8]);
    const it = m.stash[3];
    expect(validateItem(it)).toEqual([]);
    // Teil 3.1a: a broken blade with gs 0 becomes the fixed unit of the starter blade, with exactly its values
    expect(it).toEqual({ ...unitItem('proto_blade'), uid: 8 });
    expect(m.builds[1].equip).toEqual({});
    expect(m.builds[1].frame).toBe('shade');
    expect(m.builds[2].equip).toEqual({});
    expect(m.nextUid).toBe(9);
    expect(m.run).toBeNull();
  });
});

describe('Spielstand Version 3: zwei Hände (Zielbild R1)', () => {
  /** Ein Stand in Version 2: Bau 0 mit Klinge (melee), Pulsgewehr (ranged) und Kern, Bau 1 mit zweiter Klinge */
  const v2 = (): Record<string, unknown> => {
    const s = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown> & { stash: { uid: number }[]; builds: unknown[] };
    s.version = 2;
    s.stash.push({ ...JSON.parse(JSON.stringify(s.stash[0])), uid: 4 });
    s.builds[0] = { name: 'Alt', frame: 'shade', equip: { melee: 1, ranged: 2, core: 3 }, cores: [] };
    s.builds[1] = { name: '', frame: 'shade', equip: { melee: 4, ranged: 1 }, cores: [] };
    s.nextUid = 5;
    return s;
  };
  it('Umzug 2 -> 3: alte Nahkampfwaffe in die rechte, alte Fernkampfwaffe in die linke Hand', () => {
    const m = migrate(v2());
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.builds[0].equip).toEqual({ handR: 1, handL: 2, core: 3 });
    expect(m.builds[0].name).toBe('Alt');
    // Version 2 erlaubte im Platz ranged nur Fernkampfwaffen: eine Klinge dort fällt weg, die Hand bleibt leer (Faust)
    expect(m.builds[1].equip).toEqual({ handR: 4 });
    expect(m.stash.length).toBe(4);
  });
  it('Version 3: jede Waffe in jeder Hand, zweimal dieselbe Art, ein Gegenstand nur einmal je Bau', () => {
    const s = JSON.parse(JSON.stringify(migrate(v2())));
    s.builds[2] = { name: 'Zwei Klingen', frame: 'shade', equip: { handR: 1, handL: 4 }, cores: [] };
    s.builds[3] = { name: 'Getauscht', frame: 'shade', equip: { handR: 2, handL: 1, melee: 4, head: 1 }, cores: [] };
    s.builds[4] = { name: 'Doppelt', frame: 'shade', equip: { handR: 1, handL: 1 }, cores: [] };
    const m = migrate(s);
    expect(m.builds[2].equip).toEqual({ handR: 1, handL: 4 });
    // alte Schlüssel gelten ab Version 3 nicht mehr, und eine Klinge passt nicht auf den Kopf
    expect(m.builds[3].equip).toEqual({ handR: 2, handL: 1 });
    expect(m.builds[4].equip).toEqual({ handR: 1 });
  });
  it('Rundreise nach dem Umzug bleibt gleich', () => {
    const m = migrate(v2());
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
});

describe('Spielstand Version 4: feste Einheiten (Teil 3.1a, R13)', () => {
  /** Ein Stand in Version 3 mit gewürfelten Funden, Doppelten, Rang, Sternkernen und alten Währungen */
  const v3 = (): Record<string, unknown> => {
    const s = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown> & { stash: Record<string, unknown>[]; builds: Record<string, unknown>[] };
    s.version = 3;
    const blade = (uid: number, gs: number) => ({ uid, base: 'blade', slot: 'melee', maker: 'ferrox', rarity: 'rare', gs, quality: 77,
      props: [{ id: 'p_crit_chance', roll: 0.9 }, { id: 'p_attack_speed', roll: 0.8 }], abilities: ['blade_wave', 'leap_strike'] });
    const head = (uid: number) => ({ uid, base: 'ferrox_head', slot: 'head', maker: 'ferrox', rarity: 'legendary', gs: 6, quality: 90,
      props: [{ id: 'p_armor', roll: 1 }], legend: { id: 'crit_mark', tier: 4 } });
    s.stash.push(blade(4, 5), blade(5, 6), blade(6, 7), head(7), head(8), { uid: 9, base: 'chip_alt', slot: 'chip', maker: 'ferrox' });
    s.builds[0] = { name: 'Alt', frame: 'shade', equip: { handR: 6, handL: 2, core: 3, head: 8, chip: 9 }, cores: [5] };
    s.builds[1] = { name: '', frame: 'shade', equip: { handR: 4, handL: 5 }, cores: [] };
    s.rank = { melee: 4, head: 2 };
    s.starcores = [{ uid: 20, id: 'x', stars: 3, rank: 2 }];
    s.archive = { crit_mark: 4 };
    s.pity = { legendRare: 3, 'sig:mahlwerk': 1 };
    s.scrap = 10; s.blanks = 2; s.shards = 5; s.dust = 3;
    s.nextUid = 10;
    return s;
  };
  it('Umzug 3 -> 4: jeder Fund wird zur nächsten festen Einheit, Bauten zeigen auf dieselben Funde', () => {
    const m = migrate(v3());
    expect(m.version).toBe(SAVE_VERSION);
    for (const it of m.stash) { expect(validateItem(it)).toEqual([]); expect(it.unit).toBeTruthy(); expect('legend' in it).toBe(false); }
    // die Klingen mit GS über 1 werden zur Rostschneide, mit genau ihren Werten
    expect(m.stash.find((i) => i.uid === 6)).toEqual({ ...unitItem('rust_edge'), uid: 6 });
    expect(m.stash.find((i) => i.uid === 1)).toEqual({ ...unitItem('proto_blade'), uid: 1 });
    expect(m.stash.find((i) => i.uid === 8)?.unit).toBe('rivet_head');
    expect(m.builds[0].equip).toEqual({ handR: 6, handL: 2, core: 3, head: 8 });
    expect(m.builds[1].equip).toEqual({ handR: 4, handL: 5 });
    expect('cores' in m.builds[0]).toBe(false);
  });
  it('Umzug 3 -> 4: Doppelte über der Grenze, Sekundärteile und was wegfällt werden Schrott', () => {
    const m = migrate(v3());
    const n = (u: string): number => m.stash.filter((i) => i.unit === u).length;
    // drei Rostschneiden, alle drei in einem Bau ausgerüstet: sie bleiben (Ausgerüstetes geht nie verloren)
    expect(n('rust_edge')).toBe(3);
    // zwei Nietköpfe: der ausgerüstete bleibt, der andere wird Schrott
    expect(n('rivet_head')).toBe(1);
    expect(m.stash.some((i) => i.uid === 8)).toBe(true);
    expect(m.stash.some((i) => i.uid === 9)).toBe(false);
    // Schrott: 10 alt + Sekundärteil (4) + Kopf über der Grenze (4) + Leerkerne, Splitter, Kernstaub 1:1 (2 + 5 + 3)
    expect(m.scrap).toBe(10 + 4 + 4 + 10);
    for (const k of ['blanks', 'shards', 'dust', 'rank', 'starcores', 'archive', 'pity', 'maxGs']) expect(k in m, k).toBe(false);
    // version 4 cleared the pity of version 3, the signature misses with it
    expect(m.sigMiss).toEqual({});
    expect(m.nextUid).toBe(10);
  });
  it('Rundreise nach dem Umzug bleibt gleich, und ein zweiter Umzug ändert nichts', () => {
    const m = migrate(v3());
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
});

describe('Spielstand Version 5: alter Würfel weg (Teil 3.1b)', () => {
  /** Ein Stand in Version 4: Funde mit Einheit und den toten Feldern des Würfels, Pity der Signatur, Kern-Plätze */
  const v4 = (): Record<string, unknown> => {
    const s = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown> & { stash: Record<string, unknown>[]; builds: Record<string, unknown>[] };
    s.version = 4;
    s.stash = s.stash.map((it) => ({ ...it, rarity: 'normal', gs: 1, quality: 50, props: [{ id: 'p_posture_dmg', roll: 0.6 }] }));
    s.stash.push({ uid: 4, unit: 'press_bolt', base: 'hammer', slot: 'melee', maker: 'ferrox', rarity: 'normal', gs: 3, quality: 60, props: [], abilities: ['quake', 'leap_smash'], seen: true });
    s.builds = s.builds.map((b) => ({ ...b, cores: [] }));
    s.builds[0].equip = { handR: 4, handL: 2, core: 3 };
    s.rank = { melee: 0, ranged: 0 }; s.starcores = []; s.archive = {};
    s.pity = { 'sig:mahlwerk': 2, legendRare: 0 };
    s.blanks = 0; s.shards = 0; s.dust = 0; s.maxGs = 3;
    s.flags = { firstMission: 1, firstLegend: 1 };
    s.nextUid = 5;
    return s;
  };
  it('Umzug 4 -> 5: Funde nur noch uid und Einheit, Fehlversuche der Signatur bleiben, tote Felder weg', () => {
    const m = migrate(v4());
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.stash.find((i) => i.uid === 4)).toEqual({ ...unitItem('press_bolt'), uid: 4, seen: true });
    expect(m.stash.find((i) => i.uid === 1)).toEqual({ ...unitItem('proto_blade'), uid: 1 });
    for (const it of m.stash) for (const k of ['rarity', 'gs', 'quality', 'props']) expect(k in it, k).toBe(false);
    expect(m.builds[0].equip).toEqual({ handR: 4, handL: 2, core: 3 });
    for (const b of m.builds) expect('cores' in b).toBe(false);
    expect(m.sigMiss).toEqual({ 'sig:mahlwerk': 2 });
    for (const k of ['blanks', 'shards', 'dust', 'rank', 'starcores', 'archive', 'pity', 'maxGs']) expect(k in m, k).toBe(false);
    expect(m.flags).toEqual({ firstMission: 1 });
    expect(m.nextUid).toBe(5);
  });
  it('Rundreise nach dem Umzug bleibt gleich', () => {
    const m = migrate(v4());
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
});
