/**
 * Restart a CSS class animation without forcing a layout (Paket 0, perf): the old way (remove the class, read
 * offsetWidth, add it again) makes the browser lay out the whole page on every hit, about 3 % of the main thread in
 * the stress scene at CPU throttle 4x. A running animation is rewound; a finished one gets its class back one frame
 * later (16 ms, not visible).
 */
const pending = new WeakSet<HTMLElement>();

export function replay(el: HTMLElement, cls: string): void {
  if (!el.classList.contains(cls)) { el.classList.add(cls); return; }
  const running = typeof el.getAnimations === 'function' ? el.getAnimations() : [];
  if (running.length) { for (const a of running) { a.currentTime = 0; a.play(); } return; }
  if (pending.has(el)) return;
  pending.add(el);
  el.classList.remove(cls);
  requestAnimationFrame(() => { pending.delete(el); el.classList.add(cls); });
}
