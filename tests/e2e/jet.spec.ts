import { test, expect, watch, waitWorld, newPage, type RV } from './helpers';

/** Düsenflug (E-078): Ausweichen HALTEN hebt ab und schwebt, Tastatur und Touch */

test('Tastatur: Leertaste halten = Düsenflug, Loslassen landet', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4');
  await waitWorld(page);
  await expect(page.locator('.h-jet.ok')).toHaveCount(1);
  await page.keyboard.down('Space');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.jets), { timeout: 30_000 }).toBe(1);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.state)).toBe('jet');
  // still held: Null hovers (one start per hold)
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.8));
  expect(await page.evaluate(() => { const q = (window as unknown as RV).reaver.world.player; return [q.state, q.z > 10]; })).toEqual(['jet', true]);
  // let go: Null sinks and lands
  await page.keyboard.up('Space');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.state), { timeout: 30_000 }).not.toBe('jet');
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.5));
  const p = await page.evaluate(() => { const q = (window as unknown as RV).reaver.world.player; return { z: q.z, jets: q.jets }; });
  expect(p).toEqual({ z: 0, jets: 1 });
  // a short tap only dodges
  const dashes = await page.evaluate(() => (window as unknown as RV).reaver.world.player.dashes);
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.dashes), { timeout: 30_000 }).toBeGreaterThan(dashes);
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.5));
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.jets)).toBe(1);
  expect(errs).toEqual([]);
});

test('Handy (844 x 390): Ausweichen-Knopf halten = Düsenflug', async ({ browser }) => {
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
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.8));
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.state)).toBe('jet');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.state), { timeout: 30_000 }).not.toBe('jet');
  await page.evaluate(() => (window as unknown as RV).reaver.scene.fast(0.5));
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.z)).toBe(0);
  expect(errs).toEqual([]);
  await page.context().close();
});
