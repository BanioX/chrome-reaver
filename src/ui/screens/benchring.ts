/**
 * Second tab of the workbench (Teil 3.2): what lies where in the ring menu. Left the outer ring with its eight
 * fields, right the inner ring of the chosen field with its eight places; below, everything that can go in. Choose a
 * place, press an entry: it lies there (an entry already in the ring swaps places, pressing it again on its own
 * place takes it out). Fields without content yet stand as an outline and say what will come.
 */
import { fitted } from '../fit';
import type { BenchCtx, BenchPart } from './bench';
import type { HandSlot, Item } from '../../core/types';
import { ringOptions, ringReset, ringSet } from '../../core/ring';
import { unitSheet } from '../../core/bench';
import { equippedIn } from '../../core/fieldswap';
import { kitOf } from '../../core/starter';
import { RING_FIELDS, RING_FIST, type RingFieldId } from '../../data/ring';
import { h } from '../dom';
import { glyph } from '../glyphs';
import { t, getLang } from '../../i18n';
import { ringEl, type RingCell } from '../ring';
import { abilityGlyph, sheetEl, unitName, unitPicture } from '../sheet';

let field: RingFieldId = 'handR';
let pos = 0;

export function ringTab(c: BenchCtx): BenchPart {
  const { save: s } = c;
  const f = RING_FIELDS.find((x) => x.id === field)!, places = s.ring[field];
  const abilities = kitOf(s).abilities.map((a) => a?.id ?? null);
  const abOf = (e: string): string | null => abilities[Number(e.slice(2))] ?? null;
  const itemOf = (e: string): Item | null => s.stash.find((i) => i.unit === e) ?? null;
  const picture = (e: string, size: number): HTMLElement | null => {
    if (f.kind === 'ability') { const a = abOf(e); return a ? abilityGlyph(a, 27) : null; }
    return unitPicture(e === RING_FIST ? null : itemOf(e), size, c.armsMaker);
  };
  const nameOf = (e: string): string => {
    if (f.kind === 'ability') { const a = abOf(e); return a ? t(`ab.${a}.name`) : '–'; }
    return e === RING_FIST ? unitName(null) : t('u.' + e);
  };

  const outer: RingCell[] = RING_FIELDS.map((x) => ({
    key: 'field-' + x.id, label: t('ring.' + x.id), cls: x.open ? undefined : 'closed',
    content: x.kind === 'weapon' ? unitPicture(equippedIn(s, x.id as HandSlot), 44, c.armsMaker) : glyph(x.icon, 27),
    onclick: () => { field = x.id; pos = 0; c.redraw(); },
  }));
  const inner: RingCell[] = places.map((e, i) => ({
    key: 'place-' + i, label: e ? nameOf(e) : t('ring.free'), cls: e ? undefined : f.open ? 'free' : 'closed',
    content: e ? picture(e, 44) : h('span.plus', f.open ? '+' : ''),
    onclick: () => { pos = i; c.redraw(); },
  }));
  const here = places[pos];
  const stage = h('div.b-stage.rings',
    ringEl(outer, RING_FIELDS.indexOf(f), [h('small', t('ring.outer')), h('b', t('ring.' + field))], 'outer'),
    h('span.ring-link'),
    ringEl(inner, f.open ? pos : -1, [h('small', f.open ? t('ring.place', { n: pos + 1 }) : t('ring.later')), h('b', here ? nameOf(here) : f.open ? t('ring.free') : '')], 'inner'));

  const opts = ringOptions(s, field);
  const row = h('div.b-row',
    h('div.b-rowt', h('b', t('ring.' + field)), h('small.dim.hint', f.open ? t('ring.pickHint') : t('ring.later'))),
    fitted(h('div.owned.scroll', { 'data-keep': 'ringrow', 'data-nav-up': '.wheel.inner .rcell.sel' }, ...(opts.length ? opts.map((e) => {
      const at = places.indexOf(e);
      return h('button.btn.own-btn' + (at === pos ? '.sel' : ''), { 'data-key': 'entry-' + e, 'data-act': 'entry', 'aria-pressed': String(at === pos), onclick: () => c.set(ringSet(s, field, pos, at === pos ? null : e)) },
        picture(e, 44) ?? h('span'), h('span.on', h('b', nameOf(e)), h('small.tag' + (at < 0 ? '.off' : ''), at < 0 ? t('ring.notIn') : t('ring.at', { n: at + 1 }))));
    }) : [h('p.empty-hint', t('ring.nothing'))])), 'row'));

  // the sheet of what lies on the chosen place: the same sheet as in the build tab
  let info: HTMLElement;
  if (here && f.kind === 'weapon') {
    info = sheetEl({ save: s, sheet: unitSheet(s, here === RING_FIST ? null : itemOf(here), field as HandSlot, getLang()), armsMaker: c.armsMaker, set: c.set });
  } else {
    const a = here ? abOf(here) : null;
    info = h('article.sheet.note', h('div.sh-head', a ? h('span.upbox', abilityGlyph(a, 54)) : h('span.upbox.dimmed', glyph(f.icon, 54)),
      h('div.sh-id', h('b.sh-name', a ? t(`ab.${a}.name`) : t('ring.' + field)), h('span.rtag.unit', f.open ? t('ring.' + field) : t('ring.later')))),
    h('div.sh-body', h('p.sh-fx', a ? t(`ab.${a}.desc`) : t('ring.' + field + '.desc'))));
  }
  const side = h('div.b-info', info,
    h('div.ring-foot', h('p.ring-note', t('ring.note')), h('button.btn.small.reset', { 'data-key': 'ring-reset', 'data-act': 'ringReset', onclick: () => c.set(ringReset(s)) }, t('ring.reset'))));
  return { stage, row, side };
}
