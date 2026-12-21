import { test, expect, watch, fresh, waitWorld, newPage, type RV } from './helpers';
import type { Page } from '@playwright/test';

/**
 * The loot loop as a player meets it (design 4.3, A§7, A§10): workbench -> mission in one tap, field swap with the
 * compact card and the full compare card, result screen with "Nochmal", workbench equipping changes the look.
 * No fixed waits: every check polls the game state; ?safe keeps the player alive.
 */
async function toBench(page: Page, url = '/?safe'): Promise<void> {
  await fresh(page, url);
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.bench-screen')).toBeVisible();
}

test('Werkbank: Einsatz in einem Tipp, Abbruch zeigt das Ergebnis, Nochmal startet denselben Einsatz', async ({ page }) => {
  const errs = watch(page);
  await toBench(page);
  // one tap from the workbench into room 1
  await page.locator('.bench-screen .btn.big').click();
  await waitWorld(page);
  const spec = await page.evaluate(() => JSON.stringify((window as unknown as RV).reaver.session.spec));
  await page.evaluate(() => (window as unknown as RV).reaver.scene.abort());
  await expect(page.locator('.result-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.result-screen .res-keep')).toBeVisible();
  await expect(page.locator('.result-screen [data-act=again]')).toBeFocused();
  // "Nochmal": one tap, the same mission spec at room 1
  await page.locator('.result-screen [data-act=again]').click();
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; return !!r.session && r.world === r.session.world && r.session.node.id === r.session.graph.start; }), { timeout: 60_000 }).toBe(true);
  expect(await page.evaluate(() => JSON.stringify((window as unknown as RV).reaver.session.spec))).toBe(spec);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.app.save.stats.runs)).toBe(1);
  expect(errs).toEqual([]);
});

test('Werkbank: Ausruesten aendert das Aussehen der Puppe; feste Einheiten ohne Zerlegen-Knopf (Teil 3.1a)', async ({ page }) => {
  const errs = watch(page);
  await toBench(page);
  // two finds in the stash: a hammer (melee) and a spare blade
  await page.evaluate(() => {
    const app = (window as unknown as RV).reaver.app as any, s = app.save;
    const blade = s.stash.find((i: any) => i.slot === 'melee');
    s.stash.push({ ...blade, uid: s.nextUid++, base: 'hammer', unit: 'press_bolt', abilities: ['quake', 'leap_smash'] }, { ...blade, uid: s.nextUid++ });
    app.bench();
  });
  const look0 = await page.locator('canvas.doll').getAttribute('data-look');
  await page.locator('[data-key="slot-handR"]').click();
  await page.locator('.own-btn', { hasText: 'Pressbolzen' }).click();
  // the card names the unit, its kind and maker and its fixed effect; no rarity, item level or quality
  await expect(page.locator('.sheet .sh-name')).toHaveText('Pressbolzen');
  await expect(page.locator('.sheet .rtag')).toHaveText('Hammer · Ferrox');
  await expect(page.locator('.sheet .sh-fx')).toHaveClass(/acting/);
  await expect(page.locator('.sheet .vrow[data-v=postureDmg]')).toContainText('Haltungsschaden');
  await expect(page.locator('.sheet')).not.toContainText('GS ');
  await page.locator('.sheet [data-act=equip]').click();
  await expect.poll(() => page.locator('canvas.doll').getAttribute('data-look')).not.toBe(look0);
  await expect(page.locator('.slot-btn[data-key=slot-handR] b')).toHaveText('Pressbolzen');
  // no salvage by hand any more (R7, R13): the hint says what happens to units over the cap
  await expect(page.locator('[data-act=salvage], [data-act=salvageNormal]')).toHaveCount(0);
  await expect(page.locator('.cap-hint')).toBeVisible();
  expect(errs).toEqual([]);
});

test('Handy quer (844 x 390, Touch): Feldtausch ueber die kompakte Karte und die Vergleichskarte', async ({ browser }) => {
  const page = await newPage(browser, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = watch(page);
  await toBench(page);
  await page.locator('.bench-screen .btn.big').tap();
  await waitWorld(page);
  // the unit Rostschneide lands at the feet of the player: the compact card shows at the top
  await page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any, s = r.session, w = s.world, p = w.player;
    const it = s.save.stash.find((i: any) => i.slot === 'melee');
    const seed = { ...it, unit: 'rust_edge', abilities: ['whirl_cut', 'leap_strike'] }; delete seed.uid;
    w.dropItem(seed, p.x + 6, p.y + 4);
  });
  await expect(page.locator('.h-offer.on')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.h-offer .of-name')).toHaveText('Rostschneide');
  await expect(page.locator('.h-offer .rtag')).toContainText('Klinge · Ferrox');
  // tap on the card: the full compare card pauses the room
  await page.locator('.h-offer.on').tap();
  await expect(page.locator('.compare')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as RV).reaver.scene.paused)).toBe(true);
  const box = await page.locator('.cc-box').boundingBox();
  expect(box && box.y >= 0 && box.y + box.height <= 390).toBe(true);
  await page.locator('.compare [data-act=equip]').tap();
  await expect(page.locator('.compare')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => { const s = (window as unknown as RV).reaver.session as any; const b = s.save.builds[s.save.activeBuild]; return s.save.stash.find((i: any) => i.uid === b.equip.handR)?.unit; })).toBe('rust_edge');
  expect(await page.evaluate(() => (window as unknown as RV).reaver.scene.paused)).toBe(false);
  expect(errs).toEqual([]);
  await page.context().close();
});

test('Abnahme: Titel -> Kampf unter 60 s mit einem Tipp ab Werkbank; der erste Bosssieg bringt die Signatur an den Koerper an der Werkbank', async ({ page }) => {
  test.setTimeout(process.env.CI ? 420_000 : 240_000);
  const errs = watch(page);
  const t0 = Date.now();
  await toBench(page);
  // workbench -> combat: one tap (the acceptance allows two)
  await page.locator('.bench-screen .btn.big').click();
  await waitWorld(page);
  expect(Date.now() - t0).toBeLessThan(60_000);
  // straight to the boss room of the first mission (as if through the doors) and let the bot fight
  await page.evaluate(() => { const r = (window as unknown as RV).reaver as any; const n = r.session.graph.nodes.find((x: any) => x.kind === 'boss'); r.session.jump(n.id); });
  await expect.poll(() => page.evaluate(() => { const r = (window as unknown as RV).reaver as any; return r.world === r.session.world && r.session.node.kind === 'boss' && r.scene.sys.isActive(); }), { timeout: 60_000 }).toBe(true);
  await page.evaluate(() => ((window as unknown as RV).reaver as any).scene.autoBot(true));
  // game time in steps; the session ends after the kill (polls, no fixed waits). Teil 2.2: the bot's figure takes no
  // damage (like ?safe), so the test checks the boss kill and the signature, not whether this bot run survives (a lost
  // fight never reaches 'won'); small steps keep each poll short under load
  await expect.poll(async () => page.evaluate(() => {
    const r = (window as unknown as RV).reaver as any;
    r.world.immune = true;
    if (r.session.state === 'room') r.fast(5);
    return r.session.state;
  }), { timeout: 200_000, intervals: [50] }).toBe('won');
  expect(await page.evaluate(() => ((window as unknown as RV).reaver as any).session.save.kills['boss:mahlwerk'])).toBe(1);
  await expect(page.locator('.result-screen')).toBeVisible({ timeout: 30_000 });
  await page.locator('.result-screen [data-act=bench]').click();
  await expect(page.locator('.bench-screen')).toBeVisible();
  await expect(page.locator('canvas.doll')).toHaveAttribute('data-melee', 'shredder_fist');
  await expect(page.locator('.slot-btn[data-key=slot-handR]')).toHaveAttribute('data-r', 'signature');
  expect(errs).toEqual([]);
});
