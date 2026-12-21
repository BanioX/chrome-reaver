// Kurzes Video vom Düsenflug aus dem echten Spiel (Handy quer), Bild für Bild.
//   node scripts/flight-video.mjs <ausgabe.mp4> "<Titel>"      (Dev-Server auf Port 5195 muss laufen)
import { mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const [out, title = ''] = process.argv.slice(2);
const TMP = process.env.NOFOE ? 'shots/flight-nofoe' : 'shots/flight';
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, locale: 'de-DE' })).newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto('http://127.0.0.1:5195/?play&safe&seed=4&q=high');
await page.waitForFunction(() => !!window.reaver?.world?.player && window.reaver.scene?.sys.isActive(), null, { timeout: 90_000 });
await page.waitForTimeout(6000);
await page.evaluate((text) => {
  document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:99;padding:4px 12px;background:#000c;border:1px solid #3fe0ff;color:#fff;font:700 14px monospace">${text}</div>`);
  const g = window.reaver.scene.game; g.loop.sleep(); window.__t = performance.now();
  window.reaver.world.player.jet = 100;
}, title);
if (process.env.NOFOE) await page.evaluate(() => { window.reaver.foes.get = () => null; window.reaver.foes.prefetch = () => {}; });
let n = 0;
const frames = async (count) => {
  for (let i = 0; i < count; i++) {
    await page.evaluate(() => {
      const r = window.reaver;
      r.world.player.jet = 100;
      for (let k = 0; k < 2; k++) { window.__t += 1000 / 60; r.scene.game.step(window.__t, 1000 / 60); }
    });
    await page.screenshot({ path: `${TMP}/${String(n++).padStart(4, '0')}.jpg`, quality: 90 });
  }
};
const key = (k, on) => (on ? page.keyboard.down(k) : page.keyboard.up(k));
await frames(15);
await key('Space', true); await frames(30);          // abheben und schweben
await key('KeyD', true); await frames(20);           // nach rechts
await page.mouse.move(780, 190); await page.mouse.down({ button: 'right' }); await frames(14);   // vorwärts schiessen
await page.mouse.move(60, 190); await frames(14); await page.mouse.up({ button: 'right' });      // nach hinten schiessen
await page.mouse.down(); await frames(3); await page.mouse.up(); await frames(14);              // Hieb aus dem Flug
await key('KeyS', true); await frames(14); await key('KeyD', false); await frames(10);
await key('KeyA', true); await frames(8); await key('KeyS', false); await frames(45); // nach links
await key('KeyW', true); await key('KeyA', false); await frames(25); await key('KeyW', false);
await frames(20);                                     // schweben
await key('Space', false); await frames(30);          // landen
await browser.close();
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${TMP}/%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out], { stdio: 'inherit' });
process.exit(r.status ?? 1);
