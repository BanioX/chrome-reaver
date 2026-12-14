/**
 * Pooled runtime objects of the ability executors (design 1.4): a running cast (every kind, also placed fields and
 * traps) and a summon (sentry drone). Both are preallocated; a cast copies the numbers of its stage at spawn, so
 * the executors never read the CompiledAbility again except for the `then` follow-up and the trigger context.
 */
import { ABILITY_FLAGS, ABILITY_KINDS, type AbilityFlag, type AbilityKind, type ActorRef, type CompiledAbility, type CompiledThen } from '../types';

const bit = (f: AbilityFlag): number => 1 << ABILITY_FLAGS.indexOf(f);
/** ABILITY_FLAGS bits */
export const AF = {
  iframes: bit('iframes'), followAim: bit('followAim'), pullEnd: bit('pullEnd'), explodeEnd: bit('explodeEnd'), split: bit('split'),
  home: bit('home'), channel: bit('channel'), burnStart: bit('burnStart'), unblockable: bit('unblockable'), noCharge: bit('noCharge'),
  doubleScrap: bit('doubleScrap'),
} as const;
const kind = (k: AbilityKind): number => ABILITY_KINDS.indexOf(k);
/** ABILITY_KINDS indices */
export const AK = {
  leap: kind('leap'), whirl: kind('whirl'), thrust: kind('thrust'), beam: kind('beam'), shots: kind('shots'), blast: kind('blast'),
  field: kind('field'), summon: kind('summon'), trap: kind('trap'), move: kind('move'),
} as const;

export class Cast {
  alive = false;
  idx = 0;
  /** who cast it and for which side (1 = player side) */
  caster: ActorRef = -1;
  team: 0 | 1 = 1;
  /** 1 = spawned by an effect action (its hits fire only kill and stagger) */
  proc: 0 | 1 = 0;
  /** source ability (trigger context, `then`); null for effect actions */
  ab: CompiledAbility | null = null;
  then: CompiledThen | null = null;
  /** id for fx and "destroyed by", ability index, tag mask, DMG_TYPES, STATUS_IDS (-1), ABILITY_FLAGS, FROMS index */
  id = '';
  abIdx = -1; tags = 0; type = 0; status = -1; flags = 0; from = 2;
  /** button slot of the player (channel release), -1 otherwise */
  slot = -1;
  /** ABILITY_KINDS index of the running stage; 0 = main, 1 = follow-up */
  kind = 0; stage = 0;
  /** time in the stage, wait before the stage starts, stage duration, next tick */
  t = 0; delay = 0; dur = 0; tickT = 0;
  /** current centre, start, target, direction */
  x = 0; y = 0; sx = 0; sy = 0; tx = 0; ty = 0; ang = 0;
  // stage numbers (CompiledAbility params, final)
  dmg = 0; posture = 0; radius = 0; range = 0; count = 0; speed = 0; pull = 0; knock = 0; spread = 0; pierce = 0;
  tick = 0; statusT = 0; statusChance = 0;
  /** charge per target hit and cap per cast (melee abilities); gained so far */
  gain = 0; gainCap = 0; gained = 0;
  /** targets that already paid charge in this cast (charge counts per target, not per tick) */
  readonly gainRefs = new Int32Array(16);
  nGain = 0;
  /** trap armed / main effect done / channel button was held at some point / any hit landed */
  armed = false; done = false; held = false; landed = false;
  /** the stage has begun (after its delay) */
  started = false;
  /** targets already hit in this stage (thrust, leap, trap): ActorRefs */
  readonly hits = new Int32Array(32);
  nHit = 0;
}

export class Summon {
  alive = false;
  idx = 0;
  /** spawn generation (ActorRef summonRef(idx, gen)) */
  gen = 0;
  ref: ActorRef = -1;
  owner: ActorRef = -1;
  team: 0 | 1 = 1;
  x = 0; y = 0; face = 0;
  /** time alive, life, next shot */
  t = 0; life = 0; cd = 0;
  /** shot numbers (already including summon stats of the owner) */
  dmg = 0; posture = 0; type = 0; tick = 0.25; range = 200;
  /** orbit angle around the owner */
  orbit = 0;
  /** source ability index and tags (trigger context) */
  abIdx = -1; tags = 0;
  proc: 0 | 1 = 0;
}
