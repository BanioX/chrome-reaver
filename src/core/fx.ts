/**
 * Ereignisse der Logik für Darstellung und Ton (Treffer, Hieb, Zerfall, Dash …) in einem Ringpuffer.
 * Die Logik schreibt, die Darstellung liest einmal pro Bild. Keine Speicheranforderungen im Spiel.
 */
export type FxType =
  | 'slash' | 'hit' | 'crit' | 'kill' | 'cut' | 'shatter' | 'dash' | 'perfect' | 'afterimage' | 'ghostBoom'
  | 'launch' | 'slam' | 'land' | 'hurt' | 'block' | 'spark' | 'arc' | 'chain' | 'explode' | 'shot' | 'telegraph'
  | 'spawn' | 'status' | 'heal' | 'pickup' | 'itemDrop' | 'equip' | 'skill'
  | 'finisher' | 'boss' | 'phase' | 'text' | 'combo'
  | 'shield' | 'emp' | 'beam' | 'quake' | 'deathPlayer' | 'step'
  // phase 2 combat core: layers, posture, counter, finisher, mixed combo
  | 'hitShield' | 'hitArmor' | 'hitStructure' | 'shieldBreak' | 'armorBreak' | 'stagger' | 'tearoff' | 'reflect'
  | 'parry' | 'mixed'
  // charge cycle (E-048), at the player: 'loaded' = GELADEN (the bar reached full), 'switch' = ENTLADEN (the first
  // strong round of a discharge; v = bar share before it, k 'ranged'; until E-048 it marked every change of mode),
  // 'dry' = LEER (a running discharge found the bar empty)
  | 'loaded' | 'switch' | 'dry'
  // two hands (Teil 2.3): the chain changed hands (a = face, v = hand of the new step, 0 right, 1 left)
  | 'handSwap'
  // Teil 3.3: mastery level reached (v = level, k = family), the last strong round of a discharge
  | 'levelUp' | 'lastRound'
  // tear-off choice (Teil 2.4): the choice opens (v = parts on offer, k = enemy id)
  | 'tearPick'
  // jet jump (E-078): k 'up' = lift-off (a = direction, v = distance), k 'land' = touchdown (v = impact radius)
  | 'jet'
  // phase 2 abilities, states, effects: cast start (k = ability id), placed field/trap (v = radius, x2 = life),
  // trap blast, summon in/out, state applied (k = StatusId), mark, buff (k = BuffDef id), free ability ready
  | 'cast' | 'abField' | 'abTrap' | 'abBoom' | 'summon' | 'summonEnd' | 'state' | 'mark' | 'buff' | 'free' | 'noCharge'
  // phase 2 enemies: windup start (a = face, v = windup s, k = attack id, c = 1 unblockable, x2 = attack index),
  // kamikaze beep (v = beeps per s, x2 = 1 on the fuse), ram drone stunned on a wall (v = stun s),
  // exploding elite death blast telegraph (v = radius, y2 = delay s)
  | 'windup' | 'beep' | 'ramStun' | 'eliteBlast'
  // phase 2 rooms (C1b): cover hit or destroyed (id = RoomProp id, k = kind, v = hp ratio, c = 1 destroyed),
  // press (id = prop id, v = state 1 telegraph / 2 crush, x2 = telegraph s), drop pod announced (v = s until landing,
  // x2 = radius, k = enemy id) and landed, conveyor gate opens (a = inward direction, k = enemy id), door opened or
  // closed (id = Door id, c = 1 open), room cleared (k = room kind), cache container opened, staging step started
  // (k = StageKind, v = duration s, c = rarity rank, id = step id)
  | 'cover' | 'press' | 'pod' | 'podLand' | 'gate' | 'door' | 'roomClear' | 'container' | 'stage'
  // phase 2 boss (C2a, src/core/boss.ts, shredhall.ts): see docs in boss.ts. bossAtk (k = attack id, v = windup s,
  // a = direction, id = enemy idx), bossMode (k = mode, v = duration s, c = prompt part index or -1), weakHit (k = part,
  // v = meter share 0..1, id = enemy idx), weakBreak (k = part: stagger with the prompt), bossTear (k = part, c = 1 the
  // signature dropped... decided by the loot layer: c = 1 for the fist), belt (id = lane, a = new speed px/s,
  // v = s until the change, k 'announce' | 'switch'), grinder (v = grace share, c = 1 bites, k 'player' | 'enemy'),
  // radio (k = text key, v = delay s, c = 0 KILN / 1 Null), music (k = layer 'boss', v = 1 on / 0 off)
  | 'bossAtk' | 'bossMode' | 'weakHit' | 'weakBreak' | 'bossTear' | 'belt' | 'grinder' | 'radio' | 'music';

export interface FxEvent {
  type: FxType;
  x: number; y: number; z: number;
  /** Winkel (Hiebrichtung, Schnittwinkel) */
  a: number;
  /** Wert (Schaden, Stärke, Radius) */
  v: number;
  /** Zweiter Punkt (Ketten, Strahlen) */
  x2: number; y2: number;
  /** Farbe 0xRRGGBB oder 0 */
  c: number;
  /** Art/Name (Gegner-Id, Fähigkeit, Text-Schlüssel) */
  k: string;
  /** Kennung des Objekts (Gegner-Index) */
  id: number;
}

const N = 1024;
export class FxBuffer {
  readonly ev: FxEvent[] = Array.from({ length: N }, () => ({ type: 'hit' as FxType, x: 0, y: 0, z: 0, a: 0, v: 0, x2: 0, y2: 0, c: 0, k: '', id: -1 }));
  head = 0;
  tail = 0;
  /** Auch ohne Darstellung (Simulation) zählen */
  counts: Partial<Record<FxType, number>> = {};
  emit(type: FxType, x: number, y: number, a = 0, v = 0, k = '', c = 0, z = 0, x2 = 0, y2 = 0, id = -1): void {
    const e = this.ev[this.head % N];
    e.type = type; e.x = x; e.y = y; e.z = z; e.a = a; e.v = v; e.k = k; e.c = c; e.x2 = x2; e.y2 = y2; e.id = id;
    this.head++;
    if (this.head - this.tail > N) this.tail = this.head - N;
    this.counts[type] = (this.counts[type] ?? 0) + 1;
  }
  /** Alle neuen Ereignisse abarbeiten */
  drain(fn: (e: FxEvent) => void): void {
    while (this.tail < this.head) { fn(this.ev[this.tail % N]); this.tail++; }
  }
  clear(): void { this.tail = this.head; }
}
