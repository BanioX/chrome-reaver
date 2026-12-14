import { World, type WorldOpts } from '../../src/core/world';
import { generateLevel } from '../../src/core/levelgen';
import { emptyIntent, type Intent } from '../../src/core/intent';
import { starterKit } from '../../src/core/starter';

export const STEP = 1 / 60;
export function mkWorld(o: Partial<WorldOpts> = {}): World {
  const level = generateLevel({ seed: 3, arena: 'test_hall' });
  return new World(level, { seed: 1, kit: starterKit(), ...o });
}
/** n Schritte mit derselben Absicht; Flanken nur im ersten Schritt */
export function run(w: World, n: number, mod: Partial<Intent> = {}): void {
  for (let k = 0; k < n; k++) {
    const i = { ...emptyIntent(), ...mod };
    if (k > 0) { i.attackP = false; i.dash = false; i.launcher = false; i.slam = false; i.interact = false; }
    w.step(STEP, i);
  }
}
/** Gegner direkt vor der Spielerfigur */
export function dummyAhead(w: World, id = 'dummy', dist = 18) {
  const p = w.player;
  p.aim = 0;
  return w.spawnEnemy(id, p.x + dist, p.y, { spawnT: 0 })!;
}
