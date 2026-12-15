/**
 * Hangar (minimal for phase 2, design 4.3): the doll on the turntable wearing what is equipped, "Einsatz starten"
 * (one tap into the first room), the slots with what is equipped, the owned items of the chosen slot with the power
 * change against the equipped one, an item card (stats with arrows, abilities, legend text) with Equip and Salvage,
 * "salvage all normal" and the currencies. The finds of a mission are here after the return (they are in the stash).
 * All actions use the meta operations of core (save in, save out). Touch, mouse, keyboard and pad (nav.ts).
 */
import type { App } from '../app';
import type { Item, SlotId } from '../../core/types';
import { SLOT_IDS, RARITY_IDX } from '../../core/types';
import { equip, equippedUids, kitCtxOf, salvage, salvageAll, salvageValue } from '../../core/meta';
import { compareCard, equippedIn } from '../../core/fieldswap';
import { compareItems } from '../../core/power';
import { kitOf } from '../../core/starter';
import { h, fmtTime, toast } from '../dom';
import { glyph } from '../glyphs';
import { t, getLang } from '../../i18n';
import { topBar } from './common';
import { deltaLine, deltaRows, itemIcon, itemName, powerPct, rarityTag } from '../itemui';
import { doll } from './doll';

/** chosen slot and item (kept while the hangar redraws) */
let sel: SlotId = 'melee';
let pick = 0;

/** turntable angle across redraws */
let turn: ((d: number) => void) | null = null;
const scope = (app: App) => ({ onBack: () => app.title(), onTab: (d: number) => turn?.(d) });

export function hangarScreen(app: App): void {
  app.show(view(app), scope(app), 'hub');
}

function view(app: App): HTMLElement {
  const s = app.save!;
  const eq = equippedUids(s);
  const ctx = kitCtxOf(s);
  const owned = (slot: SlotId): Item[] => s.stash.filter((i) => i.slot === slot);
  if (!owned(sel).length) sel = (SLOT_IDS.find((x) => owned(x).length) ?? 'melee') as SlotId;
  const items = owned(sel).sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity] || b.gs - a.gs || b.uid - a.uid);
  const cur = items.find((i) => i.uid === pick) ?? items[0] ?? null;
  pick = cur?.uid ?? 0;
  const redraw = (): void => app.refresh(() => view(app), scope(app));
  const set = (next: typeof s, msg?: string): void => { app.save = next; app.persist(); if (msg) toast(msg, 'good'); redraw(); };

  const last = s.last;
  const result = last
    ? h('p.last-result', glyph(last.win ? 'check' : 'cross', 16), ' ',
      t(last.win ? 'hangar.lastWin' : 'hangar.lastLose', { r: last.rank, k: last.kills, t: fmtTime(last.time) }))
    : h('p.last-result.dim', t('hangar.noRun'));

  const dl = doll(kitOf(s).look);
  turn = dl.turn;

  function slotList(): HTMLElement {
    const box = h('div.slots.scroll');
    for (const slot of SLOT_IDS) {
      const n = owned(slot).length;
      const it = equippedIn(s, slot);
      if (!n && !it) continue;
      box.append(h('button.btn.slot-btn' + (slot === sel ? '.sel' : ''), { 'data-key': 'slot-' + slot, 'data-r': it?.rarity ?? '', onclick: () => { sel = slot; pick = 0; redraw(); } },
        it ? itemIcon(it, 30) : h('span.icon', { style: 'width:30px;height:30px' }),
        h('span.sl', h('small', t('slot.' + slot) + ' · ' + n), h('b', it ? itemName(it) : t('card.emptySlot')))));
    }
    return box;
  }
  function ownedList(): HTMLElement {
    const box = h('div.owned.scroll');
    if (!items.length) box.append(h('p.dim', t('hangar.noItems')));
    for (const it of items) {
      const isEq = eq.has(it.uid);
      const pct = isEq ? 0 : powerPct(compareItems(ctx, it));
      box.append(h('button.btn.own-btn' + (isEq ? '.eq' : '') + (it.uid === pick ? '.sel' : ''), { 'data-key': 'own-' + it.uid, 'data-uid': it.uid, 'data-r': it.rarity, onclick: () => { pick = it.uid; redraw(); } },
        itemIcon(it, 30),
        h('span.on', h('b', itemName(it)), h('small', rarityTag(it.rarity), ' ', t('card.gs', { n: it.gs }))),
        isEq ? h('span.tag', t('hangar.equipped')) : deltaLine(pct, 0, 0)));
    }
    return box;
  }
  function card(): HTMLElement | null {
    if (!cur) return null;
    const isEq = eq.has(cur.uid);
    const c = compareCard(s, cur, getLang());
    const sv = salvageValue(cur);
    return h('div.item-card', { 'data-r': cur.rarity },
      h('div.cc-head', itemIcon(cur, 40), h('div', h('b.cc-name', itemName(cur)), h('div', rarityTag(cur.rarity)),
        h('small.dim', t('mk.' + cur.maker) + ' · ' + t('card.gs', { n: cur.gs }) + ' · ' + t('card.quality', { n: cur.quality })))),
      c.find.abilities.length ? h('div.cc-abs', ...c.find.abilities.map((a) => h('span.cc-ab', t('ab.' + a + '.name')))) : null,
      c.find.legend ? h('p.cc-legend', { 'data-r': cur.rarity }, c.find.legend) : null,
      isEq ? null : deltaRows(c.deltas, 6),
      h('div.acts',
        isEq ? null : h('button.btn', { 'data-act': 'equip', onclick: () => set(equip(s, cur.uid)) }, glyph('check', 14), ' ', t('card.equip')),
        isEq || cur.locked ? null : h('button.btn', { 'data-act': 'salvage', onclick: () => { pick = 0; set(salvage(s, [cur.uid]), t('hangar.salvaged', { n: sv.scrap })); } }, glyph('scrap', 14), ' ', t('card.salvage', { n: sv.scrap })),
      ));
  }
  function build(): HTMLElement {
    const normals = s.stash.filter((i) => i.rarity === 'normal' && !eq.has(i.uid) && !i.locked);
    const scrap = normals.reduce((a, i) => a + salvageValue(i).scrap, 0);
    return h('div.hangar-screen',
      topBar(app, t('hangar.title'), () => app.title(), h('span.cur', h('span', { title: t('hangar.bag') }, t('hangar.items', { n: s.stash.length - eq.size })))),
      h('div.hangar-body.kit',
        h('div.kit-side', h('div.pilot', h('small', t('hangar.pilot')), h('b', s.name)), slotList()),
        h('div.bay2', dl.el, h('small.dim', t('hangar.turn')),
          h('button.btn.big.go', { 'data-autofocus': true, onclick: () => app.play() }, t('hangar.start')), result),
        h('div.kit-side',
          h('small.dim', t('slot.' + sel)),
          ownedList(),
          card(),
          h('button.btn.small', { 'data-act': 'salvageNormal', disabled: normals.length === 0, onclick: () => set(salvageAll(s, 'normal'), t('hangar.salvaged', { n: scrap })) }, glyph('scrap', 14), ' ', t('hangar.salvageNormal', { n: normals.length })),
        ),
      ),
    );
  }
  return build();
}
