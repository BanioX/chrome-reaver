/**
 * Switching melee and ranged as an event (lead decision D3, E-039). Consumes:
 * - fx 'switch' (k = the mode switched to): a ring and a glint at the player in the weapon's colour (blade: cyan
 *   steel, gun: warm amber) with its own sound (switchMelee, switchRanged);
 * - fx 'mixed' (the mixed combo starts): "GEMISCHT" as a burst text at the player, two rings, a rising sound;
 * - fx 'shot' k 'charged': a heavier layer on top of the muzzle flash (ring, light, a sub sound), so a charged shot
 *   reads and sounds clearly stronger than a plain one.
 * Reduce motion: no sparks and no kick; rings, light, text and sounds stay. No full-screen flash here.
 */
import type { FxEvent } from '../core/fx';
import type { Renderer } from './renderer';
import { OWN, SHAKE } from './feel';
import { t } from '../i18n';

export const SWITCH_COL = { melee: OWN.col, ranged: 0xffb347 } as const;

/** true when the event was handled here */
export function switchFx(r: Renderer, e: FxEvent): boolean {
  const calm = r.settings.calm;
  switch (e.type) {
    case 'switch': {
      const melee = e.k === 'melee', col = melee ? SWITCH_COL.melee : SWITCH_COL.ranged;
      r.ring(e.x, e.y, 1.3, col, 0.32);
      r.ring(e.x, e.y, 0.7, 0xffffff, 0.18);
      r.addLight(e.x, e.y, 70, col, 0.25);
      // the glint: a short bright streak in the aim direction (where the drawn weapon points)
      const gx = e.x + Math.cos(e.a) * 12, gy = e.y + Math.sin(e.a) * 12;
      r.parts.spawn({ x: gx, y: gy, z: 14, life: 0.18, frame: 'fx/glow', color: col, s0: 0.9, s1: 0.1, a0: 0.95 });
      if (!calm) {
        for (let i = 0; i < 8; i++) {
          const a = e.a + (i - 3.5) * 0.35, sp = 90 + Math.random() * 80;
          r.parts.spawn({ x: gx, y: gy, z: 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.18 + Math.random() * 0.1, frame: 'fx/spark', color: i % 2 ? col : 0xffffff, orient: 1, stretch: 1.6 });
        }
        r.kick(SHAKE.light);
      }
      r.onSfx(melee ? 'switchMelee' : 'switchRanged', { vol: 0.9 });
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
      r.onSfx('chargedShot2', { vol: 0.8 });
      return false;
    }
    default: return false;
  }
}
