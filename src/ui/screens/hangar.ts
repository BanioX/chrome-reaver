/**
 * Hangar (minimal for phase 2, design 4.3): the doll on the turntable wearing what is equipped, "Einsatz starten"
 * (one tap into the first room), the slots with what is equipped, the owned items of the chosen slot with the power
 * change against the equipped one, an item card (stats with arrows, abilities, legend text) with Equip and Salvage,
 * "salvage all normal" and the currencies. The finds of a mission are here after the return (they are in the stash).
 * All actions use the meta operations of core (save in, save out). Touch, mouse, keyboard and pad (nav.ts).
 * Teil 2.2 (Zielbild R1): instead of a melee and a ranged slot the list shows the two hands; a hand lists every owned
 * weapon, the card puts it into either hand or empties the hand (it then fights as a fist).
 */
import type { App } from '../app';
import type { EquipSlot, Item, SlotId } from '../../core/types';
import { SLOT_IDS, PRIMARY_SLOTS, RARITY_IDX, HAND_SLOTS } from '../../core/types';
import { equip, equippedUids, kitCtxOf, salvage, salvageAll, salvageValue, unequip } from '../../core/meta';
import { compareCard, equippedIn, targetSlot } from '../../core/fieldswap';
import { compareItems } from '../../core/power';
import { kitOf } from '../../core/starter';
import { h, fmtTime, toast } from '../dom';
import { glyph } from '../glyphs';
import { t, getLang } from '../../i18n';
import { topBar } from './common';
import { deltaLine, deltaRows, edgeLine, itemIcon, itemName, powerPct, rarityTag } from '../itemui';
import { doll } from './doll';
import { lookAtlas } from '../../render/body';

type Hand = (typeof HAND_SLOTS)[number];
type Sel = SlotId | Hand;
const isHand = (x: Sel): x is Hand => x === 'handR' || x === 'handL';
const isWeapon = (slot: SlotId): boolean => slot === 'melee' || slot === 'ranged';
/** chosen row (a hand or a slot) and item (kept while the hangar redraws) */
let sel: Sel = 'handR';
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
  const owned = (slot: Sel): Item[] => s.stash.filter((i) => (isHand(slot) ? isWeapon(i.slot) : i.slot === slot));
  /** hand an item is equipped in (weapons), else null */
  const handOf = (uid: number): Hand | null => HAND_SLOTS.find((hd) => (s.builds[s.activeBuild] ?? s.builds[0])?.equip[hd] === uid) ?? null;
  // finds of the mission just played (playtest finding 5): open on the slot of the best of them, with the equipped item
  // of that slot chosen, so the equipped one and the new finds stand together at the top of the list
  const fresh = new Set(app.lastFinds.filter((u) => s.stash.some((i) => i.uid === u)));
  if (app.freshFinds) {
    app.freshFinds = false;
    const best = s.stash.filter((i) => fresh.has(i.uid)).sort((a, b) => RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity] || b.uid - a.uid)[0];
    if (best) { sel = isWeapon(best.slot) ? targetSlot(s, best.slot) : best.slot; pick = equippedIn(s, sel)?.uid ?? best.uid; }
  }
  const isNew = (i: Item): number => Number(fresh.has(i.uid));
  const items = owned(sel).sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || isNew(b) - isNew(a) || RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity] || b.gs - a.gs || b.uid - a.uid);
  const cur = items.find((i) => i.uid === pick) ?? items[0] ?? null;
  pick = cur?.uid ?? 0;
  const redraw = (): void => app.refresh(() => view(app), scope(app));
  const set = (next: typeof s, msg?: string): void => { app.save = next; app.persist(); if (msg) toast(msg, 'good'); redraw(); };

  const last = s.last;
  const result = last
    ? h('p.last-result', glyph(last.win ? 'check' : 'cross', 16), ' ',
      t(last.win ? 'hangar.lastWin' : 'hangar.lastLose', { k: last.kills, t: fmtTime(last.time) }),
      app.lastFinds.length ? ' · ' + t('hangar.finds', { n: app.lastFinds.length }) : '')
    : h('p.last-result.dim', t('hangar.noRun'));

  const look = kitOf(s).look;
  const dl = doll(look);
  // bake the figure of this build while the hangar is open (both hands' stand and actions, Teil 2.2): the first room
  // then shows the left hand's first strike already in its own set
  lookAtlas()?.request(look);
  turn = dl.turn;

  function slotList(): HTMLElement {
    const box = h('div.slots.scroll');
    // all eight primary slots, empty ones too (lead note H3c): the player sees what is still to be found
    const primary: readonly string[] = PRIMARY_SLOTS;
    const rows: Sel[] = [...HAND_SLOTS, ...SLOT_IDS.filter((x) => !isWeapon(x))];
    for (const slot of rows) {
      const n = owned(slot).length;
      const it = equippedIn(s, slot);
      if (!n && !it && !primary.includes(slot) && !isHand(slot)) continue;
      const nw = owned(slot).some((i) => fresh.has(i.uid));
      const label = isHand(slot) ? t('hangar.' + slot) : t('slot.' + slot);
      const empty = isHand(slot) ? t('hangar.fist') : t('hangar.empty');
      box.append(h('button.btn.slot-btn' + (slot === sel ? '.sel' : '') + (n || it ? '' : '.empty'), { 'data-key': 'slot-' + slot, 'data-r': it?.rarity ?? '', onclick: () => { sel = slot; pick = 0; redraw(); } },
        it ? itemIcon(it, 30) : isHand(slot) ? h('span.icon', glyph('fist', 30)) : h('span.icon', { style: 'width:30px;height:30px' }),
        h('span.sl', h('small', label + ' · ' + n), h('b', it ? itemName(it) : empty)),
        nw ? h('span.new', t('hangar.new')) : null));
    }
    return box;
  }
  function ownedList(): HTMLElement {
    const box = h('div.owned.scroll');
    if (!items.length) box.append(h('p.dim', t('hangar.noItems')), h('p.empty-hint', t('hangar.emptyHint')));
    for (const it of items) {
      const isEq = eq.has(it.uid);
      const pct = isEq ? 0 : powerPct(compareItems(ctx, it, undefined, isHand(sel) ? sel : undefined));
      const hd = handOf(it.uid);
      box.append(h('button.btn.own-btn' + (isEq ? '.eq' : '') + (it.uid === pick ? '.sel' : ''), { 'data-key': 'own-' + it.uid, 'data-uid': it.uid, 'data-r': it.rarity, onclick: () => { pick = it.uid; redraw(); } },
        itemIcon(it, 30),
        h('span.on', h('b', itemName(it)), h('small', rarityTag(it.rarity), ' ', t('card.gs', { n: it.gs }))),
        fresh.has(it.uid) ? h('span.new', t('hangar.new')) : null,
        isEq ? h('span.tag', hd ? t('hangar.' + hd) : t('hangar.equipped')) : deltaLine(pct, 0, 0)));
    }
    return box;
  }
  function card(): HTMLElement | null {
    if (!cur) return null;
    const isEq = eq.has(cur.uid), hd = handOf(cur.uid), hand: EquipSlot | undefined = isHand(sel) ? sel : undefined;
    const c = compareCard(s, cur, getLang(), hand);
    // weapons: into either hand (not the one it is in), or empty its hand; other items: equip
    const equipBtns = isWeapon(cur.slot)
      ? [...HAND_SLOTS.filter((x) => x !== hd).sort((a) => (a === sel ? -1 : 1)).map((x, i) =>
        h('button.btn', { 'data-act': i ? 'equip2' : 'equip', 'data-hand': x, onclick: () => set(equip(s, cur.uid, x)) }, glyph('check', 14), ' ', t('card.equip.' + x))),
      hd ? h('button.btn', { 'data-act': 'unequip', onclick: () => set(unequip(s, hd)) }, glyph('fist', 14), ' ', t('card.unequip')) : null]
      : [isEq ? null : h('button.btn', { 'data-act': 'equip', onclick: () => set(equip(s, cur.uid)) }, glyph('check', 14), ' ', t('card.equip'))];
    const sv = salvageValue(cur);
    // the stat rows scroll in the body, the actions stand in a fixed footer (always in view, also on a phone)
    return h('div.item-card', { 'data-r': cur.rarity }, h('div.ic-body',
      h('div.cc-head', itemIcon(cur, 40), h('div', h('b.cc-name', itemName(cur)), h('div', rarityTag(cur.rarity)),
        h('small.dim', t('mk.' + cur.maker) + ' · ' + t('card.gs', { n: cur.gs }) + ' · ' + t('card.quality', { n: cur.quality })))),
      c.find.abilities.length ? h('div.cc-abs', ...c.find.abilities.map((a) => h('span.cc-ab', t('ab.' + a + '.name')))) : null,
      c.find.legend ? h('p.cc-legend', { 'data-r': cur.rarity }, c.find.legend) : null,
      isEq || c.find.legend ? null : edgeLine(cur, c.equipped?.item ?? null),
      isEq ? null : deltaRows(c.deltas, 6, c.weapon)),
      h('div.acts',
        ...equipBtns,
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
          h('small.dim', isHand(sel) ? t('hangar.' + sel) : t('slot.' + sel)),
          ownedList(),
          card(),
          h('button.btn.small', { 'data-act': 'salvageNormal', disabled: normals.length === 0, onclick: () => set(salvageAll(s, 'normal'), t('hangar.salvaged', { n: scrap })) }, glyph('scrap', 14), ' ', t('hangar.salvageNormal', { n: normals.length })),
        ),
      ),
    );
  }
  return build();
}
