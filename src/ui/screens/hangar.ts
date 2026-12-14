/**
 * Hangar: noch leer. Überschrift, Name der Spielerfigur, letztes Ergebnis, Einsatz starten, Einstellungen.
 * Bau, Lager und Werkstatt folgen in späteren Ausbaustufen.
 */
import type { App } from '../app';
import { h, fmtTime, fmtNum } from '../dom';
import { glyph } from '../glyphs';
import { t } from '../../i18n';
import { topBar } from './common';

export function hangarScreen(app: App): void {
  const s = app.save!;
  const last = s.last;
  const result = last
    ? h('p.last-result', glyph(last.win ? 'check' : 'cross', 18), ' ',
      t(last.win ? 'hangar.lastWin' : 'hangar.lastLose', { r: last.rank, k: last.kills, t: fmtTime(last.time) }),
      h('span.dim', '  +', fmtNum(last.credits), ' ', t('ui.credits'), ' · +', fmtNum(last.scrap), ' ', t('ui.scrap')))
    : h('p.last-result.dim', t('hangar.noRun'));
  const el = h('div.hangar-screen',
    topBar(app, t('hangar.title'), () => app.title()),
    h('div.hangar-body',
      h('div.pilot', h('small', t('hangar.pilot')), h('b', s.name)),
      result,
      h('button.btn.big', { 'data-autofocus': true, onclick: () => app.play() }, t('hangar.start')),
      h('button.btn', { onclick: () => app.openSettings() }, t('ui.settings')),
    ),
  );
  app.show(el, { onBack: () => app.title() }, 'hub');
}
