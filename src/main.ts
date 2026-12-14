/**
 * Einstieg: Einstellungen laden, Sprache/Audio einrichten, Atlas laden, Phaser starten, Titel zeigen.
 */
import './ui/style.css';
import './ui/menus.css';
import './ui/hud.css';
import { applySettings } from './ui/settings-apply';
import { App } from './ui/app';
import { loadAtlasFrames } from './ui/dom';
import { loadSettings, loadSlot, writeSlot } from './platform/storage';
import { applyRun } from './core/arena';
import type { SaveData } from './core/save';
import { audio } from './audio/audio';
import { createGame } from './game/boot';
import { arenaRunConfig } from './game/arena';

const splashBar = document.querySelector<HTMLElement>('#splash .bar i');
const progress = (p: number) => { if (splashBar) splashBar.style.width = Math.round(p * 100) + '%'; };

async function boot(): Promise<void> {
  progress(0.05);
  const settings = await loadSettings();
  applySettings(settings);
  const game = await createGame((p) => progress(0.1 + p * 0.85));
  progress(1);
  const unlock = () => { audio.unlock(); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  document.body.classList.remove('booting');
  document.getElementById('splash')?.classList.add('gone');
  setTimeout(() => document.getElementById('splash')?.remove(), 700);
  const params = new URLSearchParams(location.search);
  // URL-Schalter: ?play (direkt in den Kampf), ?bot (Bot spielt), ?stress (viele Gegner), ?seed=, ?endless
  const start = async (): Promise<void> => {
    const seed = Number(params.get('seed') ?? 0) || (Date.now() % 100000);
    const stress = params.has('stress'), bot = params.has('bot');
    // ?play plays the active build of save slot ?slot= (default 1st); without a save the starter build. Finds of a
    // played (not bot) room go into that save.
    let save: SaveData | null = stress || bot ? null : await loadSlot(Math.max(0, Number(params.get('slot') ?? 1) - 1));
    // each room builds its config anew: next seed (fresh loot stream), the kit and the pity of the updated save
    const configFor = (roomSeed: number): ReturnType<typeof arenaRunConfig> => {
      const t0 = performance.now();
      return arenaRunConfig(save, settings, {
        seed: roomSeed, bot, loop: params.has('endless') || stress, stress: stress ? 120 : 0,
        onEnd: (r) => {
          if (save) { save = applyRun(save, r, (performance.now() - t0) / 1000); writeSlot(save); }
          game.scene.start('run', configFor(roomSeed + 1));
        },
      });
    };
    const cfg = configFor(seed);
    document.getElementById('title')?.remove();
    game.scene.start('run', cfg);
  };
  if (params.has('play') || params.has('bot') || params.has('stress')) { await start(); return; }
  await loadAtlasFrames();
  const app = new App(game, settings);
  Object.assign(((window as unknown as { reaver?: object }).reaver ??= {}), { game, app });
  app.title();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/Electron/.test(navigator.userAgent)) {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f66;position:fixed;inset:auto 0 0 0;z-index:99">${String(e)}</pre>`); });
