import { test, expect, watch, fresh, waitWorld, newPage, type RV } from './helpers';
import type { Page } from '@playwright/test';

/** Werkbank (Teil 3.2, Zielbild R6 und R14): Puppe, acht Plätze, Reihe, Blatt, Fähigkeiten, Rad; jede Eingabeart */
const SIZES = [
  { name: 'Desktop 1280x720', opts: { viewport: { width: 1280, height: 720 } } },
  { name: 'Handy quer 844x390', opts: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  { name: 'Handy hoch 390x844', opts: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
];
const UNITS: [string, string, string, string, string[]?][] = [
  ['rust_edge', 'blade', 'melee', 'ferrox', ['whirl_cut', 'leap_strike']], ['shredder_fist', 'shredder_fist', 'melee', 'ferrox', ['maelstrom', 'scrap_shot']],
  ['scatter_cannon', 'scatter', 'ranged', 'ferrox', ['slug_blast', 'recoil_jump']], ['rivet_head', 'ferrox_head', 'head', 'ferrox'], ['shell_chest', 'nivex_torso', 'torso', 'nivex'],
];
async function toBench(page: Page, finds = false): Promise<void> {
  await fresh(page, '/?safe&q=low');
  await page.locator('.title-screen .btn.big').first().click();
  await page.locator('.slot .btn').first().click();
  await expect(page.locator('.bench-screen')).toBeVisible();
  if (finds) await page.evaluate((list) => {
    const a = (window as unknown as RV).reaver.app, s = a.save;
    a.lastFinds = list.map(([unit, base, slot, maker, abilities]) => { const uid = s.nextUid++; s.stash.push({ uid, unit, base, slot, maker, ...(abilities ? { abilities } : {}) }); return uid; });
    a.bench();
  }, UNITS);
}
const inHand = (page: Page, hand: string): Promise<string | undefined> => page.evaluate((h) => { const s = (window as unknown as RV).reaver.app.save; return s.stash.find((i: any) => i.uid === s.builds[s.activeBuild].equip[h])?.unit; }, hand);
/** everything outside the viewport or cut by its own box (scrolling lists excepted) */
const spill = (page: Page): Promise<string[]> => page.evaluate(() => {
  const bad: string[] = [];
  for (const e of document.querySelectorAll<HTMLElement>('.bench-screen *')) {
    if (e.closest('.owned, .sh-body')) continue;
    const r = e.getBoundingClientRect();
    if (r.width && r.height && (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1)) bad.push('ausserhalb: ' + (e.className || e.tagName));
  }
  // names stay inside their button, slots never overlap each other
  for (const b of document.querySelectorAll<HTMLElement>('.slot-btn')) for (const x of b.querySelectorAll('small, b')) {
    const o = b.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(x); const r = range.getBoundingClientRect();
    if (r.right > o.right + 1 || r.bottom > o.bottom + 1) bad.push('Text ragt aus dem Platz: ' + x.textContent);
  }
  const all = [...document.querySelectorAll('.slot-btn, .b-side > *, .b-row')].map((e) => ({ e, r: e.getBoundingClientRect() }));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i].r, b = all[j].r;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push(`überlappt: ${all[i].e.className} / ${all[j].e.className}`);
  }
  return bad;
});

for (const z of SIZES) {
  test(`Werkbank ${z.name}: alles im Bild, Puppe gebacken, Anlegen und Rad mit ${z.opts.viewport.width === 1280 ? 'Maus' : 'Touch'}`, async ({ browser }) => {
    const page = await newPage(browser, z.opts);
    const errs = watch(page);
    const press = (sel: string): Promise<void> => ('hasTouch' in z.opts ? page.locator(sel).tap() : page.locator(sel).click());
    await toBench(page, true);
    await expect(page.locator('.slot-btn')).toHaveCount(8);
    expect(await spill(page)).toEqual([]);
    // body and pictures are baked by the worker
    await expect.poll(() => page.locator('canvas.doll').getAttribute('data-baked').then(Number), { timeout: 60_000 }).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('img.upic')].every((i) => !i.classList.contains('ph') && i.naturalWidth > 1)), { timeout: 60_000 }).toBe(true);
    // slot -> row -> sheet -> equip
    await press('[data-key=slot-head]');
    await expect(page.locator('.sheet .sh-name')).toHaveText('Nietkopf');
    await expect(page.locator('.sheet .pw.up')).toBeVisible();
    const look = await page.locator('canvas.doll').getAttribute('data-look');
    await press('.sheet [data-act=equip]');
    await expect(page.locator('[data-key=slot-head] b')).toHaveText('Nietkopf');
    await expect(page.locator('.sheet .pw.eq')).toBeVisible();
    expect(await page.locator('canvas.doll').getAttribute('data-look')).not.toBe(look);
    // the signature shines on its card and its sheet; a second press on its chosen card equips it too
    await press('[data-key=slot-handR]');
    await press('.own-btn[data-r=signature]');
    await expect(page.locator('.sheet')).toHaveAttribute('data-r', 'signature');
    expect(await spill(page)).toEqual([]);
    await press('.own-btn[data-r=signature]');
    await expect.poll(() => inHand(page, 'handR')).toBe('shredder_fist');
    // the longest name now stands in a slot
    expect(await spill(page)).toEqual([]);
    // ring tab: place 3 of the left hand gets the scatter cannon
    await press('[data-key=tab-ring]');
    await expect(page.locator('.wheel')).toHaveCount(2);
    expect(await spill(page)).toEqual([]);
    await press('[data-key=field-handL]');
    await press('[data-key=place-2]');
    await press('[data-key=entry-scatter_cannon]');
    await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.app.save.ring.handL[2])).toBe('scatter_cannon');
    // a closed field says what will come and offers nothing
    await press('[data-key=field-guard]');
    await expect(page.locator('.sheet .rtag')).toHaveText('kommt später');
    await expect(page.locator('.own-btn')).toHaveCount(0);
    // the choice survives a reload
    await page.reload();
    await page.locator('.title-screen .btn.big').first().click({ timeout: 60_000 });
    await page.locator('.slot .btn').first().click();
    expect(await page.evaluate(() => (window as unknown as RV).reaver.app.save.ring.handL[2])).toBe('scatter_cannon');
    expect(errs).toEqual([]);
    await page.context().close();
  });
}

test('Werkbank: Fähigkeit wählen, Gesperrtes sagt, wer es trägt, und der Einsatz benutzt die Wahl', async ({ page }) => {
  const errs = watch(page);
  await toBench(page);
  await page.locator('[data-key=slot-handR]').click();
  await page.locator('[data-key="ab-1-leap_strike"]').click();
  await expect(page.locator('.toast')).toContainText('Rostschneide');
  await page.evaluate(() => { const a = (window as unknown as RV).reaver.app; a.save.codex['u:rust_edge'] = 1; a.bench(); });
  await page.locator('[data-key="ab-1-leap_strike"]').click();
  await expect(page.locator('.abrow[data-ab="1"] b')).toHaveText('Sprunghieb');
  await page.locator('.bench-screen .btn.big').click();
  await waitWorld(page);
  expect(await page.evaluate(() => (window as unknown as RV).reaver.world.player.kit.abilities.map((a: any) => a?.id))).toEqual(['whirl_cut', 'leap_strike', 'burst_volley', 'stasis_mine']);
  expect(errs).toEqual([]);
});

test('Werkbank nur mit der Tastatur: Platz, Karte, Anlegen, Reiter, Rad, Start', async ({ page }) => {
  const errs = watch(page);
  await toBench(page, true);
  const key = (): Promise<string> => page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.key ?? '');
  /** walk with the arrow keys until the wanted element has the focus */
  const goto = async (want: string, dirs: string[]): Promise<void> => {
    const path: string[] = [];
    for (const d of dirs) { if ((await key()) === want) return; await page.keyboard.press(d); path.push(await key()); }
    expect(await key(), path.join(' > ')).toBe(want);
  };
  await expect.poll(key).toBe('go');
  await goto('slot-torso', ['ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowRight']);
  await page.keyboard.press('Enter');
  await expect(page.locator('.sheet .sh-name')).toHaveText('Schalenbrust');
  await expect.poll(key).toBe('slot-torso');
  await goto('equip', ['ArrowRight', 'ArrowRight']);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-key=slot-torso] b')).toHaveText('Schalenbrust');
  // E changes the tab; the ring is walked with the arrows
  await page.keyboard.press('KeyE');
  await expect(page.locator('.wheel')).toHaveCount(2);
  await page.keyboard.press('KeyQ');
  await expect(page.locator('canvas.doll')).toBeVisible();
  expect(errs).toEqual([]);
});

test('Werkbank nur mit dem Gamepad am Handy quer: Platz, Anlegen, Reiter, Rad füllen, Start', async ({ browser }) => {
  const page = await newPage(browser, SIZES[1].opts);
  await page.addInitScript(() => {
    const pad = { connected: true, id: 'test pad', index: 0, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as any).__pad = pad;
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  });
  const errs = watch(page);
  const raf = (): Promise<unknown> => page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const press = async (i: number): Promise<void> => { await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = true; }, i); await raf(); await page.evaluate((b) => { (window as any).__pad.buttons[b].pressed = false; }, i); await raf(); };
  const key = (): Promise<string> => page.evaluate(() => (document.activeElement as HTMLElement)?.dataset.key ?? '');
  const goto = async (want: string, dirs: number[]): Promise<void> => {
    const path: string[] = [];
    for (const d of dirs) { if ((await key()) === want) return; await press(d); path.push(await key()); }
    expect(await key(), path.join(' > ')).toBe(want);
  };
  const [UP, DOWN, LEFT, RIGHT, A, LB, RB] = [12, 13, 14, 15, 0, 4, 5];
  await toBench(page, true);
  await expect.poll(key).toBe('go');
  await goto('slot-torso', [LEFT, UP, UP, RIGHT]);
  await press(A);
  await expect(page.locator('.sheet .sh-name')).toHaveText('Schalenbrust');
  await goto('equip', [RIGHT, DOWN, DOWN]);
  await press(A);
  await expect(page.locator('[data-key=slot-torso] b')).toHaveText('Schalenbrust');
  // the ring: RB opens the tab, a place, an entry
  await press(RB);
  await expect(page.locator('.wheel')).toHaveCount(2);
  await goto('place-4', [RIGHT, RIGHT, DOWN, DOWN, DOWN, LEFT, LEFT]);
  await press(A);
  await expect(page.locator('[data-key=place-4]')).toHaveAttribute('aria-pressed', 'true');
  await goto('entry-proto_pulse', [DOWN, LEFT, LEFT]);
  await press(A);
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.app.save.ring.handR[4])).toBe('proto_pulse');
  await press(LB);
  await expect(page.locator('canvas.doll')).toBeVisible();
  expect(errs).toEqual([]);
  await page.context().close();
});

/** half-cut lines: every visible row of the sheet stands whole above the cut, every visible card stands whole in its row */
const cutOff = (page: Page): Promise<string[]> => page.evaluate(() => {
  const bad: string[] = [], b = document.querySelector<HTMLElement>('.sheet .sh-body')!, box = b.getBoundingClientRect();
  const cut = b.style.getPropertyValue('--cut'), y = cut.endsWith('px') ? box.top + parseFloat(cut) : box.bottom;
  for (const r of b.querySelectorAll('.sh-fx, .abrow, .vrow, .ms-lv, .ms-fork')) { const q = r.getBoundingClientRect(); if (q.top < y - 1 && q.bottom > y + 1) bad.push('Zeile: ' + r.textContent); }
  const o = document.querySelector('.owned')!, ob = o.getBoundingClientRect();
  for (const c of o.querySelectorAll('.own-btn')) {
    const q = c.getBoundingClientRect();
    if (q.left < ob.right - 3 && q.right > ob.right + 1) bad.push('Karte halb: ' + c.textContent);
    if (q.right > ob.right + 1 || q.left < ob.left - 1) continue;
    for (const x of c.querySelectorAll('.on > *')) { const g = document.createRange(); g.selectNodeContents(x); if (g.getBoundingClientRect().right > q.right + 1) bad.push('Text: ' + x.textContent); }
  }
  return bad;
});
for (const z of SIZES) {
  test(`Meisterschaft ${z.name}: Stufe am Blatt, Gabelung umstellen, keine halben Zeilen`, async ({ browser }) => {
    const page = await newPage(browser, z.opts);
    const errs = watch(page);
    await toBench(page, true);
    await page.evaluate(() => { const a = (window as unknown as RV).reaver.app; a.save.mastery = { blade: { xp: 9000 } }; a.bench(); });
    await page.locator('[data-key=slot-handR]').click();
    await expect(page.locator('.ms-strip')).toHaveAttribute('data-level', '3');
    await expect(page.locator('.ms-open')).toHaveText('Gabelung wählen');
    await expect.poll(() => cutOff(page)).toEqual([]);
    expect(await spill(page)).toEqual([]);
    const b = page.locator('[data-key=fork-blade-b]');
    await b.scrollIntoViewIfNeeded();
    await b.click();
    await expect(page.locator('[data-key=fork-blade-b]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.ms-open')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as RV).reaver.app.save.mastery.blade.fork)).toBe('b');
    await page.locator('.own-btn[data-r=signature]').click();
    await expect(page.locator('.ms-strip')).toHaveAttribute('data-family', 'fist');
    await expect.poll(() => cutOff(page)).toEqual([]);
    expect(errs).toEqual([]);
    await page.context().close();
  });
}
test('Meisterschaft mit der Tastatur: der Fokus erreicht die Gabelung, Enter stellt um', async ({ page }) => {
  await toBench(page);
  await page.evaluate(() => { const a = (window as unknown as RV).reaver.app; a.save.mastery = { blade: { xp: 9000 } }; a.bench(); });
  await page.locator('[data-key=slot-handR]').click();
  await page.locator('[data-key="ab-1-whirl_cut"]').focus();
  for (let i = 0; i < 6 && !(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.act === 'fork')); i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => (window as unknown as RV).reaver.app.save.mastery.blade.fork)).toBe('b');
});
test('Meisterschaft im Kampf: eine neue Stufe steht im Bild', async ({ page }) => {
  const errs = watch(page);
  await fresh(page, '/?play&safe&q=low');
  await waitWorld(page);
  await page.evaluate(() => { const w = (window as unknown as RV).reaver.world; w.famXp[1] = 9000; });
  await expect(page.locator('.h-mast.on b')).toHaveText('Klinge · Stufe 3');
  expect(errs).toEqual([]);
});
