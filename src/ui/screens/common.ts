/** Gemeinsame Bausteine der Menü-Bildschirme: Kopfleiste mit Währungen und Einstellungen. */
import type { App } from '../app';
import { h, fmtNum } from '../dom';
import { glyph } from '../glyphs';
import { t } from '../../i18n';

export function currencies(app: App): HTMLElement {
  const s = app.save!;
  return h('div.cur',
    h('span', { title: t('ui.credits') }, glyph('credits', 18), h('b', fmtNum(s.credits))),
    h('span', { title: t('ui.scrap') }, glyph('scrap', 18), h('b', fmtNum(s.scrap))),
  );
}
export function topBar(app: App, title: string, back?: () => void, ...extra: (HTMLElement | null)[]): HTMLElement {
  return h('header.bar',
    back ? h('button.btn.back', { onclick: back }, '‹ ' + t('ui.back')) : null,
    h('h1', title),
    ...extra,
    currencies(app),
    h('button.btn.small.gear', { 'aria-label': t('ui.settings'), title: t('ui.settings'), onclick: () => app.openSettings() }, '⚙'),
  );
}
