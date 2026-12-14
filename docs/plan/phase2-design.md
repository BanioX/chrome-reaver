# Chrome Reaver - Phase 2 design v2: combat core (vertical slice)

Author: the orchestrating planner. Audience: builder agents. This is the binding design for phase 2 (v2, after three
adversarial reviews: feel, technical feasibility, extensibility). Where the real code makes a detail impractical, keep
the intent, choose the simplest working variant and REPORT the deviation in your result.
The owner's brief is `docs/AUFTRAG.md` (German); "A§4" etc. refer to its sections. Fixed terms: `CLAUDE.md` table.
Code names follow that table: the broken-posture state is `stagger` (never "broken"), the item store is `stash`, a
loadout is a `build`.

## 0. Goal of the slice

One zone, six rooms with door choice, six enemy kinds, one boss with a signature weapon, playable from the hangar with
keyboard+mouse, gamepad and touch. It must answer three questions with yes (A§13.2 "Spass-Pruefung"):
1. Is switching between melee and ranged fun? (melee charges, ranged discharges)
2. Does the tear-off finisher feel good? (close-up, sparks, the part flies off, you equip it)
3. Do you want to fight the boss again?
And: 60 FPS in the stress test (120 enemies, 600 projectiles) - measured as logic step time and frame time.

Acceptance of the slice (from A§14, tested by e2e with the bot where possible):
- A new player is in combat within 60 s from the title (at most 2 taps from hangar to combat).
- Within 5 minutes he has torn a weapon arm off an elite and equipped it (first mission is scripted for this, see 4.1).
- The first boss kill yields the signature; it is usable in the same fight and visible on the body in the hangar.
- The first red legendary arrives within 15 minutes (first cache of a new save guarantees one).

Scope: frame Schemen (`shade`) only. Body from parts with runtime atlas. 2 melee + 2 ranged weapon base types with
abilities. Charge, charged shots, counter (projectile reflection + parry), posture/stagger, tear-off finisher. Rooms:
fight, elite, cache, boss. Loot: rarities normal/reinforced/rare/legendary (4 sample legends)/signature, item level,
quality, about 12 properties, field swap, simple salvage to scrap. NOT in this phase (but the contracts below already
carry them): full stash UI, workshop, archive/imprint, rank, star cores, sets, pity beyond signature, protocols,
guardians, exo-frame ult, other frames, threat levels.

## 1. Data contracts (designed for the whole game - do not shrink them)

Types live in `src/core/types/*.ts` (split by topic). Ids are English lower-case snake; display names come from i18n
keys derived from the id (`w.<base>`, `ab.<id>`, `e.<id>`, `leg.<id>`, `mk.<maker>` ...).

```ts
export type DmgType = 'energy' | 'electric' | 'kinetic' | 'explosive' | 'impact' | 'thermal' | 'corrosive';
export type Layer = 'shield' | 'armor' | 'structure';
export type StatusId = 'burn' | 'shock' | 'frost' | 'corrosion' | 'concussion' | 'hack' | 'leak';
export type Tag = 'leap' | 'whirl' | 'thrust' | 'beam' | 'projectile' | 'area' | 'field' | 'summon' | 'trap' | 'movement';
export type PrimarySlot = 'melee' | 'ranged' | 'head' | 'torso' | 'arms' | 'legs' | 'back' | 'core';
export type SecondarySlot = 'chip' | 'pump' | 'synapse' | 'coolant';
export type SlotId = PrimarySlot | SecondarySlot;
export type Rarity = 'normal' | 'reinforced' | 'rare' | 'legendary' | 'signature' | 'set' | 'ancient';
export type FrameId = 'shade' | 'breaker' | 'visor' | 'ember' | 'weaver' | 'bastion';
export type Species = 'android' | 'cyborg';
export type From = 'melee' | 'ranged' | 'ability' | 'summon' | 'status' | 'reflect' | 'finisher' | 'env';
export type RoomKind = 'fight' | 'elite' | 'cache' | 'fieldshop' | 'merchant' | 'event' | 'bounty' | 'guardian' | 'boss';
```
Hot paths use numeric indices: export `DMG_TYPES`, `LAYERS`, `STATUS_IDS`, `TAGS` as const arrays and index tables
(`LAYER_MUL` as a flat Float32Array(7*3), tags as a bitmask). Strings only in data and UI.

### 1.1 Stats
One flat record `Stats` (all numbers) and `STAT_DEFS` in `src/data/stats.ts`: `{ id, base, stack: 'add'|'mul',
fmt, scales: boolean (with item level), cap?, min?, soft?: { knee, k } }`; caps are applied once at the end of
`buildKit`. ONE read path at runtime: `stat(actor, id)` = kit stat + active buffs. Minimum set (extend, keep ids stable):
- defense: `structure`, `shield`, `armor`, `shieldRegen`, `shieldDelay`, `repair` (android: structure/s out of
  danger), `lifesteal` (cyborg), `res_<DmgType>` (cap 0.75), `dmgTaken` (mul)
- offense: `meleeDmg`, `rangedDmg`, `abilityDmg`, `critChance` (cap 0.6), `critDmg`, `attackSpeed`, `fireRate`,
  `postureDmg`, `statusPower`, `statusChance`, `dmg_<DmgType>`, `finisherDmg`, `counterDmg`, `eliteDmg`, `bossDmg`,
  conditional: `dmgVs_stagger`, `dmgVs_marked`, `dmgVs_<StatusId>`, `statusStacks_<StatusId>`
- resource: `chargeMax`, `chargeGain`, `chargeRegen`, `chargeCost` (mul), `perfectChargeMul`, `cdr` (cap 0.5),
  `ultGain`, `exoDur`
- mobility: `speed`, `dashCharges`, `dashCd`, `dashDist`, `perfectWindow`, `counterWindow`
- aim: `spread` (mul), `recoil` (mul), `aimAssist`, `range` (mul)
- summons: `summonDmg`, `summonDur`, `summonCount`, `summonInherit`
- loot: `magnet`, `creditFind`, `scrapFind`
- per trait: `tag_<Tag>_dmg`, `tag_<Tag>_cdr`

### 1.2 Scaled numbers, items, bases
```ts
/** number | by tier 1..5 | tier base plus per-rank growth (star cores: tier = stars, rank = core rank) */
export type ScaledNum = number | readonly number[] | { base: readonly number[]; perRank: number };

export interface MeleeMoves { poseClass: '1h' | '2h' | 'dual' | 'fist' | 'polearm' | 'whip';
  chain: string[];            // 5 move ids (AttackStep data); the 5th is the ender (replaceable by mastery later)
  heavy: string; launcher: string; air: string[]; slam: string; hold?: 'heavy' | 'channel' }
export interface GunDef { poseClass: 'gun1h' | 'gun2h' | 'armgun' | 'shoulder';
  mode: 'auto' | 'burst' | 'charge' | 'channel' | 'cone' | 'chain' | 'lob' | 'homing' | 'deploy'; // phase 2: auto
  rate: number; pellets: number; spread: number; bloom: number; bloomMax: number; bloomDecay: number;
  recoil: number; kick: number; dmg: number; posture: number; dmgType: DmgType;
  proj: { speed: number; life: number; r: number; pierce: number; kind: string };
  chargeCost: number; chargedMul: number;      // charged (strong) shot: cost per shot, damage multiplier
  chargeT?: number; chain?: { jumps: number; r: number }; homing?: number; cone?: { angle: number; range: number; tick: number };
  status?: { id: StatusId; chance: number; t: number }; deploy?: string }
export interface BaseDef {              // src/data/melee.ts, ranged.ts, parts.ts, cores.ts, secondary.ts
  id: string; slot: SlotId; family?: string;
  model: string;                        // art model id; makers restyle it
  mount?: 'hand' | 'forearm' | 'shoulder' | 'back';   // weapons: melee = right side, ranged = left side (or shoulder)
  stats: Partial<Stats>;                // at item level 1; scaled where STAT_DEFS says so
  abilityPool?: string[];               // weapons: 4-6 ids, a find rolls 2
  melee?: MeleeMoves; gun?: GunDef;
  exo?: string;                         // cores: fixed ExoDef id (phase 4), never rolled
  sig?: { from: string; abilities: string[]; mod?: string };   // signature base: fixed abilities (no roll) + ModDef
  mastery?: { lvl: number; ability?: string; ender?: string }[]; // phase 5
}
export interface Item {
  uid: number; base: string; slot: SlotId; maker: string; rarity: Rarity;
  gs: number;                           // item level (Gegenstandsstufe), no cap
  quality: number;                      // integer 0..100: scales ONLY base stats (lerp Q_MIN..Q_MAX)
  props: { id: string; roll: number }[];// property values come ONLY from roll 0..1 inside the range at gs
  abilities?: string[];                 // rolled from abilityPool (signature: copied from base.sig)
  legend?: { id: string; tier: number };// potency 1..5
  imprint?: { id: string; tier: number }; // phase 3; effective legend = imprint ?? legend; needs LEGENDS[id].slot === slot
  set?: string;                         // phase 3 (secondary parts)
  sockets?: number[];                   // phase 3: star-core uids, 0 = empty
  locked?: boolean; reforged?: number; seen?: boolean;
}
```
Property count by rarity (A§6): normal 1, reinforced 2, rare 3, legendary 3 + legend, signature 2 + fixed abilities,
ancient 4 + legend tier 5. `PROPS` (`src/data/props.ts`): `{ id, stat, range: [min, max] at gs 1, scales, slots, weight }`.
Rank belongs to the slot (never stored on an Item): rank r gives +2 % base stats per rank plus `RANK_BONUS[slot][floor(r/10)]`.

### 1.3 Abilities, traits, modifiers (the build engine)
```ts
export type AbilityKind = 'leap' | 'whirl' | 'thrust' | 'beam' | 'shots' | 'blast' | 'field' | 'summon' | 'trap' | 'move';
export interface AbilityParams { dmg: number; posture: number; radius: number; range: number; count: number; dur: number;
  speed: number; pull: number; knock: number; spread: number; pierce: number; tick: number; statusT: number; statusChance: number }
export type NumParam = keyof AbilityParams;
export interface AbilityDef {
  id: string; from: 'melee' | 'ranged' | 'core';
  tags: Tag[]; kind: AbilityKind; dmgType: DmgType;
  cd: number; cost: number;             // charge cost (ranged abilities > 0, melee abilities 0)
  gain?: number;                        // charge per target hit (melee abilities), capped per cast
  p: Partial<AbilityParams>; status?: StatusId; flags?: string[];
  then?: { kind: AbilityKind; p: Partial<AbilityParams>; delay?: number };
  anim: string; lock: number;
}
export interface TagMod { tag?: Tag; ability?: string; from?: 'melee' | 'ranged' | 'core';   // at least one target
  add?: Partial<Record<NumParam, ScaledNum>>; mul?: Partial<Record<NumParam, ScaledNum>>; flags?: string[] }

export type Trigger = 'meleeHit' | 'chainEnd' | 'heavyHit' | 'rangedHit' | 'crit' | 'kill' | 'dash' | 'perfect' | 'counter'
  | 'reflect' | 'stagger' | 'finisher' | 'tearoff' | 'abilityCast' | 'abilityEnd' | 'summonExpire' | 'hurt'
  | 'shieldBreak' | 'lowStructure' | 'roomStart' | 'pickup' | 'nthHit';
export type Action =
  | { a: 'beam'; dmg: ScaledNum; range: ScaledNum; type: DmgType }
  | { a: 'blast'; dmg: ScaledNum; r: ScaledNum; type: DmgType; delay?: number }
  | { a: 'bolt'; dmg: ScaledNum; type: DmgType; jumps?: ScaledNum }
  | { a: 'shots'; dmg: ScaledNum; count: ScaledNum; spread: number; type: DmgType }
  | { a: 'mine'; dmg: ScaledNum; r: ScaledNum; type: DmgType; life: number }
  | { a: 'status'; id: StatusId; t: ScaledNum; chance?: ScaledNum }
  | { a: 'mark'; dur: ScaledNum; bonus: ScaledNum; from: 'ranged' | 'melee' | 'all' }
  | { a: 'heal'; pct: ScaledNum } | { a: 'shield'; pct: ScaledNum }
  | { a: 'charge'; n: ScaledNum } | { a: 'cdCut'; s: ScaledNum; tag?: Tag }
  | { a: 'pull'; r: ScaledNum; force: ScaledNum }
  | { a: 'summon'; id: string; dur: ScaledNum; count?: ScaledNum }
  | { a: 'buff'; buff: string; dur: ScaledNum }
  | { a: 'free'; what: 'rangedAbility' | 'dash' };
export interface Cond { tag?: Tag; ability?: string; slot?: PrimarySlot; from?: From; n?: number; chance?: ScaledNum;
  icd?: number; below?: number; target?: 'stagger' | 'elite' | 'boss' | 'marked' | StatusId;
  self?: { chargeFull?: boolean; exo?: boolean; above?: number } }
export interface EffectDef { on: Trigger; cond?: Cond; do: Action }
export interface ModDef {      // ONE shape: legendary property, signature passive, frame passive, set bonus, star
  id: string;                  // core, protocol, calibration node, codex bonus
  kind: 'legend' | 'sig' | 'frame' | 'set' | 'core' | 'protocol' | 'calib' | 'codex';
  slot?: PrimarySlot;          // legends are bound to a primary slot
  tags: Tag[];                 // for stash filter, codex, wiki (required for legends)
  stats?: Partial<Record<keyof Stats, ScaledNum>>;
  tagMods?: TagMod[]; effects?: EffectDef[]; src?: string[];
}
export interface BuffDef { id: string; stats: Partial<Record<keyof Stats, ScaledNum>>; dur: number; maxStacks: number }
```
Engine rules (`src/core/mods.ts`), all binding:
- `buildKit` compiles every mod with `(tier, rank)` into `CompiledEffect { on, flat cond numbers, act (small int),
  n0..n3, icdUntil }`, indexed per trigger, and precomputes the FINAL params of the equipped abilities (base + tag
  mods). No merging, no allocation, no closures at runtime.
- Recursion guard: every hit carries `proc`. Damage caused by an effect action is `proc = 1` and fires ONLY `kill` and
  `stagger` triggers. Hard cap 64 effect executions per tick (excess dropped, counted). Test: two legends that would
  feed each other terminate.
- Buffs: fixed-size `buffs` array per actor; marks are target fields (`markT`, `markBonus`, `markFrom`).
- Text generator `describeMod(mod, tier, lang)`: one i18n template per action (`mod.a.<a>`) with named placeholders;
  a unit test renders every ModDef at tier 1 and 5 in German and English and fails on a missing placeholder. Wiki
  and tooltips use only this.
- `itemTags(item)` = union of ability tags and effective legend tags (pure; for filters).

### 1.4 Actors, damage, ability executors
- `ActorRef` = small int encoding (player, enemy idx, summon idx, env). Enemies carry a `gen` counter incremented at
  spawn; anything that remembers an enemy stores `idx + gen` (projectile owner, hit lists, homing).
- ONE damage entry: `applyDamage(w, target: ActorRef, hit: Hit): DamageResult` with a preallocated
  `Hit { attacker: ActorRef; team: 0|1; from: From; ability: number; tags: number; type: number; amount: number;
  posture: number; flags: number; proc: 0|1 }`. No `hp -=` anywhere else. All conditional multipliers (marked,
  stagger, elite, boss, status, crit, resistances) are applied only here, in this order: base x from-multiplier x
  type multipliers x conditional multipliers x crit -> resistance -> layers. It accumulates statistics `dmgBy[from]`
  (sim, training room later).
- Layers: damage hits the outermost non-empty layer with `LAYER_MUL[type][layer]`; overflow is converted back
  (`raw_left = left / mul_layer`) and continues into the next layer with that layer's multiplier.
- Ability executors are TEAM-AGNOSTIC: `cast(w, caster: ActorRef, team, ability: CompiledAbility, aimX, aimY)`; stats
  come from `casterStats(w, caster)`. The player, bosses (using their own signature), bounties (later) and hacked
  enemies run the same executors. Enemy telegraphs wrap executor calls.
- Wrecks are core entities (pooled): `Wreck { alive, def, variant, x, y, face, partMask, revived }`, created in
  `killEnemy`; `reviveWreck(w, i, hpPct)` exists (unused in phase 2).
- Slow motion: 4 request slots `{ scale, t }`, effective = min of active slots; enemy-only slow stays separate.
- Tick loop: at most 3 ticks per frame; leftover accumulator is dropped (game slows instead of spiralling).

### 1.5 Frames, enemies, zones (contracts)
```ts
export interface DashDef { kind: 'phase' | 'ram' | 'backjump' | 'trail' | 'grapple' | 'bash'; dist: number; t: number;
  iframes: number; hit?: { dmg: number; posture: number; type: DmgType; knock: number };
  trail?: { status: StatusId; dur: number }; pull?: number }
export interface FrameDef { id: FrameId; species: Species; stats: Partial<Stats>; dash: DashDef; passive: string /*ModDef*/;
  skin: string; unlock: { boss?: string; feat?: string } | null }
export interface ExoDef { id: string; dur: number; dmgTaken: number; scale: number; model: string; melee?: MeleeMoves;
  gun?: GunDef; abilities: string[] }                       // phase 4; applied as world.pushKit/popKit overlay
export interface EnemyDef { id: string; body: 'humanoid' | 'drone' | 'mech'; species?: Species;
  layers: { shield: number; armor: number; structure: number };  // multipliers of the class HP budget
  posture: number; ttk: 'normal' | 'tough' | 'elite' | 'guardian' | 'boss'; ai: string;
  wears: { slot: SlotId; pool: string[] }[];                 // bases it can wear (from the zone wear table)
  parts?: string[];                                          // PartDef ids = parts bar order (max 3 for elites)
  finisher: 'tear' | 'kill' | 'none'; mass: number; speed: number }
export interface PartDef { id: string; bit: number; wears?: SlotId;   // which worn item it carries (drops on tear)
  removes: string[];                                         // attack ids lost when torn
  weak?: { x: number; y: number; r: number; posture: number } }  // bosses: hit zone with its own posture meter
export interface BossDef { id: string; kind: 'boss' | 'guardian'; zone: string;
  phases: { at: number; attacks: string[]; abilities?: string[]; arena?: string }[];
  parts: string[]; sig: string; radio: { pre: string; post: string } }
export interface AffixDef { id: string; stats?: Partial<Record<string, number>>;
  hooks?: { spawn?: string; tick?: string; hurt?: string; death?: string; projectile?: string } }  // named fns in core/affixes.ts
export interface RuleDef { id: string; enemy?: { affixes?: string[]; stats?: Partial<Record<string, number>> };
  mission?: { eliteCount?: number }; loot?: { gsAdd?: number; rarityMul?: Partial<Record<Rarity, number>> }; world?: string }
export interface ZoneDef { id: string; gsBase: number; enemies: string[]; wear: Record<string, number>; makers: string[];
  guardian?: string; bosses: string[]; theme: string }
```
"What an enemy wears, you can have": at spawn an enemy picks a `variant` from `ENEMY_VARIANTS[kind]` (a bounded,
prebaked list generated from the zone wear table) and stores `gear: { base, maker, rarity }[]` aligned with its parts.
A drop calls `rollItem({ base, maker, minRarity, gs })`, so base and maker ALWAYS equal what was rendered; properties
are rolled at drop time. Rarity glow is a runtime tint. The world takes `rules: string[]` in its options (empty now).

### 1.6 Kit
```ts
export interface BuildDef { name: string; frame: FrameId; equip: Partial<Record<SlotId, number>>; cores: number[] }
export interface KitCtx { frame: FrameId; items: Partial<Record<SlotId, Item>>; rank: Partial<Record<PrimarySlot, number>>;
  cores: unknown[]; socketed: unknown[]; mastery: Record<string, { xp: number; ender?: string }>;
  calib: Record<string, number>; codexBonus: Partial<Stats>; protocols: string[]; rules: string[]; exo?: boolean }
```
`buildKit(ctx: KitCtx): Kit` in `src/core/kit.ts` (pure, tested). Kit = `{ frame, dash, stats, melee, gun, abilities
[up to 4 compiled], ult, effects per trigger, look: BodyLook }`. The world reads ONLY the kit. Field swap =
`world.setKit(kit)` (keeps structure ratio, charge, cooldowns of unchanged abilities). `kitPower(kit, vs)` returns
`{ dps, ehp, score }` (pure): used by the compare card arrows, the bot's item choice, the sim and later "equip best".
Empty slots are legal (the starter body is a bare prototype).

### 1.7 Loot (pure)
`src/core/loot.ts`: `rollDrop(src: DropSource, ctx: LootCtx, pity: Record<string, number>, rng): { items: ItemSeed[];
pity }`, `rollItem(spec, ctx, rng): ItemSeed` with `LootCtx { zone; gs; threat; rules: string[] }`; `ItemSeed` has no
uid (the save assigns uids on pickup). `gs = ZONES[z].gsBase + depth + THREAT_GS * (threat - 1)`. Separate rng
streams derived from the run seed: world, loot, mission. Drop rolls of a room use `Rng(hash(runSeed, roomIdx))` plus a
per-room drop counter stored in the run state (reload reproduces the same finds). Drop tables are data (the wiki and
the codex invert them). Quality: `qualityRoll(rng, rarity)` skewed (perfect 100 is very rare), in balance.ts.

### 1.8 Save (version bump, deep-merge migrate, test with a fixture)
```ts
stash: Item[];                       // all owned items incl. equipped; cap 300 counts unequipped
builds: BuildDef[];  /* 5 */  activeBuild: number;
rank: Record<PrimarySlot, number>;   // 0
starcores: { uid: number; id: string; stars: number; rank: number }[];
archive: Record<string, number>;     // legend id -> best tier
pity: Record<string, number>;        // 'legendRare', 'sig:<boss>', ...
kills: Record<string, number>; counters: Record<string, number>; unlocked: string[];
credits: number; scrap: number; blanks: number; shards: number; dust: number;
maxGs: number; threat: { max: number; cur: number };
mastery: Record<string, { xp: number; ender?: string }>; calib: { points: number; nodes: Record<string, number> };
orders: Record<string, number>; trackers: Record<string, number>; weekly: { week: string; best: number };
flags: Record<string, number>;       // firstMission, firstLegend, hints ...
nextUid: number; codex: Record<string, number>;
run: RunState | null;                // mission spec + graph + node + room seed + drop counter + bag + pools + charge
```
`migrate()` deep-merges every record with `fresh()` and drops or renames unknown ids through a `RENAMED` table in
`src/data`. Save points: room entry (full run state), every equip and pickup (debounced 1 s), and synchronously on
`visibilitychange` (hidden) and `pagehide`. The bag is unbounded during a run; at run end overflow beyond 300 is
auto-salvaged lowest first (never locked, legendary or signature items).
All meta operations are pure functions in `src/core/meta.ts`: `(save, input, rng) -> save` (pickup, equip, salvage,
finishRoom, finishRun ...), no world dependency (the 100-hour progression model in phase 6 uses them).
Mission spec: `{ zone, mode: 'campaign' | 'hunt' | 'weekly' | 'bounty', threat, orders: string[], seed }`.

### 1.9 Balance frame (`src/data/balance.ts`, single source of all numbers, A§9)
`power(gs) = 1.06^(gs-1)`, `enemyHp(class, gs, threat) = REF_DPS * TTK[class] * 1.065^(gs-1) * threatMul`. No balance
number anywhere else. Starting values (tune with the sim, keep the targets):
- Reference: melee chain DPS of a blade at equal gs = `REF_DPS` (about 24 at gs 1; blade hit 10, chain 5 hits in 1.6 s
  with step multipliers). Normal shot DPS = 60 % of that; charged shot x2.
- Kill-time targets: normal 1-3 s (class budget 2 s), tough 4 s, elite 15-25 s, guardian 45-70 s, boss 90-150 s.
- Player gs 1 with starter gear: structure 100, shield 40 (delay 4 s, then 20/s), armor 30 (restored between rooms).
- Posture: `postureMax` normal 60, tough 90, elite 110 (+25 % per previous stagger), boss part meters 220 (+25 %).
  Posture damage: chain hit 10, heavy 30, launcher 18, slam 35, air hit 8, parry x3, reflected projectile 25, normal
  shot 1 (per shot, not per pellet; scatter 6), charged shot x2, abilities by data. Hammer x2. Regeneration: after
  2.5 s without posture damage, -20 %/s. Intent: a plain blade chain kills a normal enemy BEFORE it staggers;
  staggers come from deliberate play (heavy, parry, slam, reflection, hammer). Sim target: 1-4 normal-enemy
  finishers per fight room, at least 2 tears per elite (median) for the mixed profile.
- Stagger: 3.5 s (boss 5 s), target takes +25 % damage, cannot act.
- Charge: see 2.2. Room budget: see 4.2. Drop chances: see 4.4.

## 2. Combat rules

Keep from the base: fixed tick 1/60, step order, pools, hit-stop, 5-hit chain, heavy (hold), launcher, air combo, slam,
dash with i-frames and perfect dodge, counter window, combo counter and style rank, fx queue.

### 2.1 Buttons (A§4: melee, ranged, dash, 4 abilities, ult)
Intent: `mx,my` move; `ax,ay` aim + `point,px,py` + `aimActive`; `melee` (held), `meleeP`, `meleeR`; `fire` (held),
`fireP`; `dash`; `ab1..ab4` (+ aim vectors for dragged touch casts); `ult`; `interact`; optional `launcher`, `slam`.
One rule the player can remember: TAP = fast move, HOLD = the big move of the current situation.
- Tap melee: chain 1-5. Hold melee (>= `holdT` 0.24 s) from neutral or chain step 1: heavy (charge, release).
- Hold melee during chain steps 2-4: launcher (rising hit; launches what can be launched, the player follows into the
  air only if something was launched). In the air: tap = air hits (up to 4), hold or the 5th air hit = slam.
- Extra inputs: keyboard and gamepad have separate bindable `launcher` and `slam` actions; touch: swipe up on the
  melee button = launcher, swipe down = slam.
- Priority on a melee PRESS: finisher > counter (after a perfect dodge) > chain. Finisher: only when a STAGGERED
  enemy is the current aim-assist target within `finisherRange` (40 px); the press is consumed. A staggered enemy
  that is not the target never steals the press. Test: mashing a normal enemy to death without staggering it
  produces 0 finishers.
- Ranged: hold fire. Fires in aim direction; works while moving, in the air and between chain hits. A shot does NOT
  reset or interrupt the chain: chain index and combo timer continue. Projectile origin = weapon muzzle while the
  upper body is in a ranged stance; during a melee step or a full-body animation = shoulder height, 8 px along aim.
- Two facings: `face` (legs, movement) and `aim` (upper body). Melee attacks turn both to the attack direction.
  Stance: `melee` or `ranged` = whichever was used last (decides which weapon is in the hands, see 3).

### 2.2 Charge (Ladung): melee charges, ranged discharges
`charge 0..chargeMax (100)`. Gains (x `chargeGain`): chain hit +5 for the first target, +2 per further target (max
+9 per swing); heavy +12; launcher +8; air hit +4; slam +10; parry +20; reflected projectile +10 (max +20 per swing);
tear-off finisher +25; melee ability +3 per target (max +12 per cast). Ranged hits give nothing.
- Perfect dodge: charge to max, with an internal cooldown `perfectChargeIcd` 8 s (inside it: +20). Only TELEGRAPHED
  attacks (melee windups, charges, slams, explosions, boss attacks) can trigger a perfect dodge; ordinary bullets
  passing through i-frames do not.
- Spending: ranged abilities cost 25-60 (plus a short cooldown 3-8 s); CHARGED SHOTS: while charge >= the gun's
  `chargeCost` and fire is held, every shot spends it (pulse 2 per shot, scatter 10 per shot) and deals x2 damage and
  x2 posture, with a distinct cyan-white tracer and sound; at 0 it falls back to normal shots. Setting "Ladeschuss
  automatisch" (default on); off = charge is kept for abilities.
- Melee abilities cost no charge and have cooldowns of 6-14 s.
- Mixed combo: per shot (not per pellet) 1 combo hit. "Mixed" state: within the last 4 s at least 3 melee hits AND 3
  shot hits AND 1 ability or finisher; lasts 4 s, style gain x1.5, fx `mixed`, HUD marker.
- Frame passive `shade` (android): `perfectChargeMul` 2: a perfect dodge sets charge to 2x max (overflow decays at
  10/s down to max) and the next ranged ability is free (`free` action). Androids have `repair` out of danger.
Sim targets (mixed profile): 25-40 % of damage from charged shots and ranged abilities; in a ranged-only profile at
most 35 % of all charge comes from perfect dodges.

### 2.3 Ranged
Spread and recoil differ per family (pulse: small spread growing with sustained fire; scatter: wide cone and a kick
that pushes the player back). Aim assist for touch and gamepad: snap to the nearest enemy inside a cone around the
raw aim; touch without aim input: nearest enemy in facing direction; dragging the fire control aims manually; a
swipe on the fire control switches to the next target in that direction. Touch setting "Auto-Feuer" (default off):
shoots at the assist target while no melee step is active. Own projectiles: cyan/white. Enemy projectiles: orange
with dark core and a different shape. Never the same.
Enemy guns: fire rate x0.35 of the player value, bursts of 3-5 shots after a 0.5 s laser-sight telegraph, no bloom,
no damage variance.

### 2.4 Counter
- Reflection: a melee hit frame whose arc covers an enemy projectile reflects it (team flips, speed x1.3, damage
  x `counterDmg`, homes on its shooter only if `idx + gen` still match, else flies along aim), + charge, small
  hit-stop, fx `reflect`. Lookup: linear pass over the dense active projectile list on melee hit frames only (no
  second grid). Projectile hit memory: small fixed list of the last 8 enemy `idx+gen` (no bitmask aliasing).
- Parry: a melee hit that connects with an enemy during the last 0.2 s of its melee windup (`counterWindow`) cancels
  the attack and deals x3 posture damage, fx `parry`. Unblockable attacks (different telegraph colour) cannot be
  parried.
- Perfect dodge: slow motion 0.35 for 0.6 s (enemies only), charge as in 2.2, the next melee hit is a counter (x2),
  fx `perfect`.

### 2.5 Posture, stagger and tear-off finisher (the heart, A§4)
Posture values: 1.9. At max posture: state `stagger` (fx `stagger`, slow motion 0.5 for 0.25 s, finisher prompt).
After a stagger the meter restarts at 0 with a higher max. Finishable = staggered. Nothing else.
Finisher (player state `finisher`, 0.62 s, i-frames, slow motion 0.3, camera focus request, fx `finisher`): at 0.32 s
the tear happens (fx `tearoff` with model id, direction, rarity). Enemies do not act against the player during it.
- Normal enemy (`finisher: 'tear'`): dies; the part it wears (weapon first) drops ALWAYS as an item.
- Elite: parts bar of up to 3 parts; its weapon arm is ALWAYS first. Each finisher tears the next part: 20 % of max
  structure as damage (flag `tear`), the capability goes (no gun arm -> cannot shoot, rushes; no melee arm -> weak
  punches; armour plate -> armor pool 0), the part's item drops ALWAYS (at least rare), posture restarts. The third
  tear kills. An elite that dies with parts left drops 1 worn item, at least rare.
- Boss: see 5.3 (weak points).
Torn parts are bits in `partMask`; the renderer shows the missing part. Enemies killed without a finisher: chance
drops that prefer what they wear.

### 2.6 Defense layers and damage types (A§4)
Three pools on every actor (enemies AND player): shield (regenerates after `shieldDelay`), armor, structure. Start
table: energy and electric 1.5 vs shield, 0.75 vs armor; kinetic, explosive, impact 1.5 vs armor, 0.75 vs shield;
thermal and corrosive 1.5 vs structure, 0.75 vs shield and armor; else 1.0. Fx per layer: `hitShield` (blue),
`hitArmor` (orange-brown), `hitStructure` (white), `shieldBreak`, `armorBreak`. Crits are the only roll; enemy damage
has no variance. The world records `lastHitBy` (source + attack id); the result screen shows "Zerstoert durch: ...".

### 2.7 States and combinations
Seven states on every actor as fields (stack count + one refreshed timer, no arrays): burn (thermal DoT, stacks),
shock (periodic jolt that interrupts, jumps to neighbours), frost (slow, builds up to frozen), corrosion (armor
drained, takes more), concussion (posture regen stops, +30 % posture damage taken), hack (fights for the player for a
time; elites and bosses: short disable), leak (loses % structure over time). Default sources: thermal -> burn,
electric -> shock, corrosive -> corrosion, impact/explosive -> concussion, kinetic -> leak; frost and hack come from
abilities and legends. Six combinations as data (`src/data/combos.ts`), triggered when the second state lands on a
target that has the first; both are consumed: frost+concussion = shatter, shock+corrosion = short circuit,
burn+leak = deflagration, frost+burn = thermal shock (instant stagger), shock+leak = creeping current, hack+concussion
= system crash. Fx `combo` with the id; the damage number shows the name.

### 2.8 Weapons of the slice
Numbers relative to weapon base damage. Each base has an ability pool of 4; a find rolls 2. Melee = right hand/arm,
ranged = left hand/forearm.
- melee `blade` (Klinge, energy, 1h, hand): fast chain (5 hits in about 1.6 s). Pool: whirl cut (whirl), storm thrust
  (thrust, pierces), leap strike (leap + blast), blade wave (projectile, pierce).
- melee `hammer` (Hammer, impact, 2h, hand): slow chain (5 in about 2.6 s), wide arcs, x2 posture, big hit-stop and
  shake, slam with shockwave. Pool: quake (area cone), hammer whirl (whirl with pull), leap smash (leap, concussion),
  shock field (field, electric).
- ranged `pulse` (Pulsgewehr, energy, gun1h, hand): 8 shots/s, tight spread with bloom, charge cost 2. Pool: burst
  volley (projectile fan), overload beam (beam, 1 s channel), sentry drone (summon, 8 s), stasis mine (trap, frost).
- ranged `scatter` (Schrotarm, kinetic, armgun, forearm): 1.1 shots/s, 7 pellets, wide cone, strong kick, charge cost
  10. Pool: slug blast (area cone, knockback), recoil jump (movement, i-frames, burns the start area), shrapnel mine
  (trap), dragon breath (area cone, thermal).
- core `reactor_mk1`: chargeMax 100; no ult yet (the ult button is hidden until a core has one).
- signature `shredder_fist` (Schredderfaust, boss Mahlwerk, melee, impact, fist, forearm): own chain (heavy fists),
  heavy = suction pull then grind multi-hit; fixed abilities `maelstrom` (whirl with strong pull, grind ticks) and
  `scrap_shot` (projectile burst on a cooldown, no charge cost); passive mod: kills during a whirl drop double scrap.
- 4 sample legends with potency 1-5: melee "the 5th chain hit fires a beam along aim"; legs "dash leaves a mine";
  head "crits mark the target, marked targets take +15 % ranged damage"; ranged "whirl abilities pull enemies and end
  in an explosion" (tag mod on `whirl`, scaled).
- Starter build of a new save (bare prototype, gs 1, normal rarity): blade (whirl cut, storm thrust), pulse (burst
  volley, stasis mine), reactor_mk1, no body parts (frame skeleton shows).

## 3. Body, art and runtime atlas

A technical spike is running: its report is `<scratchpad>/spike-bake/REPORT.md` with measured numbers and code to
port; where it disagrees with this section on measured facts, the spike wins; record the decision in DECISIONS.
1. Part registry `src/art/parts/`: `PART_MODELS[modelId] -> { slot, build(style): Vox, sockets, layer }`, `style =
   { maker, rarity, species, paint }`. Makers change shapes, colours and light lines; rarity adds trim and glow only.
   Explicit overlap `layer` per slot. Sockets: torso `neck, shoulderL, shoulderR, back`; pelvis `waist, hipL, hipR`;
   arms `handL, handR, elbowL, elbowR`; weapons `grip, muzzle, tip`. Phase 2: frame `shade` skeleton/skin, two makers
   (`ferrox`: heavy riveted industrial iron, rust and off-white stencils; `nivex`: smooth white-blue ceramic shells with
   thin cyan light lines), each with head, torso, arms, legs, back; weapons blade, hammer, pulse, scatter,
   shredder_fist.
2. `BodyLook = { frame, species, paint?, pattern?, parts: Record<'head'|'torso'|'arms'|'legs'|'back', { model, maker,
   rarity } | null>, melee: { model, maker, rarity, poseClass, mount } | null, ranged: {...} | null }` in
   `src/art/look.ts` (pure). Keys: `lowerKey(look)`, `upperKey(look)` (body parts + forearm-hidden flags), weapon key.
3. Three frame sets for the player:
   - LOWER (pelvis + legs): idle, run. Each frame exports `waist` = [x, y] relative to the ground anchor (includes
     bob and lean). 16 directions.
   - UPPER (torso, head, arms, back): root = torso bottom centre, no lift/lean of its own; stance sets per melee pose
     class (idle, run arms, atk1-5, heavy charge, heavy) and per ranged pose class (idle, run arms, aim, shoot). 16
     directions. Runtime position = lower anchor + lower `waist`; depth just above the lower image.
   - FULL (whole body, one image, lower hidden): dash, hurt, death, launch, air hits, slam, finisher (grab, tear,
     raise the part), cast. face = aim for their duration. 16 directions (8 if the budget needs it).
   - Twist limit: when the angle between aim and movement exceeds 100 degrees, the legs face movement + 180 degrees
     and play run reversed (backpedal).
4. WEAPONS ARE NOT BAKED INTO THE BODY. Each weapon is its own rigid model baked per (model, maker, rarity) as a small
   set of yaw (and a few pitch) angles and drawn as its own image at a per-frame grip transform exported by the body
   frames (`gripR`, `gripL` = x, y, yaw, pitch bucket, behind flag); muzzle and tip points come from the weapon
   model. The weapon of the inactive stance is drawn holstered at the back socket (forearm-mounted weapons stay on
   the arm; a forearm mount hides that forearm of the arms part). So a weapon swap needs NO body rebake and is
   instant; only head/torso/arms/legs/back swaps rebake (upper or lower half).
5. Runtime baker `src/art/bake.ts` (pure `bakeSet(look, set, anims)`, unit-testable in Node) plus a thin module Worker
   `bake.worker.ts` (`new Worker(new URL(...), { type: 'module' })`). Baking runs in the Worker; main-thread fallback
   (one render per frame) only if the Worker fails within 2 s. `renderStack` optimisations are mandatory (inverse
   rotation map per angle, bounding-box scan, outline in the same pass, grid sized per pose). Progressive order:
   idle + run, the equipped stance sets, then the full-body set. Atlas pages at most 1024x1024, uploaded one page per
   frame BEFORE the look switches; resident: current look + the one in transition. Persist baked pages (PNG blobs +
   frame JSON) in IndexedDB keyed by key + art signature. The starter look is baked at build time into the main
   atlas (the first fight never waits). While baking, keep the old look, then switch with the `equip` spark.
   `npm run bench:art` measures a full look in Node; acceptance: full look <= 1.0 s on this machine, first playable
   (idle + run + current stance) <= 1.0 s with 4x CPU throttle in Chromium. The service worker precaches every file
   in `dist/assets` (list written by a Vite closeBundle hook), so the worker chunk works offline.
6. Enemies: build-time baked from the SAME registry and rig as ONE full-body image set (8 directions, face = aim),
   variants per body maker; their weapons are the same separate weapon images. Tear states are prebaked prefix masks
   (arm missing ...) per variant: no runtime baking for enemies. Elites reuse the normal frames at scale 1.25 with a
   glow overlay. Drones and mechs stay sprite stacks; the boss stack is prebaked with its part masks. Keep enemy
   frames on at most 2 atlas pages.
7. Hangar doll: `pose()` + `renderStack()` at a free angle into a canvas, cached per (idle frame, angle of 32) for
   the current look, at most 1 new render per frame; equip clears the cache; drag or stick rotates.
8. Loot visuals: an item on the ground is its model as a small rotating stack in a light pillar in the rarity colour
   plus a shape marker (legendary diamond, signature crown; shapes also serve colour-blind players).
9. Zone look of the slice: Schrotthalde (scrap yard): rust, sand haze, daylight dust, generic scrap piles (no
   recognisable real products), conveyor belts, presses. Readability first: dark ground, bright figures.

## 4. Mission, rooms, loot flow

### 4.1 Mission
`src/core/mission.ts`: seeded layered graph from the mission spec (1.8). Phase 2: 6 rooms, 2-3 doors per step, boss
at the end; kinds fight, elite, cache, boss; door data = kind + reward preview. Designed for 10-12 rooms with a
guardian in the middle and all nine kinds.
The FIRST mission of a new save is fixed (flag `firstMission`): room 1 short fight (2 waves, about 40 s); room 2
elite (the only door): an elite gunner wearing a scatter arm, whose first part is that arm; room 3 fight (two doors
with different reward previews); room 4 cache with a guaranteed legendary (flag `firstLegend`); room 5 fight or
elite; room 6 boss. Hangar -> combat: one "Einsatz starten" button, the first room loads in <= 3 s.
Three short contextual hints in the first mission (dismiss by doing): hold = heavy; staggered enemy + melee = tear
it off; fire spends the charge that melee builds.

### 4.2 Rooms
`src/core/roomgen.ts`: closed rectangular arena per kind and zone, seeded: wall ring, entry door, 2-3 exit doors on
the far side, cover: crates (low, destructible), coolant tanks (explode: frost/explosive area), pillars (solid),
conveyor strips (push actors and loot), presses (telegraphed periodic crush zones that damage enemies too). Cover
destruction bumps `level.version`.
Room rules: doors lock; waves announced by drop pods (telegraphed landing circles, 1.2 s) or conveyor gates.
`ROOM_BUDGET` in balance.ts: fight = 3 waves x 5-7 enemies, next wave when <= 2 alive or after 12 s; elite = 1 elite
+ 2 waves x 3; target room time 45-90 s (sim check). On clear: fx `roomClear`, doors unlock and show kind icon and
reward, loose credits/scrap fly to the player, items stay with light pillars. Entering a door = standing in the door
frame for 0.6 s (fill ring) or pressing interact; short fade; everything left on the floor goes into the bag.
Death: the mission ends, all finds and credits stay (A§7), result screen with "Nochmal" (restarts the same mission
spec at room 1, one tap) and "Hangar".

### 4.3 Items in the field (field swap)
- In combat (enemies alive): standing near an item shows a compact, non-blocking card at the top centre (name,
  rarity, one-line delta from `kitPower`); interact = equip at once (0.3 s i-frames, equip spark, kit + look
  rebuilt, charge and unchanged cooldowns kept).
- After the clear (or interact hold): the full compare card (DOM, pauses): the find next to the equipped item, green/
  red arrows per stat, abilities, legend text (from `describeMod`); buttons Equip / Take / Salvage (scrap).
- Hangar (minimal in phase 2): the doll, per-slot list of owned items to equip, salvage, "salvage all normal".

### 4.4 Drops (values in balance.ts)
Normal enemy: credits/scrap; 12 % item preferring what it wears. Finisher: the worn part always. Elite: tears (at
least rare) or 1 worn item at least rare. Cache: 3 items. Boss: see 5.3. Rarity weights by source; property counts
by rarity (1.2); gs by 1.7. Sim target: a reward event (item, tear, legendary, room clear) every 20-40 s (median
<= 30 s).
Staging (A§6) runs through a staging QUEUE in core (finisher -> tear fx -> drop staging; sequential, never
overlapping; one full-screen flash per step): legendary: enemies frozen 0.4 s, red pillar, own sound, text
"LEGENDE". Signature: additionally a camera move to the drop (only when no telegraph is active within 200 px,
otherwise after the clear), text "SIGNATUR GEBORGEN", the weapon rotates in the pillar, gold crown. Reduce motion:
no camera move, text and pillar only.

## 5. Enemies, elites, boss

5.1 Six enemies (KILN factory units, readable silhouettes, every attack telegraphed): `slasher` Schlitzer (humanoid,
wears blade or hammer; melee rushes, parryable), `gunner` Schuetze (humanoid, wears pulse or scatter; keeps distance,
strafes, telegraphed bursts), `ram_drone` Brecher-Drohne (flying, telegraphed line charge, stuns itself on walls),
`shield_guard` Schildwache (front shield, turns slowly; stagger it or hit from behind; reflected shots stagger it),
`kamikaze` Kamikaze-Puppe (runs, beeps, explodes; killable early; the blast hurts enemies), `repair_drone`
Reparatur-Drohne (heals allies with a visible beam; priority target). Humanoid attacks derive from the worn base
(`ENEMY_ATTACKS[family]`), so the drop is what you saw and fought.
5.2 Elite: scale 1.25, glow, name plate with parts bar, 1 affix (phase 2 pool: shielded = regenerating shield pool;
exploding = telegraphed blast on death with visible radius; accelerated = faster windups and movement). Affixes are
`AffixDef` hooks, not only stat multipliers. German display word: "Elite-Eigenschaft".
5.3 Boss `mahlwerk` (Mahlwerk, recycler mech), arena "Schredderhalle": conveyor belts pull everything toward a
grinder mouth at the back wall (direction and speed change per phase, announced 1 s ahead by arrow lights; the
grinder damages the player AND enemies; belts never carry the player during finisher, dash or hurt states nor in
the last 0.4 s of a telegraph covering him; 1 s grace at the grinder lip with sparks).
Parts: `claw` (left shoulder joint), `hopper` (back intake; reachable from behind and during the wall-charge
expose), `shredder_fist` (right arm; the signature). Claw and hopper are FREE weak points: each has a hit zone and
its own posture meter; hits near a zone fill that meter (and damage the boss); a full meter staggers the boss with
the finisher prompt on that part. The player chooses the order. Without claw: no sweeps; without hopper: no suction
and no scrap drones. Tears drop rare parts.
Three phases (100/66/33 %, no phase skipping): P1 claw sweeps (cone), scrap lobs (aimed delayed blasts), belt surge;
P2 intake suction (pull into a frontal grind cone), scrap drones from the hopper, wall charge that leaves it exposed
on impact; P3 starts with a forced stagger (5 s) and the finisher prompt on the FIST: that tear drops the signature
(first kill guaranteed; later 25 %, guaranteed after 4 misses via `pity['sig:mahlwerk']`; otherwise the fist
shatters into scrap and shards) - the fight goes on WITHOUT the fist (shrapnel fans, belt rush, headbutt charge), so
the player equips the signature in the field and finishes the boss with it. The kill drops 1 legendary + 2 rare.
The boss uses `maelstrom` itself in P1-P2 through the shared executor (telegraphed). Radio lines before and after
(i18n; KILN orange, Null cyan). Boss music layer on top of the combat music.
5.4 Bot (`src/core/bot.ts`) plays the kit: melee to build charge, backs off to spend it (charged shots, ranged
abilities), dodges telegraphs, parries sometimes, uses heavies to stagger and takes finishers, picks doors, equips
better items by `kitPower`. Profiles: melee, ranged, mixed. It drives the simulation, `?bot`, tests and the trailer.

## 6. Controls (defaults, rebindable where the base allows)
- Keyboard + mouse: WASD move, mouse aim, left mouse melee (hold = heavy), right mouse fire (hold), Space dash, Q E
  melee abilities, R F ranged abilities, X ult, C interact (hold = full card), V launcher, B slam, Esc pause.
- Gamepad: left stick move, right stick aim (keeps the last direction), X melee, RT fire, A dash, Y B melee
  abilities, LB RB ranged abilities (the thumb stays on aim), LT interact, D-pad up launcher, D-pad down slam, L3+R3
  ult, Start pause. Rumble on hits. HUD shows pad glyphs.
- Touch (landscape): left floating stick; right: big melee button (swipe up = launcher, swipe down = slam), fire
  control (hold = fire at assist target, drag = manual aim, swipe = next target), dash, four ability buttons in an
  arc (tap = cast at the assist target, drag = manual aim with range preview, release casts), interact near loot and
  doors; ult button hidden until available. Portrait during combat: "rotate device" overlay and pause.

## 7. HUD and feel (A§10)
- HUD (DOM): three stacked bars (shield blue, armor orange-brown, structure white), charge meter at the crosshair/
  fire control and as a bar (flash when full, second ring for overflow), ability slots with cooldown and charge cost,
  combo counter with style rank and the "mixed" marker, room indicator with the mission graph strip, wave pips.
- Enemies: bars only for elites, the boss, and enemies hit in the last 2 s or targeted (layer bar + thin posture
  bar), drawn from pooled images; staggered = big finisher prompt; elite: name plate with part icons; boss: wide bar
  with phase notches and the three part icons (weak point meters).
- Impact: hit-stop 30-60 ms on heavy hits, shake by weight (setting), layer-coloured sparks, flying parts and
  coolant, wrecks stay, debris.
- Tear-off moment: camera zoom to the pair, metal tearing sound, spark shower, the part spins away with its pillar.
- Epilepsy safety: at most 3 full-screen flashes per second; "reduce motion" respected.
- Sound hooks for every new fx event (synth, per weapon family, rarity stingers).

## 8. Performance (A§3)
Target 60 FPS on a mid-range phone with 120 enemies, 600 projectiles, particles.
- Logic: free-list pools with dense active lists, no closures or allocations in the step; a unit test measures the
  headless step with 120 enemies + 600 projectiles (budget: mean under 2 ms on this machine); `scripts/smoke.ts`
  prints mean and worst step.
- Render rules: projectile lights at most 24 per frame (nearest to the player); enemy bars as in 7; particle pool 700
  on touch devices, dense alive list; quality tier on touch (bloom 2 steps at half resolution, no chroma).
- `?stress`: 120 enemies and 600 projectiles alive, the player immune, shows step ms, frame ms, ticks per frame.
  Playwright stress test with CDP CPU throttling x4 at 932x430 reports p95 frame ms and step ms (software GL only
  reports; it does not gate).

## 9. Simulation and metrics of the slice
`npm run sim` (room level, full world + bot, fixed seeds, profiles melee/ranged/mixed) reports: kill times per class
against the targets, deaths, share of melee / shots / charged shots / abilities in damage, charge sources,
finishers per room, tears per elite, seconds between reward events, room time, time to first tear / first legendary
/ signature, boss fight time. These numbers go into the phase report next to the screenshots.

## 10. Tests required in phase 2 (Vitest unless noted)
Damage layers and overflow; type table; charge gains, costs, charged shots, perfect-dodge cooldown; reflection,
parry, perfect dodge; posture, stagger, finisher priority ("mash = 0 finishers"); tear always drops and base/maker
equal the worn gear; elite at least rare; first signature guaranteed and pity after 4 misses; kit build and field
swap; modifier engine (each action, recursion guard, describeMod in both languages); loot determinism per room seed;
save migrate with fixture; mission graph (first mission fixed, later seeded); step-time budget; terms and "no sharp
s" test stays green; e2e: title -> combat, first tear + equip by the bot within 300 s of game time, stress run.
