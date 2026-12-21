/**
 * Eingabe: Tastatur + Maus, Gamepad und Touch → Intent (Weltkoordinaten).
 * Bildschirm-Richtungen werden über die Ansichts-Drehung in Weltrichtungen umgerechnet.
 * Belegung umstellbar (Einstellungen), erkennt das zuletzt benutzte Gerät.
 */
import type { Intent } from '../core/intent';
import { emptyIntent } from '../core/intent';
import type { View } from '../render/view';
import { touch, isTouchDevice } from './touch';
import { EdgeLatch } from './latch';
import { firstPad } from './pads';

import { ACTIONS, DEFAULT_KEYS, PAD, PAD_ULT, noteUse, type Action } from './keys';
export type { Action } from './keys';
export type Device = 'kb' | 'pad' | 'touch';
/** seconds of left-stick-only movement after which pad aim follows movement again */
const PAD_KEEP = 1.5;

/** last used binding per action (key code or MouseN); kept across rooms, the hints name it */
export const lastUsed: Partial<Record<Action, string>> = {};

export class Input {
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  /** Auf Touch-Geräten gilt Touch von Anfang an, sonst stünde die Anzeige bis zur ersten Berührung auf Tastatur */
  device: Device = isTouchDevice() ? 'touch' : 'kb';
  /** keys and mouse buttons (codes); edges wait for a frame that ran a logic tick */
  private kb = new EdgeLatch<string>();
  /** gamepad buttons (index) */
  private pad = new EdgeLatch<number>();
  private mouseX = 0; private mouseY = 0; mouseIn = false;
  private padAx = [0, 0, 0, 0];
  private wheel = 0;
  /** right stick: last aim direction (screen), kept until the left stick moves alone for PAD_KEEP s */
  private padAimX = 0; private padAimY = 0; private padFree = 0;
  /** tear-off choice (Teil 2.4): the screen-x stick or keys step the mark once per push; kept until a tick took it */
  private pickLatch = 0; private pickPend = 0;
  /** touch results of this poll in WORLD directions (the game turns them into assist targets) */
  readonly tch = {
    /** fire control dragged by hand (unit vector, 0 = look direction) */
    fireX: 0, fireY: 0,
    /** ability released this frame: slot (-1 = none), direction and strength (0 = tapped: assist target) */
    castSlot: -1, castX: 0, castY: 0, castM: 0,
    /** ability being dragged (-1 = none): range preview */
    aimSlot: -1, aimX: 0, aimY: 0, aimM: 0,
  };
  /** Bildschirm → Kamerakoordinaten (vom Spiel gesetzt) */
  toCam: (x: number, y: number) => [number, number] = (x, y) => [x, y];
  enabled = true;
  private onKey = (e: KeyboardEvent, d: boolean) => {
    if (e.repeat) { if (this.isBound(e.code)) e.preventDefault(); return; }
    if (d) { this.kb.press(e.code); noteUse(this.keys, e.code, lastUsed); } else this.kb.release(e.code);
    this.device = 'kb';
    if (this.isBound(e.code) && e.code !== 'F12') e.preventDefault();
  };
  private kd = (e: KeyboardEvent) => this.onKey(e, true);
  private ku = (e: KeyboardEvent) => this.onKey(e, false);
  private md = (e: PointerEvent) => { if (e.pointerType === 'touch') return; this.kb.press('Mouse' + e.button); noteUse(this.keys, 'Mouse' + e.button, lastUsed); this.device = 'kb'; };
  private mu = (e: PointerEvent) => { if (e.pointerType === 'touch') return; this.kb.release('Mouse' + e.button); };
  private mm = (e: PointerEvent) => { if (e.pointerType === 'touch') return; this.mouseX = e.clientX; this.mouseY = e.clientY; this.mouseIn = true; this.device = 'kb'; };
  private wh = (e: WheelEvent) => { this.wheel += Math.sign(e.deltaY); };
  private blur = () => { this.kb.releaseAll(); };
  private ctx = (e: Event) => e.preventDefault();
  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', this.kd);
    window.addEventListener('keyup', this.ku);
    canvas.addEventListener('pointerdown', this.md);
    window.addEventListener('pointerup', this.mu);
    window.addEventListener('pointermove', this.mm);
    canvas.addEventListener('wheel', this.wh, { passive: true });
    canvas.addEventListener('contextmenu', this.ctx);
    window.addEventListener('blur', this.blur);
  }
  destroy(): void {
    window.removeEventListener('keydown', this.kd); window.removeEventListener('keyup', this.ku);
    this.canvas.removeEventListener('pointerdown', this.md); window.removeEventListener('pointerup', this.mu); window.removeEventListener('pointermove', this.mm);
    this.canvas.removeEventListener('wheel', this.wh); this.canvas.removeEventListener('contextmenu', this.ctx); window.removeEventListener('blur', this.blur);
  }
  private isBound(code: string): boolean { for (const a of ACTIONS) if (this.keys[a].includes(code)) return true; return false; }
  private held(a: Action): boolean { for (const k of this.keys[a]) if (this.kb.held(k)) return true; return this.padHeld(a) || touch.held(a); }
  private hit(a: Action): boolean { for (const k of this.keys[a]) if (this.kb.hit(k)) return true; return this.padHit(a) || touch.hit(a); }
  private rel(a: Action): boolean { for (const k of this.keys[a]) if (this.kb.rel(k)) return true; return this.padRel(a) || touch.rel(a); }
  /** once per press (pause, debug): acts on the frame, not in a tick */
  private take(a: Action): boolean {
    let r = false;
    for (const k of this.keys[a]) if (this.kb.take(k)) r = true;
    const b = PAD[a]; if (b) for (const i of b) if (this.pad.take(i)) r = true;
    return touch.take(a) || r;
  }
  /** held right now (field swap: interact hold opens the full compare card) */
  isHeld(a: Action): boolean { return this.held(a); }
  /** true once per press, for presses the frame handles itself (field swap) */
  takePress(a: Action): boolean { return this.take(a); }
  private padHeld(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (this.pad.held(i)) return true; return false; }
  private padHit(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (this.pad.hit(i)) return true; return false; }
  private padUlt(): boolean { const [l, r] = PAD_ULT; return this.pad.held(l) && this.pad.held(r) && (this.pad.hit(l) || this.pad.hit(r)); }
  /** mouse position in client pixels (null when the mouse is not over the page) */
  mouseClient(): [number, number] | null { return this.mouseIn ? [this.mouseX, this.mouseY] : null; }
  /** pad aim direction (screen, unit) or null */
  padAim(): [number, number] | null { return this.padAimX || this.padAimY ? [this.padAimX, this.padAimY] : null; }
  private padRel(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (this.pad.rel(i)) return true; return false; }

  private pollPad(): void {
    const gp = firstPad(); // null when there is none or the browser refuses the API (embedded frame)
    const ax = this.padAx;
    if (!gp) { for (let k = 0; k < 16; k++) this.pad.release(k); ax[0] = ax[1] = ax[2] = ax[3] = 0; return; }
    let edge = false;
    for (let k = 0; k < gp.buttons.length; k++) {
      const b = gp.buttons[k], on = b.pressed || b.value > 0.5;
      if (on && !this.pad.held(k)) { this.pad.press(k); edge = true; } else if (!on) this.pad.release(k);
    }
    ax[0] = gp.axes[0] ?? 0; ax[1] = gp.axes[1] ?? 0; ax[2] = gp.axes[2] ?? 0; ax[3] = gp.axes[3] ?? 0;
    if (edge || Math.hypot(ax[0], ax[1]) > 0.4) this.device = 'pad';
  }

  /** Menü-Abfragen (alle Geräte) */
  menuHit(a: Action): boolean { return this.hit(a); }

  /** Eine Absicht für diesen Bildschirm-Takt bauen; out wird wiederverwendet */
  poll(view: View, px: number, py: number, out: Intent = emptyIntent()): Intent {
    this.pollPad();
    if (touch.active) this.device = 'touch';
    const i = out;
    // Bewegung (Bildschirm) → Welt
    let sx = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    let sy = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    const dz = 0.22;
    if (Math.hypot(this.padAx[0], this.padAx[1]) > dz) { sx = this.padAx[0]; sy = this.padAx[1]; }
    if (touch.mx || touch.my) { sx = touch.mx; sy = touch.my; }
    let l = Math.hypot(sx, sy);
    if (l > 1) { sx /= l; sy /= l; l = 1; }
    i.mx = sx * view.cos + sy * view.sin; i.my = -sx * view.sin + sy * view.cos;
    // Zielen
    i.point = false; i.ax = 0; i.ay = 0;
    // tear-off choice: left / right on the screen steps the marked card (an edge per push)
    if (Math.abs(sx) > 0.6 && Math.abs(sx) > Math.abs(sy) * 0.8) { const d = sx > 0 ? 1 : -1; if (this.pickLatch !== d) { this.pickLatch = d; this.pickPend = d; } }
    else if (Math.abs(sx) < 0.3) this.pickLatch = 0;
    i.pickMove = this.pickPend;
    i.pick = touch.pick;
    const toW = (x: number, y: number, o: 'a' | 'f' | 'c' | 'p'): void => {
      const wx = x * view.cos + y * view.sin, wy = -x * view.sin + y * view.cos;
      const t = this.tch;
      if (o === 'a') { i.ax = wx; i.ay = wy; } else if (o === 'f') { t.fireX = wx; t.fireY = wy; } else if (o === 'c') { t.castX = wx; t.castY = wy; } else { t.aimX = wx; t.aimY = wy; }
    };
    // right stick keeps the last direction; moving with the left stick alone for PAD_KEEP s lets aim follow movement
    const rs = Math.hypot(this.padAx[2], this.padAx[3]);
    if (rs > 0.3) { this.padAimX = this.padAx[2] / rs; this.padAimY = this.padAx[3] / rs; this.padFree = 0; }
    else if (this.device === 'pad' && (sx || sy) && !this.held('fire')) { this.padFree += 1 / 60; if (this.padFree > PAD_KEEP) this.padAimX = this.padAimY = 0; }
    if (this.device !== 'pad') this.padAimX = this.padAimY = 0;
    const t = this.tch;
    t.fireX = t.fireY = 0; t.castSlot = touch.castSlot; t.castM = touch.castM; t.aimSlot = touch.aimSlot; t.aimM = touch.aimM;
    if (this.padAimX || this.padAimY) toW(this.padAimX, this.padAimY, 'a');
    else if (this.device === 'kb' && this.mouseIn) {
      const r = this.canvas.getBoundingClientRect();
      const [cx, cy] = this.toCam(this.mouseX - r.left, this.mouseY - r.top);
      i.point = true; i.px = view.wx(cx, cy); i.py = view.wy(cx, cy);
      void px; void py;
    } else if (this.device === 'touch') {
      if (touch.fireAx || touch.fireAy) { toW(touch.fireAx, touch.fireAy, 'f'); toW(touch.fireAx, touch.fireAy, 'a'); }
      if (touch.castSlot >= 0 && touch.castM > 0) toW(touch.castX, touch.castY, 'c');
      if (touch.aimSlot >= 0 && touch.aimM > 0) toW(touch.aimX, touch.aimY, 'p');
    }
    i.attack = this.held('attack');
    i.attackP = this.hit('attack');
    i.attackR = this.rel('attack');
    i.fire = this.held('fire');
    i.fireP = this.hit('fire');
    // no swipe gestures any more (Teil 2.4): on touch the launcher and the slam come from the chain
    i.launcher = this.hit('launcher');
    i.slam = this.hit('slam');
    i.dash = this.hit('dash');
    i.dashHeld = this.held('dash');
    i.interact = this.hit('interact');
    i.ab1 = this.hit('ab1'); i.ab2 = this.hit('ab2'); i.ab3 = this.hit('ab3'); i.ab4 = this.hit('ab4'); i.ult = this.hit('ult') || this.padUlt();
    i.abHeld = (this.held('ab1') ? 1 : 0) | (this.held('ab2') ? 2 : 0) | (this.held('ab3') ? 4 : 0) | (this.held('ab4') ? 8 : 0);
    return i;
  }
  /** Sonder-Tasten (Kamera, Pause, Debug); einmal pro Bild abfragen, vor endFrame */
  rotate(): number { let r = 0; if (this.hit('rotL')) r -= 1; if (this.hit('rotR')) r += 1; if (this.wheel) { r += this.wheel > 0 ? 1 : -1; this.wheel = 0; } return r; }
  pause(): boolean { return this.take('pause'); }
  debug(): boolean { return this.take('debug'); }
  /**
   * End of a frame. `consumed`: the frame ran at least one logic tick (or flushes, e.g. while paused); only then are
   * the edges cleared, so a press polled on a frame without a tick reaches the next tick (lead fact F3).
   */
  endFrame(consumed = true): void { this.kb.endFrame(consumed); this.pad.endFrame(consumed); touch.endFrame(consumed); if (consumed) this.pickPend = 0; }
  clear(): void { this.kb.reset(); this.pad.reset(); }
}
