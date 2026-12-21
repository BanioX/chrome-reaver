/**
 * Lists of the workbench never show half a line (Teil 3.3): the sheet ends at the last whole row that fits and says
 * with an arrow that there is more below; the row of units shows whole cards only (CSS snap) and arrows at the sides.
 */
const ROWS = '.sh-fx, .abrow, .vrow, .ms-lv, .ms-fork, .ms-bar';
/** room for the arrow under the last whole row (px) */
const ARROW = 13;

function fitBody(b: HTMLElement): void {
  const box = b.getBoundingClientRect(), left = b.scrollHeight - b.clientHeight - b.scrollTop, more = left > 2;
  let cut = 0;
  if (more) for (const r of b.querySelectorAll(ROWS)) { const y = r.getBoundingClientRect().bottom - box.top; if (y <= b.clientHeight - ARROW && y > cut) cut = y; }
  b.style.setProperty('--cut', more ? `${Math.ceil(cut || b.clientHeight - ARROW) + 1}px` : '100%');
  b.parentElement?.classList.toggle('more', more);
}
function fitRow(o: HTMLElement): void {
  const p = o.parentElement?.classList, left = o.scrollWidth - o.clientWidth - o.scrollLeft;
  p?.toggle('more-l', o.scrollLeft > 4); p?.toggle('more-r', left > 4);
}
/** Keep `el` fitted while it lives (first layout, size changes, scrolling); returns it */
export function fitted<T extends HTMLElement>(el: T, kind: 'body' | 'row'): T {
  const run = (): void => (kind === 'body' ? fitBody : fitRow)(el);
  new ResizeObserver(run).observe(el);
  el.addEventListener('scroll', run, { passive: true });
  return el;
}
