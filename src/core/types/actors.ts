/** Frames, enemies, bosses, zones (design 1.5). */
import type { DmgType, FrameId, Rarity, SlotId, Species, StatusId } from './ids';
import type { GunDef, MeleeMoves } from './items';
import type { Stats } from './stats';
import type { EnemyAttack } from './legacy';

export interface DashDef {
  kind: 'phase' | 'ram' | 'backjump' | 'trail' | 'grapple' | 'bash';
  dist: number; t: number; iframes: number;
  hit?: { dmg: number; posture: number; type: DmgType; knock: number };
  trail?: { status: StatusId; dur: number };
  pull?: number;
}
export interface FrameDef {
  id: FrameId; species: Species; stats: Partial<Stats>; dash: DashDef;
  /** ModDef id */
  passive: string;
  skin: string;
  unlock: { boss?: string; feat?: string } | null;
}
/** Exo-frame (ult), phase 4; applied as world.pushKit/popKit overlay */
export interface ExoDef {
  id: string; dur: number; dmgTaken: number; scale: number; model: string;
  melee?: MeleeMoves; gun?: GunDef; abilities: string[];
}

export interface EnemyDef {
  id: string; body: 'humanoid' | 'drone' | 'mech'; species?: Species;
  /** multipliers of the class HP budget (enemyHp in balance.ts); they need not sum to 1 */
  layers: { shield: number; armor: number; structure: number };
  /** posture meter max (absolute; normally POSTURE_MAX of its class from balance.ts) */
  posture: number;
  ttk: 'normal' | 'tough' | 'elite' | 'guardian' | 'boss';
  ai: string;
  /** bases it can wear (from the zone wear table) */
  wears: { slot: SlotId; pool: string[] }[];
  /** PartDef ids = parts bar order (max 3 for elites) */
  parts?: string[];
  finisher: 'tear' | 'kill' | 'none';
  mass: number; speed: number;
}
/**
 * Runtime row of an enemy kind (src/data/enemies.ts): the contract plus what the world and the renderer read.
 * Weapon attacks are NOT here: they derive from the worn base (ENEMY_ATTACKS) per variant.
 */
export interface FoeDef extends EnemyDef {
  /** body radius px */
  r: number;
  /** flinch threshold of the inherited flinch rule */
  poise: number;
  fly?: boolean;
  hover?: number;
  /** front shield arc (shield_guard) */
  shield?: boolean;
  /** attacks of the kind itself (charge, blast); weapon attacks come from the worn base */
  attacks: EnemyAttack[];
  /** placeholder look key of the inherited renderer (FIGURES/STACKS) */
  art: string;
  humanoid?: boolean;
  xp: number; credits: number;
  /** codex role; 'special' = not a combat enemy (training dummy) */
  role: string;
  boss?: boolean;
  /** priority target for aim assist and the bot (repair drone) */
  priority?: boolean;
}
export interface PartDef {
  id: string;
  /** bit in Enemy.partMask / Wreck.partMask */
  bit: number;
  /** which worn item it carries (drops on tear) */
  wears?: SlotId;
  /** attack ids lost when torn */
  removes: string[];
  /** bosses: hit zone (relative to the body, px) with its own posture meter */
  weak?: { x: number; y: number; r: number; posture: number };
}
export interface BossDef {
  id: string; kind: 'boss' | 'guardian'; zone: string;
  phases: { at: number; attacks: string[]; abilities?: string[]; arena?: string }[];
  parts: string[];
  /** signature base id */
  sig: string;
  radio: { pre: string; post: string };
}
export interface AffixDef {
  id: string; stats?: Partial<Record<string, number>>;
  /** named functions in src/core/affixes.ts */
  hooks?: { spawn?: string; tick?: string; hurt?: string; death?: string; projectile?: string };
}
export interface RuleDef {
  id: string;
  enemy?: { affixes?: string[]; stats?: Partial<Record<string, number>> };
  mission?: { eliteCount?: number };
  loot?: { gsAdd?: number; rarityMul?: Partial<Record<Rarity, number>> };
  world?: string;
}
export interface ZoneDef {
  id: string; gsBase: number; enemies: string[];
  /** base id -> weight of what enemies wear in this zone */
  wear: Record<string, number>;
  makers: string[];
  guardian?: string; bosses: string[]; theme: string;
}

/** What an enemy wears: base, maker and rarity are rendered AND dropped (rollItem gets exactly this) */
export interface GearRef { base: string; maker: string; rarity: Rarity }
/** One prebaked variant of an enemy kind (ENEMY_VARIANTS[kind]); gear aligned with EnemyDef.parts where a part wears it */
export interface EnemyVariant { id: number; kind: string; gear: GearRef[] }
