/**
 * Einstieg: Einstellungen laden, Sprache/Audio einrichten, Atlas laden, Phaser starten, Titel zeigen.
 */
import './ui/style.css';
import './ui/menus.css';
import { applySettings } from './ui/settings-apply';
import { App } from './ui/app';
import { loadAtlasFrames } from './ui/dom';
import { loadSettings } from './platform/storage';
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
  const start = (): void => {
    const seed = Number(params.get('seed') ?? 0) || (Date.now() % 100000);
    const stress = params.has('stress');
    const cfg = arenaRunConfig(null, settings, {
      seed, bot: params.has('bot'), loop: params.has('endless') || stress, stress: stress ? 120 : 0,
      onEnd: () => game.scene.start('run', cfg),
    });
    document.getElementById('title')?.remove();
    game.scene.start('run', cfg);
  };
  if (params.has('play') || params.has('bot') || params.has('stress')) { start(); return; }
  await loadAtlasFrames();
  const app = new App(game, settings);
  Object.assign(((window as unknown as { reaver?: object }).reaver ??= {}), { game, app });
  app.title();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/Electron/.test(navigator.userAgent)) {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f66;position:fixed;inset:auto 0 0 0;z-index:99">${String(e)}</pre>`); });
