import { test as base, expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';

/**
 * Shared helpers of the browser tests. Rule (lead fact F5a): never wait a fixed time and then assert; poll the game
 * state and move game time with window.reaver.fast. E2E_CPU=<rate> runs every page with CDP CPU throttling
 * (robustness check: the suite must pass at 4x as well).
 */
export type RV = { reaver: { app: any; world: any; scene: any; session: any; game: any; quality: string; renderer: string } };
const CPU = Number(process.env.E2E_CPU ?? 0);

async function throttle(page: Page): Promise<void> {
  if (CPU > 1) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }
}

/** the default page fixture, throttled when E2E_CPU is set */
export const test = base.extend({
  page: async ({ page }, use) => { await throttle(page); await use(page); },
});
export { expect };

/** a page in its own context (phone sizes, touch), throttled like the fixture */
export async function newPage(browser: Browser, opts: BrowserContextOptions): Promise<Page> {
  const ctx = await browser.newContext({ locale: 'de-DE', ...opts });
  const page = await ctx.newPage();
  await throttle(page);
  return page;
}

/** console errors and page errors of a page (every test asserts: none) */
export function watch(page: Page): string[] {
  const errs: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  return errs;
}

/** open with an empty storage */
export async function fresh(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
}

/** wait until a fight scene runs (world and player exist) */
export async function waitWorld(page: Page): Promise<void> {
  await page.waitForFunction(() => !!(window as unknown as RV).reaver?.world?.player, null, { timeout: 60_000 });
}

/** wait until the page has drawn `n` more frames (real requestAnimationFrame callbacks) */
export async function frames(page: Page, n: number): Promise<void> {
  await page.evaluate((k) => new Promise<void>((res) => { let i = 0; const f = (): void => { if (++i >= k) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), n);
}

/** read a value of the game: shorthand for page.evaluate over window.reaver */
export function game<T>(page: Page, fn: (r: RV['reaver']) => T): Promise<T> {
  return page.evaluate(`(${fn.toString()})(window.reaver)`) as Promise<T>;
}
