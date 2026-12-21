/**
 * Laufzeit-Objekte der Welt. Alle Gegner, Geschosse, Flächen, Wracks und Beute liegen in festen Pools
 * (keine Speicheranforderung im Spiel). Jeder Akteur hat drei Abwehr-Schichten: Schild, Panzer, Struktur.
 * Die Spielerfigur liest ihre Werte nur aus dem Kit (src/core/types/kit.ts).
 */
import type { ItemSeed, FoeDef as EnemyDef, EnemyAttack, AffixId, BossDef, AttackStep, Kit, KitGun, KitMelee, Stats, GearRef, ActorRef, Wreck as WreckT, CompiledAbility } from './types';
import { BUFF_SLOTS, PROJ_HIT_MEMORY } from '../data/balance';
import type { CombatProfile } from '../data/enemies';
import type { BossRt } from './bossrt';

export type PState =
  | 'move' | 'attack' | 'heavyCharge' | 'heavy' | 'launcher' | 'air' | 'airAttack' | 'slam' | 'dash' | 'skill' | 'hurt'
  | 'dead' | 'finisher' | 'victory' | 'jet';

/** Anzahl der sieben Zustände (STATUS_IDS) */
export const N_STATES = 7;

export class Player {
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  r = 5;
  /** Beine (Bewegung) */
  face = 0;
  /** Oberkörper (Zielen) */
  aim = 0;
  /** Haltung des Oberkörpers: 0 Nahkampf, 1 Fernkampf (was zuletzt benutzt wurde) */
  stance: 0 | 1 = 0;
  /** Ausrüstung (einzige Quelle der Werte) */
  kit!: Kit;
  /** Wirksame Werte = Kit-Werte + Verstärkungen (neu berechnet, wenn sich etwas ändert) */
  stats!: Stats;
  /** Drei Schichten */
  shield = 0; shieldMax = 0;
  armor = 0; armorMax = 0;
  structure = 100; structureMax = 100;
  /** Zeit seit dem letzten Schaden (Schild-Verzögerung, Reparatur ausser Gefahr) */
  dmgT = 99;
  get hp(): number { return this.structure; }
  get maxHp(): number { return this.structureMax; }
  state: PState = 'move';
  st = 0;
  /** Aktueller Hieb (Daten) und Index in der Kette */
  step: AttackStep | null = null;
  chainIdx = -1;
  chainGrace = 0;
  hitIdx = 0;
  swing = 0;
  airHits = 0;
  /** In diesem Hieb hochgeschleudert (der Hieb springt hinterher) */
  launched = false;
  /** Unverwundbar bis (Echtzeit) */
  iframes = 0;
  dashCharges = 2;
  dashRecharge = 0;
  dashT = 0;
  dashDx = 0; dashDy = 0;
  dashSx = 0; dashSy = 0;
  /**
   * Düsenflug (E-078): Balken 0..JET.fuel, Haltezeit des Ausweichen-Knopfs, ein Start je Halten, Flugzeit, Richtung
   * des Strahls, sinkt (losgelassen oder leer), Flug läuft (auch während eines Luftschlags), Takt des Strahls,
   * Düsenart (JET_KINDS-Index) aus dem Bau und aus einem abgerissenen Rücken (-1 = keiner, gilt bis zum nächsten Raum)
   */
  jet = 0;
  dashHold = 0;
  jetArmed = true;
  jetT = 0;
  jetDx = 1; jetDy = 0;
  jetFall = false;
  jetting = false;
  jetTick = 0;
  jetKind = 0;
  jetKindTorn = -1;
  /** Flüge in diesem Raum (Hinweis, Tests), Blitzbögen (Tests: höchstens 3 je s) */
  jets = 0;
  jetArcs = 0;
  /** angekündigter Angriff in Reichweite (Perfekt-Ausweichen beim Dash-Start) */
  threat = 0;
  threatRef: ActorRef = -1;
  /** Zeitlupe nur für Gegner nach Perfekt-Ausweichen (Restzeit) */
  overclock = 0;
  /** Sperre gegen doppeltes Perfekt-Ausweichen (Echtzeit) und interne Abklingzeit der vollen Ladung (Weltzeit) */
  perfectLock = 0;
  /** dash number (dashes) of the last perfect dodge: one perfect dodge per dash at most */
  perfectDash = -1;
  perfectIcdUntil = -99;
  /** Konter bereit (Restzeit) und gegen wen */
  counter = 0;
  counterRef: ActorRef = -1;
  /** Ladung 0..chargeMax (über max nur nach Perfekt-Ausweichen, baut dann ab) */
  charge = 0;
  /** in diesem Hieb gewonnene Ladung (Deckel je Hieb) und reflektierte Ladung */
  swingGain = 0; swingReflect = 0;
  /**
   * Schusswaffen je Hand (Teil 2.2, 0 rechts, 1 links): Abklingzeit und Streuung durch Dauerfeuer; Rückstoss
   * (Darstellung) und Schuss-Zähler gelten für beide. fireMask: Bits der Hände, deren Fernkampf-Taste gehalten wird.
   */
  readonly gunCd = new Float64Array(2);
  readonly gunBloom = new Float64Array(2);
  fireMask = 0;
  recoil = 0; shotId = 0;
  /** Fähigkeiten: Abklingzeit je Knopf, Sperre des laufenden Wirkens (s), Abklingkürzung je Merkmal (Kit), Zahl der Einsätze */
  readonly abCd = new Float32Array(4);
  lockT = 0;
  readonly tagCdr = new Float32Array(10);
  abilityCasts = 0;
  /** Die sieben Zustände (STATUS_IDS): Restzeit, Stapel, Stärke (Grundschaden), Takt */
  readonly stT = new Float32Array(N_STATES);
  readonly stN = new Uint8Array(N_STATES);
  readonly stV = new Float32Array(N_STATES);
  stTick = 0;
  /** Verstärkungen (feste Plätze): Index in BUFFS (-1 frei), Restzeit, Stapel */
  readonly buffId = new Int16Array(BUFF_SLOTS).fill(-1);
  readonly buffT = new Float32Array(BUFF_SLOTS);
  readonly buffN = new Uint8Array(BUFF_SLOTS);
  combo = 0;
  comboT = 0;
  style = 0;
  rank = 0;
  /** letzte vier Hiebe (Wiederholung mindert Stil) */
  readonly lastMoves: string[] = ['', '', '', ''];
  lastMoveI = 0;
  heavyHold = 0;
  /** Aufladung des schweren Hiebs 0..1 */
  heavyK = 0;
  /** Der Druck, der den laufenden Hieb gestartet hat, wird noch gehalten (Halten = grosser Hieb) */
  pressHeld = false;
  /** Tempo-Faktor der Hiebe (Nahkampf der aktiven Hand: speed / attackSpeed) */
  stepK = 1;
  /**
   * Zwei Hände (Zielbild R1, combat/hands.ts): Nahkampf der aktiven Hand (mw, Hand mHand) und Fernkampfwaffe der
   * zuletzt feuernden Hand (gw, Hand gHand). pendHand = Hand des letzten Nahkampf-Drucks; sie wird aktiv, wenn der
   * nächste Hieb beginnt (ein laufender Hieb trifft mit seiner Waffe zu Ende). fireHeld = Taste der linken Hand im
   * letzten Schritt.
   */
  mw: KitMelee | null = null;
  gw: KitGun | null = null;
  mHand = 0; pendHand = 0; gHand = 1;
  /**
   * Teil 2.3 (R3): nextHand = Hand eines zweiten Drucks, der kam, während ein Druck noch im Puffer wartete (Puffer je
   * Hand; -1 keiner; er folgt auf den Hieb des ersten Drucks, ein Dash verwirft ihn). swapped = die Kette wechselte die Hand, der nächste Hieb läuft schneller
   * (HAND_SWAP); handSwaps zählt die Wechsel.
   */
  nextHand = -1; swapped = false; handSwaps = 0;
  fireHeld = false;
  /** Schuss-Nummer, deren Treffer schon für Kombo und Haltung zählte (je Schuss, nicht je Schrotkugel) */
  shotHit = -1;
  /** nächste Fernkampf-Fähigkeit kostenlos (Rahmen-Passiv shade nach Perfekt-Ausweichen) */
  freeRanged = false;
  /** Ladung, die Ladeschüsse verbraucht haben (Simulation) */
  chargeSpent = 0;
  /** Vorberechnete Kit-Werte für den heissen Pfad (setKit): Bonus je Schadensart, je Merkmal, Widerstand, gegen Zustand */
  readonly dmgTypeAdd = new Float32Array(7);
  readonly tagAdd = new Float32Array(10);
  readonly resType = new Float32Array(7);
  readonly vsState = new Float32Array(7);
  /** Laufende Fähigkeit (Darstellung) und die Hand ihrer Waffe (0 rechts, 1 links, -1 keine) */
  skillAnim = '';
  skillHand = -1;
  /** Ziel (Hieb, Finisher) */
  targetRef: ActorRef = -1;
  /** Finisher: Ziel, belegter Zeitlupen-Platz, Abriss erfolgt */
  finSlot = -1; finDone = false;
  /** last mode used (0 none, 1 melee hit, 2 shot) and its time; switches = discharges so far (fx 'switch', E-048) */
  lastMode = 0; modeT = -99; switches = 0;
  /**
   * charge cycle (E-048): s left until ranged stance after the last melee step; loaded = the bar was full and still
   * holds a strong round (GELADEN until LEER); strongRun = a discharge is running (its first strong round gave fx
   * 'switch', its end gives fx 'dry'); trigger = the latest fire press came after the latest melee press (a fire
   * button held from before a chain and carried out of it fires no strong rounds); fireWas = fire held in the last tick
   */
  meleeLock = 0; loaded = false; strongRun = false; trigger = true; fireWas = false;
  /** ENTLADEN is armed: the bar became full (GELADEN) or refilled past DISCHARGE_ARM after it was empty */
  armed = false; emptied = true;
  /** the running finisher is the short one (normal enemy, FINISHER_SHORT) */
  finShort = false;
  /**
   * tear-off choice (Teil 2.4): the choice runs (the tear waits), the parts on offer (index into prof.parts), the
   * marked card, the chosen part (-1 = first in the list), end of the choice (real time), its slow motion slot
   */
  pickOn = false; readonly pickParts: number[] = []; pickSel = 0; pickPart = -1; pickUntil = 0; pickSlot = -1;
  hurtT = 0;
  /** Mischkampf: Zeitstempel der letzten Nahkampf-, Schuss- und Fähigkeits-Treffer, Restzeit des Zustands */
  readonly mixMelee = new Float32Array(4).fill(-99);
  readonly mixShot = new Float32Array(4).fill(-99);
  readonly mixAbility = new Float32Array(2).fill(-99);
  mixI = 0; mixJ = 0; mixK = 0;
  mixedT = 0;
  /** Statistik für Wertung, Simulation und Erfolge */
  dmgTaken = 0; hitsTaken = 0; perfects = 0; finishers = 0; tears = 0; staggers = 0; maxCombo = 0; kills = 0; launches = 0; airHitsTotal = 0;
  styleTotal = 0; parries = 0; reflects = 0; shots = 0; chargedShots = 0;
  dashes = 0; counters = 0;
  /** Ladung nach Quelle (Simulation): 0 Nahkampf, 1 Perfekt-Ausweichen, 2 Parade/Reflexion, 3 Finisher, 4 Fähigkeit */
  readonly chargeBy = new Float64Array(6);
  /** Teil 2.3 (R4): Ladung, die der Schuss Nummer n beim ersten Treffer gibt (Index n & 15; 0 = Schuss von der Schulter oder starke Kugel) */
  readonly shotGain = new Float32Array(16);
  /** Teil 2.3 (R4): geladene schwere Hiebe (Zählung) */
  heaviesCharged = 0;
  /** der laufende schwere Hieb entlädt die Ladung (R4) */
  heavyCharged = false;
}

export class Enemy {
  alive = false;
  idx = 0;
  /** Erzeugungszähler des Platzes (ActorRef) */
  gen = 0;
  ref: ActorRef = -1;
  def!: EnemyDef;
  prof!: CombatProfile;
  /** attacks of this enemy: worn weapon (ENEMY_ATTACKS) + kind intrinsic; index = bit in `disabled` */
  attacks: readonly EnemyAttack[] = [];
  /** holds one of the world's attack tokens (attacks the player now) */
  token = 0;
  /** render scale (figureScale, src/data/figures.ts) and elite glow; generated elite name (word indices, eliteNameKeys) */
  scale = 1; glow = false; nameA = 0; nameB = 0;
  /** front shield still mounted (shield_guard until its shield arm is torn) */
  guard = false;
  /** head torn: no aim tracking during windups */
  blind = false;
  /** charge torn: the kamikaze cannot explode any more */
  disarmed = false;
  /** next beep (kamikaze), next heal tick (repair drone) */
  beepT = 0;
  /** affix multipliers (accelerated): windup and cooldown */
  windMul = 1; cdMul = 1;
  /** windup of the running attack (s, >= TELEGRAPH_MIN), hits done and time to the next hit of a multi-hit attack */
  wind = 0; shots = 0; shotT = 0;
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  r = 6;
  face = 0;
  /** Drei Schichten */
  shield = 0; shieldMax = 0;
  armor = 0; armorMax = 0;
  structure = 1; structureMax = 1;
  /** Struktur fällt nicht unter diesen Wert (Boss-Phasen) */
  floor = 0;
  /** Schadensminderung 0..1 (Boss: Phasenwechsel, Panzerung) */
  dmgRed = 0;
  /** Zeit seit dem letzten Schaden (Schild lädt nach) */
  dmgT = 99;
  get hp(): number { return this.structure; }
  get maxHp(): number { return this.structureMax; }
  /** Anteil aller drei Schichten 0..1 (Leisten, Boss-Phasen) */
  get poolFrac(): number { const m = this.shieldMax + this.armorMax + this.structureMax; return m > 0 ? (this.shield + this.armor + this.structure) / m : 0; }
  /** Haltung: Wert, Maximum, Grundmaximum, Zeit seit dem letzten Haltungsschaden */
  posture = 0; postureMax = 0; postureBase = 0; postureT = 99;
  /** Taumel (Haltung gebrochen): Restzeit, Anzahl bisher */
  staggerT = 0; staggers = 0;
  /** kurzes Zucken nach einem Treffer (kein Taumel) */
  flinch = 0;
  /** abgerissene Teile (PartDef.bit), Zahl der Abrisse, getragene Ausrüstung, Variante, gesperrte Angriffe (Bit je Index) */
  partMask = 0; tears = 0;
  /** index (prof.parts) of the part torn last, -1 none (render: the flying part image) */
  lastTorn = -1;
  gear: readonly GearRef[] = [];
  variant = 0;
  disabled = 0;
  speed = 1;
  affixes: AffixId[] = [];
  elite = false;
  state = 'idle';
  st = 0;
  atk = 0;
  atkCd = 0;
  tx = 0; ty = 0;
  /** Warnfläche des laufenden Angriffs (Index im Flächen-Pool, -1 keine) */
  tel = -1;
  /** Steuerung: betäubt, verlangsamt; geerbter Schock-Takt und Überladung (Zustände der Vorgänger-Stufe) */
  stun = 0; slow = 0; shock = 0; shockTick = 0; overload = 0;
  /** Die sieben Zustände: Restzeit und Stapel (Index STATUS_IDS) */
  readonly stT = new Float32Array(N_STATES);
  readonly stN = new Uint8Array(N_STATES);
  /** Stärke je Zustand (Grundschaden des auslösenden Treffers x statusPower), Takt von Brand/Blutung/Schock/Hack */
  readonly stV = new Float32Array(N_STATES);
  stTick = 0; hackTick = 0;
  /** Fähigkeit: Sperre nach dem Wirken, angekündigte Fähigkeit (Ausholen), Restzeit, Zielpunkt */
  castT = 0;
  castAb: CompiledAbility | null = null;
  castWind = 0; castX = 0; castY = 0;
  /** Markierung: Restzeit, Bonus, gegen welche Quelle (MARK_FROMS) */
  markT = 0; markBonus = 0; markFrom = 2;
  /** Jonglieren in der Luft */
  juggle = 0;
  smashed = false;
  homeX = 0; homeY = 0; homeFace = 0;
  lastSwing = -1;
  flash = 0;
  spawnT = 0;
  /** Weltzeit des letzten Treffers (Leisten, Finisher-Anzeige) */
  hitT = -9;
  /** letzter Angreifer */
  lastAtt: ActorRef = -1;
  /** Freie Zahlen für die KI */
  a = 0; b = 0; c = 0;
  phaseOut = 0;
  /** Boss-Daten */
  boss: BossDef | null = null;
  /** boss runtime (weak point meters, phase, attack, belts): src/core/bossrt.ts */
  bossRt: BossRt | null = null;
  bossPhase = 0;
  bossAtk = 0;
  reset_(): void {
    this.z = this.vz = this.vx = this.vy = 0; this.stun = this.shock = this.slow = this.overload = 0; this.shockTick = 0;
    this.stT.fill(0); this.stN.fill(0); this.stV.fill(0); this.stTick = 0; this.hackTick = 0;
    this.castT = 0; this.castAb = null; this.castWind = 0; this.markT = 0; this.markBonus = 0; this.markFrom = 2;
    this.flinch = 0; this.juggle = 0; this.smashed = false; this.flash = 0; this.spawnT = 0;
    this.a = this.b = this.c = 0; this.phaseOut = 0; this.boss = null; this.bossRt = null; this.bossPhase = 0; this.bossAtk = 0; this.affixes = []; this.elite = false;
    this.state = 'idle'; this.st = 0; this.atk = 0; this.atkCd = 0; this.lastSwing = -1; this.hitT = -9; this.tel = -1;
    this.posture = 0; this.postureT = 99; this.staggerT = 0; this.staggers = 0; this.partMask = 0; this.tears = 0; this.lastTorn = -1; this.disabled = 0;
    this.floor = 0; this.dmgRed = 0; this.dmgT = 99; this.lastAtt = -1; this.gear = []; this.variant = 0;
    this.attacks = []; this.token = 0; this.scale = 1; this.glow = false; this.nameA = this.nameB = 0; this.guard = false; this.blind = false; this.disarmed = false; this.beepT = 0; this.windMul = 1; this.cdMul = 1; this.wind = 0; this.shots = 0; this.shotT = 0;
  }
}

/**
 * Geschoss. kind trennt die Darstellung: eigene Schüsse ('shot', 'charged'), reflektierte ('reflect'),
 * Fähigkeiten ('wave'), Gegner ('bolt', 'orb', 'laser' ...). Nie dieselbe Form für Freund und Feind.
 */
export type ProjKind = 'bolt' | 'laser' | 'wave' | 'bomb' | 'ring' | 'plasma' | 'orb' | 'shot' | 'charged' | 'reflect';
export class Proj {
  alive = false;
  idx = 0;
  kind: ProjKind = 'bolt';
  x = 0; y = 0; vx = 0; vy = 0; z = 6;
  r = 3;
  /** Schaden und Haltungsschaden je Treffer (Grundwert vor Werten des Schützen), Schadensart, Quelle (FROMS) */
  dmg = 0; posture = 0; type = 0; from = 1;
  /** HF-Bits, die der Treffer trägt (Ladeschuss ...) */
  flags = 0;
  knock = 0;
  status = -1; statusT = 0; statusChance = 0;
  life = 0;
  t = 0;
  /** 0 Gegner-Geschoss, 1 Spielerseite */
  team = 0;
  pierce = 0;
  color = 0;
  data = 0;
  /** Schütze und Zielsuche (ActorRef; Zielsuche nur, wenn idx und gen noch stimmen) */
  owner: ActorRef = -1;
  home: ActorRef = -1;
  /** Schuss-Nummer (Combo zählt je Schuss, nicht je Schrotkugel) */
  shot = 0;
  /** Fähigkeit: Merkmale (Bitmaske), Index, ABILITY_FLAGS, Effekt-Treffer (proc) */
  tags = 0; ability = -1; abFlags = 0;
  /** weapon family (MASTERY_FAMILIES index), see Hit.fam */
  fam = -1;
  proc: 0 | 1 = 0;
  /** Trefferliste der letzten Gegner (ActorRef), kein Bitmasken-Aliasing */
  readonly hits = new Int32Array(PROJ_HIT_MEMORY);
  nHit = 0;
  tx = 0; ty = 0;
}

export type AreaKind =
  | 'tornado' | 'magnet' | 'bolt' | 'storm' | 'mine' | 'telegraph' | 'blast' | 'trail' | 'ring';
export class Area {
  alive = false;
  idx = 0;
  kind: AreaKind = 'blast';
  x = 0; y = 0; r = 10;
  vx = 0; vy = 0;
  t = 0;
  life = 1;
  dmg = 0;
  team = 1;
  tick = 0;
  pull = 0;
  /** Freie Zahlen / Merker */
  a = 0; b = 0;
  flags = 0;
  color = 0;
  /** Index des Gegners (Warnflächen, Blitzziel) oder -1 */
  owner = -1;
  /** Form der Warnanzeige: 0 Kreis, 1 Linie (a = Winkel, b = Länge), 2 Kegel */
  shape = 0;
}

/** Trugbild (Beschwörungen späterer Stufen) */
export class Ghost {
  alive = false;
  x = 0; y = 0; face = 0;
  life = 0;
  max = 0;
  mode = 0;
  anim = 'dash';
  t = 0;
  hitCd = 0;
  clone = false;
  dmg = 0;
}

export type PickupKind = 'credits' | 'scrap' | 'hp';
export class Pickup {
  alive = false;
  kind: PickupKind = 'credits';
  x = 0; y = 0; z = 0; vz = 0; vx = 0; vy = 0;
  v = 1;
  t = 0;
  /** vom Magnet erfasst: fliegt der Spielerfigur bis zum Einsammeln nach */
  pull = false;
}

/** Gegenstand im Feld (design 4.3): trägt einen ItemSeed (ohne uid), bleibt liegen bis zum Aufheben */
export class FieldItem {
  alive = false;
  seed: ItemSeed | null = null;
  x = 0; y = 0; z = 0; vz = 0;
  /** Sekunden seit dem Fallen */
  t = 0;
}

/** Wrack eines zerstörten Gegners (bleibt liegen, reviveWreck kann es später wiederbeleben) */
export class Wreck implements WreckT {
  alive = false;
  def = '';
  variant = 0;
  x = 0; y = 0; face = 0;
  partMask = 0;
  revived = false;
  /** Weltzeit der Entstehung (ältestes wird ersetzt) */
  t = 0;
}

/**
 * Wunsch nach Beute, den die Beute-Schicht später abholt (world.dropQ). Kein Würfeln hier: nur Quelle, Ort,
 * Gegnerart, getragene Ausrüstung (geteilte, unveränderliche Liste der Variante), Index des Teils und Mindestseltenheit.
 */
export type DropKind = 'enemy' | 'tear' | 'eliteDeath' | 'bossTear' | 'boss';
export class DropReq {
  kind: DropKind = 'enemy';
  x = 0; y = 0;
  /** EnemyDef id und Klasse */
  enemy = '';
  ttk = 'normal';
  elite = false;
  /** getragene Ausrüstung und Index des abgerissenen Teils (-1 = ganze Liste, die Beute wählt) */
  gear: readonly GearRef[] = [];
  gearIdx = -1;
  /** abgerissene Teile beim Tod (eliteDeath: nur Übriges fällt) */
  partMask = 0;
  /** world time from which the loot layer may roll it (a torn part lands after its flight, TEAR_LAND.delay) */
  at = 0;
  /** bossTear: torn part id and whether it is the signature tear */
  part = '';
  sig = false;
  /** Weltzeit */
  t = 0;
}
