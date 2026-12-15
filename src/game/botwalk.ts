/**
 * Mission walker for the bot (?bot, tests, trailer): while enemies fight, the core bot plays; after the clear it
 * opens the cache container, equips a better offer, picks up the loose items and walks into an exit door.
 */
import type { Bot } from '../core/bot';
import type { Session } from '../core/session';
import type { Intent } from '../core/intent';

export class BotWalk {
  /** chosen exit (index into layout.doors) for this room */
  private door = -1;
  private node = -1;
  private wait = 0;
  constructor(private bot: Bot, private seed = 1) {}

  think(s: Session, dt: number): Intent {
    const w = s.world;
    const i = this.bot.think(w, dt);
    if (s.room.node.id !== this.node) { this.node = s.room.node.id; this.door = -1; this.wait = 0.8; }
    if (s.room.phase !== 'clear' || s.state !== 'room') return i;
    // short pause after the clear, so the pull of the loose currencies is visible
    if ((this.wait -= dt) > 0) { i.mx = i.my = 0; return i; }
    const p = w.player, L = s.layout;
    i.attackP = i.attackR = i.fire = i.fireP = false; i.attack = false;
    if (s.offer && s.offer.better) { i.interact = true; return i; }
    let tx: number, ty: number;
    const c = L.container;
    if (c && !c.open) { tx = c.x; ty = c.y + 18; if (Math.hypot(tx - p.x, ty - p.y) < 22) { i.interact = true; return i; } }
    else {
      // nearest item still on the floor (walking over it shows the offer; it goes into the bag at the door anyway)
      if (this.door < 0) {
        const exits = L.doors.filter((d) => d.side === 'exit');
        this.seed = (this.seed * 16807) % 2147483647;
        this.door = L.doors.indexOf(exits[this.seed % exits.length]);
      }
      const d = L.doors[this.door];
      tx = d.x; ty = d.y + 6;
    }
    const v = this.bot.steer(w, tx, ty);
    i.mx = v[0]; i.my = v[1];
    return i;
  }
}
