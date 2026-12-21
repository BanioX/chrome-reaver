/**
 * A room of a mission on screen: Phaser scene with a fixed logic step (60 Hz), drawing, input, HUD, sound.
 * The rules come from the mission session of core (`Session`): it steps the world, the room, loot, staging and hints.
 * A door ('door' event) fades out and restarts this scene with the same session, which already holds the next room.
 */
import { lookAtlas } from '../render/body';
import Phaser from 'phaser';
import type { World } from '../core/world';
import type { Session, SessionEvent } from '../core/session';
import type { SaveData } from '../core/save';
import { emptyIntent, type Intent } from '../core/intent';
import { Renderer, defaultRenderSettings, type RenderSettings } from '../render/renderer';
import { RoomView } from '../render/roomview';
import { qualityFrame, qualityMission, qualityMissionEnd, isAuto } from '../render/quality';
import { StageView } from '../render/stageview';
import { Input } from '../input/input';
import { gamepads } from '../input/pads';
import { switches } from './switches';
import { shortRenderer } from '../render/quality';
import { touch, isTouchDevice, type TouchLayout } from '../input/touch';
import type { Device } from '../input/input';
import { Hud } from '../ui/run/hud';
import { audio } from '../audio/audio';
import { haptic } from '../platform/storage';
import { t } from '../i18n';
import { finishable } from '../core/combat/posture';
import { MAX_TICKS_PER_FRAME } from '../data/balance';
import { Bot } from '../core/bot';
import { fillStressEnemies, fillStressProjs } from '../core/stress';
import { TouchAim } from './touchaim';
import { Guide } from '../render/guide';
import { BotWalk } from './botwalk';
import { enemyAt } from '../core/actors';
import { finisherTarget } from '../core/combat/finisher';
import { CARD_HOLD_T } from '../data/balance';
import { getLang } from '../i18n';
import { rewardName } from '../ui/mastery';
import { FORK_LEVEL } from '../core/mastery';
import { OfferCard, openCompare } from '../ui/run/offer';
import { setIconTextures, powerPct, roomIcon } from '../ui/itemui';
import { glyph, keyCap } from '../ui/glyphs';
/** ?stress: projectiles kept alive (design 8) */
const STRESS_PROJS = 600;
/** room change: fade out and in (ms) */
const FADE_OUT = 170, FADE_IN = 260;
/** end banner before the result is reported (ms) */
const END_WAIT = 2400;

export const STEP = 1 / 60;
/** ?safe (tests): the player takes no damage, so layout and control tests do not depend on the fight */
/** world px visible in height (normal / small screens below VIEW_SMALL_H css px) */
const VIEW_H = 320, VIEW_SMALL = 260, VIEW_SMALL_H = 540;
/** css px the HUD covers in a boss fight: top band (boss bar; slim below HUD_SMALL_H, see hud.css) and bottom band */
const HUD_TOP = 112, HUD_TOP_SMALL = 58, HUD_SMALL_H = 460, HUD_BOTTOM = 72, HUD_BOTTOM_TOUCH = 24;
const SAFE = switches().safe;
/** context hints of the first mission: seconds on screen, then seconds of rest before they come back */
const HINT_SHOW = 10, HINT_REST = 30;
/** the charge cycle hint waits this long after a room starts (its intro: doors, first drop pods) */
const CYCLE_HINT_AFTER = 1.5;
/** mission = from the workbench; play = ?play (straight into a fight room); stress = ?stress */
export type RunMode = 'mission' | 'play' | 'stress';

export interface RunConfig {
  session: Session;
  mode: RunMode;
  /** Einstellung "Ladeschuss automatisch" */
  autoCharged?: boolean;
  /** Touch: Auto-Feuer auf das Hilfsziel */
  autoFire?: boolean;
  /** Auto-Hilfsziel (Teil 2.4, Standard aus: von Hand zielen) */
  autoTarget?: boolean;
  /** Blauer Wegweiser zur offenen Ausgangstür (Teil 2.4, Standard an) */
  guide?: boolean;
  /** Autopilot aus dem Menü (Teil 2.4): der Bot spielt, «Autopilot» steht im Bild */
  autopilot?: boolean;
  /** Touch: Platz der Fähigkeit auf dem Fähigkeiten-Knopf */
  touchAbility?: number;
  /** Gamepad-Rütteln bei Treffern */
  rumble?: boolean;
  render?: RenderSettings;
  /** Bot spielt (Vorführung, Tests, Trailer) */
  bot?: boolean;
  /** Stresstest: hält ständig so viele Gegner am Leben (?stress) */
  stress?: number;
  /** Tastenbelegung aus den Einstellungen */
  keys?: Record<string, string[]>;
  colorblind?: boolean;
  hitstop?: number;
  aimAssist?: number;
  touch?: TouchLayout;
  showFps?: boolean;
  /** Tastenhinweise erzwingen */
  prompts?: 'auto' | Device;
  /** Steuerungshinweise (erste Runden) */
  hints?: boolean;
  /** the session asks to write its save now (room entry, pickups, end) */
  onSave?: (save: SaveData) => void;
  /** the mission ended (after the end banner); the receiver may stop the scene */
  onEnd?: (s: Session) => void;
}

export class RunScene extends Phaser.Scene {
  world!: World;
  session!: Session;
  rend!: Renderer;
  room!: RoomView;
  stage!: StageView;
  input2!: Input;
  hud!: Hud;
  cfg!: RunConfig;
  bot: BotWalk | null = null;
  private acc = 0;
  private intent: Intent = emptyIntent();
  paused = false;
  /** Zeitraffer für Tests (Schritte pro Bild) */
  speed = 1;
  /** a door was taken: no more steps, fade out, then restart with the next room */
  private leaving = false;
  /** Zeitpunkt (performance.now) der Ergebnis-Meldung, vorher zeigt das Banner */
  private endAt = -1;
  private debugEl: HTMLElement | null = null;
  private fpsAcc = 0; private fpsN = 0;
  /** real frames per second (frames counted over real time, not Phaser's smoothed delta) */
  fps = 0;
  /** Logik-Schritt in ms (gleitend), Schritte im letzten Bild (Stresstest, Debug) */
  stepMs = 0; ticksLast = 0;
  /** real frame time (ms, smoothed) and main-thread ms per frame (update = prestep..prerender, render = prerender..postrender) */
  frameMs = 16.7; updMs = 0; rndMs = 0;
  /** ring of the last 600 frames: real frame ms, step ms, update ms, render ms (stress report, tests) */
  readonly perf = { frame: new Float32Array(600), step: new Float32Array(600), upd: new Float32Array(600), rnd: new Float32Array(600), n: 0 };
  /** frame clock (ms, the frame's timestamp) of the previous frame; -1 = start again without a time jump */
  private lastT = -1;
  private tPre = 0; private tRnd = 0;
  private onPreStep = (): void => { this.tPre = performance.now(); };
  private onPreRender = (): void => { this.tRnd = performance.now(); this.updMs = this.tRnd - this.tPre; };
  private onPostRender = (): void => {
    this.rndMs = performance.now() - this.tRnd;
    const k = (this.perf.n + 599) % 600; this.perf.upd[k] = this.updMs; this.perf.rnd[k] = this.rndMs;
  };
  /** a hidden tab stops the frames: no time may pile up meanwhile */
  private onVis = (): void => { this.lastT = -1; };
  onPause: (() => void) | null = null;
  /** touch aiming (assist target, swipe target, dragged casts) and its overlay */
  readonly touchAim = new TouchAim();
  private aimG: Phaser.GameObjects.Graphics | null = null;
  /** blue guide to the open exit (Teil 2.4) */
  guide: Guide | null = null;
  /** portrait on a touch device: the fight waits behind a "rotate" overlay */
  private rotEl: HTMLElement | null = null;
  portrait = false;
  private hintOn: string | null = null;
  /** field swap: compact offer card, interact hold, the open full compare card */
  private offerCard: OfferCard | null = null;
  private holding = false; private holdT = 0;
  private closeCard: (() => void) | null = null;
  /** the full compare card is open (tests) */
  get cardOpen(): boolean { return this.closeCard !== null; }
  constructor() { super('run'); }

  init(cfg: RunConfig): void {
    this.hintsShown ??= new Set(); this.hintNext = 0; this.cfg = cfg; this.endAt = -1; this.acc = 0; this.lastT = -1; this.paused = false; this.leaving = false; this.hintOn = null; this.holding = false; this.closeCard = null;
  }

  create(): void {
    const cfg = this.cfg, s = cfg.session;
    this.session = s;
    const w = this.world = s.world;
    w.hitstopK = cfg.hitstop ?? 1; w.assistK = cfg.aimAssist ?? 1; w.autoCharged = cfg.autoCharged ?? true; w.immune = !!cfg.stress || SAFE;
    if (cfg.autopilot) cfg.bot = true;
    this.rend = new Renderer(this, w, cfg.render ?? defaultRenderSettings());
    qualityMission(s);
    this.room = new RoomView(this, this.rend, s);
    this.stage = new StageView(this, this.rend, w);
    { const roomFx = this.rend.onRoomFx; this.rend.onRoomFx = (e) => this.stage.fx(e) || roomFx(e); }
    this.rend.onSfx = (sfx, o) => audio.sfx(sfx, o);
    this.rend.onText = (k, v) => this.onText(k, v);
    this.rend.onRumble = (st, ms) => { haptic(st, ms); if (cfg.rumble !== false) this.rumble(st, ms); };
    this.rend.onHurt = (dir) => this.hud.hurt(dir + this.rend.view.r);
    this.aimG = this.add.graphics().setDepth(9000);
    this.guide = new Guide(this);
    this.input2 = new Input(this.game.canvas);
    if (cfg.keys) Object.assign(this.input2.keys, cfg.keys);
    this.input2.toCam = (x, y) => {
      const cam = this.cameras.main;
      const sx = x * (this.scale.width / this.game.canvas.getBoundingClientRect().width), sy = y * (this.scale.height / this.game.canvas.getBoundingClientRect().height);
      const p = cam.getWorldPoint(sx, sy);
      return [p.x, p.y];
    };
    const ui = document.getElementById('ui')!;
    this.hud = new Hud(ui);
    this.stage.onText = (k) => this.hud.showStage(k);
    this.hud.colorblind = !!cfg.colorblind;
    if (cfg.keys) this.hud.keys = cfg.keys;
    setIconTextures(this.textures);
    { let last = 0; for (const n of s.graph.nodes) last = Math.max(last, n.layer); this.hud.setRoute(s.node.layer, last + 1, roomIcon(s.node.kind, 14), s.node.kind === 'boss'); }
    this.offerCard = new OfferCard(ui, () => this.openCard());
    if (cfg.touch) touch.layout = { ...cfg.touch };
    touch.abSel = cfg.touchAbility ?? 0;
    if (isTouchDevice()) { touch.mount(ui); touch.show(true); }
    if ((cfg.showFps || cfg.stress) && !this.debugEl) this.toggleDebug();
    // one bot per session (it keeps its seed across rooms)
    if (cfg.bot) this.bot = this.bot && this.botOf === s ? this.bot : new BotWalk(new Bot(0.85, s.spec.seed + 1), s.spec.seed + 7);
    else this.bot = null;
    this.botOf = s;
    this.controls();
    this.layout();
    this.scale.on('resize', this.layout, this);
    window.addEventListener('resize', this.checkOrient);
    this.checkOrient();
    audio.music('action');
    this.events.once('shutdown', () => this.cleanup());
    this.game.events.on('prestep', this.onPreStep); this.game.events.on('prerender', this.onPreRender); this.game.events.on('postrender', this.onPostRender);
    document.addEventListener('visibilitychange', this.onVis);
    this.cameras.main.fadeIn(FADE_IN, 0, 0, 0);
    // events of the room entry (roomStart) are already queued
    this.drainEvents();
    (window as unknown as { reaver: Record<string, unknown> }).reaver = Object.assign((window as unknown as { reaver?: Record<string, unknown> }).reaver ?? {}, { scene: this, world: w, session: s, fast: (sec: number) => this.fast(sec), quality: this.rend.quality,
      // tests: which baked set fills each role of the figure now (e.g. { upR: 'melee:1h', wL: 'wpn:L' })
      lookSets: () => { const c = lookAtlas()?.current; return c ? Object.fromEntries(Object.entries(c.sets).map(([k, v]) => [k, v?.set])) : null; } });
  }
  private botOf: Session | null = null;

  /** Let the bot play from now on (tests, demo) */
  autoBot(on = true): void { this.cfg.bot = on; this.bot = on ? new BotWalk(new Bot(0.85, this.session.spec.seed + 1), this.session.spec.seed + 7) : null; this.botOf = this.session; this.controls(); }
  /** Autopilot from the pause menu or the settings (Teil 2.4): the bot plays, the label stands in the picture */
  setAutopilot(on: boolean): void { this.cfg.autopilot = on; if (on !== !!this.bot) this.autoBot(on); else this.controls(); }
  /**
   * World switches that follow who plays: a human gets the tear-off choice and aims by hand (unless the auto target
   * is set); the bot tears at once and keeps the wide assist it was tuned with (sim, ?bot)
   */
  controls(): void {
    const w = this.world, bot = !!this.bot;
    w.tearPick = !bot;
    w.autoTarget = bot || !!this.cfg.autoTarget;
    this.hud?.autopilot(bot && !!this.cfg.autopilot);
  }

  private layout(): void {
    const w = this.scale.width, h = this.scale.height;
    // about 320 world px high on screen; small screens (phones in landscape) see 260, so the figures stay big
    // enough to read what they wear (lead rule: player at least 46 css px at 844x390, 54 at 1280x720)
    const zoom = h / (window.innerHeight < VIEW_SMALL_H ? VIEW_SMALL : VIEW_H);
    this.rend.baseZoom = zoom;
    this.rend.resize(w / zoom, h / zoom);
    // HUD bands in world px (boss camera): boss bar on top, ability bar or touch pad at the bottom (css px -> world)
    const small = window.innerHeight < HUD_SMALL_H, k = h / zoom / Math.max(1, window.innerHeight);
    this.rend.hudTop = (small ? HUD_TOP_SMALL : HUD_TOP) * k;
    this.rend.hudBottom = (isTouchDevice() ? HUD_BOTTOM_TOUCH : HUD_BOTTOM) * k;
    // combo box at the top right (hud.css: right 16 px, on touch 62 px, about 130 x 100 px, 80 px tall when small)
    this.rend.comboW = ((isTouchDevice() ? 62 : 16) + 130) * k; this.rend.comboH = (small ? 84 : 104) * k;
    this.cameras.main.setSize(w, h);
  }

  private checkOrient = (): void => { this.setPortrait(isTouchDevice() && window.innerHeight > window.innerWidth * 1.05); };
  /** Portrait during combat: overlay "rotate your device" and the fight pauses (design 6) */
  private setPortrait(on: boolean): void {
    if (on === this.portrait && (!on || this.rotEl)) return;
    this.portrait = on;
    if (on && !this.rotEl) {
      const el = this.rotEl = document.createElement('div');
      el.className = 'rotate';
      el.innerHTML = `<i></i><b>${t('run.rotate')}</b><small>${t('run.rotate.sub')}</small>`;
      document.getElementById('ui')!.appendChild(el);
    } else if (!on && this.rotEl) { this.rotEl.remove(); this.rotEl = null; }
    audio.setPaused(on || this.paused);
  }

  private rumble(s: number, ms: number): void {
    try {
      const pads = gamepads();
      for (let k = 0; k < pads.length; k++) {
        const p = pads[k];
        const act = (p as Gamepad & { vibrationActuator?: { playEffect: (t: string, o: object) => Promise<unknown> } } | null)?.vibrationActuator;
        if (act) void act.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: Math.min(1, s * 1.3) }).catch(() => undefined);
      }
    } catch { /* egal */ }
  }

  private onText(k: string, v: number): void {
    if (k === 'wave') { const r = this.session.room.view(); this.hud.showBanner(t('run.wave', { n: v }), r.total > 1 ? `${v} / ${r.total}` : '', 1400); }
    else if (k === 'bossPhase') { const b = this.world.enemies.find((e) => e.alive && e.boss); if (b) this.hud.showBanner(t('b.' + b.boss!.id + '.name'), t('b.' + b.boss!.id + '.p' + v), 1800); }
    else if (k === 'bossOpen') this.hud.showBanner('', t('run.bossOpen'), 700);
  }

  /** Logik schneller laufen lassen (Tests): s Sekunden sofort simulieren (stops at a door) */
  fast(s: number): void { const n = Math.round(s / STEP); for (let i = 0; i < n && !this.leaving; i++) this.tick(this.intent); }

  private tick(intent: Intent): void {
    if (this.leaving) return;
    const s = this.session;
    if (this.bot) intent = this.bot.think(s, STEP);
    s.step(STEP, intent);
    if (this.cfg.stress && s.state === 'room') { fillStressEnemies(this.world, this.cfg.stress); fillStressProjs(this.world, STRESS_PROJS); }
    this.drainEvents();
  }

  /** Session events: banners, saves, sounds, the room change and the end */
  private drainEvents(): void {
    const evs = this.session.takeEvents();
    for (let i = 0; i < evs.length; i++) this.onEvent(evs[i]);
  }
  private onEvent(e: SessionEvent): void {
    const s = this.session;
    switch (e.type) {
      case 'roomStart': this.hud.showBanner(t('room.' + e.kind), t('run.room', { n: e.step, m: e.total }), 1500); break;
      case 'roomClear': if (s.state === 'room') { this.hud.showBanner(t('room.clear'), '', 1600); audio.sfx('victory'); } break;
      case 'save': this.cfg.onSave?.(s.save); break;
      case 'container': audio.sfx('pickup'); break;
      case 'equip': audio.sfx('pickup', { pitch: 1.3 }); break;
      case 'mastery': this.hud.showMastery(t('ms.level', { f: t('w.' + e.family), n: e.level }), t(e.level === FORK_LEVEL ? 'ms.hud.fork' : 'ms.hud', { r: rewardName(e.family, e.level) })); break;
      case 'hintDone': this.hud.showHint('', 0); this.hintOn = null; break;
      case 'door': this.leave(); break;
      case 'radio': this.hud.radio.push(e.who, e.key, e.at); break;
      case 'music': if (e.layer === 'boss') { audio.music(e.on ? 'boss' : 'action'); audio.setIntensity(e.on ? 1 : 0.5); } break;
      case 'end': {
        if (e.win) { this.hud.showBanner(t('run.won'), '', END_WAIT); audio.sfx('victory'); this.world.player.state = 'victory'; }
        else { this.hud.showBanner(t('run.down'), t(this.abortT ? 'run.lose.abort' : 'run.lose.dead'), END_WAIT); audio.sfx('fail'); }
        this.endAt = performance.now() + END_WAIT;
        break;
      }
    }
  }
  /** Door taken: stop stepping, fade out, restart the scene on the session's new room */
  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    audio.sfx('dash');
    const cam = this.cameras.main;
    cam.fadeOut(FADE_OUT, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => this.scene.restart(this.cfg));
  }

  /** Pause umschalten (Menü über dem Spiel) */
  setPaused(p: boolean): void { this.paused = p; audio.setPaused(p); }
  private abortT = false;
  /** Einsatz abbrechen: der Rahmen faellt, der Einsatz endet als verloren (Funde bleiben) */
  abort(): void {
    if (this.session.state !== 'room') return;
    this.abortT = true;
    // during a room change the session already holds the next room: its frame falls after the restart
    const p = this.session.world.player;
    p.state = 'dead'; p.st = 2;
    this.setPaused(false);
    this.tick(emptyIntent());
  }

  /**
   * One frame. Time comes from the frame clock (the requestAnimationFrame timestamp Phaser passes, the clock of
   * performance.now), not from Phaser's smoothed delta, which freezes at 16.7 ms on slow frames (lead fact F1).
   * Clamped to 0.1 s per frame; at most MAX_TICKS_PER_FRAME ticks (below that the game slows down instead of
   * spiralling). Paused, behind the portrait overlay and across a hidden tab no time piles up.
   */
  update(time: number, _delta: number): void {
    const realMs = this.lastT < 0 ? 0 : Math.max(0, time - this.lastT);
    this.lastT = time;
    const dt = Math.min(realMs / 1000, 0.1);
    const inp = this.input2;
    if (realMs > 0) {
      this.fpsAcc += realMs / 1000; this.fpsN++;
      if (this.fpsAcc >= 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
      this.frameMs = this.frameMs * 0.9 + realMs * 0.1;
      // automatic quality: frames distorted by a pause, a finisher, slow motion or a staging freeze do not count
      const w = this.world;
      qualityFrame(realMs, this.paused || this.portrait || this.leaving || this.endAt > 0 || this.speed !== 1 || w.hitstop > 0 || w.slow < 1 || w.freezeT > 0 || w.focusT > 0 || w.player.state === 'finisher' || !!this.rend.cine || !!this.session.staging.current);
    }
    if (inp.pause() && !this.closeCard) { this.onPause?.(); }
    if (inp.debug()) this.toggleDebug();
    if (this.paused || this.portrait) { inp.endFrame(true); return; }
    if (this.endAt > 0 && performance.now() >= this.endAt) {
      // ausserhalb des Phaser-Takts melden: der Empfänger darf die Szene beenden
      this.endAt = -1;
      qualityMissionEnd();
      { const s = this.session; setTimeout(() => this.cfg.onEnd?.(s), 0); }
    }
    // the rooms are drawn from fixed-view cast pieces (walls, doors, props): the camera no longer turns
    inp.rotate();
    inp.poll(this.rend.view, this.world.player.x, this.world.player.y, this.intent);
    const touchDev = inp.device === 'touch';
    this.fieldSwap(dt);
    if (touchDev && !this.bot) this.touchAim.apply(this.world, inp, this.intent, !!this.cfg.autoFire, dt, !!this.cfg.autoTarget);
    this.acc += dt * this.speed;
    let first = true, ticks = 0, stepSum = 0;
    const cap = MAX_TICKS_PER_FRAME * Math.max(1, this.speed);
    while (this.acc >= STEP && ticks < cap) {
      const t0 = performance.now();
      this.tick(this.intent);
      const sm = performance.now() - t0;
      stepSum += sm;
      this.stepMs = this.stepMs * 0.9 + sm * 0.1;
      ticks++;
      if (first) { first = false; clearEdges(this.intent); }
      this.acc -= STEP;
    }
    // at most MAX_TICKS_PER_FRAME per frame: the leftover is dropped (the game slows instead of spiralling)
    if (ticks >= cap) this.acc = 0;
    this.ticksLast = ticks;
    { const k = this.perf.n % 600; this.perf.frame[k] = realMs; this.perf.step[k] = stepSum; this.perf.n++; }
    // edges (presses, releases, swipes, released casts) wait for a frame that ran a tick (lead fact F3)
    inp.endFrame(ticks > 0);
    { const te = touchDev && !this.bot ? enemyAt(this.world, this.touchAim.target) : null; this.rend.aimTarget = te ? te.idx : -1; }
    this.rend.update(dt);
    this.hud.device = this.cfg.prompts && this.cfg.prompts !== 'auto' ? this.cfg.prompts : inp.device;
    this.hud.update(this.world, dt);
    this.hud.closeUp(this.rend.tearFx.cu.on || this.rend.tearFx.flying());
    this.hud.reticle(this.reticlePos(inp));
    { const cur = this.hud.device === 'kb' ? 'none' : ''; if (this.game.canvas.style.cursor !== cur) this.game.canvas.style.cursor = cur; }
    // during the tear-off choice the cards stand where the prompt would be
    this.hud.finisher(this.world.player.pickOn ? null : this.finisherPos());
    this.updateOffer();
    if (touch.mounted) { touch.showInteract(interactNear(this.world) || this.session.containerNear()); touch.showUlt(false); }
    if (this.aimG) this.touchAim.draw(this.aimG, this.rend.view, this.world, inp, touchDev && !!this.cfg.autoTarget, this.world.time);
    this.guide?.update(this.session, this.rend.view, this.cfg.guide !== false && !this.leaving, this.world.time);
    this.hud.tearPick(this.world, (k) => { touch.pick = k; });
    this.room.update(dt);
    this.stage.update(dt);
    // Fortschritt im Raum
    const ov = this.session.room.view();
    const pips = !ov.boss && ov.total <= 10;
    this.hud.setObjective(ov.boss ? t('run.obj.boss') : pips ? t('run.obj.wave') : t('run.obj.waves', { n: ov.wave, m: ov.total }));
    this.hud.setWaves(pips ? ov.wave : 0, pips ? ov.total : 0);
    // Musik folgt dem Kampf
    const w = this.world;
    this.sessionHint();
    if (this.cfg.hints && !this.hintOn) this.updateHints(w);
    audio.setIntensity(Math.min(1, w.alive / 40 + (w.player.combo > 10 ? 0.2 : 0)));
    audio.setRank(w.player.rank);
    audio.setOverclock(w.player.overclock > 0);
    if (this.debugEl) this.debugText(w, ov.wave);
  }
  // ---------------------------------------------------------------- field swap (design 4.3)
  /**
   * Interact near an item: in combat a short press equips at once (on release), holding CARD_HOLD_T opens the full
   * compare card; after the clear a press opens the full card. A staggered enemy in reach keeps interact for the
   * finisher. The bot plays through its own intent and is not affected.
   */
  private fieldSwap(dt: number): void {
    const s = this.session, inp = this.input2, o = s.offer;
    if (this.bot || s.state !== 'room' || !o || finisherTarget(this.world, 80)) { this.holding = false; return; }
    this.intent.interact = false;
    if (this.holding) {
      if (inp.isHeld('interact')) { this.holdT += dt; if (this.holdT >= CARD_HOLD_T) { this.holding = false; this.openCard(); } }
      else { this.holding = false; s.equip(); }
      return;
    }
    if (!inp.takePress('interact')) return;
    if (s.room.phase === 'clear') this.openCard();
    else { this.holding = true; this.holdT = 0; }
  }
  /** Full compare card: pauses the room; Equip / Take act on the session's offer */
  openCard(): void {
    const s = this.session;
    if (this.closeCard || s.state !== 'room' || !s.offer) return;
    const card = s.card(getLang());
    if (!card) return;
    const pct = powerPct(s.offer.cmp);
    this.holding = false;
    this.setPaused(true);
    const done = (fn: () => void) => (): void => { fn(); this.closeCard?.(); this.closeCard = null; this.setPaused(false); };
    this.closeCard = openCompare(document.getElementById('ui')!, card, pct, {
      equip: (hand) => done(() => { s.equip(hand); })(), take: done(() => { s.take(); audio.sfx('pickup'); }),
      close: done(() => undefined),
    });
  }
  private updateOffer(): void {
    const s = this.session, hud = this.hud;
    const o = s.state === 'room' && !this.bot ? s.offer : null;
    const dev = hud.device;
    this.offerCard?.update(o, dev + hud.keyName('interact'), () => (dev === 'touch' ? glyph('interact', 18) : keyCap(hud.keyName('interact'), dev === 'pad')),
      s.room.phase === 'clear', this.world.enemies.some((e) => e.alive && !!e.boss));
  }

  private hintDev = ''; private hintShowT = 0; private hintVisible = false;
  /** the player has dodged once (kept across rooms and missions of this page): the dodge hint is done */
  private dodged = false;
  /** the charge cycle hint (E-048, scene flags, not in the save): the bar was GELADEN once; a strong round was fired */
  private loadedSeen = false; private cycled = false;
  /**
   * The context hint of the first mission (dismissed by doing it): shown for HINT_SHOW s, then it rests HINT_REST s
   * and comes back (playtest finding 10); it names the key the player used last for that action (playtest 2, S3).
   * Before that, in the elite room of the first missions the dodge hint stands until the player has dodged once
   * (playtest 2, S4: a player who never dodges dies there). After the first GELADEN of the first mission the cycle hint
   * (E-048) stands until the first strong round, with the fire key in the sentence; not during a finisher or a room intro.
   */
  private sessionHint(): void {
    const now = this.world.time, dev = this.hud.device, p = this.world.player;
    if (p.state === 'dash') this.dodged = true;
    const first = !!this.cfg.hints || this.session.hints.enabled, inRoom = this.session.state === 'room' && p.state !== 'dead';
    const dodge = first && !this.dodged && inRoom && this.session.node.kind === 'elite';
    // the charge cycle (E-048): from the first GELADEN of the first mission until the first strong round; not during a
    // finisher or the first moments of a room (its intro)
    if (p.chargedShots > 0) this.cycled = true;
    if (first && p.loaded) this.loadedSeen = true;
    const cycle = !dodge && first && this.loadedSeen && !this.cycled && inRoom;
    const cycleNow = cycle && p.state !== 'finisher' && now > CYCLE_HINT_AFTER;
    // next to the closed cache container: how to open it, on every device and in every mission (playtest 21.12.2026:
    // on the phone the container looked usable but had no button, E-077)
    const cache = inRoom && !dodge && this.session.containerNear();
    const h = cache ? 'cache' : dodge ? 'dodge' : cycle ? (cycleNow ? 'cycle' : null) : this.session.hints.active;
    if (h !== this.hintOn) { this.hintOn = h; this.hintShowT = now; this.hintVisible = false; this.hintDev = ''; }
    if (!h) { if (this.hintVisible) { this.hud.showHint('', 0); this.hintVisible = false; } return; }
    const age = (now - this.hintShowT) % (HINT_SHOW + HINT_REST), show = dodge || cache || h === 'cycle' || age < HINT_SHOW;
    // the key of the current device in front (dodge: dash, hold and tear: melee, charge: fire); touch: text alone
    const act = h === 'dodge' ? 'dash' : h === 'charge' || h === 'cycle' ? 'fire' : h === 'cache' ? 'interact' : 'attack';
    const key = dev === 'touch' ? '' : `[${this.hud.keyName(act)}]  `;
    if (show === this.hintVisible && dev + key === this.hintDev) return;
    this.hintVisible = show; this.hintDev = dev + key;
    if (!show) { this.hud.showHint('', 0); return; }
    // the cycle hint names the fire key inside the sentence; touch: the text alone
    if (h === 'cycle') { this.hud.showHint(dev === 'touch' ? t('hint.cycle.touch') : t('hint.cycle', { k: this.hud.keyName('fire') }), 1e9); return; }
    this.hud.showHint(key + t('hint.' + h + ((dodge || cache) && dev === 'touch' ? '.touch' : '')), 1e9);
  }
  // ---------------------------------------------------------------- Steuerungshinweise
  private hintsShown = new Set<string>();
  private hintNext = 0;
  private updateHints(w: World): void {
    if (w.time < this.hintNext || this.session.state !== 'room') return;
    const p = w.player, hud = this.hud, touchDev = hud.device === 'touch';
    const k = (a: string) => hud.keyName(a);
    const list: [string, () => boolean, () => string][] = [
      ['move', () => w.time > 1, () => touchDev ? t('hint.move.touch') : t('hint.move', { m: hud.moveName(), a: k('attack') })],
      ['dash', () => w.time > 8, () => touchDev ? t('hint.dash.touch') : t('hint.dash', { d: k('dash') })],
      ['jet', () => w.time > 20 && p.jets === 0, () => touchDev ? t('hint.jet.touch') : t('hint.jet', { d: k('dash') })],
      ['air', () => p.kills >= 6, () => touchDev ? t('hint.air.touch') : t('hint.air', { l: k('launcher'), s: k('slam') })],
    ];
    for (const [id, cond, text] of list) {
      if (this.hintsShown.has(id) || !cond()) continue;
      this.hintsShown.add(id);
      hud.showHint(text(), 6500);
      this.hintNext = w.time + 7;
      return;
    }
  }

  /** World point (z up) -> client pixels */
  private toClient(x: number, y: number, z = 0): [number, number] {
    const v = this.rend.view, cam = this.cameras.main, r = this.game.canvas.getBoundingClientRect();
    const k = r.width / this.scale.width;
    return [r.left + (v.vx(x, y) - cam.worldView.x) * cam.zoom * k, r.top + (v.vy(x, y) - z - cam.worldView.y) * cam.zoom * k];
  }
  /** Where the charge ring sits: at the mouse (keyboard), ahead of the player along the aim (pad), else none */
  private reticlePos(inp: Input): [number, number] | null {
    if (this.hud.device === 'kb') return inp.mouseClient();
    if (this.hud.device !== 'pad') return null;
    const p = this.world.player, d = 64;
    return this.toClient(p.x + Math.cos(p.aim) * d, p.y + Math.sin(p.aim) * d, 10);
  }
  /** Screen position of the finisher prompt: above the staggered target */
  private finisherPos(): [number, number] | null {
    const i = this.rend.finTarget, e = i >= 0 ? this.world.enemies[i] : null;
    if (!e || !e.alive) return null;
    return this.toClient(e.x, e.y, e.z + e.r * 2 + 44);
  }

  private dbgT = 0; private dbgMed = 0; private readonly dbgBuf = new Float32Array(600);
  /**
   * Debug display (lead note H1, readable on a phone): real frames per second (requestAnimationFrame over real
   * time), frame ms as the median of the last 3 s, quality tier, short renderer name, enemies and projectiles; the
   * rest in a second line. Rebuilt twice a second, so its text costs nothing per frame.
   */
  private debugText(w: World, wave: number): void {
    const now = performance.now();
    if (now < this.dbgT) return;
    this.dbgT = now + 500;
    // median of the frames of the last 3 s (the ring holds 600 frames; walk back until 3000 ms are summed)
    const P = this.perf, buf = this.dbgBuf;
    let n = 0, sum = 0;
    for (let i = 1; i <= Math.min(600, P.n) && sum < 3000; i++) { const v = P.frame[(P.n - i + 600) % 600]; buf[n++] = v; sum += v; }
    const sorted = buf.subarray(0, n).sort();
    this.dbgMed = n ? sorted[n >> 1] : 0;
    const r = shortRenderer(((window as unknown as { reaver?: { renderer?: string } }).reaver?.renderer) ?? '');
    this.debugEl!.innerHTML = `<b>${this.fps.toFixed(0)} FPS</b> · ${this.dbgMed.toFixed(1)} ms · ${this.rend.quality}${isAuto() ? ' (auto)' : ''} · ${r}<br>`
      + `Gegner ${w.alive} · Geschosse ${w.projPool.n} · Partikel ${this.rend.parts.alive}<br>`
      + `<small>Update ${this.updMs.toFixed(1)} · Render ${this.rndMs.toFixed(1)} · Schritt ${this.stepMs.toFixed(2)} ms · Ticks ${this.ticksLast} · Raum ${this.session.node.id} W${wave}</small>`;
  }
  toggleDebug(): void {
    if (this.debugEl) { this.debugEl.remove(); this.debugEl = null; return; }
    this.debugEl = document.createElement('div'); this.debugEl.className = 'debug';
    document.getElementById('ui')!.appendChild(this.debugEl);
  }
  private cleanup(): void {
    this.scale.off('resize', this.layout, this);
    this.game.events.off('prestep', this.onPreStep); this.game.events.off('prerender', this.onPreRender); this.game.events.off('postrender', this.onPostRender);
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('resize', this.checkOrient);
    this.input2.destroy();
    this.game.canvas.style.cursor = '';
    this.closeCard?.(); this.closeCard = null;
    this.offerCard?.destroy(); this.offerCard = null;
    this.hud.destroy();
    this.debugEl?.remove(); this.debugEl = null;
    touch.unmount();
    this.rotEl?.remove(); this.rotEl = null; this.portrait = false;
    this.room.destroy();
    this.stage.destroy();
    this.guide?.destroy(); this.guide = null;
    this.rend.destroy();
  }
}

/** Something to interact with nearby: an item on the floor or a staggered enemy (touch shows the button then) */
function interactNear(w: World): boolean {
  const p = w.player;
  for (const q of w.fieldItems) if (q.alive && Math.abs(q.x - p.x) < 80 && Math.abs(q.y - p.y) < 80) return true;
  for (const e of w.enemies) if (e.alive && finishable(e) && Math.abs(e.x - p.x) < 90 && Math.abs(e.y - p.y) < 90) return true;
  return false;
}

function clearEdges(i: Intent): void {
  i.attackP = i.attackR = i.launcher = i.slam = i.dash = i.interact = i.fireP = false;
  i.ab1 = i.ab2 = i.ab3 = i.ab4 = i.ult = false;
  i.pick = -1; i.pickMove = 0;
}
