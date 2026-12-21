/**
 * Result of a mission (win or death, A§7, design 4.2): time, rooms, kills, credits, scrap and the list of finds (name,
 * kind and maker); "Nochmal" restarts the same mission at room 1 with one tap, "Werkbank" goes back. On death the text says
 * that nothing found is lost.
 */
import type { App } from '../app';
import type { Session } from '../../core/session';
import { h, fmtTime, fmtNum } from '../dom';
import { glyph } from '../glyphs';
import { t } from '../../i18n';
import { masteryChips } from '../mastery';
import { glowOf, itemIcon, itemName, unitTag } from '../itemui';

/** finds shown as tiles; the rest is counted */
const MAX_FINDS = 18;

export function resultScreen(app: App, ss: Session): void {
  const r = ss.result;
  const win = r?.win ?? ss.state === 'won';
  const finds = r?.finds ?? [];
  const stat = (label: string, v: Node | string) => h('div', h('small', label), h('b', v));
  const el = h('div.result-screen.result',
    h('div.res-box' + (win ? '.win' : '.lose'),
      h('h1', t(win ? 'res.win' : 'res.dead')),
      win ? null : h('p.res-keep', t('res.keep')),
      h('div.res-stats',
        stat(t('res.time'), fmtTime(r?.time ?? ss.time)),
        stat(t('res.rooms'), `${r?.rooms ?? 0} / ${r?.total ?? 0}`),
        stat(t('res.kills'), String(r?.kills ?? 0)),
        stat(t('ui.credits'), h('span', glyph('credits', 16), '+' + fmtNum(r?.credits ?? 0))),
        stat(t('ui.scrap'), h('span', glyph('scrap', 16), '+' + fmtNum(r?.scrap ?? 0))),
      ),
      masteryChips(r?.mastery ?? []),
      h('small.dim', { style: 'text-align:center' }, t('res.finds') + ' · ' + finds.length),
      h('div.res-finds',
        ...(finds.length ? finds.slice(0, MAX_FINDS).map((f) => h('div.res-find', { 'data-r': glowOf(f) }, itemIcon(f, 28), h('div', h('b', itemName(f)), h('div', unitTag(f))))) : [h('p.dim', t('res.none'))]),
        finds.length > MAX_FINDS ? h('div.res-find.dim', t('res.more', { n: finds.length - MAX_FINDS })) : null,
      ),
      h('div.res-btns',
        h('button.btn.big.go', { 'data-autofocus': true, 'data-act': 'again', onclick: () => app.again(ss) }, t('res.again')),
        h('button.btn.big', { 'data-act': 'bench', onclick: () => app.bench() }, t('res.bench')),
      ),
    ));
  app.show(el, { onBack: () => app.bench() }, 'hub');
}
