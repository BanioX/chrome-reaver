/**
 * Eingabe: Tastatur + Maus, Gamepad und Touch → Intent (Weltkoordinaten).
 * Bildschirm-Richtungen werden über die Ansichts-Drehung in Weltrichtungen umgerechnet.
 * Belegung umstellbar (Einstellungen), erkennt das zuletzt benutzte Gerät.
 */
import type { Intent } from '../core/intent';
import { emptyIntent } from '../core/intent';
import type { View } from '../render/view';
import { touch, isTouchDevice } from './touch';

import { ACTIONS, DEFAULT_KEYS, PAD, PAD_ULT, type Action } from './keys';
export type { Action } from './keys';
export type Device = 'kb' | 'pad' | 'touch';
/** seconds of left-stick-only movement after which pad aim follows movement again */
const PAD_KEEP = 1.5;

export class Input {
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  /** Auf Touch-Geräten gilt Touch von Anfang an, sonst stünde die Anzeige bis zur ersten Berührung auf Tastatur */
  device: Device = isTouchDevice() ? 'touch' : 'kb';
  private down = new Set<string>();
  private pressed = new Set<string>();
  private released = new Set<string>();
  private mouseX = 0; private mouseY = 0; mouseIn = false;
  private padPrev: boolean[] = [];
  private padNow: boolean[] = [];
  private padAx = [0, 0, 0, 0];
  private wheel = 0;
  /** right stick: last aim direction (screen), kept until the left stick moves alone for PAD_KEEP s */
  private padAimX = 0; private padAimY = 0; private padFree = 0;
  /** touch results of this poll in WORLD directions (the game turns them into assist targets) */
  readonly tch = {
    /** fire control dragged by hand (unit vector, 0 = assist target) */
    fireX: 0, fireY: 0,
    /** fire control swiped: next target in this direction (0 = none) */
    nextX: 0, nextY: 0,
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
    if (d) { this.down.add(e.code); this.pressed.add(e.code); } else { this.down.delete(e.code); this.released.add(e.code); }
    this.device = 'kb';
    if (this.isBound(e.code) && e.code !== 'F12') e.preventDefault();
  };
  private kd = (e: KeyboardEvent) => this.onKey(e, true);
  private ku = (e: KeyboardEvent) => this.onKey(e, false);
  private md = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const c = 'Mouse' + e.button; this.down.add(c); this.pressed.add(c); this.device = 'kb'; };
  private mu = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const c = 'Mouse' + e.button; this.down.delete(c); this.released.add(c); };
  private mm = (e: PointerEvent) => { if (e.pointerType === 'touch') return; this.mouseX = e.clientX; this.mouseY = e.clientY; this.mouseIn = true; this.device = 'kb'; };
  private wh = (e: WheelEvent) => { this.wheel += Math.sign(e.deltaY); };
  private blur = () => { this.down.clear(); };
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
  private held(a: Action): boolean { for (const k of this.keys[a]) if (this.down.has(k)) return true; return this.padHeld(a) || touch.held(a); }
  private hit(a: Action): boolean { for (const k of this.keys[a]) if (this.pressed.has(k)) return true; return this.padHit(a) || touch.hit(a); }
  private rel(a: Action): boolean { for (const k of this.keys[a]) if (this.released.has(k)) return true; return this.padRel(a) || touch.rel(a); }
  private padHeld(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (this.padNow[i]) return true; return false; }
  private padHit(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (this.padNow[i] && !this.padPrev[i]) return true; return false; }
  private padUlt(): boolean { return this.padNow[PAD_ULT[0]] && this.padNow[PAD_ULT[1]] && !(this.padPrev[PAD_ULT[0]] && this.padPrev[PAD_ULT[1]]); }
  /** mouse position in client pixels (null when the mouse is not over the page) */
  mouseClient(): [number, number] | null { return this.mouseIn ? [this.mouseX, this.mouseY] : null; }
  /** pad aim direction (screen, unit) or null */
  padAim(): [number, number] | null { return this.padAimX || this.padAimY ? [this.padAimX, this.padAimY] : null; }
  private padRel(a: Action): boolean { const b = PAD[a]; if (!b) return false; for (const i of b) if (!this.padNow[i] && this.padPrev[i]) return true; return false; }

  private pollPad(): void {
    this.padPrev = this.padNow.slice();
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let gp: Gamepad | null = null;
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (!gp) { this.padNow = []; this.padAx = [0, 0, 0, 0]; return; }
    this.padNow = gp.buttons.map((b) => b.pressed || b.value > 0.5);
    this.padAx = [gp.axes[0] ?? 0, gp.axes[1] ?? 0, gp.axes[2] ?? 0, gp.axes[3] ?? 0];
    if (this.padNow.some((b, i) => b && !this.padPrev[i]) || Math.hypot(this.padAx[0], this.padAx[1]) > 0.4) this.device = 'pad';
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
    const toW = (x: number, y: number, o: 'a' | 'f' | 'n' | 'c' | 'p'): void => {
      const wx = x * view.cos + y * view.sin, wy = -x * view.sin + y * view.cos;
      const t = this.tch;
      if (o === 'a') { i.ax = wx; i.ay = wy; } else if (o === 'f') { t.fireX = wx; t.fireY = wy; } else if (o === 'n') { t.nextX = wx; t.nextY = wy; } else if (o === 'c') { t.castX = wx; t.castY = wy; } else { t.aimX = wx; t.aimY = wy; }
    };
    // right stick keeps the last direction; moving with the left stick alone for PAD_KEEP s lets aim follow movement
    const rs = Math.hypot(this.padAx[2], this.padAx[3]);
    if (rs > 0.3) { this.padAimX = this.padAx[2] / rs; this.padAimY = this.padAx[3] / rs; this.padFree = 0; }
    else if (this.device === 'pad' && (sx || sy) && !this.held('fire')) { this.padFree += 1 / 60; if (this.padFree > PAD_KEEP) this.padAimX = this.padAimY = 0; }
    if (this.device !== 'pad') this.padAimX = this.padAimY = 0;
    const t = this.tch;
    t.fireX = t.fireY = t.nextX = t.nextY = 0; t.castSlot = touch.castSlot; t.castM = touch.castM; t.aimSlot = touch.aimSlot; t.aimM = touch.aimM;
    if (this.padAimX || this.padAimY) toW(this.padAimX, this.padAimY, 'a');
    else if (this.device === 'kb' && this.mouseIn) {
      const r = this.canvas.getBoundingClientRect();
      const [cx, cy] = this.toCam(this.mouseX - r.left, this.mouseY - r.top);
      i.point = true; i.px = view.wx(cx, cy); i.py = view.wy(cx, cy);
      void px; void py;
    } else if (this.device === 'touch') {
      if (touch.fireAx || touch.fireAy) { toW(touch.fireAx, touch.fireAy, 'f'); toW(touch.fireAx, touch.fireAy, 'a'); }
      if (touch.nextX || touch.nextY) toW(touch.nextX, touch.nextY, 'n');
      if (touch.castSlot >= 0 && touch.castM > 0) toW(touch.castX, touch.castY, 'c');
      if (touch.aimSlot >= 0 && touch.aimM > 0) toW(touch.aimX, touch.aimY, 'p');
    }
    i.attack = this.held('attack');
    i.attackP = this.hit('attack');
    i.attackR = this.rel('attack');
    i.fire = this.held('fire');
    i.fireP = this.hit('fire');
    i.launcher = this.hit('launcher') || touch.swipe === 'up';
    i.slam = this.hit('slam') || touch.swipe === 'down';
    i.dash = this.hit('dash');
    i.interact = this.hit('interact');
    i.ab1 = this.hit('ab1'); i.ab2 = this.hit('ab2'); i.ab3 = this.hit('ab3'); i.ab4 = this.hit('ab4'); i.ult = this.hit('ult') || this.padUlt();
    i.abHeld = (this.held('ab1') ? 1 : 0) | (this.held('ab2') ? 2 : 0) | (this.held('ab3') ? 4 : 0) | (this.held('ab4') ? 8 : 0);
    return i;
  }
  /** Sonder-Tasten (Kamera, Pause, Debug); einmal pro Bild abfragen, vor endFrame */
  rotate(): number { let r = 0; if (this.hit('rotL')) r -= 1; if (this.hit('rotR')) r += 1; if (this.wheel) { r += this.wheel > 0 ? 1 : -1; this.wheel = 0; } return r; }
  pause(): boolean { return this.hit('pause'); }
  debug(): boolean { return this.hit('debug'); }
  /** Flanken zurücksetzen (nach dem Bild) */
  endFrame(): void { this.pressed.clear(); this.released.clear(); touch.endFrame(); }
  clear(): void { this.down.clear(); this.pressed.clear(); this.released.clear(); }
}
