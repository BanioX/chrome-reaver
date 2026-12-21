/**
 * Phaser starten: Bild-Atlas laden, Grösse an das Fenster anpassen (360 Weltpixel hoch, doppelt aufgelöst).
 */
import Phaser from 'phaser';
import { RunScene } from './run';
import { setMeta, ATLAS, type ArtMeta } from '../render/meta';
import { preloadStarter, initLookAtlas } from '../render/body';
import { initFoeAtlas } from '../render/foeatlas';
import { setCast, CAST } from '../render/cast';
import type { CastManifest } from '../art/cast';

class BootScene extends Phaser.Scene {
  constructor(private done: () => void, private progress: (p: number) => void) { super('boot'); }
  preload(): void {
    this.load.on('progress', (p: number) => this.progress(p));
    this.load.multiatlas(ATLAS, 'assets/gen/atlas.json', 'assets/gen/');
    this.load.multiatlas(CAST, 'assets/gen/cast.json', 'assets/gen/');
    preloadStarter(this.load);
  }
  create(): void { initLookAtlas(this.game); initFoeAtlas(this.game); this.done(); }
}

/** Spielfläche: Höhe 720 (2× 360), Breite nach Seitenverhältnis */
export function gameSize(): { w: number; h: number } {
  const ar = Math.max(1.2, Math.min(2.4, window.innerWidth / Math.max(1, window.innerHeight)));
  const h = 720;
  return { w: Math.round(h * ar), h };
}

export async function createGame(progress: (p: number) => void): Promise<Phaser.Game> {
  const [meta, cast] = await Promise.all([
    fetch('assets/gen/meta.json').then((r) => r.json() as Promise<ArtMeta>),
    fetch('assets/gen/castmeta.json').then((r) => r.json() as Promise<CastManifest>),
  ]);
  setMeta(meta);
  setCast(cast);
  const { w, h } = gameSize();
  return new Promise((res) => {
    const game: Phaser.Game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: w, height: h,
      backgroundColor: '#07080a',
      render: { antialias: true, smoothPixelArt: true, roundPixels: false, powerPreference: 'high-performance' },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { gamepad: false, keyboard: false, mouse: { preventDefaultWheel: false } },
      audio: { noAudio: true },
      // real frame time for camera fades and tweens: the smoothed delta freezes at 16.7 ms on slow frames (lead fact F1)
      fps: { target: 60, smoothStep: false },
      banner: false,
      scene: [new BootScene(() => res(game), progress), RunScene],
    });
    window.addEventListener('resize', () => { const s = gameSize(); game.scale.setGameSize(s.w, s.h); });
  });
}
