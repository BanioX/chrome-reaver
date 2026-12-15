/**
 * Boss bar (design 7): name, a wide bar of the three defence layers with notches at the phase thresholds, and the
 * three part icons (claw, hopper, signature fist) with their weak point meters: dim while the part is no weak point,
 * gold while it is, cyan with the finisher prompt, crossed out when torn. Writes to the DOM only on change.
 * Radio strip: short non-blocking radio lines in the fight (KILN orange, Null cyan), queued by their delay.
 */
import type { World } from '../../core/world';
import type { Enemy } from '../../core/entities';
import { BOSS_PART_IDS } from '../../core/bossrt';
import { t } from '../../i18n';
import { castUrl } from '../itemui';

const el = (cls: string, parent: HTMLElement, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
/** structure shares where the phases start (design 5.3: 66 and 33 %) */
const NOTCHES = [0.66, 0.33];
/** seconds a radio line stays */
const RADIO_T = 4.2;

export class BossBar {
  readonly root: HTMLElement;
  private name: HTMLElement; private fill: HTMLElement[] = []; private parts: { box: HTMLElement; img: HTMLImageElement; m: HTMLElement }[] = [];
  private cache: Record<string, string | number> = {};
  constructor(parent: HTMLElement) {
    const r = this.root = el('h-boss', parent);
    this.name = el('nm', r);
    const bb = el('bb', r);
    for (const c of ['st', 'ar', 'sh']) this.fill.push(el('bf ' + c, bb));
    for (const n of NOTCHES) { const k = el('notch', bb); k.style.left = n * 100 + '%'; }
    const ps = el('bparts', r);
    for (const id of BOSS_PART_IDS) {
      const box = el('bpart', ps); box.dataset.part = id; box.title = t('boss.part.' + id);
      const img = el('', box, 'img') as HTMLImageElement; img.alt = '';
      const mb = el('mb', box); this.parts.push({ box, img, m: el('mf', mb) });
    }
  }
  private set(k: string, v: string | number, fn: () => void): void { if (this.cache[k] !== v) { this.cache[k] = v; fn(); } }

  update(w: World): void {
    let b: Enemy | null = null;
    for (const e of w.enemies) if (e.alive && e.boss) { b = e; break; }
    this.set('on', b ? b.boss!.id : '', () => { this.root.style.display = b ? 'block' : 'none'; this.root.parentElement?.classList.toggle('boss-on', !!b); if (b) this.name.textContent = t('b.' + b.boss!.id + '.name'); });
    if (!b) return;
    const tot = b.shieldMax + b.armorMax + b.structureMax || 1;
    const st = Math.max(0, b.structure) / tot, ar = Math.max(0, b.armor) / tot, sh = Math.max(0, b.shield) / tot;
    this.set('hp', Math.round((st + ar + sh) * 500), () => {
      this.fill[0].style.width = st * 100 + '%';
      this.fill[1].style.left = st * 100 + '%'; this.fill[1].style.width = ar * 100 + '%';
      this.fill[2].style.left = (st + ar) * 100 + '%'; this.fill[2].style.width = sh * 100 + '%';
    });
    const rt = b.bossRt;
    for (let i = 0; i < 3; i++) {
      const p = this.parts[i];
      if (!p.img.src) { const u = castUrl(`b/${b.boss!.id}/torn/${BOSS_PART_IDS[i]}/2`); if (u) p.img.src = u; }
      const torn = (b.partMask & (1 << i)) !== 0, max = rt ? rt.meterMax[i] : 0;
      const state = torn ? 'torn' : rt && rt.prompt === i ? 'prompt' : max > 0 ? 'open' : 'shut';
      this.set('p' + i, state, () => { p.box.className = 'bpart ' + state; });
      const k = !torn && max > 0 && rt ? Math.min(1, rt.meter[i] / max) : 0;
      this.set('m' + i, Math.round(k * 50), () => { p.m.style.width = k * 100 + '%'; });
    }
  }
}

interface Line { who: 'kiln' | 'null'; key: string; at: number }

export class RadioStrip {
  private root: HTMLElement; private who: HTMLElement; private say: HTMLElement;
  private q: Line[] = []; private left = 0; private t = 0;
  constructor(parent: HTMLElement) {
    this.root = el('h-radio', parent); this.who = el('who', this.root, 'b'); this.say = el('say', this.root, 'span');
  }
  /** queue a line; `at` is its delay in seconds from now */
  push(who: 'kiln' | 'null', key: string, at: number): void { this.q.push({ who, key, at: this.t + Math.max(0, at) }); this.q.sort((a, b) => a.at - b.at); }
  update(dt: number): void {
    this.t += dt;
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.root.classList.remove('on'); }
    if (this.q.length && this.q[0].at <= this.t && this.left <= 0.3) {
      const l = this.q.shift()!;
      this.root.dataset.who = l.who;
      this.who.textContent = t('radio.who.' + l.who);
      this.say.textContent = t(l.key);
      this.root.classList.add('on');
      this.left = RADIO_T;
    }
  }
  /** lines shown or waiting (tests) */
  get busy(): boolean { return this.left > 0 || this.q.length > 0; }
}
