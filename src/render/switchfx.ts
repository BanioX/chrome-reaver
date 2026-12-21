/**
 * The charge cycle at the player (E-048: "Nahkampf lädt, Fernkampf entlädt"). Only three moments get a cue:
 * - fx 'loaded' (GELADEN, the bar reached full): a white-cyan ring at the figure and a bright chime; the gun keeps
 *   glowing as long as the bar holds a strong round (playerview.ts, Player.loaded);
 * - fx 'switch' (ENTLADEN, the first strong round of a discharge): a ring and a glint in the gun's warm amber with the
 *   servo sound (switchRanged), once per discharge;
 * - fx 'dry' (LEER, strong fire stops at an empty bar): a dry click and a little grey smoke at the muzzle, no flash.
 * Also here: fx 'mixed' (the mixed combo starts: "GEMISCHT"), fx 'shot' k 'charged' (the heavy layer of a strong
 * round on top of the muzzle flash) and the hit of a strong round (fx 'hit' with HF.CHARGED: one bigger number per
 * round, the pellets of a blast merged, an impact burst).
 * Reduce motion: no sparks and no kick; rings, light, text and sounds stay. No full-screen flash here.
 */
import type { FxEvent } from '../core/fx';
import type { Renderer } from './renderer';
import { OWN, SHAKE } from './feel';
import { HF } from '../core/types/combat';
import { t } from '../i18n';

export const SWITCH_COL = { melee: OWN.col, ranged: 0xffb347 } as const;

/** true when the event was handled here */
export function switchFx(r: Renderer, e: FxEvent): boolean {
  const calm = r.settings.calm;
  switch (e.type) {
    case 'loaded': {
      r.ring(e.x, e.y, 1.2, OWN.charged, 0.35);
      r.ring(e.x, e.y, 0.6, 0xffffff, 0.2);
      r.addLight(e.x, e.y, 60, OWN.charged, 0.25);
      r.parts.spawn({ x: e.x, y: e.y, z: 14, life: 0.2, frame: 'fx/glow', color: 0xffffff, s0: 0.8, s1: 0.2, a0: calm ? 0.4 : 0.8 });
      r.onSfx('chargeFull', { vol: 0.9 });
      return true;
    }
    case 'switch': {
      const col = SWITCH_COL.ranged;
      r.ring(e.x, e.y, 1.3, col, 0.32);
      r.ring(e.x, e.y, 0.7, 0xffffff, 0.18);
      r.addLight(e.x, e.y, 70, col, 0.25);
      // the glint: a short bright streak in the aim direction (where the drawn gun points)
      const gx = e.x + Math.cos(e.a) * 12, gy = e.y + Math.sin(e.a) * 12;
      r.parts.spawn({ x: gx, y: gy, z: 14, life: 0.18, frame: 'fx/glow', color: col, s0: 0.9, s1: 0.1, a0: 0.95 });
      if (!calm) {
        for (let i = 0; i < 8; i++) {
          const a = e.a + (i - 3.5) * 0.35, sp = 90 + Math.random() * 80;
          r.parts.spawn({ x: gx, y: gy, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.18 + Math.random() * 0.1, frame: 'fx/spark', color: i % 2 ? col : 0xffffff, orient: 1, stretch: 1.6 });
        }
      }
      r.onSfx('switchRanged', { vol: 0.9 });
      return true;
    }
    case 'handSwap': {
      // the chain changed hands (R3): a small cyan flick on the side of the new hand and a light, quick whoosh
      const side = e.v ? -1 : 1, a = e.a + side * Math.PI / 2;
      r.parts.spawn({ x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6, z: 12, life: 0.12, frame: 'fx/ring', color: OWN.col, s0: 0.2, s1: 0.6, a0: calm ? 0.4 : 0.8 });
      r.onSfx('whoosh', { pitch: 1.6, vol: 0.35 });
      return true;
    }
    case 'levelUp': {
      // mastery (Teil 3.3): three rings of light, sparks that rise like filings from a lathe, a warm chord
      for (let i = 0; i < 3; i++) r.ring(e.x, e.y, 1 + i * 0.6, i === 1 ? 0xffffff : OWN.charged, 0.4 + i * 0.12);
      r.addLight(e.x, e.y, 130, OWN.charged, 0.6);
      if (!calm) for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        r.parts.spawn({ x: e.x + Math.cos(a) * 10, y: e.y + Math.sin(a) * 10, z: 2, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, vz: 130 + Math.random() * 70, life: 0.5 + Math.random() * 0.25, frame: 'fx/spark', color: i % 3 ? OWN.charged : 0xffffff, orient: 1, stretch: 1.6, grav: 160 });
      }
      r.dmgText(e.x, e.y, 46, 0, '#8ef0ff', true, t('ms.up'), '#05060c', 1.5);
      r.onSfx('levelUp');
      return true;
    }
    case 'lastRound': {
      // mastery level 5 of a gun: the round that empties the bar leaves with a second, bigger flash
      r.ring(e.x, e.y, 1.5, 0xffffff, 0.25);
      r.addLight(e.x, e.y, 120, SWITCH_COL.ranged, 0.18);
      if (!calm) r.kick(SHAKE.heavy);
      r.onSfx('chargedShot2', { pitch: 0.7 });
      return true;
    }
    case 'dry': {
      const mx = e.x + Math.cos(e.a) * 12, my = e.y + Math.sin(e.a) * 12;
      for (let i = 0; i < 3; i++) r.parts.spawn({ x: mx, y: my, z: 12, vx: Math.cos(e.a) * 20 + (Math.random() - 0.5) * 16, vy: Math.sin(e.a) * 20 + (Math.random() - 0.5) * 16, vz: 18, life: 0.4, frame: 'fx/glow', color: 0x7a828c, s0: 0.25, s1: 0.5, a0: 0.45, add: false });
      r.onSfx('chargeEmpty', { vol: 0.9 });
      return true;
    }
    case 'hit': case 'crit': {
      if (e.k === 'player' || !(e.x2 & HF.CHARGED) || (e.x2 & HF.EXECUTE)) return false;
      strongHit(r, e, calm);
      return true;
    }
    case 'mixed': {
      r.dmgText(e.x, e.y, 44, 0, '#3fe0ff', true, t('fx.mixed'), '#05060c', 1.7);
      r.ring(e.x, e.y, 1.9, SWITCH_COL.melee, 0.45);
      r.ring(e.x, e.y, 1.3, SWITCH_COL.ranged, 0.4);
      r.addLight(e.x, e.y, 110, OWN.col, 0.4);
      if (!calm) r.kick(SHAKE.heavy * 0.6);
      r.onSfx('rankUp', { pitch: 1.3 });
      return true;
    }
    case 'shot': {
      if (e.k !== 'charged') return false;
      // the heavy layer of a charged shot; the muzzle flash itself stays in combatfx
      const mx = e.x + Math.cos(e.a) * 12, my = e.y + Math.sin(e.a) * 12;
      r.parts.spawn({ x: mx, y: my, z: 12, life: 0.14, frame: 'fx/ring', color: SWITCH_COL.ranged, s0: 0.2, s1: 0.9, a0: 0.9 });
      r.addLight(mx, my, 80, SWITCH_COL.ranged, 0.08);
      r.onSfx('chargedShot2', { vol: 0.9 });
      return false;
    }
    default: return false;
  }
}

/** the hit of a strong round: one bigger number per round (pellets of one blast on one enemy merge), an impact burst */
let strong: { id: number; t: number; sum: number; text: ReturnType<Renderer['dmgText']> } = { id: -1, t: -9, sum: 0, text: null };
function strongHit(r: Renderer, e: FxEvent, calm: boolean): void {
  if (strong.id === e.id && r.t - strong.t < 0.06) {
    strong.sum += e.v;
    if (strong.text) { strong.text.str = String(Math.round(strong.sum)); strong.text.dirty = true; }
    return;
  }
  strong = { id: e.id, t: r.t, sum: e.v, text: r.dmgText(e.x, e.y, e.z + 10, e.v, '#e8ffff', true, '', '#1590b8', e.type === 'crit' ? 1.7 : 1.45) };
  r.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.14, frame: 'fx/glow', color: 0xffffff, s0: 1.1, s1: 0.2, a0: calm ? 0.4 : 0.95 });
  r.parts.spawn({ x: e.x, y: e.y, z: e.z, life: 0.22, frame: 'fx/ring', color: OWN.charged, s0: 0.2, s1: 1.1, a0: 0.9 });
  r.addLight(e.x, e.y, 80, OWN.charged, 0.12);
  if (!calm) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 140;
      r.parts.spawn({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + Math.random() * 80, life: 0.22 + Math.random() * 0.12, frame: 'fx/spark', color: i % 2 ? OWN.charged : 0xffffff, orient: 1, stretch: 1.5, grav: 200 });
    }
    r.kick(SHAKE.heavy * 0.6);
  }
  r.onSfx('hitHeavy', { pan: r.pan(e.x, e.y) });
  r.onRumble(0.45, 50);
}
