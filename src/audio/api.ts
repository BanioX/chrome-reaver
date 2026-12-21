/** Schnittstelle der Audio-Schicht. Umsetzung in src/audio/audio.ts (WebAudio, alles prozedural, keine Samples). */
export type Sfx =
  // Kampf: Spielerfigur
  | 'slash1' | 'slash2' | 'slashHeavy' | 'whoosh' | 'hit' | 'hitHeavy' | 'crit' | 'block' | 'shieldBreak'
  | 'kill' | 'shatter' | 'cut' | 'finisher' | 'launch' | 'land' | 'slam' | 'dash' | 'perfect'
  | 'afterimageBoom' | 'counter' | 'rankUp' | 'levelUp' | 'charge'
  // phase 2: layers, counter, stagger, tear, guns, abilities, states, loot
  | 'hitShield' | 'hitArmor' | 'parry' | 'reflect' | 'stagger' | 'tear' | 'shot' | 'chargedShot' | 'chargeFull'
  | 'abBlade' | 'abHammer' | 'abGun' | 'abBeam' | 'abField' | 'abTrap' | 'abSummon' | 'abFire' | 'stateOn' | 'combo'
  | 'equip' | 'itemDrop' | 'legend' | 'signature'
  // POLISH: short tear, part landing, weapon switch, heavy layer of a charged shot
  | 'tearSnap' | 'tearLand' | 'switchMelee' | 'switchRanged' | 'chargedShot2'
  // charge cycle (E-048): LEER, the magazine runs dry
  | 'chargeEmpty'
  // Wirkungen (Bausteine)
  | 'skillShock' | 'skillWind' | 'skillThunder' | 'skillPlasma' | 'skillStorm' | 'skillTime' | 'skillReboot'
  | 'chain' | 'zap' | 'explode' | 'explodeBig' | 'emp'
  // Gegner
  | 'enemyShot' | 'laserCharge' | 'laser' | 'telegraph' | 'spawn' | 'mine'
  // Spielerfigur nimmt Schaden / Beute
  | 'hurt' | 'death' | 'heal' | 'pickup' | 'scrap'
  // Bosse, Belohnungen
  | 'boss' | 'bossPhase' | 'bossDie' | 'levelup' | 'achievement' | 'spread'
  // Menüs
  | 'click' | 'hover' | 'back' | 'error' | 'confirm' | 'radio' | 'victory' | 'fail';

export type Track = 'none' | 'title' | 'hub' | 'action' | 'boss' | 'victory' | 'gameover';
/** Sprecher der Funksprüche: eigener Klang der Piep-Stimme */
export type Speaker = 'hero' | 'system';

export interface SfxOpts { pitch?: number; vol?: number; /** Stereo-Position −1..1 */ pan?: number; }

export interface AudioApi {
  /** Bei der ersten Nutzergeste aufrufen (AudioContext anlegen/fortsetzen). Mehrfach aufrufbar. */
  unlock(): void;
  sfx(name: Sfx, opts?: SfxOpts): void;
  /** Musik wechseln (weich überblenden). Gleicher Track = nichts tun. */
  music(track: Track): void;
  /** 0..1: Dichte der Kampfmusik (Gegnerzahl, Gefahr) */
  setIntensity(v: number): void;
  /** Stil-Rang 0 (D) … 6 (SSS): höhere Ränge schalten Spuren zu (Arpeggio, Lead) */
  setRank(rank: number): void;
  /** Overclock-Zeitlupe: Musik gefiltert und leicht verlangsamt */
  setOverclock(on: boolean): void;
  /** Lautstärken 0..1 */
  setVolumes(music: number, sfx: number, voice: number): void;
  /** Piep-Stimme für einen Funkspruch; liefert die Dauer in s */
  voice(text: string, speaker: Speaker): number;
  /** Laufende Stimme abbrechen */
  stopVoice(): void;
  setPaused(p: boolean): void;
  setDucked(d: boolean): void;
}
