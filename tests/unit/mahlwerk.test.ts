import { describe, expect, it } from 'vitest';
import { Session } from '../../src/core/session';
import { fresh } from '../../src/core/save';
import { emptyIntent, type Intent } from '../../src/core/intent';
import { worldHash, type World } from '../../src/core/world';
import { Bot } from '../../src/core/bot';
import { MissionBot } from '../../src/core/botmission';
import { weakPoint } from '../../src/core/boss';
import { beltCarriesPlayer, setBelts } from '../../src/core/shredhall';
import { finishable } from '../../src/core/combat/posture';
import { applyDamage } from '../../src/core/damage';
import { sigPityKey } from '../../src/core/loot';
import { ACTOR_PLAYER, FROM_IDX, HF, resetHit, type SaveDataV2 } from '../../src/core/types';
import type { Enemy } from '../../src/core/entities';
import { BELT_ANNOUNCE_T, BOSS_P3_STAGGER, DROP, GRINDER_GRACE_T, MAHLWERK } from '../../src/data/balance';

const STEP = 1 / 60;
const idle = emptyIntent();
const SIG = sigPityKey('mahlwerk');

function save(mod?: (s: SaveDataV2) => void): SaveDataV2 {
  const s = fresh(1, 'normal');
  s.flags.firstMission = 1; s.flags.firstLegend = 1;
  mod?.(s);
  return s;
}
const bossOf = (w: World): Enemy | undefined => w.enemies.find((e) => e.alive && !!e.boss);
/** keep the player alive and out of the way (tests of rules, not of dodging) */
function heal(w: World): void { const p = w.player; p.structure = p.structureMax; p.shield = p.shieldMax; p.armor = p.armorMax; }

/** A session standing in the boss room with the boss idle */
function bossRoom(seed = 1, mod?: (s: SaveDataV2) => void): { s: Session; b: Enemy } {
  const s = Session.start(save(mod), { seed });
  s.jump(s.graph.nodes.find((n) => n.kind === 'boss')!.id);
  let b: Enemy | undefined;
  for (let i = 0; i < 60 * 15 && !(b && b.bossRt!.mode === 'idle'); i++) { heal(s.world); s.step(STEP, idle); b = bossOf(s.world); }
  expect(b?.bossRt?.mode).toBe('idle');
  return { s, b: b! };
}
function run(s: Session, n: number, intent: Intent = idle, each?: () => void): void {
  for (let i = 0; i < n && s.state === 'room'; i++) { heal(s.world); s.step(STEP, intent); each?.(); }
}
const out = [0, 0];
/** a player hit from outside the hull at part i's zone */
function poke(w: World, e: Enemy, part: number, posture: number, amount = 1): void {
  weakPoint(e, part, out);
  const h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.amount = amount; h.posture = posture; h.type = 4;
  h.x = e.x + (out[0] - e.x) * 2.5; h.y = e.y + (out[1] - e.y) * 2.5; h.dir = Math.atan2(e.y - h.y, e.x - h.x); h.knock = 0; h.move = 'test';
  applyDamage(w, e.ref, h);
}
/** a huge hit without posture (drives the structure to the next floor) */
function smash(w: World, e: Enemy): void {
  const h = resetHit(w.hit);
  h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.amount = e.structureMax * 5; h.flags = HF.NO_POSTURE | HF.NO_CRIT | HF.UNBLOCKABLE;
  h.x = e.x - 40; h.y = e.y; h.dir = 0; h.knock = 0; h.move = 'test';
  applyDamage(w, e.ref, h);
}
/** stand next to the boss and press interact until the finisher on the prompted part is done */
function tear(s: Session, b: Enemy): void {
  const p = s.world.player, ix: Intent = { ...emptyIntent(), interact: true };
  let started = false;
  for (let i = 0; i < 60 * 3 && s.state === 'room'; i++) {
    if (!started) { p.x = b.x - b.r - 20; p.y = b.y; p.vx = 0; p.vy = 0; }
    heal(s.world);
    s.step(STEP, started ? idle : ix);
    if (p.state === 'finisher') started = true;
    else if (started) return;
  }
}
/** smash through the phases until P3's forced stagger stands with the prompt on the fist */
function toFist(s: Session, b: Enemy): void {
  const rt = b.bossRt!;
  for (let i = 0; i < 60 * 30 && !(rt.phase === 2 && rt.mode === 'stagger' && rt.prompt === 2); i++) {
    if (rt.mode === 'idle' || rt.mode === 'recover' || rt.mode === 'windup' || rt.mode === 'active') smash(s.world, b);
    run(s, 1);
  }
  expect(rt.prompt).toBe(2);
}
const sigItems = (w: World): number => w.fieldItems.filter((q) => q.alive && q.seed?.rarity === 'signature' && q.seed.base === 'shredder_fist').length;

describe('Mahlwerk: phases', () => {
  it('runs 0 -> 1 -> 2 -> dying without skipping, even when one hit takes all structure', () => {
    const { s, b } = bossRoom();
    const rt = b.bossRt!, seen: number[] = [0];
    let dyingSeen = false;
    for (let i = 0; i < 60 * 40 && s.state === 'room' && b.alive; i++) {
      if (rt.mode !== 'phase' && rt.mode !== 'stagger' && rt.mode !== 'dying' && rt.mode !== 'enter') smash(s.world, b);
      // the structure never falls below the running phase's floor while the boss lives
      if (rt.mode !== 'dying') expect(b.structure).toBeGreaterThanOrEqual(1);
      run(s, 1);
      if (rt.phase !== seen[seen.length - 1]) seen.push(rt.phase);
      if (rt.mode === 'dying') { dyingSeen = true; expect(rt.phase).toBe(2); }
    }
    expect(seen).toEqual([0, 1, 2]);
    expect(dyingSeen).toBe(true);
    expect(b.alive).toBe(false);
  });

  it('a phase change holds the structure at the threshold and nearly ignores damage while it roars', () => {
    const { s, b } = bossRoom();
    const floor0 = b.floor;
    smash(s.world, b);
    expect(b.structure).toBe(floor0);
    run(s, 2);
    expect(b.bossRt!.mode).toBe('phase');
    const before = b.structure;
    smash(s.world, b);
    expect(b.structure).toBeGreaterThanOrEqual(Math.min(before, b.floor));
    expect(b.bossRt!.phase).toBe(1);
  });
});

describe('Mahlwerk: weak points', () => {
  it('hits near a zone fill only that meter; a full meter staggers with the prompt on that part', () => {
    const { s, b } = bossRoom();
    const rt = b.bossRt!, w = s.world;
    poke(w, b, 0, 10);
    expect(rt.meter[0]).toBeGreaterThan(0);
    expect(rt.meter[1]).toBe(0);
    poke(w, b, 1, 10);
    expect(rt.meter[1]).toBeGreaterThan(0);
    expect(finishable(b)).toBe(false);
    for (let i = 0; i < 100 && rt.mode !== 'stagger'; i++) poke(w, b, 0, 10);
    expect(rt.mode).toBe('stagger');
    expect(rt.prompt).toBe(0);
    expect(finishable(b)).toBe(true);
    expect(b.staggerT).toBeCloseTo(MAHLWERK.stagger, 3);
    // the next stagger of the same part needs more
    expect(rt.meterMax[0]).toBeGreaterThan(150);
  });

  it('a hit far from every zone fills no meter; the fist is no weak point before P3', () => {
    const { s, b } = bossRoom();
    const rt = b.bossRt!;
    poke(s.world, b, 2, 50);
    expect(rt.meter[0] + rt.meter[1] + rt.meter[2]).toBe(0);
    expect(rt.meterMax[2]).toBe(0);
  });

  it('an unhit meter drains after a while; the prompt runs out without a tear', () => {
    const { s, b } = bossRoom();
    const rt = b.bossRt!;
    poke(s.world, b, 1, 60);
    const m = rt.meter[1];
    run(s, 60 * 5);
    expect(rt.meter[1]).toBeLessThan(m);
    for (let i = 0; i < 100 && rt.mode !== 'stagger'; i++) poke(s.world, b, 1, 20);
    run(s, Math.ceil(60 * (MAHLWERK.stagger + 0.2)));
    expect(rt.prompt).toBe(-1);
    expect(b.partMask & 2).toBe(0);
  });
});

describe('Mahlwerk: tears', () => {
  it('tearing the claw removes the sweeps and drops a rare part', () => {
    const { s, b } = bossRoom(3);
    const rt = b.bossRt!;
    for (let i = 0; i < 100 && rt.mode !== 'stagger'; i++) poke(s.world, b, 0, 20);
    tear(s, b);
    expect(b.partMask & 1).toBe(1);
    run(s, 30);
    const arms = s.world.fieldItems.filter((q) => q.alive && q.seed?.base === 'ferrox_arms');
    expect(arms.length).toBe(1);
    expect(['rare', 'legendary']).toContain(arms[0].seed!.rarity);
    const atks = new Set<string>();
    run(s, 60 * 40, idle, () => { if (rt.mode === 'windup') atks.add(rt.atk); });
    expect(atks.has('sweep')).toBe(false);
    expect(atks.size).toBeGreaterThan(1);
  });

  it('tearing the hopper ends suction and scrap drones in P2', () => {
    const { s, b } = bossRoom(2);
    const rt = b.bossRt!;
    smash(s.world, b);
    run(s, Math.ceil(60 * (MAHLWERK.phaseT + 0.2)));
    expect(rt.phase).toBe(1);
    for (let i = 0; i < 200 && rt.mode !== 'stagger'; i++) { poke(s.world, b, 1, 20); if ((rt.mode as string) !== 'stagger') run(s, 1); }
    expect(rt.prompt).toBe(1);
    tear(s, b);
    expect(b.partMask & 2).toBe(2);
    const atks = new Set<string>();
    run(s, 60 * 40, idle, () => { if (rt.mode === 'windup') atks.add(rt.atk); });
    expect(atks.has('suction')).toBe(false);
    expect(atks.has('drones')).toBe(false);
    expect(atks.size).toBeGreaterThan(1);
  });
});

describe('Mahlwerk: signature', () => {
  it('P3 opens with a forced stagger on the fist; the first kill drops the signature for sure', () => {
    const { s, b } = bossRoom();
    toFist(s, b);
    expect(b.staggerT).toBeGreaterThan(BOSS_P3_STAGGER - 0.2);
    expect(s.save.pity[SIG]).toBeUndefined();
    tear(s, b);
    expect(b.bossRt!.fistTorn).toBe(true);
    run(s, 30);
    expect(sigItems(s.world)).toBe(1);
    expect(s.loot.pity[SIG]).toBe(0);
    expect(b.alive).toBe(true);
  });

  it('later kills: a miss counts up and pays scrap and shards; after exactly 4 misses the fist always drops it', () => {
    let miss = false, missed = 0;
    for (let seed = 1; seed < 40 && !miss; seed++) {
      const { s, b } = bossRoom(seed, (v) => { v.pity[SIG] = 3; });
      toFist(s, b);
      const shards = s.loot.shards;
      tear(s, b); run(s, 30);
      if (sigItems(s.world) === 0) {
        miss = true; missed = seed;
        expect(s.loot.pity[SIG]).toBe(4);
        expect(s.loot.shards).toBeGreaterThan(shards);
      } else expect(s.loot.pity[SIG]).toBe(0);
    }
    expect(miss, 'some seed misses at 3 misses (chance ' + DROP.sigChance + ')').toBe(true);
    expect(missed).toBeGreaterThan(0);
    for (let seed = 1; seed <= 4; seed++) {
      const { s, b } = bossRoom(seed, (v) => { v.pity[SIG] = DROP.sigPity; });
      toFist(s, b); tear(s, b); run(s, 30);
      expect(sigItems(s.world), 'seed ' + seed).toBe(1);
      expect(s.loot.pity[SIG]).toBe(0);
    }
    expect(DROP.sigPity).toBe(4);
  });

  it('the signature can be equipped during the fight and its abilities hit the boss', () => {
    const { s, b } = bossRoom();
    toFist(s, b); tear(s, b); run(s, 30);
    const w = s.world, p = w.player;
    const q = w.fieldItems.find((x) => x.alive && x.seed?.base === 'shredder_fist')!;
    for (let i = 0; i < 60 && !(s.offer && s.offer.seed.base === 'shredder_fist'); i++) { p.x = q.x; p.y = q.y; run(s, 1); }
    expect(s.offer?.seed.base).toBe('shredder_fist');
    expect(s.equip()).toBe(true);
    expect(p.kit.melee?.base).toBe('shredder_fist');
    const ids = p.kit.abilities.filter((a) => a).map((a) => a!.id);
    expect(ids).toContain('maelstrom');
    const slot = p.kit.abilities.findIndex((a) => a?.id === 'maelstrom');
    // stand at the boss and cast
    p.x = b.x - b.r - 24; p.y = b.y; p.face = 0;
    const before = b.structure + b.armor + b.shield;
    const ab: Intent = { ...emptyIntent(), ax: b.x, ay: b.y };
    (ab as unknown as Record<string, boolean>)['ab' + (slot + 1)] = true;
    run(s, 1, ab);
    run(s, 90, { ...emptyIntent(), ax: b.x, ay: b.y });
    expect(b.structure + b.armor + b.shield).toBeLessThan(before);
    expect(s.state).toBe('room');
  });
});

describe('Schredderhalle: belts and grinder', () => {
  it('belts carry the player, but never in dash, finisher or hurt, nor under an ending telegraph', () => {
    const { s, b } = bossRoom();
    const w = s.world, hall = w.room!.hall!, p = w.player;
    b.bossRt!.cd = 99;
    const l = hall.lanes[0];
    l.vy = -40; l.announce = 0;
    const cx = (l.x0 + l.x1) / 2, cy = (l.y0 + l.y1) / 2 + 30;
    const at = (): void => { p.x = cx; p.y = cy; p.vx = 0; p.vy = 0; };
    at();
    expect(beltCarriesPlayer(w)).toBe(true);
    run(s, 30);
    expect(p.y).toBeLessThan(cy - 5);
    for (const st of ['dash', 'finisher', 'hurt'] as const) { at(); p.state = st; expect(beltCarriesPlayer(w), st).toBe(false); p.state = 'move'; }
    at();
    const t = w.area('telegraph', p.x, p.y, 30, 1, 10, 0)!;
    t.team = 0; t.shape = 0;
    expect(beltCarriesPlayer(w)).toBe(true);
    t.t = 0.7;
    expect(beltCarriesPlayer(w)).toBe(false);
    t.alive = false;
  });

  it('belt changes are announced one second ahead', () => {
    const { s, b } = bossRoom();
    const w = s.world, hall = w.room!.hall!;
    b.bossRt!.cd = 99;
    const l = hall.lanes[0], v0 = l.vy;
    setBelts(w, hall, 77, [1, 1, 1, 1, 1, 1]);
    expect(BELT_ANNOUNCE_T).toBe(1);
    run(s, 50);
    expect(l.vy).toBe(v0);
    run(s, 15);
    expect(l.vy).toBe(77);
  });

  it('the grinder spares the player for its grace time, then bites; enemies at once', () => {
    const { s, b } = bossRoom();
    const w = s.world, hall = w.room!.hall!, p = w.player, m = hall.mouth;
    b.bossRt!.cd = 99;
    for (const l of hall.lanes) { l.vy = 0; l.announce = 0; }
    const pool = (): number => p.structure + p.shield + p.armor;
    const put = (): void => { p.x = (m.x0 + m.x1) / 2; p.y = m.y1 - 2; p.vx = 0; p.vy = 0; };
    put(); heal(w);
    const full = pool();
    for (let i = 0; i < Math.floor(60 * (GRINDER_GRACE_T - 0.1)); i++) { put(); s.step(STEP, idle); }
    expect(pool()).toBe(full);
    for (let i = 0; i < 30; i++) { put(); s.step(STEP, idle); }
    expect(pool()).toBeLessThan(full);
    // an enemy in the lip is ground at once
    p.x = (m.x0 + m.x1) / 2; p.y = m.y1 + 120; heal(w);
    const e = w.spawnEnemy('slasher', m.x0 + 20, m.y1 - 2, { spawnT: 0 })!;
    const hp = e.structure + e.armor + e.shield;
    for (let i = 0; i < 20; i++) { e.x = m.x0 + 20; e.y = m.y1 - 2; s.step(STEP, idle); }
    expect(e.structure + e.armor + e.shield).toBeLessThan(hp);
  });
});

describe('Mahlwerk: whole fight', () => {
  it('is deterministic for a seed (bot fight, 40 s)', () => {
    const hash = (): number => {
      const { s } = bossRoom(5);
      const bot = new Bot(0.8, 5);
      for (let i = 0; i < 60 * 40 && s.state === 'room'; i++) s.step(STEP, bot.think(s.world, STEP));
      return worldHash(s.world);
    };
    expect(hash()).toBe(hash());
  });

  it('an average bot that played the first mission up to the boss wins in the target window, with radio lines and the music layer', () => {
    // the realistic arrival (C2b): the boss is tuned for the kit a player brings out of the first mission's rooms
    const s = Session.start(fresh(1, 'normal'), { seed: 2 });
    const mb = new MissionBot(new Bot('average', 2, 'mixed'), 9);
    const ev: string[] = [];
    let fought = 0;
    for (let t = 0; t < 1200 && s.state === 'room'; t += STEP) {
      s.step(STEP, mb.think(s, STEP));
      if (bossOf(s.world)) fought += STEP;
      for (const e of s.takeEvents()) if (e.type === 'radio') ev.push(e.who + ':' + e.key); else if (e.type === 'music') ev.push('music:' + e.on);
    }
    expect(s.state).toBe('won');
    expect(fought).toBeGreaterThan(90);
    expect(fought).toBeLessThan(150);
    expect(ev[0]).toBe('music:true');
    expect(ev.filter((x) => x.includes('.pre.')).length).toBe(3);
    expect(ev.filter((x) => x.includes('.post.')).length).toBe(2);
    expect(ev).toContain('music:false');
    expect(ev.some((x) => x.startsWith('null:'))).toBe(true);
  });
});
