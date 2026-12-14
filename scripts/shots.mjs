#!/usr/bin/env node
/**
 * Bildergalerie für die README: echte Spielszenen als WebP in media/shots/.
 *
 *   npm run shots
 *
 * Startet einen eigenen Vite-Dev-Server (Port 5192, ohne HMR) und Chromium mit Software-WebGL.
 * Jede Szene wird mit festem Startwert aufgebaut, darum sehen die Bilder bei jedem Lauf gleich aus (bis auf Zufall im Kampf).
 */
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'media', 'shots');
const TMP = join(ROOT, 'shots');
const PORT = 5192;
const BASE = `http://127.0.0.1:${PORT}`;

/** Szenen: Name, Adresse, Aufbau im Browser */
const SCENES = [
  { id: 'kampf', url: '/?bot&seed=21', wait: 14 },
  { id: 'boss', url: '/?bot&seed=33', wait: 2, boss: true },
  { id: 'hangar', menu: 'hangar' },
];

async function main() {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, 'node_modules/.vite-shots'), logLevel: 'warn', clearScreen: false, server: { port: PORT, strictPort: true, hmr: false, watch: null } });
  await vite.listen();
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const errs = [];
  try {
    for (const s of SCENES) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'de-DE' });
      page.on('pageerror', (e) => errs.push(`${s.id}: ${e.message}`));
      await page.goto(BASE + (s.url ?? '/'));
      if (s.url) {
        await page.waitForFunction(() => !!window.reaver?.world?.player, null, { timeout: 60_000 });
        await page.evaluate(() => { const p = window.reaver.world.player; p.hp = p.maxHp = 1e9; });
      } else {
        await page.waitForSelector('.title-screen', { timeout: 60_000 });
        await page.evaluate(async () => {
          const S = await import('/src/core/save.ts');
          const app = window.reaver.app;
          const s = S.fresh(0);
          s.credits = 3480; s.scrap = 260;
          s.last = { win: true, time: 214, kills: 61, rank: 'A', credits: 240, scrap: 32 };
          app.settings.music = 0;
          app.open(s);
        });
        await page.waitForTimeout(1500);
      }
      if (s.wait) await page.evaluate((t) => window.reaver.scene.fast(t), s.wait);
      if (s.boss) await page.evaluate(async () => {
        const B = await import('/src/core/boss.ts');
        const w = window.reaver.world;
        for (const e of w.enemies) if (e.alive) w.killEnemy(e, 0);
        B.spawnBoss(w, 'b_warden', w.player.x, w.player.y - 120);
        window.reaver.scene.fast(6);
      });
      await page.waitForTimeout(900);
      const png = join(TMP, s.id + '.png');
      await page.screenshot({ path: png });
      await page.close();
      const webp = join(OUT, s.id + '.webp');
      spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-quality', '82', webp], { stdio: 'inherit' });
      console.log(`${s.id}: ${(statSync(webp).size / 1024).toFixed(0)} KB`);
    }
  } finally {
    await browser.close();
    await vite.close();
  }
  if (errs.length) { console.error('Fehler im Spiel:\n' + errs.join('\n')); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
