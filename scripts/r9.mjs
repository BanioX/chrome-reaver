#!/usr/bin/env node
/**
 * Die zwei Versuche aus R9 (Zielbild, Teil 3.2) und die Bilder der Werkbank für den Besitzer:
 * - abriss-<n>.mp4 und abriss-drei-staerken.mp4: der Abriss in drei Stärken am Handy quer (normaler Gegner, Elite,
 *   Signatur), Bild für Bild aus dem echten Spiel (die Spielschleife schläft, je Videobild zwei Schritte von 1/60 s)
 * - blatt-3-sekunden.mp4: das Blatt eines Funds, drei Sekunden lang; dazu die Zählung, wie viele Wörter man bis zur
 *   Entscheidung liest, und die kleinste Schrift
 * - werkbank-*.png: Bau und Rad, Desktop und Handy (quer und hoch)
 *
 *   node scripts/r9.mjs [abriss|blatt|bilder|meister] [Zielordner]
 *
 * meister (Teil 3.3): die Meisterschaft an der Werkbank, eine neue Stufe im Kampf und das Ergebnis, alle drei Grössen.
 *
 * Braucht ffmpeg. Startet einen eigenen Vite-Dev-Server (Port 5193) und stoppt ihn am Ende. Immer q=high.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const ROOT = new URL('..', import.meta.url).pathname;
const what = process.argv[2] ?? 'alles';
const OUT = join(ROOT, process.argv[3] ?? 'media/shots/teil-3-2');
const TMP = join(ROOT, 'shots', 'r9-' + what);
const PORT = 5193 + ['alles', 'abriss', 'blatt', 'bilder', 'meister'].indexOf(what);
const BASE = `http://127.0.0.1:${PORT}`;
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'de-DE' };
const FPS = 30;
const run = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('ffmpeg'); };
const x264 = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'slow', '-movflags', '+faststart'];

/** the three strengths: address, caption, and whether the tear that just happened is the wanted one */
const TEARS = [
  { id: 1, url: '/?bot&seed=1', text: '1 · Normaler Gegner', want: 0, s: 1.7 },
  { id: 2, url: '/?bot&room=elite&seed=1', text: '2 · Elite', want: 1, s: 2.6 },
  { id: 3, url: '/?bot&room=boss&seed=3', text: '3 · Signatur', want: 2, s: 3.4 },
];

async function tear(browser, z) {
  const page = await (await browser.newContext(PHONE)).newPage();
  await page.goto(BASE + z.url + '&q=high&safe');
  await page.waitForFunction(() => !!window.reaver?.world?.player && window.reaver.scene?.sys.isActive(), null, { timeout: 60_000 });
  await page.evaluate((text) => {
    const r = window.reaver; r.scene.autoBot(true); if (r.app) r.app.settings.music = 0;
    document.head.insertAdjacentHTML('beforeend', '<style>.h-auto,.h-pilot{display:none}#cap{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99;padding:5px 14px;background:rgba(7,8,10,.82);border:1px solid #3fe0ff;color:#fff;font:700 15px ui-monospace,monospace}</style>');
    document.body.insertAdjacentHTML('beforeend', '<div id="cap"></div>'); document.getElementById('cap').textContent = text;
    window.__glow = -1;
  }, z.text);
  const dir = join(TMP, 'f' + z.id);
  mkdirSync(dir, { recursive: true });
  // forward without drawing to shortly before a finisher starts: the state is asked every step
  for (let tries = 0; tries < 60; tries++) {
    let at = false;
    for (let k = 0; k < 900 && !at; k++) {
      // the signature: only the tear of the fist (weak point 2); the normal tear: only an enemy that wears something
      at = await page.evaluate((id) => {
        const r = window.reaver;
        for (let i = 0; i < 40; i++) {
          const boss = r.world.enemies.find((e) => e.alive && e.bossRt);
          if (r.world.player.state === 'finisher' && r.world.player.st < 0.1 && (id !== 3 || boss?.bossRt.prompt === 2)) return true;
          r.fast(1 / 60);
        }
        return false;
      }, z.id);
      if (!at) await page.evaluate(() => new Promise((q) => requestAnimationFrame(q)));
    }
    if (!at) throw new Error(z.text + ': kein Abriss');
    await page.evaluate(() => {
      const r = window.reaver, g = r.scene.game;
      g.loop.sleep(); window.__t = performance.now(); window.__glow = -1;
      // remember the strength of the tear that starts (fx 'tearoff' v = TEAR_GLOW)
      const fx = r.scene.rend.tearFx, start = Object.getPrototypeOf(fx).start;
      fx.start = (e) => { window.__glow = e.v | 0; return start.call(fx, e); };
    });
    let n = 0, ok = null;
    for (; n < z.s * FPS; n++) {
      const v = await page.evaluate(() => {
        const r = window.reaver, g = r.scene.game;
        for (let i = 0; i < 2; i++) { window.__t += 1000 / 60; g.step(window.__t, 1000 / 60); }
        return window.__glow;
      });
      if (ok === null && v !== -1) { ok = v === z.want; if (!ok) break; }
      // half a second without a tear: nothing was torn off (a kill without a part), look for the next one
      if (ok === null && n > 24) break;
      await page.screenshot({ path: join(dir, String(n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    }
    if (ok) break;
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    await page.evaluate(() => window.reaver.scene.game.loop.wake());
  }
  await page.context().close();
  const mp4 = join(TMP, `${z.id}.mp4`);
  run('-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-vf', 'tpad=stop_mode=clone:stop_duration=0.5', ...x264, mp4);
  console.log(`${z.text}: fertig`);
}

/** a workbench as after a good first mission */
async function bench(page, finds) {
  await page.goto(BASE + '/?q=high&safe');
  await page.locator('.title-screen .btn.big').first().click({ timeout: 60_000 });
  await page.locator('.slot .btn').first().click();
  await page.waitForSelector('canvas.doll');
  await page.evaluate(async (fresh) => {
    const [{ pickupItem, equip }, { unitItem }] = await Promise.all([import('/src/core/meta.ts'), import('/src/core/units.ts')]);
    const a = window.reaver.app, uid = {};
    a.settings.music = 0;
    for (const u of ['rust_edge', 'press_bolt', 'glass_edge', 'spark_pulse', 'scatter_cannon', 'rivet_head', 'boiler_chest', 'glide_legs', 'press_arms', 'shell_chest', 'spark_back', 'shredder_fist']) { const r = pickupItem(a.save, unitItem(u)); a.save = r.save; uid[u] = r.uid; }
    for (const [u, sl] of [['rivet_head', 'head'], ['boiler_chest', 'torso'], ['press_arms', 'arms'], ['glide_legs', 'legs']]) a.save = equip(a.save, uid[u], sl);
    a.save.last = { win: true, time: 512, kills: 48, rank: '-', credits: 50, scrap: 5 }; a.save.scrap = 128; a.save.credits = 340;
    a.save.mastery = { blade: { xp: 12500 }, fist: { xp: 4100 }, pulse: { xp: 6300 } };
    a.lastFinds = fresh.map((u) => uid[u]); a.freshFinds = true; a.bench();
  }, finds);
  await settle(page);
}
async function settle(page) {
  await page.waitForFunction(() => Number(document.querySelector('canvas.doll')?.dataset.baked ?? 99) > 0 && !document.querySelector('img.upic.ph'), null, { timeout: 60_000 });
  // the light after equipping has run out, the toasts are gone
  await page.waitForFunction(() => !document.querySelector('.toast'), null, { timeout: 10_000 });
  await page.waitForTimeout(900);
}

async function sheet(browser) {
  const page = await (await browser.newContext(PHONE)).newPage();
  await bench(page, ['rust_edge']);
  const m = await page.evaluate(() => {
    const q = (s) => document.querySelector('.sheet ' + s), txt = (s) => q(s)?.textContent.trim() ?? '';
    const top = [txt('.sh-name'), txt('.rtag'), txt('.sh-head > .pw b'), txt('.sh-fx')];
    const px = [...document.querySelectorAll('.sheet *')].filter((e) => e.children.length === 0 && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize));
    return { top, words: top.join(' ').split(/[\s·]+/).filter((w) => /[\p{L}\d]/u.test(w)).length, min: Math.min(...px), name: parseFloat(getComputedStyle(q('.sh-name')).fontSize) };
  });
  console.log('Blatt:', JSON.stringify(m));
  const png = join(TMP, 'blatt.png');
  await page.screenshot({ path: png });
  await page.context().close();
  run('-f', 'lavfi', '-i', `color=black:s=1688x780:r=${FPS}:d=1`, '-loop', '1', '-framerate', String(FPS), '-t', '3', '-i', png, '-f', 'lavfi', '-i', `color=black:s=1688x780:r=${FPS}:d=1`,
    '-filter_complex', '[0]setsar=1[a];[1]setsar=1[b];[2]setsar=1[c];[a][b][c]concat=n=3:v=1', ...x264, join(OUT, 'blatt-3-sekunden.mp4'));
}

async function pictures(browser) {
  const sizes = [['desktop', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: 'de-DE' }], ['handy-quer', PHONE], ['handy-hoch', { ...PHONE, viewport: { width: 390, height: 844 } }]];
  await Promise.all(sizes.map(async ([id, o]) => {
    const page = await (await browser.newContext(o)).newPage();
    const shot = async (name) => { await settle(page); const p = join(TMP, `${name}-${id}.png`); await page.screenshot({ path: p }); run('-i', p, '-vf', 'split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none', join(OUT, `werkbank-${name}-${id}.png`)); };
    await bench(page, ['rust_edge', 'spark_back']);
    await page.locator('[data-key=slot-handR]').click();
    await page.locator('.own-btn', { hasText: 'Rostschneide' }).click();
    await shot('fund');
    await page.locator('.own-btn', { hasText: 'Schredderfaust' }).click();
    await page.locator('.sheet [data-act=equip]').click();
    await page.locator('[data-key=slot-handL]').click();
    await shot('bau');
    await page.locator('[data-key=tab-ring]').click();
    await shot('rad');
    await page.context().close();
  }));
}

async function mastery(browser) {
  const sizes = [['desktop', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: 'de-DE' }], ['handy-quer', PHONE], ['handy-hoch', { ...PHONE, viewport: { width: 390, height: 844 } }]];
  const save = async (page, name, id) => { const p = join(TMP, `${name}-${id}.png`); await page.screenshot({ path: p }); run('-i', p, '-vf', 'split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none', join(OUT, `${name}-${id}.png`)); };
  await Promise.all(sizes.map(async ([id, o]) => {
    const page = await (await browser.newContext(o)).newPage();
    await bench(page, ['rust_edge', 'spark_back']);
    await page.locator('[data-key=slot-handR]').click();
    await page.locator('.own-btn', { hasText: 'Rostschneide' }).click();
    await settle(page); await save(page, 'fund', id);
    await page.locator('.own-btn', { hasText: 'Prototyp-Klinge' }).click();
    await settle(page); await save(page, 'angelegt', id);
    await page.evaluate(() => { const b = document.querySelector('.sh-body'); b.scrollTop += document.querySelector('.sh-ms').getBoundingClientRect().top - b.getBoundingClientRect().top; });
    await settle(page); await save(page, 'meisterschaft', id);
    await page.context().close();
  }));
  for (const [id, o] of sizes.slice(0, 2)) {
    const page = await (await browser.newContext(o)).newPage();
    await page.goto(BASE + '/?q=high&safe');
    await page.locator('.title-screen .btn.big').first().click({ timeout: 60_000 });
    await page.locator('.slot .btn').first().click();
    await page.evaluate(() => { const a = window.reaver.app; a.settings.music = 0; a.settings.autopilot = true; });
    await page.locator('[data-key=go]').click();
    await page.waitForFunction(() => !!window.reaver?.world?.player && window.reaver.scene?.sys.isActive(), null, { timeout: 60_000 });
    // the software renderer needs seconds per picture: the notice stands longer, then the game holds still
    await page.evaluate(() => { const r = window.reaver, h = r.scene.hud, show = h.showMastery; r.fast(9); h.showMastery = (a, b) => show.call(h, a, b, 60_000); r.world.famXp[1] = 9000; r.fast(1 / 60); });
    await page.evaluate(async () => { const f = () => new Promise((q) => requestAnimationFrame(q)); await f(); await f(); window.reaver.scene.game.loop.sleep(); });
    await page.waitForFunction(() => document.querySelector('.h-mast.on') && getComputedStyle(document.querySelector('.h-mast')).opacity === '1');
    await save(page, 'stufe-im-kampf', id);
    await page.evaluate(() => { const r = window.reaver, s = r.scene.session; r.scene.game.loop.wake(); s.world.famXp[3] = 1800; s.jump(s.graph.nodes.at(-1).id); });
    await page.waitForFunction(() => window.reaver.scene.session.world === window.reaver.world && window.reaver.scene.sys.isActive() && window.reaver.world.time > 0.2, null, { timeout: 60_000 });
    await page.evaluate(() => { const s = window.reaver.scene.session; s.end(true); });
    await page.waitForSelector('.result-screen', { timeout: 60_000 });
    await page.waitForTimeout(600);
    await save(page, 'ergebnis', id);
    await page.context().close();
  }
}

async function main() {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), cacheDir: join(ROOT, 'node_modules/.vite-r9-' + what), logLevel: 'warn', clearScreen: false, server: { port: PORT, strictPort: true, hmr: false, watch: null } });
  await vite.listen();
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true }); mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    if (what === 'blatt' || what === 'alles') await sheet(browser);
    if (what === 'bilder' || what === 'alles') await pictures(browser);
    if (what === 'meister') await mastery(browser);
    if (what === 'abriss' || what === 'alles') {
      await Promise.all(TEARS.map((z) => tear(browser, z)));
      writeFileSync(join(TMP, 'list.txt'), TEARS.map((z) => `file '${join(TMP, z.id + '.mp4')}'`).join('\n'));
      run('-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.txt'), '-c', 'copy', join(OUT, 'abriss-drei-staerken.mp4'));
    }
  } finally { await browser.close(); await vite.close(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
