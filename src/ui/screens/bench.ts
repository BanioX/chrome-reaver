/**
 * Workbench (Zielbild R14, Teil 3.2; it replaces the hangar list): Null large in the middle, eight slots around the
 * body, below it the row of owned units for the chosen slot, beside it the sheet of the chosen unit with what it
 * would change (R6). One press equips. The abilities of a hand are chosen on the same sheet. Second tab: the quick
 * choice of the ring menu (benchring.ts). "Einsatz starten" is always one press away and has the focus.
 *
 * Touch, mouse, keyboard and pad (nav.ts): LB / RB or Q / E change the tab, B or Esc goes back, the right stick or a
 * drag turns the figure. No salvage by hand (R7): what goes over the collection cap becomes scrap after a mission.
 */
import type { App } from '../app';
import type { EquipSlot, HandSlot, Item, SaveDataV2 } from '../../core/types';
import { HAND_SLOTS, fitsSlot, isWeaponSlot } from '../../core/types';
import { isSig } from '../../core/units';
import { equip, unequip } from '../../core/meta';
import { unitSheet } from '../../core/bench';
import { UNITS } from '../../data/units';
import { equippedIn, targetSlot } from '../../core/fieldswap';
import { kitOf } from '../../core/starter';
import { h, fmtTime } from '../dom';
import { glyph } from '../glyphs';
import { t, getLang } from '../../i18n';
import { topBar } from './common';
import { glowOf, itemName } from '../itemui';
import { powerBadge, sheetEl, unitName, unitPicture } from '../sheet';
import { doll } from './doll';
import { lookAtlas } from '../../render/body';
import { fitted } from '../fit';
import { ringTab } from './benchring';

/** the slots beside the body: left and right column, top to bottom (the right hand on the left: the body faces you) */
const LEFT: readonly EquipSlot[] = ['head', 'arms', 'handR', 'legs'];
const RIGHT: readonly EquipSlot[] = ['back', 'torso', 'handL', 'core'];
export const BENCH_SLOTS: readonly EquipSlot[] = [...LEFT, ...RIGHT];
/** picture shown as an outline in an empty slot */
const isHand = (x: EquipSlot): x is HandSlot => (HAND_SLOTS as readonly string[]).includes(x);
const slotName = (x: EquipSlot): string => t((isHand(x) ? 'bench.' : 'slot.') + x);
const FIST = 0;

/** what is chosen (kept while the workbench redraws and between missions) */
let tab: 'build' | 'ring' = 'build';
let sel: EquipSlot = 'handR';
/** uid of the chosen unit, FIST = the empty hand */
let pick = -1;

export interface BenchCtx {
  app: App;
  save: SaveDataV2;
  redraw(): void;
  /** store a changed save and redraw */
  set(next: SaveDataV2): void;
  armsMaker?: string;
}
const scope = (app: App) => ({ onBack: () => app.title(), onTab: () => setTab(app, tab === 'build' ? 'ring' : 'build') });
function redraw(app: App): void { app.refresh(() => view(app), scope(app)); showPick(app); }
/** the chosen card of the row is always in view */
function showPick(app: App): void { app.screen?.querySelector('.own-btn.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
function setTab(app: App, next: typeof tab): void {
  if (next === tab) return;
  tab = next; redraw(app);
  // the focus goes to what is chosen on the new tab (after refresh has set its own)
  requestAnimationFrame(() => app.screen?.querySelector<HTMLElement>(next === 'ring' ? '.wheel.outer .rcell.sel' : '.slot-btn.sel')?.focus({ preventScroll: true }));
}

export function benchScreen(app: App): void {
  // finds of the mission just played: open on the slot of the best of them, on the find itself (its sheet shows at
  // once what it would change)
  if (app.freshFinds) {
    app.freshFinds = false;
    const s = app.save!, fresh = new Set(app.lastFinds);
    const best = s.stash.filter((i) => fresh.has(i.uid)).sort((a, b) => Number(isSig(b)) - Number(isSig(a)) || b.uid - a.uid)[0];
    if (best) { tab = 'build'; sel = isWeaponSlot(best.slot) ? targetSlot(s, best.slot) : best.slot; pick = best.uid; }
  }
  app.show(view(app), scope(app), 'hub');
  showPick(app);
}

function view(app: App): HTMLElement {
  const s = app.save!;
  const c: BenchCtx = {
    app, save: s, redraw: () => redraw(app), armsMaker: equippedIn(s, 'arms')?.maker,
    set: (next) => { if (next === s) return; app.save = next; app.persist(); redraw(app); },
  };
  const part = tab === 'ring' ? ringTab(c) : buildTab(c);
  const tabs = h('div.b-tabs', { role: 'tablist' }, ...(['build', 'ring'] as const).map((x) =>
    h('button.btn.b-tab' + (x === tab ? '.on' : ''), { role: 'tab', 'data-key': 'tab-' + x, 'aria-selected': String(x === tab), onclick: () => setTab(app, x) }, t('bench.tab.' + x))));
  const last = s.last;
  return h('div.bench-screen',
    topBar(app, t('bench.title'), () => app.title(), tabs, h('span.coll', { title: t('bench.capHint') }, t('bench.units', { n: new Set(s.stash.map((i) => i.unit)).size, total: UNITS.length }))),
    h('div.bench', part.stage, part.row,
      h('div.b-side', part.side,
        h('button.btn.big.go', { 'data-key': 'go', 'data-autofocus': true, onclick: () => app.play() }, t('bench.start')),
        last
          ? h('p.last-result', glyph(last.win ? 'check' : 'cross', 9), ' ', t(last.win ? 'bench.lastWin' : 'bench.lastLose', { k: last.kills, t: fmtTime(last.time) }),
            app.lastFinds.length ? ' · ' + t('bench.finds', { n: app.lastFinds.length }) : '')
          : h('p.last-result.dim', t('bench.noRun')))));
}

export interface BenchPart { stage: HTMLElement; row: HTMLElement; side: HTMLElement }

function buildTab(c: BenchCtx): BenchPart {
  const { app, save: s } = c;
  const fresh = new Set(app.lastFinds);
  const owned = (slot: EquipSlot): Item[] => s.stash.filter((i) => fitsSlot(i.slot, slot));
  const cur = equippedIn(s, sel);
  // the row: what is in the slot first, then the finds of the last mission, the signature, the rest by name; a hand
  // ends with the fist
  const items = owned(sel).sort((a, b) => Number(b.uid === cur?.uid) - Number(a.uid === cur?.uid) || Number(fresh.has(b.uid)) - Number(fresh.has(a.uid))
    || Number(isSig(b)) - Number(isSig(a)) || (fresh.has(a.uid) && fresh.has(b.uid) ? b.uid - a.uid : 0) || itemName(a).localeCompare(itemName(b)) || b.uid - a.uid);
  const has = items.some((i) => i.uid === pick) || (pick === FIST && isHand(sel));
  if (!has) pick = cur?.uid ?? (isHand(sel) ? FIST : items[0]?.uid ?? -1);
  const it = items.find((i) => i.uid === pick) ?? null;
  const wear = (uid: number): void => c.set(uid === FIST ? unequip(s, sel) : equip(s, uid, sel));

  // --- the body and its slots ---
  const look = kitOf(s).look;
  // bake the figure of this build while the workbench is open: the first room then has every set of both hands
  lookAtlas()?.request(look);
  const slotBtn = (x: EquipSlot): HTMLElement => {
    const e = equippedIn(s, x), mine = owned(x), fist = isHand(x) && !e;
    return h('button.btn.slot-btn' + (x === sel ? '.sel' : '') + (e || fist ? '' : mine.length ? '.free' : '.empty'), {
      'data-key': 'slot-' + x, 'data-r': e ? glowOf(e) : 'normal', 'aria-pressed': String(x === sel), onclick: () => { sel = x; pick = -1; c.redraw(); },
    },
    e || fist ? unitPicture(e, 44, c.armsMaker) : h('span.ghost', unitPicture({ base: x, slot: x as Item['slot'], maker: 'ferrox' }, 44)),
    h('span.sl', h('small', slotName(x)), h('b', e ? itemName(e) : fist ? t('w.fist') : t('bench.empty'))),
    mine.some((i) => fresh.has(i.uid)) ? h('span.new', t('bench.new')) : null);
  };
  const stage = h('div.b-stage', doll(look, app.settings.calm),
    h('div.pilot', h('small', t('bench.pilot')), h('b', s.name)),
    h('div.b-col.l', ...LEFT.map(slotBtn)), h('div.b-col.r', ...RIGHT.map(slotBtn)));

  // --- the row of owned units ---
  const card = (x: Item | null): HTMLElement => {
    const uid = x?.uid ?? FIST, eq = uid === (cur?.uid ?? FIST) && (!!x || !cur), sh = unitSheet(s, x, sel, getLang());
    return h('button.btn.own-btn' + (eq ? '.eq' : '') + (uid === pick ? '.sel' : ''), {
      'data-key': 'own-' + uid, 'data-uid': uid, 'data-r': x ? glowOf(x) : 'normal', 'aria-pressed': String(uid === pick),
      // a second press on the chosen card equips it (the button on the sheet does the same)
      onclick: () => { if (uid === pick && !eq) wear(uid); else { pick = uid; c.redraw(); } },
    }, unitPicture(x, 44, c.armsMaker),
    h('span.on', h('b', unitName(x)), eq ? h('small.tag', t('bench.equipped')) : h('small.dl', powerBadge(sh.pct), sh.otherHand ? h('span.tag', t(sel === 'handR' ? 'bench.inL' : 'bench.inR')) : null)),
    x && fresh.has(x.uid) ? h('span.new', t('bench.new')) : null);
  };
  const cards = [...items, ...(isHand(sel) ? [null] : [])];
  const row = h('div.b-row',
    h('div.b-rowt', h('b', slotName(sel)), h('small.dim', cards.length ? t('bench.owned', { n: items.length }) : ''), h('small.dim.cap-hint', t('bench.capHint'))),
    fitted(h('div.owned.scroll', { 'data-keep': 'owned', 'data-nav-up': '.slot-btn.sel' }, ...(cards.length ? cards.map(card) : [h('p.empty-hint', t('bench.noItems') + ' ' + t('bench.emptyHint'))])), 'row'));

  // --- the sheet ---
  let side: HTMLElement;
  if (it || (isHand(sel) && pick === FIST)) {
    const sh = unitSheet(s, it, sel, getLang()), hand = isHand(sel) ? sel : null;
    side = sheetEl({
      save: s, sheet: sh, armsMaker: c.armsMaker, set: c.set, choose: hand ? { hand, set: c.set } : undefined,
      acts: [sh.equipped ? null : h('button.btn.eqbtn', { 'data-key': 'equip', 'data-act': it ? 'equip' : 'unequip', 'data-hand': hand ?? undefined, onclick: () => wear(it?.uid ?? FIST) },
        glyph(it ? 'check' : 'fist', 18), t(it ? (hand ? 'bench.equip.' + hand : 'card.equip') : 'card.unequip'))],
    });
  } else {
    side = h('article.sheet.none', h('div.sh-head', h('span.ghost', unitPicture({ base: sel, slot: sel as Item['slot'], maker: 'ferrox' }, 76)), h('div.sh-id', h('b.sh-name', slotName(sel)), h('span.rtag.unit', t('bench.empty')))),
      h('div.sh-body', h('p.sh-fx', t('bench.noItems') + ' ' + t('bench.emptyHint'))));
  }
  return { stage, row, side };
}
