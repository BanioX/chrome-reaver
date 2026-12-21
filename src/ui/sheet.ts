/**
 * The one sheet (Zielbild R6, Teil 3.2): every unit, whatever it is, is shown in the same order: picture, name, kind
 * and maker, what it does to your strength, its effect, its abilities, its values. Differences stand in the data
 * (src/core/bench.ts), never in the layout. Read top down: the first three lines are enough to decide.
 */
import type { UnitSheet, SheetRow } from '../core/bench';
import { abilityOptions, chooseAbility } from '../core/bench';
import { carriersOf } from '../core/abpick';
import { abilityLevel } from '../core/mastery';
import type { HandSlot, Item, SaveDataV2, StatId } from '../core/types';
import { ABILITY_KINDS } from '../core/types/mods';
import { groundFrame } from '../render/cast';
import { castUrl, compiledKind, deltaStr, effectText, fmtDmg, glowOf, unitTag, zeroDelta } from './itemui';
import { findBase } from '../data/bases';
import { unitImg } from './pics/pics';
import { h, toast } from './dom';
import { glyph } from './glyphs';
import { t } from '../i18n';
import { fitted } from './fit';
import { masteryStrip, masteryTree } from './mastery';
import { masteryFamilyOf } from '../data/mastery';

/** Large picture of an item; null = the fist (the arms that are worn, else the bare frame) */
export function unitPicture(it: Pick<Item, 'base' | 'slot' | 'maker'> | null, size: number, armsMaker?: string): HTMLElement {
  const kind = !it ? 'fist' : it.slot === 'melee' || it.slot === 'ranged' ? findBase(it.base)?.model ?? it.base : it.slot;
  return h('span.upbox', { 'data-r': it ? glowOf(it) : 'normal', style: `width:${size}px;height:${size}px` },
    unitImg(kind, it?.maker ?? armsMaker ?? 'frame', !!it && glowOf(it) === 'signature',
      castUrl(groundFrame(kind === 'fist' ? 'arms' : kind, it?.maker ?? armsMaker ?? 'nivex', 1))));
}
export const unitName = (it: Pick<Item, 'unit'> | null): string => (it ? t('u.' + it.unit) : t('w.fist'));
/** Power change of the whole build: arrow, colour and number */
export function powerBadge(pct: number): HTMLElement {
  const cls = pct > 0 ? '.up' : pct < 0 ? '.down' : '.same';
  return h('span.pw' + cls, h('b', (pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : '= ') + pct + ' %'), h('small', t('card.power')));
}
export const abilityGlyph = (id: string, size = 27): HTMLElement => glyph('ab-' + (ABILITY_KINDS[compiledKind(id)] ?? 'blast'), size);

function valueRow(r: SheetRow): HTMLElement | null {
  const weapon = r.kind === 'weapon', id = r.key as StatId;
  const show = (v: number): string => (weapon ? fmtDmg(v) : v === 0 ? '–' : deltaStr(id, 0, v));
  const d = r.was === null ? 0 : r.value - r.was;
  const diff = r.was === null ? '' : weapon ? (Math.abs(d) < 0.05 ? '' : (d > 0 ? '+' : '-') + fmtDmg(Math.abs(d))) : zeroDelta(deltaStr(id, 0, d)) ? '' : deltaStr(id, 0, d);
  // a value that rounds to nothing on both sides says nothing
  if (!weapon && !diff && (r.value === 0 || zeroDelta(deltaStr(id, 0, r.value)))) return null;
  const cls = !diff || !r.dir ? '' : r.dir > 0 ? '.up' : '.down';
  return h('div.vrow', { 'data-v': r.key }, h('span', weapon ? t('card.w.' + r.key) : t('stat.' + id)), h('b', show(r.value)), h('i' + (cls || '.same'), diff ? (r.dir > 0 ? '▲ ' : '▼ ') + diff : ''));
}

export interface SheetOpts {
  save: SaveDataV2;
  sheet: UnitSheet;
  /** buttons under the sheet */
  acts?: (HTMLElement | null)[];
  armsMaker?: string;
  /** the abilities can be chosen here (the weapon or fist lies in this hand) */
  /** stores a changed save (the fork of the mastery); without it the tree only shows */
  set?(next: SaveDataV2): void;
  choose?: { hand: HandSlot; set(next: SaveDataV2): void };
}
/** Two rows, one per button of the hand: the active ability with its text, beside it the family to choose from */
function chooser(o: SheetOpts): HTMLElement[] {
  const { hand, set } = o.choose!, opts = abilityOptions(o.save, hand);
  return ([0, 1] as const).map((idx) => {
    const on = opts.find((x) => x.at === idx);
    return h('div.abrow', { 'data-ab': idx },
      h('div.abtx', h('b', on ? t(`ab.${on.id}.name`) : '–'), h('small', on ? t(`ab.${on.id}.desc`) : '')),
      h('div.abopts', ...opts.map((x) => {
        const other = x.at >= 2, name = t(`ab.${x.id}.name`);
        return h('button.btn.abbtn' + (x.at === idx ? '.on' : '') + (x.unlocked ? '' : '.locked') + (x.at >= 0 && x.at !== idx ? '.used' : ''), {
          'data-key': `ab-${idx}-${x.id}`, 'data-act': 'ability', 'aria-pressed': String(x.at === idx), 'aria-label': name, title: name,
          onclick: () => {
            if (!x.unlocked) { const ms = abilityLevel(x.id); toast(t('bench.abLocked', { a: name, u: carriersOf(x.id).map((u) => t('u.' + u)).join(' / ') + (ms ? ' ' + t('bench.abMastery', { n: ms.level }) : '') })); return; }
            const next = chooseAbility(o.save, hand, idx, x.id);
            if (next === o.save) return;
            if (other) toast(t('bench.abSwap', { a: name }));
            set(next);
          },
        }, abilityGlyph(x.id), x.unlocked ? null : h('span.lk', glyph('lock', 14)));
      })));
  });
}

export function sheetEl(o: SheetOpts): HTMLElement {
  const { sheet: s } = o, it = s.item;
  const effect = s.fx ?? (it ? effectText(it) : t('w.fist.desc'));
  const canChoose = !!o.choose && s.equipped && abilityOptions(o.save, o.choose.hand).length > 0;
  // a weapon (or the fist) shows the mastery of its family (Teil 3.3)
  const fam = s.slot === 'handR' || s.slot === 'handL' ? masteryFamilyOf(it?.base ?? 'fist') : null;
  const rows = s.rows.map(valueRow).filter((x): x is HTMLElement => !!x);
  // keyboard and pad reach the end of the values (nav.ts)
  const end = rows[rows.length - 1];
  if (end) { end.dataset.nav = 'read'; end.tabIndex = -1; }
  return h('article.sheet', { 'data-r': it ? glowOf(it) : 'normal', 'data-unit': it?.unit ?? 'fist' },
    h('div.sh-head', unitPicture(it, 76, o.armsMaker),
      h('div.sh-id', h('b.sh-name', unitName(it)), it ? unitTag(it) : h('span.rtag.unit', t('bench.emptyHand'))),
      s.equipped ? h('span.pw.eq', glyph('check', 18), h('small', t('bench.equipped'))) : powerBadge(s.pct)),
    fam ? masteryStrip(o.save, fam) : null,
    h('div.sh-wrap', fitted(h('div.sh-body.scroll', { 'data-keep': 'sheet' },
      effect ? h('p.sh-fx' + (s.fx ? '.acting' : ''), h('small', t('bench.effect')), effect) : null,
      s.abilities.length ? h('div.sh-abs', h('small.sh-t', t(canChoose ? 'bench.abChoose' : 'bench.abilities')),
        ...(canChoose ? chooser(o) : s.abilities.map((a) => h('div.abrow.fix', abilityGlyph(a), h('div.abtx', h('b', t(`ab.${a}.name`)), h('small', t(`ab.${a}.desc`))))))) : null,
      fam ? masteryTree(o.save, fam, o.set) : null,
      rows.length ? h('div.sh-vals', h('small.sh-t', t('bench.values')), ...rows) : null), 'body')),
    o.acts?.some(Boolean) ? h('div.acts', ...o.acts) : null);
}
