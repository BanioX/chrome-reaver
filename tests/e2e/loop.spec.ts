import { test, expect, watch, waitWorld, newPage, type RV } from './helpers';

/**
 * The frame loop by hand (lead fact F3): Phaser's loop sleeps and the test calls the scene update with chosen frame
 * times. A press polled on frames without a logic tick (4 ms frames, as on a 144 Hz display) must reach one tick.
 */

/** in the page: sleep the loop, settle 200 frames of 1/60 s, empty the tick accumulator; returns nothing, installs window.__upd(ms) -> ticks */
const SETUP = (): void => {
  const r = (window as unknown as RV).reaver, s = r.scene, g = s.game;
  g.loop.sleep();
  let T = performance.now();
  const upd = (ms: number): number => { T += ms; s.sys.sceneUpdate.call(s, T, ms); return s.ticksLast as number; };
  for (let k = 0; k < 200; k++) upd(1000 / 60);
  s.acc = 0; // no leftover time: the next 4 ms frames surely run no tick
  (window as unknown as { __upd: typeof upd }).__upd = upd;
};

test('Flanken: Ausweichen auf einem Bild ohne Logik-Schritt kommt genau einmal an', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await page.evaluate(SETUP);
  const out = await page.evaluate(() => {
    const upd = (window as unknown as { __upd: (ms: number) => number }).__upd, p = (window as unknown as RV).reaver.world.player;
    const before = p.dashes as number;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    const ticks = [upd(4), upd(4), upd(1000 / 60)];
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
    for (let k = 0; k < 6; k++) ticks.push(upd(1000 / 60));
    return { dashes: (p.dashes as number) - before, ticks };
  });
  expect(out.ticks[0], 'the press is polled on a frame without a tick').toBe(0);
  expect(out.dashes).toBe(1);
  expect(errs).toEqual([]);
});

test('Flanken: losgelassene Faehigkeit (Touch) auf einem Bild ohne Logik-Schritt wirkt genau einmal', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.touch .tbtn.abq')).toBeVisible();
  await page.evaluate(SETUP);
  const out = await page.evaluate(() => {
    const upd = (window as unknown as { __upd: (ms: number) => number }).__upd, p = (window as unknown as RV).reaver.world.player;
    const b = document.querySelector<HTMLElement>('.touch .tbtn.abq')!, r = b.getBoundingClientRect();
    const ev = (type: string): void => { b.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true })); };
    const before = p.abilityCasts as number;
    ev('pointerdown'); ev('pointerup');
    const ticks = [upd(4), upd(4), upd(1000 / 60)];
    for (let k = 0; k < 6; k++) ticks.push(upd(1000 / 60));
    return { casts: (p.abilityCasts as number) - before, ticks };
  });
  expect(out.ticks[0]).toBe(0);
  expect(out.casts).toBe(1);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Eingebetteter Rahmen: gesperrte Browser-Funktionen halten weder Start noch Kampf auf', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => {
    const deny = (): never => { throw new DOMException('denied', 'SecurityError'); };
    for (const k of ['localStorage', 'sessionStorage', 'indexedDB']) Object.defineProperty(window, k, { get: deny, configurable: true });
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: deny, configurable: true });
    Navigator.prototype.getGamepads = function (): never { throw new DOMException('gamepad', 'SecurityError'); };
    Navigator.prototype.vibrate = function (): never { throw new DOMException('vibrate', 'NotAllowedError'); };
    Element.prototype.requestFullscreen = function (): Promise<void> { return Promise.reject(new DOMException('fullscreen', 'NotAllowedError')); };
    Element.prototype.requestPointerLock = function (): never { throw new DOMException('lock', 'NotAllowedError'); };
  });
  await page.goto('/');
  await expect(page.locator('.title-screen')).toBeVisible({ timeout: 60_000 });
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.hangar-screen')).toBeVisible();
  await page.locator('.hangar-screen .btn.big').click();
  await waitWorld(page);
  // the frame loop runs: world time moves on its own
  const t0 = await page.evaluate(() => (window as unknown as RV).reaver.world.time);
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.time), { timeout: 30_000 }).toBeGreaterThan(t0);
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(2));
  expect(errs).toEqual([]);
});
