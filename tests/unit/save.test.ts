import { describe, expect, it } from 'vitest';
import { fresh, migrate, migrateSettings, freshSettings, SAVE_VERSION, SETTINGS_VERSION } from '../../src/core/save';

describe('Spielstand', () => {
  it('Version 1, neuer Stand hat Startwerte', () => {
    expect(SAVE_VERSION).toBe(1);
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
    const s = migrateSettings({ music: 0.2, keys: { attack: ['KeyK'] } });
    expect(s.music).toBe(0.2);
    expect(s.keys.attack).toEqual(['KeyK']);
    expect(s.keys.dash).toEqual(freshSettings().keys.dash);
  });
  it('Einstellungen Version 1 → 2: alter Regen-Schalter fällt weg, der Rest bleibt', () => {
    const s = migrateSettings({ version: 1, rain: false, lights: false, music: 0.3 });
    expect(s.version).toBe(SETTINGS_VERSION);
    expect(SETTINGS_VERSION).toBe(2);
    expect('rain' in s).toBe(false);
    expect(s.lights).toBe(false);
    expect(s.music).toBe(0.3);
  });
});
