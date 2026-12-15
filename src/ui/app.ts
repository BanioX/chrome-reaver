/**
 * Ablauf ausserhalb des Kampfs: Titel → Spielstände → Hangar → Einsatz (Räume) → Hangar.
 * Hält Spielstand und Einstellungen, speichert nach jeder Änderung, startet die RunScene mit der passenden RunConfig.
 */
import type Phaser from 'phaser';
import type { SaveData, Settings } from '../core/save';
import { writeSlot, writeSettings } from '../platform/storage';
import { audio } from '../audio/audio';
import type { Track } from '../audio/api';
import { missionRunConfig, sessionFor } from '../game/mission';
import type { RunScene } from '../game/run';
import type { Session } from '../core/session';
import { nav, type NavScope } from './nav';
import { h } from './dom';
import { t } from '../i18n';
import { titleScreen } from './screens/title';
import { hangarScreen } from './screens/hangar';
import { settingsScreen } from './screens/settings';
import { setIconTextures } from './itemui';
import { resultScreen } from './screens/result';

export class App {
  root: HTMLElement;
  save: SaveData | null = null;
  screen: HTMLElement | null = null;
  private pauseEl: HTMLElement | null = null;
  private pauseScope: NavScope | null = null;

  constructor(public game: Phaser.Game, public settings: Settings) {
    this.root = document.getElementById('ui')!;
    nav.init();
    setIconTextures(game.textures);
    // a mission in progress is written at once when the page goes away (the run restarts at its room entry)
    const keep = (): void => { if (this.session && this.session.state === 'room') { this.save = this.session.persist(); this.persist(); } };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keep(); });
    window.addEventListener('pagehide', keep);
  }
  /** the running mission (null in the menus) */
  session: Session | null = null;
  /** finds of the last mission of this visit (uids, best first) and whether the hangar has not opened on them yet */
  lastFinds: number[] = [];
  freshFinds = false;

  // ---------------------------------------------------------------- Bildschirme
  /** Bildschirm wechseln: altes Element raus, neues rein, Fokus-Bereich setzen */
  show(el: HTMLElement, scope: Omit<NavScope, 'root'> = {}, music?: Track): void {
    this.screen?.remove();
    this.screen = el;
    el.classList.add('screen');
    this.root.appendChild(el);
    nav.replace({ root: el, ...scope });
    if (music) audio.music(music);
  }
  /** Bildschirm neu zeichnen, ohne den Fokus zu verlieren (Index des fokussierten Elements bleibt) */
  refresh(build: () => HTMLElement, scope: Omit<NavScope, 'root'> = {}): void {
    const list = nav.focusables();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    const key = (document.activeElement as HTMLElement)?.dataset?.key;
    const scrollers = this.screen ? Array.from(this.screen.querySelectorAll<HTMLElement>('.scroll')).map((e) => e.scrollTop) : [];
    const el = build();
    this.screen?.remove();
    this.screen = el;
    el.classList.add('screen', 'noanim');
    this.root.appendChild(el);
    nav.replace({ root: el, ...scope });
    el.querySelectorAll<HTMLElement>('.scroll').forEach((s, i) => { s.scrollTop = scrollers[i] ?? 0; });
    requestAnimationFrame(() => {
      const byKey = key ? el.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`) : null;
      const now = nav.focusables();
      (byKey ?? now[Math.min(idx, now.length - 1)] ?? now[0])?.focus({ preventScroll: true });
    });
  }
  persist(): void { if (this.save) writeSlot(this.save); }
  saveSettings(): void { writeSettings(this.settings); }

  /** zuletzt gezeigter Menü-Bildschirm (zum Neuzeichnen nach Sprachwechsel) */
  last: () => void = () => this.title();
  title(): void { this.last = () => this.title(); titleScreen(this); }
  open(save: SaveData): void {
    this.save = save;
    this.persist();
    this.hangar();
  }
  hangar(): void { this.last = () => this.hangar(); hangarScreen(this); }
  openSettings(): void { const lang = this.settings.lang; settingsScreen(this, () => { if (this.settings.lang !== lang) this.last(); }); }

  // ---------------------------------------------------------------- Einsatz
  /** "Einsatz starten": continue the stored run at its room, else a new mission (first room in one tap) */
  play(opts: { bot?: boolean } = {}, next?: Session): void {
    const s = this.save!;
    this.screen?.remove(); this.screen = null;
    nav.clear();
    document.body.classList.add('inrun');
    const session = this.session = next ?? sessionFor(s);
    const cfg = missionRunConfig(session, this.settings, {
      bot: opts.bot,
      hints: s.stats.runs < 3,
      onSave: (sv) => { this.save = sv; this.persist(); },
      onEnd: (ss) => this.endRun(ss),
    });
    this.game.scene.start('run', cfg);
    const sc = this.runScene();
    if (sc) sc.onPause = () => this.togglePause();
  }
  runScene(): RunScene | null { return (this.game.scene.getScene('run') as RunScene) ?? null; }

  private endRun(ss: Session): void {
    this.closePause();
    this.game.scene.stop('run');
    document.body.classList.remove('inrun');
    this.session = null;
    this.save = ss.save;
    this.persist();
    this.lastFinds = ss.result?.finds.map((f) => f.uid) ?? [];
    this.freshFinds = this.lastFinds.length > 0;
    this.last = () => this.hangar();
    resultScreen(this, ss);
  }
  /** "Nochmal": the same mission again from room 1, one tap */
  again(ss: Session): void { const n = ss.again(); this.save = n.save; this.play({}, n); }

  // ---------------------------------------------------------------- Pause
  togglePause(): void { if (this.pauseEl) this.closePause(); else this.openPause(); }
  private openPause(): void {
    const sc = this.runScene();
    if (!sc || !sc.scene.isActive()) return;
    sc.setPaused(true);
    const close = () => this.closePause();
    const el = h('div.pause.screen',
      h('div.pause-box',
        h('h2', t('ui.paused')),
        h('button.btn', { 'data-autofocus': true, onclick: close }, t('ui.resume')),
        h('button.btn', { onclick: () => settingsScreen(this) }, t('ui.settings')),
        h('button.btn', { onclick: () => { this.closePause(); sc.abort(); } }, t('ui.abort')),
      ));
    this.pauseEl = el;
    this.root.appendChild(el);
    this.pauseScope = { root: el, onBack: close, escByGame: true };
    nav.push(this.pauseScope);
  }
  private closePause(): void {
    if (!this.pauseEl) return;
    this.pauseEl.remove(); this.pauseEl = null;
    if (this.pauseScope) nav.pop(this.pauseScope);
    this.pauseScope = null;
    this.runScene()?.setPaused(false);
  }
}
