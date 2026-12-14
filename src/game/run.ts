/**
 * Ein Raum im Spiel: Phaser-Szene mit fester Logik-Schrittweite (60 Hz), Darstellung, Eingabe, HUD, Ton.
 * Die Szene kennt nur World/Renderer/Input; der Ablauf (Wellen, Boss, Ende) kommt über RunConfig.arena.
 */
import Phaser from 'phaser';
import { World, DIFFICULTIES, type WorldOpts } from '../core/world';
import { generateLevel, type GenOpts } from '../core/levelgen';
import type { WaveDirector } from '../core/waves';
import { ArenaRun, type ArenaSpec, type ArenaResult } from '../core/arena';
import { emptyIntent, type Intent } from '../core/intent';
import { Renderer, defaultRenderSettings, type RenderSettings } from '../render/renderer';
import { Input } from '../input/input';
import { touch, isTouchDevice, type TouchLayout } from '../input/touch';
import type { Device } from '../input/input';
import { Hud } from '../ui/run/hud';
import { audio } from '../audio/audio';
import { haptic } from '../platform/storage';
import { t } from '../i18n';
import type { Kit } from '../core/types';
import { finishable } from '../core/combat/posture';
import { MAX_TICKS_PER_FRAME } from '../data/balance';
import type { Track } from '../audio/api';
import { Bot } from '../core/bot';
import { fillStressEnemies, fillStressProjs } from '../core/stress';
import { FieldLoot } from '../core/fieldloot';
import { lootCtx } from '../core/loot';
import { DEFAULT_ZONE } from '../data/zones';
import { TouchAim } from './touchaim';
/** ?stress: projectiles kept alive (design 8) */
const STRESS_PROJS = 600;

export const STEP = 1 / 60;

export interface RunConfig {
  seed: number;
  level: GenOpts;
  difficulty?: string;
  /** Ausgerüstetes Kit (einzige Quelle der Spielerwerte) */
  kit: Kit;
  /** Einstellung "Ladeschuss automatisch" */
  autoCharged?: boolean;
  /** Touch: Auto-Feuer auf das Hilfsziel */
  autoFire?: boolean;
  /** Gamepad-Rütteln bei Treffern */
  rumble?: boolean;
  /** Ablauf des Raums: Wellen, optional Boss, Richtzeit */
  arena: ArenaSpec;
  music?: Track;
  render?: RenderSettings;
  /** Bot spielt (Vorführung, Tests, Trailer) */
  bot?: boolean;
  /** Stresstest: hält ständig so viele Gegner am Leben (?stress) */
  stress?: number;
  /** Tastenbelegung aus den Einstellungen */
  keys?: Record<string, string[]>;
  colorblind?: boolean;
  /** Spielgefühl und Bedienung aus den Einstellungen */
  hitstop?: number;
  aimAssist?: number;
  touch?: TouchLayout;
  showFps?: boolean;
  /** Tastenhinweise erzwingen */
  prompts?: 'auto' | Device;
  /** Steuerungshinweise (erste Runden) */
  hints?: boolean;
  /** Pity-Zähler der Beute aus dem Spielstand (die Beute-Schicht arbeitet auf einer Kopie, das Ergebnis bringt sie zurück) */
  pity?: Record<string, number>;
  /** Ende melden (gewonnen/verloren) */
  onEnd?: (r: ArenaResult) => void;
}
export type RunResult = ArenaResult;

export class RunScene extends Phaser.Scene {
  world!: World;
  rend!: Renderer;
  input2!: Input;
  hud!: Hud;
  cfg!: RunConfig;
  director: WaveDirector | null = null;
  rules!: ArenaRun;
  bot: Bot | null = null;
  private acc = 0;
  private intent: Intent = emptyIntent();
  paused = false;
  /** Zeitraffer für Tests (Schritte pro Bild) */
  speed = 1;
  private rotCd = 0;
  private ended = false;
  /** Zeitpunkt (performance.now) der Ergebnis-Meldung, vorher zeigt das Banner */
  private endAt = -1;
  private endResult: RunResult | null = null;
  private loseWhy = 'run.lose.dead';
  private debugEl: HTMLElement | null = null;
  private fpsAcc = 0; private fpsN = 0; private fps = 60;
  /** Logik-Schritt in ms (gleitend), Schritte im letzten Bild (Stresstest, Debug) */
  stepMs = 0; ticksLast = 0;
  /** frame time (ms, smoothed) and a ring of the last 600 frames: frame ms, step ms per frame (stress report) */
  frameMs = 16.7;
  readonly perf = { frame: new Float32Array(600), step: new Float32Array(600), n: 0 };
  private lastNow = 0;
  onPause: (() => void) | null = null;
  /** touch aiming (assist target, swipe target, dragged casts) and its overlay */
  readonly touchAim = new TouchAim();
  private aimG: Phaser.GameObjects.Graphics | null = null;
  /** portrait on a touch device: the fight waits behind a "rotate" overlay */
  private rotEl: HTMLElement | null = null;
  portrait = false;
  constructor() { super('run'); }

  init(cfg: RunConfig): void { this.hintsShown = new Set(); this.hintNext = 0; this.cfg = cfg; this.loseWhy = 'run.lose.dead'; this.ended = false; this.endAt = -1; this.endResult = null; this.acc = 0; this.paused = false; }

  create(): void {
    const cfg = this.cfg;
    const level = generateLevel(cfg.level);
    const diff = DIFFICULTIES.find((d) => d.id === cfg.difficulty) ?? DIFFICULTIES[1];
    const opts: WorldOpts = { seed: cfg.seed, diff, kit: cfg.kit, hitstopScale: cfg.hitstop, assist: cfg.aimAssist, autoCharged: cfg.autoCharged, immune: !!cfg.stress };
    this.world = new World(level, opts);
    // loot layer: items into the field (not in the stress test); loot stream of the run seed
    const loot = cfg.stress ? null : new FieldLoot(lootCtx(DEFAULT_ZONE, 1, 1), { ...(cfg.pity ?? {}) }, { runSeed: cfg.seed, room: 0, drops: 0 });
    this.rules = new ArenaRun(this.world, cfg.arena, loot);
    this.world.roomStart();
    this.rend = new Renderer(this, this.world, cfg.render ?? defaultRenderSettings());
    this.rend.onSfx = (s, o) => audio.sfx(s, o);
    this.rend.onText = (k, v) => this.onText(k, v);
    this.rend.onRumble = (s, ms) => { haptic(s, ms); if (cfg.rumble !== false) this.rumble(s, ms); };
    this.rend.onHurt = (dir) => this.hud.hurt(dir + this.rend.view.r);
    this.aimG = this.add.graphics().setDepth(9000);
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
    this.hud.colorblind = !!cfg.colorblind;
    if (cfg.keys) this.hud.keys = cfg.keys;
    if (cfg.touch) touch.layout = { ...cfg.touch };
    if (isTouchDevice()) { touch.mount(ui); touch.show(true); }
    if ((cfg.showFps || cfg.stress) && !this.debugEl) this.toggleDebug();
    this.bot = cfg.bot ? new Bot(0.85, cfg.seed + 1) : null;
    this.director = this.rules.director;
    this.world.onKill = () => undefined;
    this.layout();
    this.scale.on('resize', this.layout, this);
    window.addEventListener('resize', this.checkOrient);
    this.checkOrient();
    audio.music(cfg.music ?? 'action');
    this.events.once('shutdown', () => this.cleanup());
    (window as unknown as { reaver: Record<string, unknown> }).reaver = Object.assign((window as unknown as { reaver?: Record<string, unknown> }).reaver ?? {}, { scene: this, world: this.world, fast: (s: number) => this.fast(s) });
  }

  private layout(): void {
    const w = this.scale.width, h = this.scale.height;
    // Ziel: ca. 360 Weltpixel hoch sichtbar
    const zoom = h / 320;
    this.rend.baseZoom = zoom;
    this.rend.resize(w / zoom, h / zoom);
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
      const pads = navigator.getGamepads?.() ?? [];
      for (const p of pads) {
        const act = (p as Gamepad & { vibrationActuator?: { playEffect: (t: string, o: object) => Promise<unknown> } } | null)?.vibrationActuator;
        if (act) void act.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: Math.min(1, s * 1.3) }).catch(() => undefined);
      }
    } catch { /* egal */ }
  }

  private onText(k: string, v: number): void {
    if (k === 'wave') this.hud.showBanner(t('run.wave', { n: v }), this.director ? `${v} / ${this.director.total}` : '', 1400);
    else if (k === 'relayCut') this.hud.showBanner(t('run.relay'), '', 1000);
    else if (k === 'bossPhase') { const b = this.world.enemies.find((e) => e.alive && e.boss); if (b) this.hud.showBanner(t('b.' + b.boss!.id + '.name'), t('b.' + b.boss!.id + '.p' + v), 1800); }
    else if (k === 'bossOpen') this.hud.showBanner('', t('run.bossOpen'), 700);
    else if (k === 'bossShield') this.hud.showBanner('', t('run.bossShield'), 1400);
    else if (k === 'bossShieldDown') this.hud.showBanner('', t('run.bossShieldDown'), 1200);
  }

  /** Logik schneller laufen lassen (Tests): s Sekunden sofort simulieren */
  fast(s: number): void { const n = Math.round(s / STEP); for (let i = 0; i < n; i++) this.tick(this.intent); }

  private tick(intent: Intent): void {
    if (this.bot) intent = this.bot.think(this.world, STEP);
    this.world.step(STEP, intent);
    this.rules.update(STEP * this.world.slow);
    if (this.cfg.stress) { fillStressEnemies(this.world, this.cfg.stress); fillStressProjs(this.world, STRESS_PROJS); }
    if (!this.ended) this.checkEnd();
  }

  /** Pause umschalten (Menü über dem Spiel) */
  setPaused(p: boolean): void { this.paused = p; audio.setPaused(p); }
  /** Raum abbrechen: zählt als verloren */
  abort(): void {
    if (this.ended) return;
    this.rules.lose = true; this.loseWhy = 'run.lose.abort';
    this.world.player.state = 'dead'; this.world.player.st = 2;
    this.setPaused(false);
    this.checkEnd();
  }

  private checkEnd(): void {
    const w = this.world;
    const ru = this.rules;
    const end = ru.ended();
    if (!end) return;
    const win = end === 'win';
    this.ended = true;
    const r: RunResult = ru.result(win);
    if (win) w.pullAll();
    if (win) { this.hud.showBanner(t('run.clear'), t('run.rank', { r: r.rank }), 2400); audio.sfx('victory'); w.player.state = 'victory'; }
    else { this.hud.showBanner(t('run.down'), t(this.loseWhy), 2400); audio.sfx('fail'); }
    this.endAt = performance.now() + 2200; this.endResult = r;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    const inp = this.input2;
    this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    if (inp.pause()) { this.onPause?.(); }
    if (inp.debug()) this.toggleDebug();
    if (this.paused || this.portrait) { inp.endFrame(); return; }
    if (this.endResult && performance.now() >= this.endAt) {
      // ausserhalb des Phaser-Takts melden: der Empfänger darf die Szene beenden
      { const r = this.endResult; this.endResult = null; setTimeout(() => this.cfg.onEnd?.(r), 0); }
    }
    this.rotCd -= dt;
    const r = inp.rotate();
    if (r && this.rotCd <= 0) { this.rend.turn(r); this.rotCd = 0.25; }
    inp.poll(this.rend.view, this.world.player.x, this.world.player.y, this.intent);
    const touchDev = inp.device === 'touch';
    if (touchDev && !this.bot) this.touchAim.apply(this.world, inp, this.intent, !!this.cfg.autoFire, dt);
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
    const now = performance.now();
    if (this.lastNow > 0) {
      const fm = now - this.lastNow, k = this.perf.n % 600;
      this.frameMs = this.frameMs * 0.9 + fm * 0.1;
      this.perf.frame[k] = fm; this.perf.step[k] = stepSum; this.perf.n++;
    }
    this.lastNow = now;
    inp.endFrame();
    this.rend.update(dt);
    this.hud.device = this.cfg.prompts && this.cfg.prompts !== 'auto' ? this.cfg.prompts : inp.device;
    this.hud.update(this.world, dt);
    this.hud.reticle(this.reticlePos(inp));
    { const cur = this.hud.device === 'kb' ? 'none' : ''; if (this.game.canvas.style.cursor !== cur) this.game.canvas.style.cursor = cur; }
    this.hud.finisher(this.finisherPos());
    if (touch.mounted) { touch.showInteract(interactNear(this.world)); touch.showUlt(false); }
    if (this.aimG) this.touchAim.draw(this.aimG, this.rend.view, this.world, inp, touchDev, this.world.time);
    // Fortschritt im Raum
    const ov = this.rules.view();
    const pips = !ov.boss && ov.total <= 10;
    this.hud.setObjective(ov.boss ? t('run.obj.boss') : pips ? t('run.obj.wave') : t('run.obj.waves', { n: ov.wave, m: ov.total }));
    this.hud.setWaves(pips ? ov.wave : 0, pips ? ov.total : 0);
    // Musik folgt dem Kampf
    const w = this.world;
    if (this.cfg.hints) this.updateHints(w);
    audio.setIntensity(Math.min(1, w.alive / 40 + (w.player.combo > 10 ? 0.2 : 0)));
    audio.setRank(w.player.rank);
    audio.setOverclock(w.player.overclock > 0);
    if (this.debugEl) this.debugEl.textContent = `FPS ${this.fps.toFixed(0)}  Gegner ${w.alive}  Partikel ${this.rend.parts.alive}  Geschosse ${w.projPool.n}  Schritt ${this.stepMs.toFixed(2)} ms  Ticks ${this.ticksLast}  Bild ${this.frameMs.toFixed(1)} ms  Lichter ${this.rend.projLights}  Zeit ${w.time.toFixed(1)}  Welle ${(this.director?.wave ?? 0) + 1}`;
  }
  // ---------------------------------------------------------------- Steuerungshinweise
  private hintsShown = new Set<string>();
  private hintNext = 0;
  private updateHints(w: World): void {
    if (w.time < this.hintNext || this.ended) return;
    const p = w.player, hud = this.hud, touchDev = hud.device === 'touch';
    const k = (a: string) => hud.keyName(a);
    const list: [string, () => boolean, () => string][] = [
      ['move', () => w.time > 1, () => touchDev ? t('hint.move.touch') : t('hint.move', { m: hud.moveName(), a: k('attack') })],
      ['dash', () => w.time > 8, () => touchDev ? t('hint.dash.touch') : t('hint.dash', { d: k('dash') })],
      ['air', () => p.kills >= 6, () => touchDev ? t('hint.air.touch') : t('hint.air', { l: k('launcher'), s: k('slam') })],
      ['finisher', () => w.enemies.some((e) => finishable(e)), () => touchDev ? t('hint.finisher.touch') : t('hint.finisher', { f: k('attack') })],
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

  toggleDebug(): void {
    if (this.debugEl) { this.debugEl.remove(); this.debugEl = null; return; }
    this.debugEl = document.createElement('div'); this.debugEl.className = 'debug';
    document.getElementById('ui')!.appendChild(this.debugEl);
  }
  private cleanup(): void {
    this.scale.off('resize', this.layout, this);
    window.removeEventListener('resize', this.checkOrient);
    this.input2.destroy();
    this.game.canvas.style.cursor = '';
    this.hud.destroy();
    this.debugEl?.remove(); this.debugEl = null;
    touch.unmount();
    this.rotEl?.remove(); this.rotEl = null; this.portrait = false;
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
}
