/**
 * Touch-Steuerung (Design 6, quer; Teil 2.4: vier Knöpfe, keine Wischgesten): links ein schwebender Stick; rechts
 * der grosse Hieb-Knopf (Tippen = Hieb, Halten = schwer; Aufwärts- und Abwärtshieb kommen aus der Kette), die
 * Feuer-Fläche (Tippen oder Halten = Feuer in Blickrichtung, Ziehen = zweiter Stick, von Hand zielen), Ausweichen
 * (Tippen = ausweichen, Halten = Düsenflug) und EIN Fähigkeiten-Knopf mit der gewählten Fähigkeit (Tippen = in
 * Blickrichtung, Ziehen = von Hand mit Reichweiten-Vorschau, Loslassen wirkt; die Wahl liegt im Pausenmenü).
 * Interagieren und Ult erscheinen nur bei Bedarf. Alle Richtungen hier sind Bildschirm-Richtungen; die Eingabe
 * rechnet sie in Weltrichtungen um.
 */
import type { Action } from './keys';
import { EdgeLatch } from './latch';

export interface TouchLayout { size: number; opacity: number; left: boolean; offX: number; offY: number; }

/** Weg in px (bei Grösse 1): ab hier zählt ein Finger als gezogen; Radius des Feuer-Sticks */
const DRAG = 14, FIRE_R = 60;
const AB_ACTS = ['ab1', 'ab2', 'ab3', 'ab4'] as const;

class TouchState {
  active = false;
  /** Stick (Bildschirm, Länge 0..1) */
  mx = 0; my = 0;
  /** letzte Stick-Richtung (Einheitsvektor) */
  ax = 0; ay = 0;
  /** Feuer-Fläche als zweiter Stick: Zugrichtung (Einheitsvektor, 0 = nicht gezogen: Blickrichtung) */
  fireAx = 0; fireAy = 0;
  /** Platz der Fähigkeit (0..3) auf dem einen Fähigkeiten-Knopf (Einstellung touchAbility) */
  abSel = 0;
  /** Abriss-Wahl: angetippte Karte (einmalig, -1 = keine) */
  pick = -1;
  /** Fähigkeit, die gerade gezogen wird (-1 = keine), Richtung und Stärke 0..1 */
  aimSlot = -1; aimX = 0; aimY = 0; aimM = 0;
  /** Fähigkeit beim Loslassen: Platz (-1 = keine), Richtung und Stärke (0 = getippt: Hilfsziel) */
  castSlot = -1; castX = 0; castY = 0; castM = 0;
  /** buttons; edges wait for a frame that ran a logic tick */
  private btn = new EdgeLatch<Action>();
  /** abilities act on release: held while dragged, their edge comes with the release (cleared like the latch) */
  private abDown = new Set<Action>();
  private castHit = new Set<Action>();
  private root: HTMLElement | null = null;
  private stick: { id: number; x: number; y: number; el: HTMLElement; knob: HTMLElement } | null = null;
  /** Knöpfe nach Aktion (für Anzeige: Abklingzeit, Ladung, Ziel) */
  readonly btns: Partial<Record<Action, HTMLElement>> = {};
  layout: TouchLayout = { size: 1, opacity: 0.75, left: false, offX: 0, offY: 0 };
  held(a: Action): boolean { return this.btn.held(a) || this.abDown.has(a); }
  hit(a: Action): boolean { return this.btn.hit(a) || this.castHit.has(a); }
  rel(a: Action): boolean { return this.btn.rel(a); }
  take(a: Action): boolean { return this.btn.take(a); }
  /** end of a frame: one-shot results (hits, swipe, released cast) stay until a frame consumed them */
  endFrame(consumed = true): void {
    this.btn.endFrame(consumed);
    if (!consumed) return;
    this.castHit.clear(); this.pick = -1; this.castSlot = -1;
  }
  press(a: Action): void { this.btn.press(a); }
  release(a: Action): void { this.btn.release(a); }
  get mounted(): boolean { return !!this.root; }

  /** Steuerung einblenden (nur auf Touch-Geräten oder auf Wunsch) */
  mount(parent: HTMLElement): void {
    if (this.root) return;
    const root = document.createElement('div');
    root.className = 'touch';
    this.root = root;
    parent.appendChild(root);
    this.mountStick(root);
    const pad = document.createElement('div'); pad.className = 'tpad'; root.appendChild(pad);
    // Hieb: Tippen = Hieb, Halten = schwer
    this.button(pad, 'attack', 'big atk', { down: () => this.press('attack'), up: () => this.release('attack') });
    // Feuer: Tippen oder Halten = Blickrichtung, Ziehen = zweiter Stick (Teil 2.4: kein Auto-Ziel, kein Wischen)
    this.button(pad, 'fire', 'fire', {
      down: () => { this.fireAx = this.fireAy = 0; this.press('fire'); },
      move: (dx, dy) => {
        const l = Math.hypot(dx, dy);
        if (l > DRAG * this.layout.size) { this.fireAx = dx / l; this.fireAy = dy / l; }
        this.stickKnob(this.btns.fire, dx, dy, FIRE_R * this.layout.size);
        return false;
      },
      up: () => { this.fireAx = this.fireAy = 0; this.stickKnob(this.btns.fire, 0, 0, 1); this.release('fire'); },
    });
    this.button(pad, 'dash', 'dash', { down: () => this.press('dash'), up: () => this.release('dash') });
    // eine Fähigkeit (die gewählte): Loslassen wirkt
    const ab = (): typeof AB_ACTS[number] => AB_ACTS[this.abSel] ?? 'ab1';
    let held: typeof AB_ACTS[number] = 'ab1';
    this.button(pad, 'ab1', 'ab abq', {
      down: () => { held = ab(); this.aimSlot = this.abSel; this.aimM = 0; this.abDown.add(held); },
      move: (dx, dy) => {
        const l = Math.hypot(dx, dy), R = 70 * this.layout.size;
        if (l > DRAG * this.layout.size) { this.aimX = dx / l; this.aimY = dy / l; this.aimM = Math.min(1, l / R); } else this.aimM = 0;
        return false;
      },
      up: (_dx, _dy, _dt, cancel) => {
        const slot = this.aimSlot;
        this.aimSlot = -1; this.aimM = 0;
        this.abDown.delete(held);
        if (!cancel && slot >= 0) { this.castSlot = slot; this.castX = this.aimX; this.castY = this.aimY; this.castM = this.aimM; this.castHit.add(held); }
      },
    });
    this.button(pad, 'interact', 'int', { down: () => this.press('interact'), up: () => this.release('interact') });
    this.button(root, 'ult', 'ult', { down: () => this.press('ult'), up: () => this.release('ult') });
    this.button(root, 'pause', 'pau', { down: () => this.press('pause'), up: () => this.release('pause') });
    this.showInteract(false); this.showUlt(false);
    this.apply();
  }

  private mountStick(root: HTMLElement): void {
    const zone = document.createElement('div');
    zone.className = 'tzone';
    root.appendChild(zone);
    const base = document.createElement('div'); base.className = 'tstick';
    const knob = document.createElement('div'); knob.className = 'tknob';
    base.appendChild(knob); root.appendChild(base);
    base.style.display = 'none';
    zone.addEventListener('pointerdown', (e) => {
      if (this.stick) return;
      this.active = true;
      zone.setPointerCapture(e.pointerId);
      this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, el: base, knob };
      base.style.display = 'block'; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
      knob.style.transform = 'translate(-50%,-50%)';
    });
    zone.addEventListener('pointermove', (e) => {
      const s = this.stick; if (!s || s.id !== e.pointerId) return;
      const R = 52 * this.layout.size;
      let dx = e.clientX - s.x, dy = e.clientY - s.y;
      const l = Math.hypot(dx, dy);
      if (l > R) { s.x += (dx / l) * (l - R); s.y += (dy / l) * (l - R); dx = e.clientX - s.x; dy = e.clientY - s.y; base.style.left = s.x + 'px'; base.style.top = s.y + 'px'; }
      const m = Math.min(1, Math.hypot(dx, dy) / R);
      const a = Math.atan2(dy, dx);
      this.mx = m > 0.12 ? Math.cos(a) * m : 0; this.my = m > 0.12 ? Math.sin(a) * m : 0;
      if (m > 0.12) { this.ax = Math.cos(a); this.ay = Math.sin(a); }
      knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * m * R}px), calc(-50% + ${Math.sin(a) * m * R}px))`;
    });
    const end = (e: PointerEvent) => { if (this.stick && this.stick.id === e.pointerId) { this.stick = null; this.mx = this.my = 0; base.style.display = 'none'; } };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }

  /**
   * One button with pointer capture. `move` gets the drag since the press (dx, dy in px, dt in ms) and may
   * return true to end the gesture early; `up` gets the same plus cancel (pointercancel).
   */
  private button(parent: HTMLElement, a: Action, cls: string, h: {
    down: () => void;
    move?: (dx: number, dy: number, dt: number) => boolean;
    up: (dx: number, dy: number, dt: number, cancel: boolean) => void;
  }): HTMLElement {
    const b = document.createElement('div');
    b.className = 'tbtn ' + cls; b.dataset.a = a;
    let sx = 0, sy = 0, t0 = 0, id = -1, done = false;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (id !== -1) return;
      this.active = true; id = e.pointerId; sx = e.clientX; sy = e.clientY; t0 = performance.now(); done = false;
      try { b.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      b.classList.add('on');
      h.down();
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || done || !h.move) return;
      if (h.move(e.clientX - sx, e.clientY - sy, performance.now() - t0)) { done = true; b.classList.remove('on'); }
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; b.classList.remove('on');
      if (!done) h.up(e.clientX - sx, e.clientY - sy, performance.now() - t0, e.type === 'pointercancel');
      done = false;
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    parent.appendChild(b);
    this.btns[a] = b;
    return b;
  }
  /** Feuer-Stick: der Knopfinhalt folgt dem Finger ein Stück (zeigt die Zugrichtung) */
  private stickKnob(b: HTMLElement | undefined, dx: number, dy: number, R: number): void {
    if (!b) return;
    const l = Math.hypot(dx, dy), k = l > R ? R / l : 1, m = 0.35;
    b.style.setProperty('--kx', (dx * k * m).toFixed(1) + 'px'); b.style.setProperty('--ky', (dy * k * m).toFixed(1) + 'px');
    b.classList.toggle('drag', l > DRAG * this.layout.size);
  }
  /** Interagieren nur zeigen, wenn es etwas zu tun gibt (Beute, Tür, Abriss in Reichweite) */
  showInteract(on: boolean): void { const b = this.btns.interact; if (b) b.classList.toggle('hide', !on); }
  /** Ult erst zeigen, wenn sie bereit ist */
  showUlt(on: boolean): void { const b = this.btns.ult; if (b) b.classList.toggle('hide', !on); }
  apply(): void {
    if (!this.root) return;
    const l = this.layout;
    this.root.style.setProperty('--ts', String(l.size));
    this.root.style.setProperty('--to', String(l.opacity));
    this.root.style.setProperty('--tx', l.offX + 'px');
    this.root.style.setProperty('--ty', l.offY + 'px');
    this.root.classList.toggle('lefty', l.left);
  }
  show(on: boolean): void { if (this.root) this.root.style.display = on ? '' : 'none'; }
  unmount(): void {
    this.root?.remove(); this.root = null; this.stick = null; this.btn.reset(); this.castHit.clear(); this.abDown.clear(); this.mx = this.my = 0;
    for (const k of Object.keys(this.btns)) delete this.btns[k as Action];
    this.aimSlot = -1; this.castSlot = -1; this.fireAx = this.fireAy = 0;
  }
}
export const touch = new TouchState();
export const isTouchDevice = (): boolean => typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;
