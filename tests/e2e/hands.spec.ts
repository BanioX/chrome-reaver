import { test, expect, watch, waitWorld, type RV } from './helpers';

/** Zwei Hände (Zielbild R1, R2, Teil 2.1): ?hands= legt die Waffen in die Hände, rechte Hand zuerst */
test('?hands=blade,blade: die rechte Maustaste schlaegt mit der linken Klinge, kein Schuss', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5&hands=blade,blade');
  await waitWorld(page);
  const hands = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.hands.map((h: any) => h.melee?.base ?? h.gun?.base));
  expect(hands).toEqual(['blade', 'blade']);
  const c = page.locator('canvas').first();
  const box = (await c.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.swing), { timeout: 30_000 }).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.mHand)).toBe(1);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.shots)).toBe(0);
  expect(errs).toEqual([]);
});

test('?hands=fist,fist: beide Faeuste schlagen, Taste R wirkt die dritte Faust-Faehigkeit', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=5&hands=fist,fist');
  await waitWorld(page);
  const abs = await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.abilities.map((a: any) => a?.id));
  expect(abs).toEqual(['rocket_jab', 'ground_pound', 'shock_palm', 'fist_flurry']);
  await page.mouse.down({ button: 'left' });
  await page.mouse.up({ button: 'left' });
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.swing), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.keyboard.press('KeyR');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.world.player.abilityCasts), { timeout: 30_000 }).toBe(1);
  expect(errs).toEqual([]);
});
