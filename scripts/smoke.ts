/**
 * Smoke run of the combat core (design 8): headless world under stress load (120 enemies, 600 projectiles, the
 * player immune and firing), prints mean and worst logic step time. Usage: npx tsx scripts/smoke.ts [steps] [seed]
 */
import { World } from '../src/core/world';
import { generateLevel } from '../src/core/levelgen';
import { emptyIntent } from '../src/core/intent';
import { measureStress } from '../src/core/stress';
import { starterKit } from '../src/core/starter';

const steps = Number(process.argv[2] ?? 1200);
const seed = Number(process.argv[3] ?? 1);
const w = new World(generateLevel({ seed: 3, arena: 'test_hall' }), { seed, kit: starterKit(), immune: true, maxEnemies: 400 });
const intent = emptyIntent();
let k = 0;
const step = (x: World): void => {
  k++;
  intent.fire = true;
  intent.mx = Math.sin(k * 0.01); intent.my = Math.cos(k * 0.013);
  intent.attack = k % 30 < 3; intent.attackP = k % 30 === 0; intent.dash = k % 120 === 0;
  x.step(1 / 60, intent);
};
const m = measureStress(w, 120, 600, steps, step, () => performance.now());
console.log(`smoke: ${steps} steps, enemies ${m.enemies.toFixed(0)}, projectiles ${m.projs.toFixed(0)}`);
console.log(`step ms: mean ${m.mean.toFixed(3)}, worst ${m.worst.toFixed(3)}, kills ${w.kills}, budget mean < 2 ms ${m.mean < 2 ? 'ok' : 'OVER'}`);
