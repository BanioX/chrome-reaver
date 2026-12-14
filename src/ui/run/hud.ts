/**
 * Kampf-HUD als DOM-Schicht über dem Spiel: Leben, Dash-Ladungen, Nahkampfwaffe, Kombo-Zähler mit Stil-Rang,
 * Wellenanzeige, Boss-Leiste.
 * Schreibt ins DOM nur, wenn sich ein Wert ändert.
 */
import type { World } from '../../core/world';
import { RANKS } from '../../core/damage';
import { hex } from '../../art/palette';
import { DEFAULT_KEYS, keyLabel } from '../../input/keys';
import { t } from '../../i18n';
import type { Device } from '../../input/input';
import { glyph } from '../glyphs';

const el = (cls: string, parent: HTMLElement, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };

export class Hud {
  readonly root: HTMLElement;
  private hpFill: HTMLElement; private hpLag: HTMLElement; private hpText: HTMLElement; private shield: HTMLElement;
  private dashes: HTMLElement; private ocBar: HTMLElement;
  private chg: HTMLElement; private chgFill: HTMLElement; private chgOver: HTMLElement; private chgFull = false;
  private lootCr: HTMLElement; private lootFr: HTMLElement;
  private comboBox: HTMLElement; private comboN: HTMLElement; private rankL: HTMLElement; private rankBar: HTMLElement;
  private meleeBox: HTMLElement; private meleeName: HTMLElement;
  private obj: HTMLElement; private boss: HTMLElement; private bossFill: HTMLElement; private bossName: HTMLElement;
  private banner: HTMLElement;
  private cache: Record<string, string | number | boolean> = {};
  private lagHp = 1;
  private bannerT = 0;
  colorblind = false;
  private hint: HTMLElement; private hintT = 0;
  /** Tastenbelegung für die Hinweise */
  keys: Record<string, string[]> = DEFAULT_KEYS;
  device: Device = 'kb';
  constructor(parent: HTMLElement) {
    const r = this.root = el('hud', parent);
    // Leben
    const life = el('h-life', r);
    const bar = el('h-hp', life);
    this.hpLag = el('lag', bar); this.hpFill = el('fill', bar); this.shield = el('shield', bar); this.hpText = el('txt', bar);
    this.dashes = el('h-dash', life);
    // Ladung: fuellt sich, blitzt bei voll, zweiter Ring fuer Ueberladung
    this.chg = el('h-chg', life); this.chg.title = t('hud.charge');
    const cb = el('cb', this.chg); this.chgFill = el('f', cb); this.chgOver = el('o', cb);
    this.ocBar = el('h-oc', life);
    // Eingesammelte Beute
    const loot = el('h-loot', life);
    const cr = el('lt', loot); cr.title = t('ui.credits'); cr.append(glyph('credits', 14)); this.lootCr = el('n', cr, 'b');
    const fr = el('lt fr', loot); fr.title = t('ui.scrap'); fr.append(glyph('scrap', 14)); this.lootFr = el('n', fr, 'b');
    // Kombo
    this.comboBox = el('h-combo', r);
    this.comboN = el('n', this.comboBox); el('l', this.comboBox).textContent = t('hud.hits');
    this.rankL = el('rank', this.comboBox);
    const rb = el('rbar', this.comboBox); this.rankBar = el('f', rb);
    // Nahkampfwaffe
    this.meleeBox = el('h-melee', r);
    this.meleeName = el('name', this.meleeBox);
    // Fortschritt, Boss
    this.obj = el('h-obj', r);
    this.boss = el('h-boss', r); this.bossName = el('nm', this.boss); const bb = el('bb', this.boss); this.bossFill = el('bf', bb);
    this.banner = el('h-banner', r);
    this.hint = el('h-hint', r);
  }
  private set(key: string, v: string | number | boolean, fn: () => void): void { if (this.cache[key] !== v) { this.cache[key] = v; fn(); } }
  showBanner(text: string, sub = '', ms = 1600): void {
    this.banner.innerHTML = `<b>${text}</b>${sub ? `<i>${sub}</i>` : ''}`;
    this.banner.classList.remove('on'); void this.banner.offsetWidth; this.banner.classList.add('on');
    this.bannerT = performance.now() + ms;
  }
  /** Steuerungshinweis unten in der Mitte (erste Runden) */
  showHint(text: string, ms = 6000): void {
    this.hint.textContent = text;
    this.hint.classList.add('on');
    this.hintT = performance.now() + ms;
  }
  setObjective(text: string): void { this.set('obj', text, () => { this.obj.textContent = text; this.obj.style.display = text ? '' : 'none'; }); }

  update(w: World, dt: number): void {
    const p = w.player;
    // Echtzeit statt Spielzeit: das Banner verschwindet auch bei Zeitlupe oder niedriger Bildrate pünktlich
    if (this.bannerT > 0 && performance.now() >= this.bannerT) { this.bannerT = 0; this.banner.classList.remove('on'); }
    if (this.hintT > 0 && performance.now() >= this.hintT) { this.hintT = 0; this.hint.classList.remove('on'); }
    // Leben
    const hp = Math.max(0, p.hp / p.maxHp);
    this.lagHp = this.lagHp > hp ? Math.max(hp, this.lagHp - dt * 0.6) : hp;
    this.set('hp', Math.round(hp * 1000), () => { this.hpFill.style.width = hp * 100 + '%'; this.hpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`; this.root.classList.toggle('low', hp < 0.25); });
    this.set('lag', Math.round(this.lagHp * 500), () => { this.hpLag.style.width = this.lagHp * 100 + '%'; });
    this.set('sh', Math.round(p.shield), () => { this.shield.style.width = Math.min(100, (p.shield / Math.max(1, p.shieldMax)) * 100) + '%'; });
    // Dash-Ladungen
    const dk = `${p.dashCharges}/${p.stats.dashCharges}/${Math.round((p.dashRecharge / p.stats.dashCd) * 10)}`;
    this.set('dash', dk, () => {
      let h = '';
      for (let i = 0; i < p.stats.dashCharges; i++) h += `<i class="${i < p.dashCharges ? 'on' : i === p.dashCharges ? 'ch' : ''}" style="--p:${i === p.dashCharges ? p.dashRecharge / p.stats.dashCd : 0}"></i>`;
      this.dashes.innerHTML = h;
    });
    const cmax = Math.max(1, p.stats?.chargeMax ?? 100), ck = Math.min(1, p.charge / cmax), co = Math.max(0, Math.min(1, (p.charge - cmax) / cmax));
    this.set('chg', Math.round(ck * 50) + Math.round(co * 50) * 100, () => {
      this.chgFill.style.width = ck * 100 + '%';
      this.chgOver.style.width = co * 100 + '%';
      this.chg.classList.toggle('over', co > 0.005);
      const full = ck >= 0.999;
      if (full && !this.chgFull) { this.chg.classList.remove('flash'); void this.chg.offsetWidth; this.chg.classList.add('flash'); }
      this.chgFull = full; this.chg.classList.toggle('full', full);
    });
    const pop = (e: HTMLElement, v: number): void => { e.textContent = String(v); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
    this.set('lcr', w.creditsGot, () => pop(this.lootCr, w.creditsGot));
    this.set('lfr', w.scrapGot, () => { pop(this.lootFr, w.scrapGot); (this.lootFr.parentElement as HTMLElement).style.display = w.scrapGot ? '' : 'none'; });
    this.set('oc', p.overclock > 0 ? Math.round(p.overclock * 10) : 0, () => { this.ocBar.style.display = p.overclock > 0 ? '' : 'none'; this.ocBar.textContent = 'OVERCLOCK'; });
    // Kombo
    this.set('combo', p.combo, () => { this.comboN.textContent = String(p.combo); this.comboBox.classList.toggle('on', p.combo > 1); this.comboN.classList.remove('pop'); void this.comboN.offsetWidth; this.comboN.classList.add('pop'); });
    this.set('rank', p.rank, () => { this.rankL.textContent = RANKS[p.rank]; this.rankL.className = 'rank r' + p.rank; });
    const next = [40, 100, 180, 280, 400, 560, 800][p.rank] ?? 800, prev = [0, 40, 100, 180, 280, 400, 560][p.rank] ?? 0;
    this.set('rb', Math.round(((p.style - prev) / (next - prev)) * 40), () => { this.rankBar.style.width = Math.max(0, Math.min(1, (p.style - prev) / (next - prev))) * 100 + '%'; });
    // Nahkampfwaffe
    const mid = p.kit.melee ? (p.kit.melee.base === 'blade' ? 'blade' : p.kit.melee.base) : 'blade';
    this.set('melee', mid, () => {
      this.meleeName.textContent = t('melee.' + mid + '.name');
      this.meleeBox.style.setProperty('--kc', hex(0x5fe8ff));
    });
    this.set('dev', this.device, () => { this.root.dataset.dev = this.device; });
    // Boss
    let boss = null;
    for (const e of w.enemies) if (e.alive && e.boss) { boss = e; break; }
    this.set('boss', boss ? Math.round((boss.hp / boss.maxHp) * 400) + (boss.boss?.id ?? '') : -1, () => {
      this.boss.style.display = boss ? 'block' : 'none';
      if (boss) { this.bossFill.style.width = (boss.hp / boss.maxHp) * 100 + '%'; this.bossName.textContent = t('b.' + boss.boss!.id + '.name'); }
    });
  }
  /** Bewegung als Kurztext: WASD, Pfeile oder die belegten Tasten */
  moveName(): string {
    if (this.device === 'pad') return t('hint.stick');
    const k = ['up', 'left', 'down', 'right'].map((a) => this.keys[a]?.[0] ?? '');
    if (k.join() === 'KeyW,KeyA,KeyS,KeyD') return 'WASD';
    return k.map((c) => keyLabel(c)).join('');
  }
  keyName(a: string): string {
    if (this.device === 'pad') return ({ dash: 'A', attack: 'X', launcher: 'Y', slam: 'B', interact: 'RB' } as Record<string, string>)[a] ?? a;
    if (this.device === 'touch') return '';
    const c = this.keys[a]?.[0] ?? '';
    return c.startsWith('Mouse') || c === 'Space' ? t('key.' + c) : keyLabel(c);
  }
  destroy(): void { this.root.remove(); }
}
