/**
 * Field swap on screen (design 4.3).
 * OfferCard: compact, non-blocking card at the top centre while an item is in reach (name, rarity by colour AND
 * shape, one-line power delta, the interact key). Tap / click on it opens the full card.
 * CompareView: the full compare card (DOM over the paused game): the find next to the equipped item, stat rows with
 * green and red arrows, abilities, legend text, buttons Equip / Take / Salvage. Touch, mouse, keyboard and pad
 * (src/ui/nav.ts scope; Esc / B closes).
 */
import type { Offer } from '../../core/fieldswap';
import type { CardItem, CompareCard } from '../../core/fieldswap';
import type { EquipSlot } from '../../core/types';
import { h } from '../dom';
import { glyph } from '../glyphs';
import { nav, type NavScope } from '../nav';
import { t } from '../../i18n';
import { deltaLine, deltaRows, edgeLine, itemIcon, itemName, powerPct, rarityTag } from '../itemui';

export class OfferCard {
  readonly el: HTMLElement;
  private cur: Offer | null = null;
  private key = '';
  constructor(parent: HTMLElement, onOpen: () => void) {
    this.el = h('div.h-offer', { role: 'button', onclick: (e: Event) => { e.stopPropagation(); onOpen(); } });
    parent.appendChild(this.el);
  }
  destroy(): void { this.el.remove(); }
  /** Show the offer (null hides); `keyEl` builds the interact prompt of the current device; `clear` = room cleared */
  update(o: Offer | null, keyLabel: string, keyEl: () => HTMLElement, clear: boolean, low: boolean): void {
    const k = keyLabel + (clear ? 'c' : 'f');
    if (o === this.cur && k === this.key) return;
    this.cur = o; this.key = k;
    this.el.classList.toggle('on', !!o);
    this.el.classList.toggle('low', low);
    if (!o) return;
    const s = o.seed;
    this.el.dataset.r = s.rarity;
    this.el.replaceChildren(
      itemIcon(s, 34),
      h('div.of-main',
        h('div.of-top', h('b.of-name', itemName(s)), rarityTag(s.rarity), h('small.dim', t('slot.' + s.slot))),
        deltaLine(powerPct(o.cmp), o.better, o.worse)),
      h('div.of-key', keyEl(), h('small', clear ? t('card.compare') : t('card.equip'))),
    );
  }
}

export interface CompareActions { equip(hand?: EquipSlot): void; take(): void; salvage(): void; close(): void }

function side(title: string, c: CardItem | null): HTMLElement {
  if (!c) return h('div.cc-side.empty', h('small.dim', title), h('p.dim', t('card.emptySlot')));
  const it = c.item;
  return h('div.cc-side', { 'data-r': it.rarity },
    h('small.dim', title),
    h('div.cc-head', itemIcon(it, 48), h('div', h('b.cc-name', itemName(it)), h('div', rarityTag(it.rarity)),
      h('small.dim', t('mk.' + it.maker) + ' · ' + t('card.gs', { n: it.gs }) + ' · ' + t('card.quality', { n: it.quality })))),
    c.abilities.length ? h('div.cc-abs', ...c.abilities.map((a) => h('span.cc-ab', t('ab.' + a + '.name')))) : null,
    c.legend ? h('p.cc-legend', { 'data-r': it.rarity }, c.legend) : null,
  );
}

/** Build the full compare card and push its nav scope; returns a close function */
export function openCompare(root: HTMLElement, card: CompareCard, pct: number, a: CompareActions): () => void {
  let closed = false;
  const scope: NavScope = { root: null as unknown as HTMLElement, onBack: () => a.close(), escByGame: false };
  const act = (fn: () => void) => () => { if (!closed) fn(); };
  const el = h('div.compare.screen',
    h('div.cc-box', { 'data-r': card.find.item.rarity },
      h('h2', t('card.title'), h('small.dim', ' · ' + t('slot.' + card.slot))),
      h('div.cc-sides', side(t('card.find'), card.find), side(t('card.equipped'), card.equipped)),
      h('div.cc-sum', deltaLine(pct, 0, 0)),
      card.find.legend ? null : edgeLine(card.find.item, card.equipped?.item ?? null),
      deltaRows(card.deltas, 10, card.weapon),
      h('div.cc-btns',
        // a weapon: one button per hand (Teil 2.2), the default hand first and focused
        ...(card.hand ? (card.hand === 'handR' ? ['handR', 'handL'] as const : ['handL', 'handR'] as const).map((hd, i) =>
          h('button.btn' + (i ? '' : '.big.go'), { 'data-autofocus': i === 0 || undefined, 'data-act': i ? 'equip2' : 'equip', 'data-hand': hd, onclick: act(() => a.equip(hd)) }, glyph('check', 16), ' ', t('card.equip.' + hd)))
          : [h('button.btn.big.go', { 'data-autofocus': true, 'data-act': 'equip', onclick: act(() => a.equip()) }, glyph('check', 16), ' ', t('card.equip'))]),
        h('button.btn', { 'data-act': 'take', onclick: act(a.take) }, t('card.take')),
        h('button.btn', { 'data-act': 'salvage', onclick: act(a.salvage) }, glyph('scrap', 16), ' ', t('card.salvage', { n: card.salvage.scrap })),
        h('button.btn.back', { 'data-act': 'close', onclick: act(a.close) }, t('ui.back')),
      ),
    ));
  scope.root = el;
  root.appendChild(el);
  nav.push(scope);
  return () => { if (closed) return; closed = true; el.remove(); nav.pop(scope); };
}
