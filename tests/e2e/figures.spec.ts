import { test, expect, watch, waitWorld, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * E-083: humanoid KILN units are baked at runtime like Null (src/render/foeatlas.ts) and stand in his scale.
 *  - a slasher switches from the cast atlas to its runtime set (same resolution as Null),
 *  - the torn head leaves the weapon in hand, the torn weapon arm takes it (the E-080 fault: masks by count),
 *  - a normal unit is about as tall as Null, an elite a bit taller.
 * No fixed waits: the game time moves with window.reaver.fast, the bake is polled.
 */

/** a slasher 70 px above Null, standing still and looking at him; returns its index */
async function slasher(page: Page, elite = false): Promise<number> {
  return page.evaluate((el) => {
    const r = (window as unknown as RV).reaver as any, w = r.world, p = w.player;
    for (const e of w.enemies) if (e.alive) e.alive = false;
    const e = w.spawnEnemy('slasher', p.x + 4, p.y - 70, { variant: 0, elite: el, spawnT: 0 });
    (window as any).__hold = () => { for (const q of w.enemies) if (q.alive && q !== e) q.alive = false; e.alive = true; e.x = p.x + 4; e.y = p.y - 70; e.vx = e.vy = 0; e.atkCd = 9; e.speed = 0; e.state = 'idle'; e.st = 0; e.face = Math.PI / 2; e.staggerT = 0; };
    return e.idx;
  }, elite);
}

/** step a little game time with the unit held in place; the texture key of its body image */
async function tex(page: Page, i: number): Promise<string> {
  return page.evaluate((ix) => { const r = (window as unknown as RV).reaver as any; (window as any).__hold(); r.fast(0.05); return r.scene.rend.eImg[ix]?.texture?.key ?? ''; }, i);
}

test('KILN units are baked like Null: exactly the torn part goes, the scale matches (E-083)', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/?play&safe&seed=4&q=low');
  await waitWorld(page);
  test.setTimeout(300_000);
  const i = await slasher(page);
  // the three sets of this test baked in one go (intact, head torn, weapon arm torn)
  await page.evaluate(() => { const fa = (window as unknown as RV).reaver as any; for (const bits of [0, 4, 1]) fa.foes.prefetch({ kind: 'slasher', variant: 0, bits, part: 'live' }, 0); });
  // from the cast atlas to the runtime set
  await expect.poll(() => tex(page, i), { timeout: 120_000 }).toMatch(/^look:/);
  const res = await page.evaluate(() => (window as unknown as RV).reaver.scene.rend.pv.body.upper.scaleX);
  const s = await page.evaluate((ix) => (window as unknown as RV).reaver.scene.rend.eImg[ix].scaleX, i);
  expect(s).toBeCloseTo(res, 3); // the same image scale as Null (1 / res)

  // the head torn first: the weapon stays in hand (its own image), only the head changes
  const weapon = (bits: number): Promise<{ key: string; wpn: boolean }> => page.evaluate(([ix, b]) => {
    const r = (window as unknown as RV).reaver as any, e = r.world.enemies[ix];
    e.partMask = b; (window as any).__hold(); r.fast(0.05);
    return { key: r.scene.rend.eImg[ix].texture.key, wpn: !!r.scene.rend.fv.wpn[ix]?.visible };
  }, [i, bits] as const);
  await expect.poll(async () => { const q = await weapon(4); return q.key.startsWith('look:') && q.wpn; }, { timeout: 120_000 }).toBe(true);
  await expect.poll(async () => { const q = await weapon(1); return q.key.startsWith('look:') && !q.wpn; }, { timeout: 120_000 }).toBe(true);

  // scale: body heights of Null and the unit on screen (opaque content)
  const h = (): Promise<{ nul: number; foe: number }> => page.evaluate((ix) => {
    const r = (window as unknown as RV).reaver as any, R = r.scene.rend, b = R.pv.body;
    const boxes = R.figures(), foe = R.foeScreenBox(ix);
    const nb = boxes.filter((f: any) => f.depth >= b.lower.depth - 0.1 && f.depth <= b.upper.depth + 0.1);
    const y0 = Math.min(...nb.map((f: any) => f.y0)), y1 = Math.max(...nb.map((f: any) => f.y1));
    return { nul: y1 - y0, foe: foe.y1 - foe.y0 };
  }, i);
  await weapon(0);
  const n = await h();
  expect(n.foe / n.nul).toBeGreaterThan(0.85);
  expect(n.foe / n.nul).toBeLessThan(1.25);
  const ie = await slasher(page, true);
  await expect.poll(() => tex(page, ie), { timeout: 120_000 }).toMatch(/^look:/);
  const el = await page.evaluate((ix) => { const R = (window as unknown as RV).reaver.scene.rend as any; const b = R.foeScreenBox(ix); return b.y1 - b.y0; }, ie);
  expect(el / n.foe).toBeGreaterThan(1.05);
  expect(el / n.foe).toBeLessThan(1.3);
  expect(errs).toEqual([]);
});
