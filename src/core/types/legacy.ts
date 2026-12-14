/**
 * Geerbte Datentypen (Geruest aus dem Vorgaenger). Bleiben, bis die Ketten der Phase 2 sie ersetzen.
 * Namen, die mit den neuen Vertraegen kollidieren, tragen das Praefix Legacy (LegacyStatusId, LegacyEnemyDef,
 * LegacyBossDef). Neue Arbeit nutzt die Vertraege aus ./ids, ./stats, ./items, ./mods, ./actors, ./kit, ./combat.
 */

/** Alte Status-Ids. Abgleich mit den sieben Zustaenden: siehe ./ids (StatusId, ControlId). */
export type LegacyStatusId = 'stun' | 'shock' | 'overload' | 'slow' | 'marked';

/** Ein Hieb der Kette (oder Sonderhieb) */
export interface AttackStep {
  anim: string;
  /** Dauer in s */
  dur: number;
  /** Zeitpunkte der Treffer (s ab Beginn) */
  hits: number[];
  range: number;
  /** Öffnungswinkel in Grad (360 = rundum) */
  arc: number;
  /** Schadensfaktor auf den Grundschaden der Nahkampfwaffe */
  dmg: number;
  /** Vorwärtsbewegung in px über die ersten 40 % */
  lunge: number;
  knock: number;
  /** Zeit, die getroffene Gegner taumeln */
  stagger: number;
  /** Hitstop in s */
  stop: number;
  shake: number;
  /** Hochschleudern (Anfangsgeschwindigkeit nach oben) */
  launch?: number;
  /** Zu Boden schmettern */
  smash?: boolean;
  /** Ab hier (Anteil der Dauer) darf der nächste Hieb folgen */
  chainAt?: number;
  /** Statuseffekt mit Wahrscheinlichkeit */
  status?: { id: LegacyStatusId; chance: number; t: number; v?: number };
  /** Haltungsschaden des Hiebs (Phase 2, Werte aus POSTURE_DMG); fehlt = POSTURE_DMG.chain */
  posture?: number;
}

/** Nahkampfwaffe: Grundwerte und alle Hiebe (5er-Kette, schwer, Hochschleudern, Luft, Stampfer) */
export interface MeleeDef {
  id: string;
  /** Grundschaden eines Hiebs */
  dmg: number;
  /** Tempo-Faktor der Hiebe (1 = normal, < 1 schneller) */
  speed: number;
  /** Reichweite-Faktor */
  reach: number;
  crit: number;
  /** Farbe der Hiebspur (0xRRGGBB) */
  color: number;
  chain: AttackStep[];
  heavy: AttackStep;
  launcher: AttackStep;
  slam: AttackStep;
  air: AttackStep;
}

export type EnemyAi =
  | 'swarm' | 'melee' | 'charger' | 'ranged' | 'sniper' | 'bomber' | 'shield' | 'mech' | 'splitter' | 'turret'
  | 'relay' | 'healer' | 'golem' | 'dropper' | 'sonic' | 'dummy';

export type EnemyAttackKind = 'melee' | 'shot' | 'burst' | 'laser' | 'charge' | 'explode' | 'slam' | 'ring' | 'bomb' | 'dashcut' | 'cone';
export interface EnemyAttack {
  kind: EnemyAttackKind;
  windup: number;
  range: number;
  cd: number;
  dmg: number;
  /** Projektile, Ringgrösse, Laserdauer … */
  n?: number;
  speed?: number;
  r?: number;
  /** Nicht parierbar (andere Warnfarbe), Phase 2 */
  unblockable?: boolean;
  /** Attack id (PartDef.removes; ENEMY_ATTACKS key or kind intrinsic id) */
  id?: string;
  /** half opening angle of melee arcs and cones (rad) */
  arc?: number;
  /** time between the hits of a multi-hit attack (double slash, burst) in s */
  gap?: number;
  /** damage type index (DMG_TYPES) of the hit against the player's layers */
  type?: number;
  /** blast also hurts other enemies (kamikaze) */
  friendly?: boolean;
}

export interface LegacyEnemyDef {
  id: string;
  ai: EnemyAi;
  hp: number;
  speed: number;
  r: number;
  mass: number;
  /** Rüstung: Schaden × (1 − armor) */
  armor: number;
  /** Standfestigkeit: Treffer unterhalb lassen ihn nicht taumeln */
  poise: number;
  attacks: EnemyAttack[];
  /** Fliegt (kann nicht hochgeschleudert werden, schwebt) */
  fly?: boolean;
  /** Frontschild: nur von hinten oder betäubt verwundbar */
  shield?: boolean;
  /** Sichtweite (stehende Geschütze) */
  sight?: number;
  /** Grafik: Sprite-Stack-Modell oder Figur */
  art: string;
  /** Darstellung als Figur (8 Richtungen) statt Stack */
  humanoid?: boolean;
  xp: number;
  credits: number;
  /** Zerfällt beim Tod in diese Gegner */
  splitInto?: { id: string; n: number };
  /** Rolle im Kodex */
  role: string;
  /** Höhe über dem Boden (Darstellung, Fliegen) */
  hover?: number;
  boss?: boolean;
}

/** Elite-Eigenschaften (phase 2 pool, src/data/elites.ts) */
export type AffixId = 'shielded' | 'exploding' | 'accelerated';

export type BossAttackKind =
  | 'sweep' | 'ring' | 'spiral' | 'aimed' | 'charge' | 'slam' | 'summon' | 'beam' | 'mines' | 'teleport' | 'rain'
  | 'dashChain' | 'lanes' | 'grab' | 'nova' | 'laserGrid' | 'shieldUp';
export interface BossAttack {
  kind: BossAttackKind; windup: number; n?: number; dmg: number; r?: number; speed?: number; summon?: string;
  /** Danach verwundbar (Sekunden ohne Panzerung) */
  expose?: number;
}
export interface BossPhase { below: number; speed: number; attacks: BossAttack[]; pause: number; }
export interface LegacyBossDef {
  id: string;
  hp: number;
  r: number;
  art: string;
  phases: BossPhase[];
  credits: number;
  scrap: number;
  music: 'boss';
  /** Grundpanzerung (Schaden × (1 − armor)); verwundbar nach bestimmten Angriffen */
  armor: number;
  /** Bevorzugter Abstand zum Spieler (0 = steht still) */
  range: number;
  /** Darstellung als Figur (statt Stack) */
  humanoid?: boolean;
}
