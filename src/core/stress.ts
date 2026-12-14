/**
 * Stress load (design 8): keep `n` enemies and `projs` projectiles alive around the player. Used by `?stress`,
 * scripts/smoke.ts and the step-time test, so all three measure the same load. Seeded through the world rng.
 */
import type { World } from './world';

const IDS = ['slasher', 'gunner', 'ram_drone', 'shield_guard', 'kamikaze', 'repair_drone'] as const;
const tmp = [0, 0];

/** Spawn missing enemies at free spots 120-320 px around the player (at most `per` per call) */
export function fillStressEnemies(w: World, n: number, per = 6): void {
  const rnd = (): number => w.rng.next();
  for (let k = 0; k < per * 4 && w.alive < n; k++) {
    const a = w.rng.range(0, Math.PI * 2), r = w.rng.range(120, 320);
    if (!w.level.freeNear(w.player.x + Math.cos(a) * r, w.player.y + Math.sin(a) * r, 40, tmp, rnd)) continue;
    if (w.spawnEnemy(IDS[w.rng.int(0, IDS.length - 1)], tmp[0], tmp[1], { spawnT: 0.3 })) w.alive++;
    if (--per <= 0) break;
  }
}

/** Top up the projectile pool to `n` (both teams, flying through the arena) */
export function fillStressProjs(w: World, n: number): void {
  const p = w.player;
  for (let k = 0; k < 80 && w.projPool.n < n; k++) {
    const a = w.rng.range(0, Math.PI * 2), r = w.rng.range(60, 300), sp = w.rng.range(60, 160), team = k % 3 === 0 ? 1 : 0;
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, d = a + Math.PI + w.rng.range(-0.6, 0.6);
    if (w.level.tileAt(x, y) !== 0) continue;
    w.proj(team ? 'shot' : 'bolt', x, y, Math.cos(d) * sp, Math.sin(d) * sp, 1, team, 4, 3, team ? 0x5fe8ff : 0xff8a2a);
  }
}

/** Fill until `n` enemies and `projs` projectiles are alive (bounded number of warm-up steps) */
export function warmStress(w: World, n: number, projs: number, step: (w: World) => void): void {
  for (let k = 0; k < 400 && (w.alive < n || w.projPool.n < projs); k++) {
    fillStressEnemies(w, n, 12);
    fillStressProjs(w, projs);
    step(w);
  }
}

/**
 * Measure `steps` world steps under stress load (topped up each step, outside the timing).
 * Returns mean and worst step time in ms. `now` is injected (performance.now) so core stays clock free.
 */
export function measureStress(w: World, n: number, projs: number, steps: number, step: (w: World) => void, now: () => number): { mean: number; worst: number; enemies: number; projs: number } {
  warmStress(w, n, projs, step);
  let sum = 0, worst = 0, en = 0, pr = 0;
  for (let k = 0; k < steps; k++) {
    fillStressEnemies(w, n, 12);
    fillStressProjs(w, projs);
    en += w.alive; pr += w.projPool.n;
    const t0 = now();
    step(w);
    const dt = now() - t0;
    sum += dt; if (dt > worst) worst = dt;
  }
  return { mean: sum / steps, worst, enemies: en / steps, projs: pr / steps };
}
