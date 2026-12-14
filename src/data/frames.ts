/**
 * Frames (Rahmen, A section 5): base stats per species, dash kind and a passive ModDef. Only `shade` is playable in
 * phase 2; the other five are typed rows with their data from the brief and an unlock (boss or feat), not yet
 * reachable. Numbers in balance.ts (FRAME_STATS, FRAME_DASH, FRAME_PASSIVE). Texts: `fr.<id>`, `fr.<id>.desc`.
 */
import type { DashDef, FrameDef, FrameId, ModDef, Stats } from '../core/types';
import { FRAME_DASH, FRAME_PASSIVE, FRAME_STATS } from './balance';

const F = (id: FrameId, species: FrameDef['species'], unlock: FrameDef['unlock']): FrameDef => ({
  id, species, stats: { ...(FRAME_STATS[id] as Partial<Stats>) }, dash: FRAME_DASH[id] as DashDef,
  passive: `frame_${id}`, skin: species === 'android' ? 'chrome' : 'flesh', unlock,
});

export const FRAMES: readonly FrameDef[] = [
  F('shade', 'android', null),
  F('breaker', 'cyborg', { boss: 'mahlwerk' }),
  F('visor', 'android', { feat: 'tears_50' }),
  F('ember', 'cyborg', { feat: 'burn_500' }),
  F('weaver', 'android', { feat: 'summons_200' }),
  F('bastion', 'cyborg', { feat: 'counters_100' }),
];
/** Frames playable in this build (the others are locked data) */
export const PLAYABLE_FRAMES: readonly FrameId[] = ['shade'];
export function frameDef(id: FrameId): FrameDef {
  const f = FRAMES.find((x) => x.id === id);
  if (!f) throw new Error('unknown frame: ' + id);
  return f;
}

/** Frame passives (ModDef kind 'frame'); `frame_shade` also makes the next ranged ability free after a perfect dodge */
export const FRAME_MODS: readonly ModDef[] = [
  {
    id: 'frame_shade', kind: 'frame', tags: ['movement'], stats: { perfectChargeMul: FRAME_PASSIVE.shade },
    effects: [{ on: 'perfect', do: { a: 'free', what: 'rangedAbility' } }],
  },
  { id: 'frame_breaker', kind: 'frame', tags: [], stats: { postureDmg: FRAME_PASSIVE.breaker } },
  // approximation: the brief says "ranged vs staggered +40 %"; phase 2 has only the general dmgVs_stagger stat
  { id: 'frame_visor', kind: 'frame', tags: ['projectile'], stats: { dmgVs_stagger: FRAME_PASSIVE.visor } },
  { id: 'frame_ember', kind: 'frame', tags: [], stats: { statusStacks_burn: FRAME_PASSIVE.ember } },
  { id: 'frame_weaver', kind: 'frame', tags: ['summon'], stats: { summonInherit: FRAME_PASSIVE.weaver } },
  { id: 'frame_bastion', kind: 'frame', tags: [], stats: { counterWindow: FRAME_PASSIVE.bastion } },
];
