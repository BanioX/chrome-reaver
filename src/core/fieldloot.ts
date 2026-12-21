/**
 * Loot layer of a room (design 1.7, 4.4): consumes the world's drop requests (world.dropQ), turns each into a
 * DropSource, rolls it with rollDrop and lays the items into the field (world.dropItem). The world never rolls; this
 * layer never touches the save: pity lives in a plain record the caller owns (the game passes save.pity and writes
 * it back), the rng is the run's loot stream. Currencies of the rolls are summed in `credits/scrap/shards`.
 */
import type { World } from './world';
import type { DropReq } from './entities';
import type { DropResult, DropSource, GearRef, LootCtx, Rarity } from './types';
import { rarityRank } from './items';
import { dropRng, rollDrop } from './loot';
import { Rng } from './rng';
import { PARTS, findEnemy } from '../data/enemies';
import { BOSS_PART_GEAR } from '../data/bosses';

const atLeast = (g: GearRef, min: Rarity): GearRef => (rarityRank(g.rarity) >= rarityRank(min) ? g : { ...g, rarity: min });

/** Worn gear an elite still carries: the gear of parts not torn yet (parts carry the worn item of their slot) */
function remainingGear(d: DropReq): GearRef[] {
  const def = findEnemy(d.enemy);
  const out: GearRef[] = [];
  for (let gi = 0; gi < d.gear.length; gi++) {
    // the second weapon (offhand, Teil 2.3) belongs to the weapon part
    const slot = def?.wears[gi]?.slot ?? def?.wears[0]?.slot;
    const torn = (def?.parts ?? []).some((id) => { const p = PARTS[id]; return !!p && p.wears === slot && (d.partMask & p.bit) !== 0; });
    if (!torn) out.push(d.gear[gi]);
  }
  return out;
}

/** The DropSource of a world drop request, or null when nothing can drop (a tear without worn gear) */
export function dropSourceOf(d: DropReq): DropSource | null {
  switch (d.kind) {
    case 'enemy':
      return { kind: 'enemy', enemy: d.enemy, ttk: d.ttk as Extract<DropSource, { kind: 'enemy' }>['ttk'], gear: d.gear };
    case 'tear': {
      const g = d.gear[d.gearIdx];
      return g ? { kind: 'tear', enemy: d.enemy, elite: d.elite, gear: atLeast(g, d.minRarity) } : null;
    }
    case 'eliteDeath': {
      const gear = remainingGear(d).map((g) => atLeast(g, d.minRarity));
      return gear.length ? { kind: 'eliteDeath', enemy: d.enemy, gear } : null;
    }
    case 'bossTear': {
      const g = BOSS_PART_GEAR[d.part];
      return { kind: 'bossTear', boss: d.enemy, part: d.part, gear: g ? (d.sig ? g : atLeast(g, d.minRarity)) : null, sig: d.sig };
    }
    case 'boss':
      return { kind: 'boss', boss: d.enemy };
  }
}

/** Drop stream of one room: run seed, room index (mission node) and the drop counter to start from */
export interface DropStream { runSeed: number; room: number; drops: number }

/** Loot layer of one room (or run): pity record and rng are the caller's */
export class FieldLoot {
  credits = 0; scrap = 0; shards = 0;
  /** items rolled so far (laid into the field, or straight into the bag when the field is full) */
  items = 0;
  /** called once per roll (statistics, save hooks, staging) */
  onDrop: ((src: DropSource, drop: DropResult, x: number, y: number) => void) | null = null;
  /** per-room drop counter (design 1.7): with a DropStream every roll uses dropRng(runSeed, room, drops) */
  drops = 0;
  private readonly rng: Rng | null;
  private readonly stream: DropStream | null;
  /**
   * `rng`: one sequential stream (tests), or a DropStream { runSeed, room, drops }: each roll gets its own
   * dropRng(runSeed, room, counter), so a reload with the saved counter reproduces the same finds.
   */
  constructor(public ctx: LootCtx, public pity: Record<string, number>, rng: Rng | DropStream) {
    if (rng instanceof Rng) { this.rng = rng; this.stream = null; }
    else { this.rng = null; this.stream = rng; this.drops = rng.drops; }
  }

  /** Roll one source and lay its items at (x, y) */
  roll(w: World, src: DropSource, x: number, y: number): DropResult {
    const rng = this.rng ?? dropRng(this.stream!.runSeed, this.stream!.room, this.drops);
    this.drops++;
    const drop = rollDrop(src, this.ctx, this.pity, rng);
    this.pity = drop.pity;
    this.credits += drop.credits; this.scrap += drop.scrap; this.shards += drop.shards;
    const n = drop.items.length;
    for (let i = 0; i < n; i++) {
      // several items fan out a little so each can be seen
      const a = (i / Math.max(1, n)) * Math.PI * 2;
      // a full field pool sends the item straight to the bag (world.found), so it still counts
      w.dropItem(drop.items[i], x + (n > 1 ? Math.cos(a) * 12 : 0), y + (n > 1 ? Math.sin(a) * 12 : 0));
      this.items++;
    }
    this.onDrop?.(src, drop, x, y);
    return drop;
  }

  /** Consume every open drop request of the world; returns the number of requests rolled */
  pump(w: World): number {
    let n = 0;
    for (let d = w.takeDrop(); d; d = w.takeDrop()) {
      const src = dropSourceOf(d);
      if (!src) continue;
      this.roll(w, src, d.x, d.y);
      n++;
    }
    return n;
  }
}
