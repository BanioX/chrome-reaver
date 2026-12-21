/**
 * HUD building blocks: ability slot (icon, cooldown sweep, charge cost, key glyph, "free" marker) and the charge
 * ring (fill, flash when full, second ring for overflow). Both write to the DOM only when a value changes and are
 * used by the HUD row (keyboard, pad) and by the touch buttons.
 */
import type { World } from '../../core/world';
import { replay } from '../replay';
import { abilityCd, abilityCost } from '../../core/abilities';
import { ABILITY_KINDS } from '../../core/types/mods';
import { glyph, keyCap } from '../glyphs';
import { t } from '../../i18n';

const el = (cls: string, parent: HTMLElement, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };

export class AbilitySlot {
  private ic: HTMLElement; private sw: HTMLElement; private cd: HTMLElement; private cost: HTMLElement; private key: HTMLElement; private free: HTMLElement;
  private k = { id: '', sw: -1, cd: '', cost: -1, key: '', st: '' };
  constructor(readonly root: HTMLElement, public slot: number) {
    root.classList.add('abs');
    this.ic = el('ic', root); this.sw = el('sw', root); this.cd = el('cd', root);
    this.cost = el('cost', root); this.key = el('key', root); this.free = el('free', root);
    this.free.textContent = t('hud.free');
  }
  /** show another ability slot on this button (touch: the one ability button, Teil 2.4) */
  setSlot(slot: number): void { this.slot = slot; this.k.id = '\u0000'; this.k.sw = -1; this.k.cd = '\u0000'; this.k.cost = -2; this.k.st = ''; }
  /** key: label of the button for the device in use ('' = none, e.g. touch) */
  update(w: World, key: string, pad: boolean): void {
    const p = w.player, ab = p.kit.abilities[this.slot], k = this.k;
    const id = ab ? ab.id : '';
    if (id !== k.id) {
      k.id = id;
      this.ic.replaceChildren(ab ? glyph('ab-' + (ABILITY_KINDS[ab.kind] ?? 'blast'), 27) : '');
      this.root.classList.toggle('empty', !ab);
      this.root.classList.toggle('rng', !!ab && ab.src === 1);
      this.root.title = ab ? t('ab.' + ab.id + '.name') : '';
    }
    if (key !== k.key) { k.key = key; this.key.replaceChildren(key ? keyCap(key, pad) : ''); }
    if (!ab) return;
    const cdLeft = p.abCd[this.slot], full = Math.max(0.01, abilityCd(w, ab)), frac = Math.max(0, Math.min(1, cdLeft / full));
    const sw = Math.round(frac * 60);
    if (sw !== k.sw) { k.sw = sw; this.sw.style.setProperty('--p', String(frac)); }
    const cdTxt = cdLeft > 0 ? (cdLeft < 1 ? cdLeft.toFixed(1) : String(Math.ceil(cdLeft))) : '';
    if (cdTxt !== k.cd) { k.cd = cdTxt; this.cd.textContent = cdTxt; }
    const cost = Math.round(abilityCost(w, ab));
    if (cost !== k.cost) { k.cost = cost; this.cost.textContent = cost > 0 ? String(cost) : ''; }
    const isFree = cost > 0 && ab.src === 1 && p.freeRanged;
    const st = cdLeft > 0 ? 'cd' : isFree ? 'free' : cost > p.charge ? 'poor' : 'ready';
    if (st !== k.st) {
      const was = k.st;
      k.st = st; this.root.dataset.st = st;
      if (st === 'ready' && was === 'cd') { replay(this.root, 'rdy'); }
    }
  }
}

/** Charge ring: conic fill (--c 0..1), overflow ring (--o 0..1), flash when it fills up */
export class ChargeRing {
  private last = -1; private full = false;
  constructor(readonly root: HTMLElement) { root.classList.add('cring'); el('o', root); }
  update(charge: number, max: number, loaded = charge >= max): void {
    const c = Math.max(0, Math.min(1, charge / max)), o = Math.max(0, Math.min(1, (charge - max) / max));
    const key = Math.round(c * 60) + Math.round(o * 60) * 100 + (loaded ? 1e4 : 0);
    if (key === this.last) return;
    this.last = key;
    this.root.style.setProperty('--c', String(c));
    this.root.style.setProperty('--o', String(o));
    this.root.classList.toggle('over', o > 0.005);
    const full = loaded;
    if (full && !this.full) { replay(this.root, 'flash'); }
    this.full = full; this.root.classList.toggle('full', full);
  }
}
