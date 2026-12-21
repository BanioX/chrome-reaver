/**
 * Massstab der Figuren (E-083): wie gross Null und die Gegner auf dem Schirm stehen, und wie die menschenähnlichen
 * Gegner zur Laufzeit gebacken werden (dieselbe Technik wie Null: Fassung D2, Auflösung 2, 16 Richtungen).
 *
 * Gemessen mit `npm run measure:figures` (deckender Inhalt des Körpers im Stand, Blick zur Kamera, ohne Waffe):
 * vor E-083 war Null bei 844x390 57.6 px hoch, ein normaler Schlitzer 57 bis 65 px. Grundlage aller Zahlen hier ist
 * die Höhe von Null = 1. Ein normaler Gegner ist so gross wie Null, Elite etwas grösser, schwere Typen grösser.
 */

/** Zeichengrösse je Gegnertyp (Faktor auf das gebackene Bild; Null = 1). Fehlt ein Typ: 1. */
export const FIGURE_SCALE: Readonly<Record<string, number>> = {
  slasher: 1,
  gunner: 1,
  /** schwer: breiter Schild, langsamer Schritt */
  shield_guard: 1.12,
  /** abgemagerte Puppe mit Sprengladung */
  kamikaze: 0.96,
  /** Maschinen bleiben vorerst, wie sie sind (Punkt 4), stehen aber im selben Massstab */
  ram_drone: 1,
  repair_drone: 1,
};

/** Elite: dieser Faktor kommt auf die Grösse des Typs (vorher fest 1.25 für alle) */
export const ELITE_SCALE = 1.18;

/** Grösse einer Figur auf dem Schirm (Faktor, Null = 1) */
export function figureScale(kind: string, elite: boolean): number {
  return (FIGURE_SCALE[kind] ?? 1) * (elite ? ELITE_SCALE : 1);
}

/**
 * Backen der menschenähnlichen Gegner zur Laufzeit (src/art/foebake.ts, src/render/foeatlas.ts):
 *  - dirs: Richtungen (wie Null),
 *  - mib: Grafikspeicher der gebackenen Gegnerbilder in MiB; darüber fallen die am längsten nicht gezeichneten
 *    Kombinationen heraus (sie werden bei Bedarf neu gebacken oder aus IndexedDB geladen),
 *  - keepMs: so lange bleibt ein gezeichneter Satz sicher (ein Gegner, der kurz aus dem Bild läuft, wird nicht neu
 *    gebacken),
 *  - pageW, pageH: Grösse einer Seite: kleine Seiten, damit jeder Upload klein bleibt (gemessen: Seiten bis
 *    1024 x 1024 kosteten je Upload 2 bis 6 ms Hauptthread, mit 4facher CPU-Drossel 20 bis 95 ms),
 *  - uploadGap: höchstens eine Seite je so viele Bilder geht auf die Grafikkarte (Hauptthread),
 *  - budgetMs: Zeit je Bild für das Backen auf dem Hauptthread, falls kein Worker läuft.
 */
export const FOE_BAKE = { dirs: 16, mib: 48, keepMs: 8000, pageW: 512, pageH: 256, uploadGap: 3, budgetMs: 3 } as const;
