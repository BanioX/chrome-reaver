/**
 * Mission bot (design 5.4): drives a whole Session with a combat Bot. While enemies fight, the Bot plays; items the
 * bot sees on the floor are checked on the compact card (Session.offer, kitPower score) and equipped at once when
 * better, also in the fight when no telegraph is near (the boss signature in the boss fight). After the clear it
 * opens the cache container, checks the loose items, picks an exit door by its reward preview and walks in.
 * It reads only what the player sees (offer card, door previews, container).
 */
import type { Bot } from './bot';
import type { Session } from './session';
import type { Intent } from './intent';
import type { FieldItem } from './entities';
import { BOT_DOOR_PREF, BOT_TRY_RARER } from '../data/bot';
import { compareSeed, equippedIn } from './fieldswap';
import { HAND_SLOTS, type EquipSlot } from './types';
import { rarityRank } from './items';

/** in the fight: items closer than this (px) are worth a detour when nothing threatens */
const FIGHT_ITEM_R = 110;
const ITEM_GIVE_UP = 4;

export class MissionBot {
  private door = -1;
  private node = -1;
  private wait = 0;
  /** items already judged (not better): the bot walks past them */
  private judged = new Set<FieldItem['seed']>();
  equips = 0;
  /** the item it walks to and for how long (gives up after ITEM_GIVE_UP s: blocked or out of reach) */
  private goal: FieldItem['seed'] = null;
  private goalT = 0;
  /**
   * keepBuild (the five builds of Teil 2.3): a found weapon is only taken into a hand that holds the same family (an
   * upgrade, compared in that hand), so the build stays what it is; other items as always.
   */
  constructor(readonly bot: Bot, private seed = 1, readonly keepBuild = false) {}
  private rnd(): number { this.seed = (this.seed * 16807) % 2147483647 || 1; return this.seed / 2147483647; }

  /** nearest item on the floor that was not judged yet (within r px), or null */
  private item(s: Session, r: number): FieldItem | null {
    const p = s.world.player;
    let best: FieldItem | null = null, bd = r * r;
    for (const q of s.world.fieldItems) {
      if (!q.alive || !q.seed || q.z > 2 || this.judged.has(q.seed)) continue;
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  /** the offer card: equip when the score says better (or it is a signature), else remember it as judged */
  private judge(s: Session, i: Intent): boolean {
    const o = s.offer;
    if (!o) return false;
    if (this.keepBuild && (o.slot === 'melee' || o.slot === 'ranged')) {
      const b = s.save.builds[s.save.activeBuild], base = (h: EquipSlot): string => s.save.stash.find((it) => it.uid === b?.equip[h])?.base ?? 'fist';
      const hand = HAND_SLOTS.find((h) => base(h) === o.seed.base && compareSeed(s.save, o.seed, h).scoreDelta > 0);
      if (hand) { s.equip(hand); this.equips++; return true; }
      this.judged.add(o.seed);
      return false;
    }
    const worn = equippedIn(s.save, o.slot);
    const rarer = (o.slot === 'melee' || o.slot === 'ranged') && rarityRank(o.seed.rarity) > rarityRank(worn?.rarity ?? 'normal') && o.score > -BOT_TRY_RARER;
    if (o.score > 0 || rarer || o.seed.rarity === 'signature') { i.interact = true; this.equips++; return true; }
    this.judged.add(o.seed);
    return false;
  }

  think(s: Session, dt: number): Intent {
    const w = s.world;
    const i = this.bot.think(w, dt);
    if (s.node.id !== this.node) { this.node = s.node.id; this.door = -1; this.wait = 0.8; this.judged.clear(); }
    if (s.state !== 'room') return i;
    const p = w.player;
    if (s.room.phase !== 'clear') {
      // a tear on interact (no melee hand) must not take an item the bot does not want (interact equips first)
      if (i.interact && s.offer && (this.judged.has(s.offer.seed) || !this.judge(s, i))) i.interact = false;
      // in the fight: an item close by while it is calm (no dash, dodge or finisher planned this tick)
      if (i.dash || i.attackP || p.state !== 'move') return i;
      if (this.judge(s, i)) return i;
      // a signature is worth the walk from anywhere in the room (Leitsatz: what the boss wears, you can have)
      const near = this.item(s, FIGHT_ITEM_R);
      const q = near ?? w.fieldItems.find((f) => f.alive && f.seed?.rarity === 'signature' && f.z <= 2 && !this.judged.has(f.seed)) ?? null;
      if (q && (q.seed!.rarity === 'signature' || q.seed!.rarity === 'legendary' || this.rnd() < 0.5)) {
        const v = this.bot.steer(w, q.x, q.y); i.mx = v[0]; i.my = v[1];
      }
      return i;
    }
    if ((this.wait -= dt) > 0) { i.mx = i.my = 0; return i; }
    i.attackP = i.attackR = i.fire = i.fireP = i.attack = i.dash = false;
    i.ab1 = i.ab2 = i.ab3 = i.ab4 = false;
    if (this.judge(s, i)) return i;
    const L = s.layout, c = L.container;
    let tx: number, ty: number;
    const q = this.item(s, 400);
    if (c && !c.open) {
      tx = c.x; ty = c.y + 18;
      if (Math.hypot(tx - p.x, ty - p.y) < 24) { i.interact = true; return i; }
    } else if (q) {
      if (q.seed !== this.goal) { this.goal = q.seed; this.goalT = 0; }
      if ((this.goalT += dt) > ITEM_GIVE_UP) this.judged.add(q.seed);
      tx = q.x; ty = q.y;
    }
    else {
      if (this.door < 0) {
        let bp = -1;
        const best: number[] = [];
        L.doors.forEach((d, k) => {
          if (d.side !== 'exit') return;
          const v = BOT_DOOR_PREF[d.reward?.kind ?? ''] ?? 0;
          if (v > bp) { bp = v; best.length = 0; }
          if (v === bp) best.push(k);
        });
        this.door = best[Math.floor(this.rnd() * best.length)] ?? -1;
      }
      const d = L.doors[this.door];
      if (!d) return i;
      tx = d.x; ty = d.y + 6;
      if (Math.hypot(tx - p.x, ty - p.y) < 16) i.interact = true;
    }
    const v = this.bot.steer(w, tx, ty);
    i.mx = v[0]; i.my = v[1];
    return i;
  }
}
