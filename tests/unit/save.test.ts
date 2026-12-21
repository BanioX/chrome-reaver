import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateItem } from '../../src/core/items';
import { fresh, migrate, migrateSettings, freshSettings, SAVE_VERSION, SETTINGS_VERSION } from '../../src/core/save';

describe('Spielstand', () => {
  it('Version 3, neuer Stand hat Startwerte', () => {
    expect(SAVE_VERSION).toBe(3);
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
    expect(s.flags).toEqual({ firstMission: 0, firstLegend: 0 });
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
    expect(m.shards).toBe(0);
  });
  it('Rundreise: speichern und laden ergibt denselben Stand', () => {
    const s = fresh(2);
    s.pity = { 'sig:mahlwerk': 2 };
    s.kills = { gunner: 4 };
    s.stash.push({ uid: 9, base: 'hammer', slot: 'melee', maker: 'nivex', rarity: 'legendary', gs: 7, quality: 88,
      props: [{ id: 'p_melee_dmg', roll: 0.4 }], abilities: ['quake', 'leap_smash'], legend: { id: 'beam_ender', tier: 3 }, locked: true });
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
    expect(m.flags).toEqual({ firstMission: 1, firstLegend: 0 });
    expect(m.rank.melee).toBe(3);
    expect('flying' in m.rank).toBe(false);
    expect(m.stash.map((i) => i.uid)).toEqual([1, 2, 3, 8]);
    const it = m.stash[3];
    expect(validateItem(it)).toEqual([]);
    expect(it.maker).toBe('ferrox');
    expect(it.gs).toBe(1);
    expect(it.quality).toBe(100);
    expect(it.props).toEqual([{ id: 'p_melee_dmg', roll: 1 }]);
    expect(it.abilities).toEqual(['whirl_cut']);
    expect(it.legend).toBeUndefined();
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
    expect(m.version).toBe(3);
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
