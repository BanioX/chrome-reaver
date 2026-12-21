/**
 * One ring of the ring menu (docs/plan/RINGMENU.md): eight places, index = direction clockwise from the top. Steel
 * segments with a cooling-cyan one for the choice, a button on each. At the workbench (Teil 3.2) the buttons are
 * pressed; Teil 3.4 uses the same ring in a fight.
 */
import { RING_SIZE } from '../data/ring';
import { h } from './dom';

export interface RingCell { key: string; label: string; content: Node | null; cls?: string; onclick: () => void }
const NS = 'http://www.w3.org/2000/svg';
const pt = (r: number, a: number): string => `${(50 + Math.sin(a) * r).toFixed(2)} ${(50 - Math.cos(a) * r).toFixed(2)}`;
/** one segment between two radii, with a gap to its neighbours */
function wedge(i: number, r0: number, r1: number): string {
  const s = (Math.PI * 2) / RING_SIZE, g = 0.035, a = (i - 0.5) * s + g, b = (i + 0.5) * s - g;
  return `M${pt(r0, a)}L${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, b)}L${pt(r0, b)}A${r0} ${r0} 0 0 0 ${pt(r0, a)}Z`;
}
export function ringEl(cells: readonly RingCell[], sel: number, center: (Node | string)[], cls = ''): HTMLElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
  cells.forEach((c, i) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', wedge(i, 24, 49));
    p.setAttribute('class', 'seg' + (i === sel ? ' on' : '') + (c.cls ? ' ' + c.cls : ''));
    svg.appendChild(p);
  });
  const box = h('div.wheel' + (cls ? '.' + cls : ''));
  box.append(svg, h('div.ring-c', ...center));
  cells.forEach((c, i) => {
    const a = (i / RING_SIZE) * Math.PI * 2;
    box.append(h('button.rcell' + (i === sel ? '.sel' : '') + (c.cls ? '.' + c.cls : ''), {
      'data-key': c.key, 'aria-label': c.label, title: c.label, 'aria-pressed': String(i === sel), onclick: c.onclick,
      style: `left:${(50 + Math.sin(a) * 36.5).toFixed(2)}%;top:${(50 - Math.cos(a) * 36.5).toFixed(2)}%`,
    }, c.content));
  });
  return box;
}
