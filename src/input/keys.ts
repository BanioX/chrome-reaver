/** Tastenbelegung (reine Daten, auch für den Spielstand): Aktion → Codes (KeyboardEvent.code, Mouse0..2) */
export type Action = 'up' | 'down' | 'left' | 'right' | 'attack' | 'fire' | 'launcher' | 'slam' | 'dash' | 'interact' | 'ab1' | 'ab2' | 'ab3' | 'ab4' | 'ult' | 'rotL' | 'rotR' | 'pause' | 'debug';
export const ACTIONS: Action[] = ['up', 'down', 'left', 'right', 'attack', 'fire', 'launcher', 'slam', 'dash', 'interact', 'ab1', 'ab2', 'ab3', 'ab4', 'ult', 'rotL', 'rotR', 'pause', 'debug'];
export const DEFAULT_KEYS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  attack: ['Mouse0', 'KeyJ'], fire: ['Mouse2', 'KeyK'], launcher: ['KeyV', 'Mouse1'], slam: ['KeyB'], dash: ['Space', 'ShiftLeft'],
  interact: ['KeyC'], ab1: ['KeyQ'], ab2: ['KeyE'], ab3: ['KeyR'], ab4: ['KeyF'], ult: ['KeyX'], rotL: ['Comma'], rotR: ['Period'], pause: ['Escape', 'KeyP'], debug: ['F3'],
};
/** Gamepad (Standard-Belegung): Knopf-Index je Aktion */
export const PAD: Partial<Record<Action, number[]>> = {
  attack: [2], fire: [7], dash: [0], launcher: [12], slam: [13], interact: [6], ab1: [3], ab2: [1], ab3: [4], ab4: [5],
  rotL: [14], rotR: [15], pause: [9, 8],
};
/** Ult on the gamepad: L3 + R3 together (design 6) */
export const PAD_ULT: readonly number[] = [10, 11];
/** Short labels of the standard gamepad buttons (index = button) */
export const PAD_LABEL: readonly string[] = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Sel', 'Start', 'L3', 'R3', '\u2191', '\u2193', '\u2190', '\u2192'];
/** Pad label of an action ('' when it has none) */
export function padLabel(a: Action): string {
  if (a === 'ult') return 'L3+R3';
  const b = PAD[a];
  return b ? PAD_LABEL[b[0]] ?? '' : '';
}

/**
 * The binding a hint names for an action: the one the player used last (key or mouse button), else the first one
 * (playtest 2: a player on J and K must not read the mouse buttons).
 */
export function shownBinding(binds: readonly string[], last?: string): string {
  return last && binds.includes(last) ? last : binds[0] ?? '';
}
/** Remember `code` as the last used binding of every action it is bound to */
export function noteUse(keys: Record<string, readonly string[]>, code: string, last: Partial<Record<string, string>>): void {
  for (const a in keys) if (keys[a].includes(code)) last[a] = code;
}

/** Kurzname einer Taste für Anzeige (Maustasten liefert die Oberfläche übersetzt) */
export function keyLabel(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  const map: Record<string, string> = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: '␣', Escape: 'Esc', Tab: 'Tab', Enter: '⏎', Backspace: '⌫',
    ShiftLeft: '⇧', ShiftRight: '⇧ R', ControlLeft: 'Strg', ControlRight: 'Strg R', AltLeft: 'Alt', AltRight: 'AltGr', CapsLock: '⇪',
    Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Backslash: '\\',
  };
  return map[code] ?? code;
}
/** Taste neu belegen: an Platz i der Aktion; dieselbe Taste wird bei anderen Aktionen entfernt (kein Doppel) */
export function rebind(keys: Record<Action, string[]>, action: Action, i: number, code: string): void {
  for (const a of ACTIONS) if (a !== action) keys[a] = keys[a].filter((c) => c !== code);
  const list = keys[action].slice();
  while (list.length <= i) list.push('');
  list[i] = code;
  keys[action] = list.filter((c, k) => c || k < 2).filter((c, k, arr) => !c || arr.indexOf(c) === k);
}
