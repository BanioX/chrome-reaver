/**
 * Einstieg: Einstellungen laden, Sprache/Audio einrichten, Atlas laden, Phaser starten, Titel zeigen.
 */
import './ui/style.css';
import './ui/menus.css';
import './ui/hud.css';
import './ui/flow.css';
import './ui/bench.css';
import { applySettings } from './ui/settings-apply';
import { App } from './ui/app';
import { loadAtlasFrames } from './ui/dom';
import { loadSettings, loadSlot, writeSlot } from './platform/storage';
import { fresh, type SaveData } from './core/save';
import { audio } from './audio/audio';
import { createGame } from './game/boot';
import { missionRunConfig } from './game/mission';
import { Session } from './core/session';
import { withHands } from './core/starter';
import { renderQuality, qualitySeam } from './render/quality';
import { switches } from './game/switches';

const splashBar = document.querySelector<HTMLElement>('#splash .bar i');
const progress = (p: number) => { if (splashBar) splashBar.style.width = Math.round(p * 100) + '%'; };

async function boot(): Promise<void> {
  progress(0.05);
  const settings = await loadSettings();
  applySettings(settings);
  const game = await createGame((p) => progress(0.1 + p * 0.85));
  // render quality: "low" under a software rasterizer (no camera filters), ?q=high|low forces it
  const gl = (game.renderer as { gl?: WebGLRenderingContext }).gl ?? null;
  Object.assign(((window as unknown as { reaver?: object }).reaver ??= {}), { game, quality: renderQuality(gl).q, renderer: renderQuality(gl).renderer, qualitySeam });
  progress(1);
  const unlock = () => { audio.unlock(); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  document.body.classList.remove('booting');
  document.getElementById('splash')?.classList.add('gone');
  setTimeout(() => document.getElementById('splash')?.remove(), 700);
  const sw = switches();
  // URL-Schalter (also as #play, #bot, #stress, #stress-low|medium|high for hosts that pass only a hash): ?play (straight into a fight room of a mission), ?bot (the bot plays the mission), ?stress (many
  // enemies), ?seed=, ?room=<kind> (start in the first room of that kind)
  const start = async (): Promise<void> => {
    const seed = sw.seed || (Date.now() % 100000);
    const stress = sw.stress, bot = sw.bot;
    // ?play plays the build of save slot ?slot= (default 1st) and writes its finds back; without a save (and for the
    // bot and the stress test) a fresh save that is never written. The bot plays the fixed first mission.
    // ?hands=blade,blade (or fist,fist ...) plays a fresh save with these weapons in the hands, never written
    const slot = stress || bot || sw.hands ? null : await loadSlot(Math.max(0, (sw.slot ?? 1) - 1));
    const base: SaveData = sw.hands ? withHands(fresh(), sw.hands) : slot ?? fresh();
    if (!bot && !slot) base.flags.firstMission = 1;
    const run = (session: Session): void => {
      const cfg = missionRunConfig(session, settings, {
        mode: stress ? 'stress' : 'play', bot, stress: stress ? 120 : 0,
        onSave: (sv) => { if (slot) writeSlot(sv); },
        // after the end: the same mission again from room 1
        onEnd: (s) => run(s.again()),
      });
      game.scene.start('run', cfg);
    };
    document.getElementById('title')?.remove();
    const first = Session.start(base, { seed });
    // ?room=<kind> (tests, screenshots): straight into the first room of that kind, e.g. ?play&room=boss
    const kind = sw.room;
    const node = kind ? first.graph.nodes.find((n) => n.kind === kind) : undefined;
    if (node) { first.jump(node.id); first.takeEvents(); }
    run(first);
  };
  if (sw.play || sw.bot || sw.stress) { await start(); return; }
  await loadAtlasFrames();
  const app = new App(game, settings);
  Object.assign(((window as unknown as { reaver?: object }).reaver ??= {}), { game, app });
  app.title();
  // an embedded (sandboxed) frame may throw on reading navigator.serviceWorker: never let that stop the boot
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/Electron/.test(navigator.userAgent)) {
      // cache-first worker: a new release only showed after the second reload. When a newer worker takes over
      // shortly after the start (still on the title), reload once so the player sees the new version right away.
      const hadController = !!navigator.serviceWorker.controller, bootAt = performance.now();
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloaded || performance.now() - bootAt > 30000) return;
        reloaded = true;
        location.reload();
      });
      navigator.serviceWorker.register('sw.js').catch(() => undefined);
    }
  } catch { /* no offline cache in this frame */ }
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f66;position:fixed;inset:auto 0 0 0;z-index:99">${String(e)}</pre>`); });
