import { test, expect, watch, waitWorld, newPage, type RV } from './helpers';

/** Düsensprung (E-078): Ausweichen HALTEN hebt ab, Tastatur und Touch */

test('Tastatur: Leertaste halten = Düsensprung, Null landet wieder', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.h-jet.ok')).toHaveCount(1);
  await page.keyboard.down('Space');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.jets), { timeout: 30_000 }).toBe(1);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.state)).toBe('jet');
  // still held: one jump per hold, the figure lands
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(1.2));
  await page.keyboard.up('Space');
  const p = await page.evaluate(() => { const q = (window as unknown as RV).reaver.world.player; return { st: q.state, z: q.z, jets: q.jets }; });
  expect(p).toEqual({ st: 'move', z: 0, jets: 1 });
  // a short tap only dodges
  const dashes = await page.evaluate(() => (window as unknown as RV).reaver.world.player.dashes);
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.dashes), { timeout: 30_000 }).toBeGreaterThan(dashes);
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.5));
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.jets)).toBe(1);
  expect(errs).toEqual([]);
});

test('Handy (844 x 390): Ausweichen-Knopf halten = Düsensprung', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.touch .tbtn.dash')).toBeVisible();
  const b = (await page.locator('.touch .tbtn.dash').boundingBox())!;
  const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...c, id: 1 }] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.jets), { timeout: 30_000 }).toBe(1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(1.2));
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.z)).toBe(0);
  expect(errs).toEqual([]);
  await page.context().close();
});
