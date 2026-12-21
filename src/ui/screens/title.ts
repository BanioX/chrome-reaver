/**
 * Titel und Spielstände: Logo (public/logo.png aus scripts/brand.ts), Spielen und Einstellungen; danach 3 Plätze mit Neues Spiel, Laden,
 * Export, Import und Löschen. Ein neuer Spielstand führt direkt an die Werkbank.
 */
import type { App } from '../app';
import type { SaveData } from '../../core/save';
import { loadAllSlots, newSlot, exportSave, importSave, deleteSlot, SLOTS } from '../../platform/storage';
import { h, fmtTime, fmtNum, toast } from '../dom';
import { glyph } from '../glyphs';
import { t } from '../../i18n';

export function titleScreen(app: App): void {
  const el = h('div.title-screen',
    h('div.logo', h('img', { src: 'logo.png', alt: 'Chrome Reaver', draggable: 'false' })),
    h('div.menu',
      h('button.btn.big', { 'data-autofocus': true, onclick: () => slotsScreen(app) }, t('ui.play')),
      h('button.btn.big', { onclick: () => app.openSettings() }, t('ui.settings')),
    ),
    h('p.foot', t('ui.footer')),
  );
  app.show(el, {}, 'title');
}

export function slotsScreen(app: App): void {
  void loadAllSlots().then((slots) => {
    const cards: HTMLElement[] = [];
    for (let i = 0; i < SLOTS; i++) cards.push(slotCard(app, i, slots[i]));
    const el = h('div.slots-screen',
      h('header.bar', h('button.btn.back', { onclick: () => app.title() }, '‹ ' + t('ui.back')), h('h1', t('ui.slots'))),
      h('div.slot-row', ...cards),
    );
    app.show(el, { onBack: () => app.title() });
  });
}

function slotCard(app: App, i: number, s: SaveData | null): HTMLElement {
  const reload = () => slotsScreen(app);
  const imp = async () => {
    const d = await importSave(i);
    if (!d) { toast(t('ui.importFail'), 'bad'); return; }
    app.save = d; app.persist(); toast(t('ui.imported'), 'good'); reload();
  };
  if (!s) {
    return h('div.slot.empty',
      h('h3', t('ui.slot', { n: i + 1 })), h('p.dim', t('ui.empty')),
      h('button.btn', { 'data-autofocus': i === 0, onclick: () => app.open(newSlot(i)) }, t('ui.newGame')),
      h('button.btn.small', { onclick: imp }, t('ui.import')),
    );
  }
  let armed = false;
  const del = h('button.btn.small.danger', { onclick: () => {
    if (!armed) { armed = true; del.textContent = t('ui.confirmDelete'); return; }
    deleteSlot(i); toast(t('ui.deleted')); reload();
  } }, t('ui.delete'));
  return h('div.slot',
    h('h3', t('ui.slot', { n: i + 1 })),
    h('div.slot-info',
      h('div', h('b', s.name), ' · ', t('diff.' + s.difficulty)),
      h('div', glyph('star', 18), ' ', t('ui.runsDone', { n: s.stats.wins, m: s.stats.runs })),
      h('div', glyph('credits', 18), ' ', fmtNum(s.credits), '  ', glyph('scrap', 18), ' ', fmtNum(s.scrap)),
      h('div.dim', t('ui.playTime'), ' ', fmtTime(s.stats.playTime)),
      h('div.dim.small', new Date(s.updated).toLocaleString()),
    ),
    h('button.btn', { 'data-autofocus': i === 0, onclick: () => app.open(s) }, t('ui.load')),
    h('div.row', h('button.btn.small', { onclick: () => { void exportSave(s).then((c) => toast(c ? t('ui.exportedClip') : t('ui.exported'), 'good')); } }, t('ui.export')),
      h('button.btn.small', { onclick: imp }, t('ui.import')), del),
  );
}
