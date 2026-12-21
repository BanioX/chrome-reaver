/**
 * Mastery in the menus (Zielbild R5, R6; Teil 3.3): the strip under the head of the sheet (level of the family, always
 * in sight), the small tree further down (five levels, the fork with its two buttons, free to change at any time) and
 * the chips of the result screen.
 */
import type { SaveDataV2 } from '../core/types';
import { MASTERY_MAX, masteryDef, type MasteryFamily } from '../data/mastery';
import { MASTERY_XP } from '../data/balance';
import { FORK_LEVEL, chooseFork, forkOf, levelOf, levelShare, masteryLevel, rewardAt } from '../core/mastery';
import { fmtNum, h } from './dom';
import { glyph } from './glyphs';
import { t } from '../i18n';

/** keyboard and pad can stop here to read (nav.ts) */
const READ = { 'data-nav': 'read', tabindex: -1 };
export const familyName = (f: MasteryFamily): string => t('w.' + f);
/** Five marks: done levels full, the running one filled by its share */
export function pips(xp: number): HTMLElement {
  const l = levelOf(xp);
  return h('span.ms-pips', ...Array.from({ length: MASTERY_MAX }, (_, i) => h('i' + (i < l ? '.on' : ''), i === l ? h('u', { style: `width:${Math.round(levelShare(xp) * 100)}%` }) : null)));
}
/** Short name of what a level gives (HUD, tree) */
export function rewardName(f: MasteryFamily, lvl: number, fork: 'a' | 'b' = 'a'): string {
  const r = rewardAt(f, lvl);
  return r.t === 'ability' ? t(`ab.${r.id}.name`) : r.t === 'mod' ? t(`ms.${r.mod.id}`) : r.t === 'fork' ? t(`ms.${r[fork].id}`) : t(`ms.${r.id}`);
}
function rewardText(f: MasteryFamily, lvl: number): string {
  const r = rewardAt(f, lvl);
  return r.t === 'ability' ? t(`ab.${r.id}.desc`) : r.t === 'mod' ? t(`ms.${r.mod.id}.d`) : r.t === 'fork' ? t('ms.fork.d') : t(`ms.${r.id}.d`);
}
export function masteryStrip(s: SaveDataV2, f: MasteryFamily): HTMLElement {
  const xp = s.mastery[f]?.xp ?? 0, open = levelOf(xp) >= FORK_LEVEL && !s.mastery[f]?.fork;
  return h('div.ms-strip', { 'data-family': f, 'data-level': levelOf(xp) }, h('b', t('ms.level', { f: familyName(f), n: levelOf(xp) })), pips(xp), open ? h('button.ms-open', { 'data-key': 'ms-open', onclick: (e) => toFork(e.currentTarget as HTMLElement, f, forkOf(s, f)) }, t('ms.open')) : null);
}
/** The marked strip leads to the fork: scroll there, the focus on the active branch */
function toFork(from: HTMLElement, f: MasteryFamily, pick: 'a' | 'b'): void {
  const b = from.closest('.sheet')?.querySelector<HTMLElement>(`[data-key=fork-${f}-${pick}]`);
  b?.scrollIntoView({ block: 'center' }); b?.focus({ preventScroll: true });
}
/** The tree of the family: values so far, the way to the next level, one row per level, the fork as two buttons */
export function masteryTree(s: SaveDataV2, f: MasteryFamily, set?: (next: SaveDataV2) => void): HTMLElement {
  const xp = s.mastery[f]?.xp ?? 0, lvl = masteryLevel(s, f), g = masteryDef(f).grow, pick = forkOf(s, f);
  const rows = [2, 3, 4, 5].map((n) => {
    const on = n <= lvl, r = rewardAt(f, n);
    const head = h('span.ms-n' + (on ? '.on' : ''), on ? glyph('check', 9) : null, String(n));
    if (r.t !== 'fork') return h('div.ms-lv' + (on ? '.on' : '') + (r.t === 'ability' ? '.ab' : ''), { 'data-lvl': n, ...READ }, head, h('div.abtx', h('b', (r.t === 'ability' ? t('ms.ability') + ' ' : r.t === 'ender' ? t(g.k === 'dmg' && f !== 'fist' ? 'ms.last' : 'ms.ender') + ' ' : '') + rewardName(f, n)), h('small', rewardText(f, n))));
    return h('div.ms-fork' + (on ? '.on' : ''), { 'data-lvl': n }, head, h('div.ms-ab', ...(['a', 'b'] as const).map((k) =>
      h('button.btn.ms-pick' + (on && pick === k ? '.on' : ''), {
        'data-key': `fork-${f}-${k}`, 'data-act': 'fork', disabled: !on || !set, 'aria-pressed': String(on && pick === k),
        onclick: () => set?.(chooseFork(s, f, k)),
      }, h('b', t(`ms.${r[k].id}`)), h('small', t(`ms.${r[k].id}.d`))))));
  });
  return h('div.sh-ms',
    h('small.sh-t', t('ms.title', { f: familyName(f) })),
    h('div.ms-bar', READ, pips(xp), h('small', lvl >= MASTERY_MAX ? t('ms.max') : t('ms.next', { n: lvl + 1, a: fmtNum(Math.floor(xp)), b: fmtNum(MASTERY_XP[lvl]) })),
      h('small.ms-grow', t('ms.grow.' + g.k, { v: Math.round(g.v * (lvl - 1) * 100) }))),
    ...rows);
}
/** One chip per family used in a mission: level, marks, and «Stufe auf» when it rose */
export function masteryChips(list: readonly { family: MasteryFamily; from: number; to: number }[]): HTMLElement | null {
  return list.length ? h('div.res-ms', ...list.map((m) => { const up = levelOf(m.to) > levelOf(m.from); return h('div.ms-chip' + (up ? '.rose' : ''), { 'data-family': m.family }, h('b', t('ms.level', { f: familyName(m.family), n: levelOf(m.to) })), pips(m.to), up ? h('em', t('ms.up')) : null); })) : null;
}
