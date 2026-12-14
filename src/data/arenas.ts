/**
 * Arenen als Daten: geschlossene, rechteckige Fabrikhallen mit Deckung.
 * Der Generator (src/core/levelgen.ts) setzt daraus mit dem Seed eine Ebene zusammen.
 */
import type { WaveSpec } from '../core/waves';

export interface ArenaDef {
  id: string;
  /** Grösse in Kacheln (16 px), Wände eingeschlossen */
  cols: number; rows: number;
  /** Deckung: Modell-Schlüssel, aus denen zufällig gewählt wird */
  cover: string[];
  /** Anzahl Deckungsblöcke */
  coverCount: number;
  /** Säulen in den vier Ecken des Innenraums */
  pillars: boolean;
  /** Anzahl Spawn-Punkte im Ring um die Mitte */
  spawns: number;
  /** Lichtfarben der Hallenlampen (kühles Grundlicht, warme Ofenakzente) */
  lights: number[];
}

export const ARENAS: ArenaDef[] = [
  {
    id: 'test_hall', cols: 40, rows: 32,
    cover: ['crate', 'crate_hz', 'barrier', 'coolant', 'pipes', 'conveyor', 'press', 'scrapbin', 'console'],
    coverCount: 9, pillars: true, spawns: 10, lights: [0x9fb8d8, 0xff7a2a],
  },
];
export const arenaById = (id: string): ArenaDef => {
  const a = ARENAS.find((x) => x.id === id);
  if (!a) throw new Error('Arena fehlt: ' + id);
  return a;
};

/** Testarena: steigende Wellen mit allen Grundtypen der Fabrik */
export const ARENA_WAVES: WaveSpec[] = [
  { groups: [['slasher', 4], ['drone', 6]] },
  { groups: [['slasher', 4], ['gunner', 3], ['bomber', 2]] },
  { groups: [['drone', 10], ['shieldguard', 2], ['sniper', 2]], elite: 0.1 },
  { groups: [['mech', 1], ['pylon', 1], ['slasher', 5], ['gunner', 3]], elite: 0.15 },
];

/** Der Einsatz der Testarena: Halle, Wellen, Boss danach, Richtzeit in Sekunden */
export const TEST_RUN = { arena: 'test_hall', waves: ARENA_WAVES, boss: 'b_warden', par: 300 };
