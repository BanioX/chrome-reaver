/**
 * Kampf-HUD als DOM-Schicht über dem Spiel (Design 7): drei Abwehr-Schichten (Schild, Panzer, Struktur),
 * Dash-Ladungen, Ladung als Leiste und als Ring am Fadenkreuz oder an der Feuer-Fläche, Fähigkeiten mit Symbol,
 * Abklingzeit, Kosten und Tasten-Symbol, Kombo mit Stil-Rang und "gemischt", Wellen-Punkte, Treffer-Richtung,
 * Warnung bei wenig Struktur, Abriss-Hinweis mit dem Symbol des benutzten Geräts. Teil 2.2: die zwei Hand-Tasten
 * zeigen das Zeichen der Waffe ihrer Hand (Klinge, Faust der leeren Hand, Fadenkreuz einer Fernkampfwaffe), am Touch
 * auf den zwei grossen Knöpfen, sonst neben den Fähigkeiten.
 * Schreibt ins DOM nur, wenn sich ein Wert ändert.
 */
import type { World } from '../../core/world';
import { replay } from '../replay';
import { RANKS } from '../../core/damage';
import { DEFAULT_KEYS, keyLabel, padLabel, shownBinding, type Action } from '../../input/keys';
import { t } from '../../i18n';
import { lastUsed, type Device } from '../../input/input';
import { touch } from '../../input/touch';
import { glyph, keyCap } from '../glyphs';
import { AbilitySlot, ChargeRing } from './hudslots';
import { BossBar, RadioStrip } from './bossbar';
import type { KitHand } from '../../core/types';
import { JET, TEAR_PICK } from '../../data/balance';
import { PARTS } from '../../data/enemies';
import { enemyAt } from '../../core/actors';
import { itemIcon, unitTag } from '../itemui';
import { wornUnit } from '../../data/units';
import { findBase } from '../../data/bases';
import type { ItemSeed } from '../../core/types';

/** Glyph of a hand: gun = crosshair, empty hand = fist, any other weapon = blade */
export const handGlyph = (h: KitHand | undefined): string => (h?.gun ? 'fire' : h?.fist ? 'fist' : 'melee');
/** Action (button) of a hand: right `attack`, left `fire` */
const HAND_ACT: Action[] = ['attack', 'fire'];
const FIN_ACTS: Action[] = ['attack', 'fire', 'interact'];

const el = (cls: string, parent: HTMLElement, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
const AB: Action[] = ['ab1', 'ab2', 'ab3', 'ab4'];
/** hit direction marks shown at once, and how long one stays (s) */
const DIRS = 4, DIR_T = 0.9;
/** structure share below which the warning shows */
const LOW = 0.3;
/** tear-off prompt: height of the key above its point, and the side margin (css px) */
const FIN_KEY_H = 34, FIN_EDGE = 40;

export class Hud {
  readonly root: HTMLElement;
  private bars: { fill: HTMLElement; lag: HTMLElement; box: HTMLElement; lagV: number }[] = [];
  private hpText: HTMLElement;
  private dashes: HTMLElement; private ocBar: HTMLElement;
  /** Düsen-Balken (E-078) */
  private jetBox!: HTMLElement; private jetFill!: HTMLElement;
  private chg: HTMLElement; private chgFill: HTMLElement; private chgOver: HTMLElement; private chgFull = false;
  private lootCr: HTMLElement; private lootFr: HTMLElement;
  private comboBox: HTMLElement; private comboN: HTMLElement; private rankL: HTMLElement; private rankBar: HTMLElement; private mixed: HTMLElement;
  private route!: HTMLElement;
  private obj: HTMLElement; private objT: HTMLElement; private waves: HTMLElement;
  private boss: BossBar;
  readonly radio: RadioStrip;
  private banner: HTMLElement;
  private slots: AbilitySlot[] = [];
  private touchSlots: AbilitySlot[] = [];
  private ret: HTMLElement; private retRing: ChargeRing; private fireRing: ChargeRing | null = null;
  private dirs: { e: HTMLElement; t: number }[] = []; private dirNext = 0;
  private fin: HTMLElement; private finKey: HTMLElement;
  private handBox: HTMLElement;
  /** touch button that carries the charge ring (the gun hand's) */
  private gunBtn: HTMLElement | null = null;
  private cache: Record<string, string | number | boolean> = {};
  private bannerT = 0;
  colorblind = false;
  private hint: HTMLElement; private hintT = 0;
  private stage: HTMLElement;
  private mast: HTMLElement;
  /** Tastenbelegung für die Hinweise */
  keys: Record<string, string[]> = DEFAULT_KEYS;
  device: Device = 'kb';
  /** tear-off choice (Teil 2.4): the cards over the slow motion, the time bar; autopilot label */
  private pick: HTMLElement; private pickCards: HTMLElement; private pickBar: HTMLElement;
  private auto: HTMLElement;
  constructor(parent: HTMLElement) {
    const r = this.root = el('hud', parent);
    this.pick = el('h-pick', parent); el('h', this.pick).textContent = t('hud.pick');
    this.pickCards = el('cards', this.pick); this.pickBar = el('f', el('bar', this.pick));
    this.auto = el('h-auto', r); this.auto.textContent = t('hud.autopilot');
    el('h-low', r);
    // Abwehr-Schichten: Schild, Panzer, Struktur
    const life = el('h-life', r);
    for (const k of ['sh', 'ar', 'st']) {
      const box = el('h-ly ' + k, life);
      const lag = el('lag', box), fill = el('fill', box);
      this.bars.push({ box, fill, lag, lagV: 1 });
    }
    this.hpText = el('txt', this.bars[2].box);
    const row = el('h-row', life);
    this.dashes = el('h-dash', row);
    this.jetBox = el('h-jet', row); this.jetBox.title = t('hud.jet'); this.jetFill = el('f', el('jb', this.jetBox));
    // Ladung: füllt sich, blitzt bei voll, zweiter Ring für Überladung
    this.chg = el('h-chg', row); this.chg.title = t('hud.charge');
    const cb = el('cb', this.chg); this.chgFill = el('f', cb); this.chgOver = el('o', cb);
    el('lbl', this.chg, 'b').textContent = t('hud.charged');
    this.ocBar = el('h-oc', life);
    const loot = el('h-loot', life);
    const cr = el('lt', loot); cr.title = t('ui.credits'); cr.append(glyph('credits', 14)); this.lootCr = el('n', cr, 'b');
    const fr = el('lt fr', loot); fr.title = t('ui.scrap'); fr.append(glyph('scrap', 14)); this.lootFr = el('n', fr, 'b');
    // Kombo
    this.comboBox = el('h-combo', r);
    this.comboN = el('n', this.comboBox); el('l', this.comboBox).textContent = t('hud.hits');
    this.rankL = el('rank', this.comboBox);
    const rb = el('rbar', this.comboBox); this.rankBar = el('f', rb);
    this.mixed = el('mixed', this.comboBox); this.mixed.textContent = t('hud.mixed');
    // Ziel und Wellen, Boss
    this.obj = el('h-obj', r); this.route = el('h-route', this.obj); this.objT = el('t', this.obj); this.waves = el('pips', this.obj);
    this.boss = new BossBar(r); this.radio = new RadioStrip(r);
    // Fähigkeiten (Tastatur, Gamepad)
    const abs = el('h-abs', r);
    // Hand-Tasten (Teil 2.2): rechte Hand, linke Hand, je mit dem Zeichen ihrer Waffe und der Taste
    this.handBox = el('h-hands', abs);
    for (let i = 0; i < 4; i++) this.slots.push(new AbilitySlot(el('', abs), i));
    // Ladungsring am Fadenkreuz
    this.ret = el('h-ret', r); this.retRing = new ChargeRing(el('', this.ret)); el('dot', this.ret);
    for (let i = 0; i < DIRS; i++) this.dirs.push({ e: el('h-dir', r), t: 0 });
    this.fin = el('h-fin', r); this.finKey = el('k', this.fin); el('l', this.fin).textContent = t('hud.tear');
    this.banner = el('h-banner', r);
    this.hint = el('h-hint', r);
    this.stage = el('h-stage', r);
    this.mast = el('h-mast', r);
  }
  private masteryT = 0;
  /** A weapon family rose a level (Teil 3.3): name, level and what it gives, low in the middle */
  showMastery(title: string, sub: string, ms = 2600): void {
    this.mast.innerHTML = `<b>${title}</b><i>${sub}</i>`;
    replay(this.mast, 'on');
    this.masteryT = performance.now() + ms;
  }
  private popT = 0;
  /** restart the combo pop; a restart forces a layout, so at most once per pop length (0.14 s; the stress scene adds hits every frame) */
  private popCombo(): void {
    const now = performance.now();
    if (now - this.popT < 140) return;
    this.popT = now;
    replay(this.comboN, 'pop');
  }
  private set(key: string, v: string | number | boolean, fn: () => void): void { if (this.cache[key] !== v) { this.cache[key] = v; fn(); } }
  showBanner(text: string, sub = '', ms = 1600): void {
    this.banner.innerHTML = `<b>${text}</b>${sub ? `<i>${sub}</i>` : ''}`;
    this.banner.classList.remove('on'); void this.banner.offsetWidth; this.banner.classList.add('on');
    this.bannerT = performance.now() + ms;
  }
  /** Drop staging text: crown + SIGNATUR GEBORGEN (restarts the animation) */
  showStage(kind: 'signature'): void {
    const st = this.stage;
    st.dataset.k = kind;
    st.innerHTML = `<i>♛</i><b>${t('stage.signature')}</b>`;
    st.classList.remove('on'); void st.offsetWidth; st.classList.add('on');
  }
  /**
   * The tear-off close-up runs (Paket 0): the hint box steps aside at once, so it never covers ABGERISSEN or the
   * flying part (media/shots/tearoff-phone.png); it comes back when the close-up ends
   */
  closeUp(on: boolean): void { this.set('cu', on, () => this.root.classList.toggle('cu', on)); }
  /** Steuerungshinweis (erste Runden) */
  showHint(text: string, ms = 6000): void {
    this.hint.textContent = text;
    this.hint.classList.add('on');
    this.hintT = performance.now() + ms;
  }
  /** Mission strip: one mark per step; done steps filled, the current one with its room icon (`icon`), boss last */
  setRoute(step: number, total: number, icon: HTMLElement, boss: boolean): void {
    const r = this.route;
    r.replaceChildren();
    r.title = t('run.room', { n: step + 1, m: total });
    for (let i = 0; i < total; i++) {
      if (i > 0) { const l = document.createElement('i'); if (i <= step) l.className = 'done'; r.appendChild(l); }
      const d = document.createElement('span');
      d.className = i < step ? 'done' : i === step ? 'on' : '';
      if (i === total - 1 || (i === step && boss)) d.classList.add('boss');
      if (i === step) d.appendChild(icon);
      r.appendChild(d);
    }
  }
  setObjective(text: string): void { this.set('obj', text, () => { this.objT.textContent = text; this.obj.style.display = text ? '' : 'none'; }); }
  /** Wellen-Punkte: n = aktuelle Welle (1..), total; 0 = keine */
  setWaves(n: number, total: number): void {
    this.set('waves', n * 100 + total, () => {
      let h = '';
      for (let i = 1; i <= total; i++) h += `<i class="${i < n ? 'done' : i === n ? 'on' : ''}"></i>`;
      this.waves.innerHTML = h;
    });
  }
  /** Der Spieler wurde getroffen: Bildschirmwinkel des Treffers (Angreifer → Spieler) */
  hurt(screenAng: number): void {
    const d = this.dirs[this.dirNext++ % DIRS];
    d.t = DIR_T;
    // the mark points toward the attacker: opposite of the hit direction
    d.e.style.transform = `rotate(${screenAng + Math.PI}rad)`;
    d.e.classList.add('on');
  }
  /** Ladungsring am Fadenkreuz (Bildschirm-Pixel) oder ausblenden */
  reticle(pos: [number, number] | null): void {
    if (!pos) { this.set('ret', false, () => { this.ret.style.display = 'none'; }); return; }
    this.set('ret', true, () => { this.ret.style.display = ''; });
    this.ret.style.transform = `translate(${pos[0]}px, ${pos[1]}px)`;
  }
  /** Abriss-Hinweis über dem taumelnden Ziel (Bildschirm-Pixel) oder ausblenden */
  finisher(pos: [number, number] | null): void {
    const fb = touch.btns[this.finAct];
    if (!pos) { this.set('fin', false, () => { this.fin.classList.remove('on'); for (const a of FIN_ACTS) touch.btns[a]?.classList.remove('fin'); }); return; }
    this.set('fin', this.finAct, () => { this.fin.classList.add('on'); for (const a of FIN_ACTS) touch.btns[a]?.classList.toggle('fin', touch.btns[a] === fb); });
    this.set('finK', this.device + this.keyName(this.finAct) + this.finAct, () => {
      this.finKey.replaceChildren(this.device === 'touch' ? glyph('melee', 18) : keyCap(this.keyName(this.finAct), this.device === 'pad'));
    });
    // never on the boss bar: the key sits above the point, so keep the point below the bar plus the key's height
    let y = pos[1];
    if (this.root.classList.contains('boss-on')) {
      const now = performance.now();
      if (now > this.bossBotT) { this.bossBotT = now + 1000; this.bossBot = this.boss.root.getBoundingClientRect().bottom; }
      y = Math.max(y, this.bossBot + FIN_KEY_H);
    }
    const x = Math.max(FIN_EDGE, Math.min(window.innerWidth - FIN_EDGE, pos[0]));
    this.fin.style.transform = `translate(${x}px, ${y}px)`;
  }
  private bossBot = 0; private bossBotT = 0;

  update(w: World, dt: number): void {
    const p = w.player;
    if (this.bannerT > 0 && performance.now() >= this.bannerT) { this.bannerT = 0; this.banner.classList.remove('on'); }
    if (this.masteryT > 0 && performance.now() >= this.masteryT) { this.masteryT = 0; this.mast.classList.remove('on'); }
    if (this.hintT > 0 && performance.now() >= this.hintT) { this.hintT = 0; this.hint.classList.remove('on'); }
    this.set('dev', this.device, () => { this.root.dataset.dev = this.device; });
    // touch controls on screen (also while a keyboard is used): the combo keeps clear of the pause button
    this.set('tm', touch.mounted, () => this.root.classList.toggle('tm', touch.mounted));
    // Abwehr-Schichten
    const vals = [[p.shield, p.shieldMax], [p.armor, p.armorMax], [p.structure, p.structureMax]];
    for (let k = 0; k < 3; k++) {
      const b = this.bars[k], [v, m] = vals[k], f = m > 0 ? Math.max(0, Math.min(1, v / m)) : 0;
      b.lagV = b.lagV > f ? Math.max(f, b.lagV - dt * 0.6) : f;
      this.set('ly' + k, m > 0 ? Math.round(f * 400) : -1, () => { b.fill.style.width = f * 100 + '%'; b.box.style.display = m > 0 ? '' : 'none'; });
      this.set('lg' + k, Math.round(b.lagV * 300), () => { b.lag.style.width = b.lagV * 100 + '%'; });
    }
    const sf = p.structure / Math.max(1, p.structureMax);
    this.set('hp', Math.ceil(p.structure) * 10000 + Math.round(p.structureMax), () => { this.hpText.textContent = `${Math.ceil(Math.max(0, p.structure))} / ${Math.round(p.structureMax)}`; });
    this.set('low', sf < LOW && p.state !== 'dead', () => this.root.classList.toggle('low', sf < LOW && p.state !== 'dead'));
    // Dash-Ladungen
    const dk = `${p.dashCharges}/${p.stats.dashCharges}/${Math.round((p.dashRecharge / p.stats.dashCd) * 10)}`;
    this.set('dash', dk, () => {
      let h = '';
      for (let i = 0; i < p.stats.dashCharges; i++) h += `<i class="${i < p.dashCharges ? 'on' : i === p.dashCharges ? 'ch' : ''}" style="--p:${i === p.dashCharges ? p.dashRecharge / p.stats.dashCd : 0}"></i>`;
      this.dashes.innerHTML = h;
    });
    // Düsen-Balken: voll genug für einen Sprung = hell (E-078)
    const jf = Math.max(0, Math.min(1, p.jet / JET.fuel)), jOk = p.jet >= JET.minFuel;
    this.set('jet', Math.round(jf * 40) + (jOk ? 100 : 0) + (p.state === 'jet' ? 1000 : 0), () => {
      this.jetFill.style.width = jf * 100 + '%';
      this.jetBox.classList.toggle('ok', jOk);
      this.jetBox.classList.toggle('fly', p.state === 'jet');
    });
    // Ladung: Leiste und Ring
    const cmax = Math.max(1, p.stats?.chargeMax ?? 100), ck = Math.min(1, p.charge / cmax), co = Math.max(0, Math.min(1, (p.charge - cmax) / cmax));
    this.set('chg', Math.round(ck * 50) + Math.round(co * 50) * 100 + (p.loaded ? 1e4 : 0), () => {
      this.chgFill.style.width = ck * 100 + '%';
      this.chgOver.style.width = co * 100 + '%';
      this.chg.classList.toggle('over', co > 0.005);
      // the state, not the fill (E-048): GELADEN from the moment the bar is full until the discharge emptied it
      const full = p.loaded;
      if (full && !this.chgFull) { replay(this.chg, 'flash'); }
      this.chgFull = full; this.chg.classList.toggle('full', full);
      // an empty bar reads as empty (dim outline), not as a missing bar (playtest 2, S6)
      const empty = ck < 0.02 && co <= 0.005;
      this.chg.classList.toggle('empty', empty);
      // a loaded bar pulls to the gun: the fire button glows while GELADEN (pressing fire now pays) and dims when empty
      this.gunBtn?.classList.toggle('full', full);
      this.gunBtn?.classList.toggle('empty', empty);
    });
    this.retRing.update(p.charge, cmax, p.loaded);
    const pop = (e: HTMLElement, v: number): void => { e.textContent = String(v); replay(e, 'pop'); };
    this.set('lcr', w.creditsGot, () => pop(this.lootCr, w.creditsGot));
    this.set('lfr', w.scrapGot, () => { pop(this.lootFr, w.scrapGot); (this.lootFr.parentElement as HTMLElement).style.display = w.scrapGot ? '' : 'none'; });
    this.set('oc', p.overclock > 0, () => { this.ocBar.style.display = p.overclock > 0 ? '' : 'none'; this.ocBar.textContent = t('hud.overclock'); });
    // Kombo, Stil-Rang, gemischt
    this.set('combo', p.combo, () => { this.comboN.textContent = String(p.combo); this.comboBox.classList.toggle('on', p.combo > 1); this.popCombo(); });
    this.set('rank', p.rank, () => { this.rankL.textContent = RANKS[p.rank]; this.rankL.className = 'rank r' + p.rank; });
    const next = [40, 100, 180, 280, 400, 560, 800][p.rank] ?? 800, prev = [0, 40, 100, 180, 280, 400, 560][p.rank] ?? 0;
    this.set('rb', Math.round(((p.style - prev) / (next - prev)) * 40), () => { this.rankBar.style.width = Math.max(0, Math.min(1, (p.style - prev) / (next - prev))) * 100 + '%'; });
    this.set('mixed', p.mixedT > 0, () => this.mixed.classList.toggle('on', p.mixedT > 0));
    // Fähigkeiten: Leiste (Tastatur, Gamepad) oder die Touch-Knöpfe
    const pad = this.device === 'pad';
    if (this.device === 'touch' && touch.mounted) {
      if (this.touchSlots.length === 0 || this.touchSlots[0].root !== touch.btns.ab1) { delete this.cache.hands; this.mountTouch(w.player.kit?.hands ?? []); }
      for (const s of this.touchSlots) { if (s.slot !== touch.abSel) s.setSlot(touch.abSel); s.update(w, '', false); }
      this.fireRing?.update(p.charge, cmax);
    } else for (let i = 0; i < 4; i++) this.slots[i].update(w, this.keyName(AB[i]), pad);
    this.handsOf(w);
    // Treffer-Richtung
    for (const d of this.dirs) if (d.t > 0) { d.t -= dt; if (d.t <= 0) d.e.classList.remove('on'); else d.e.style.opacity = String(Math.min(1, d.t / (DIR_T * 0.6))); }
    // Boss
    this.boss.update(w);
    this.radio.update(dt);
  }
  /** Tear-off key: the button of the first melee hand (also the fist), else interact (two guns) */
  private finAct: Action = 'attack';
  /** the weapons in the hands changed: hand keys, touch glyphs, tear-off key */
  private handsOf(w: World): void {
    const h = w.player.kit?.hands;
    if (!h) return;
    const sig = handGlyph(h[0]) + handGlyph(h[1]) + this.device + this.keyName('attack') + this.keyName('fire');
    this.set('hands', sig, () => {
      this.finAct = !h[0].gun ? 'attack' : !h[1].gun ? 'fire' : 'interact';
      this.handBox.replaceChildren();
      h.forEach((hand, i) => {
        const b = el('abs hand' + (hand.gun ? ' rng' : ''), this.handBox);
        b.title = t(i ? 'hud.handL' : 'hud.handR');
        el('ic', b).append(glyph(handGlyph(hand), 27));
        if (this.device !== 'touch') el('key', b).append(keyCap(this.keyName(HAND_ACT[i]), this.device === 'pad'));
      });
      if (this.device === 'touch' && touch.mounted) this.mountTouch(h);
    });
  }
  /** Touch-Knöpfe bekommen Symbole, Abklingzeit und Ladungsring; die zwei Hand-Knöpfe das Zeichen ihrer Waffe */
  private mountTouch(h = [] as KitHand[]): void {
    this.touchSlots = [];
    AB.forEach((a, i) => { const b = touch.btns[a]; if (b) { b.textContent = ''; this.touchSlots.push(new AbilitySlot(b, i)); } });
    // the charge ring sits on the button of the gun hand (the left one unless only the right hand holds a gun)
    const ringAt = h[1]?.gun || !h[0]?.gun ? 'fire' : 'attack';
    this.fireRing = null;
    const f = touch.btns.fire;
    if (f) { f.replaceChildren(glyph(h[1] ? handGlyph(h[1]) : 'fire', 27)); if (ringAt === 'fire') this.fireRing = new ChargeRing(el('', f)); }
    const m = touch.btns.attack;
    if (m) { m.replaceChildren(glyph(h[0] ? handGlyph(h[0]) : 'melee', 36)); if (ringAt === 'attack') this.fireRing = new ChargeRing(el('', m)); }
    for (const b of [f, m]) b?.classList.remove('full', 'empty');
    this.gunBtn = touch.btns[ringAt] ?? null;
    delete this.cache.chg; // the full / empty state goes onto the (new) gun button
    const d = touch.btns.dash; if (d) d.replaceChildren(glyph('dash', 27));
    const it = touch.btns.interact; if (it) it.replaceChildren(glyph('interact', 27));
    const pz = touch.btns.pause; if (pz) pz.textContent = 'II';
  }
  /** Bewegung als Kurztext: WASD, Pfeile oder die belegten Tasten */
  moveName(): string {
    if (this.device === 'pad') return t('hint.stick');
    const k = ['up', 'left', 'down', 'right'].map((a) => this.keys[a]?.[0] ?? '');
    if (k.join() === 'KeyW,KeyA,KeyS,KeyD') return 'WASD';
    return k.map((c) => keyLabel(c)).join('');
  }
  keyName(a: string): string {
    if (this.device === 'pad') return padLabel(a as Action);
    if (this.device === 'touch') return '';
    const c = shownBinding(this.keys[a] ?? [], lastUsed[a as Action]);
    return c.startsWith('Mouse') || c === 'Space' ? t('key.' + c) : keyLabel(c);
  }
  /** Autopilot label (Teil 2.4): stands in the picture while the bot plays from the menu switch */
  autopilot(on: boolean): void { this.set('auto', on, () => this.auto.classList.toggle('on', on)); }
  /**
   * Tear-off choice (Teil 2.4): while the player's finisher waits for a pick, two or three big cards with the image of
   * each worn part, the name of its unit, kind and maker, off touch the key of ability 1 to 3; a tap or click picks (onPick), the marked card
   * follows pickSel, a bar shows the time left until the first part tears by itself.
   */
  tearPick(w: World, onPick: (k: number) => void): void {
    const p = w.player, e = p.pickOn ? enemyAt(w, p.targetRef) : null;
    const sig = e ? e.ref + ':' + p.pickParts.join(',') + this.device : '';
    this.set('pick', sig, () => {
      this.pick.classList.toggle('on', !!e);
      this.pickCards.replaceChildren();
      delete this.cache.pickSel;
      if (!e) return;
      const parts = e.prof.parts ?? [];
      p.pickParts.forEach((pi, k) => {
        const part = PARTS[parts[pi]], slot = part?.wears ?? 'torso';
        let gi = -1;
        for (let j = 0; j < e.prof.wears.length && j < e.gear.length; j++) if (e.prof.wears[j].slot === slot) { gi = j; break; }
        const g = gi >= 0 ? e.gear[gi] : null;
        const c = el('pk', this.pickCards, 'button');
        c.dataset.k = String(k);
        if (g) c.append(itemIcon({ base: g.base, maker: g.maker, slot } as unknown as ItemSeed, 64));
        // Teil 3.1a: the card names the fixed unit this part is (Leitsatz), the slot below it
        const u = g ? wornUnit(g.base, g.maker) : undefined;
        el('n', c).textContent = u ? t('u.' + u.id) : t('slot.' + slot);
        if (g) c.append(unitTag({ maker: g.maker, base: g.base, slot: findBase(g.base)?.slot ?? slot }));
        if (this.device !== 'touch') el('key', c).append(keyCap(this.keyName(AB[k]), this.device === 'pad'));
        c.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); onPick(k); });
      });
    });
    if (!e) return;
    this.set('pickSel', p.pickSel, () => { this.pickCards.querySelectorAll('.pk').forEach((c, k) => c.classList.toggle('sel', k === p.pickSel)); });
    const left = Math.max(0, Math.min(1, (p.pickUntil - w.real) / TEAR_PICK.t));
    this.set('pickT', Math.round(left * 50), () => { this.pickBar.style.width = (left * 100).toFixed(0) + '%'; });
  }
  destroy(): void { this.root.remove(); this.pick.remove(); }
}
