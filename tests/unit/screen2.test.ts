import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYS, noteUse, shownBinding } from '../../src/input/keys';

/** Playtest 2, S3: a hint names the binding the player used last for that action, else the first one */
describe('Hinweis nennt die benutzte Taste', () => {
  it('ohne Benutzung: die erste Belegung', () => {
    expect(shownBinding(DEFAULT_KEYS.attack)).toBe('Mouse0');
    expect(shownBinding(DEFAULT_KEYS.fire, undefined)).toBe('Mouse2');
    expect(shownBinding([])).toBe('');
  });
  it('nach J und K: J und K statt der Maustasten', () => {
    const last: Partial<Record<string, string>> = {};
    noteUse(DEFAULT_KEYS, 'KeyJ', last);
    noteUse(DEFAULT_KEYS, 'KeyK', last);
    expect(shownBinding(DEFAULT_KEYS.attack, last.attack)).toBe('KeyJ');
    expect(shownBinding(DEFAULT_KEYS.fire, last.fire)).toBe('KeyK');
    // other actions are untouched
    expect(last.dash).toBeUndefined();
  });
  it('die zuletzt benutzte gilt: zurück zur Maus', () => {
    const last: Partial<Record<string, string>> = {};
    noteUse(DEFAULT_KEYS, 'KeyJ', last);
    noteUse(DEFAULT_KEYS, 'Mouse0', last);
    expect(shownBinding(DEFAULT_KEYS.attack, last.attack)).toBe('Mouse0');
  });
  it('eine nicht mehr belegte Taste wird nicht genannt (neu belegt)', () => {
    expect(shownBinding(['Mouse0', 'KeyH'], 'KeyJ')).toBe('Mouse0');
  });
  it('ungebundene Tasten ändern nichts', () => {
    const last: Partial<Record<string, string>> = {};
    noteUse(DEFAULT_KEYS, 'KeyZ', last);
    expect(Object.keys(last)).toEqual([]);
  });
});
