# Vorlage: Paket 1 «Lesbare Figuren», Teile 1.2 und 1.3

> Vorlage, Stand 21.12.2026. Gebaut wird in Teilen (Zielbild, Abschnitt 6); die Übergabe für ein Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist.

Teile des Pakets (Zielbild, Abschnitt 6):

- **1.1 Bildprobe und Wahl (Tor 3):** eigene Übergabe `docs/plan/UEBERGABE-TEIL-1.1.md`, Beschreibung der Probe in `docs/plan/ZIEL-AUSSEHEN.md`. Nicht Teil dieser Vorlage.
- **1.2 Null im gewählten Aussehen:** Körperteile, Waffen, Puppe im Hangar. Braucht die Wahl aus 1.1.
- **1.3 Sechs Gegner und Mahlwerk,** Schatten-Bogen, Kontrast-Test, Galerie und Wiki-Bilder.

Stopp-Regel (Zielbild, Abschnitt 6): Steht 1.3 am 17.01.2027 nicht, kommen nur Null und drei Gegner ins neue Aussehen, der Rest in die Reserve.

## Ziel

Held und Gegner sehen nicht mehr aus «wie Blobs» (Besitzer, 20.12.2026). Auf einem Handy-Bild in Spielgrösse erkennt man, welche Waffe in welcher Hand liegt und welche Gegnerart vor einem steht. Gebaut wird die Fassung, die der Besitzer in Teil 1.1 gewählt hat (Eintrag in `docs/DECISIONS.md`), mit den Regeln aus `docs/plan/ZIEL-AUSSEHEN.md`, Abschnitt «Was «runde Teile» heisst»: gleicher Bäcker, Umriss beim Backen, Faust im Waffenbild.

## Teil 1.2: Null

- Die gewählte Fassung für alle Körperteile und Waffen von Null; die Hüftnaht ohne Umriss.
- Feste Zahlen für die Höhe der Figur aus den Bilddaten lesen statt fest zu rechnen (`top` in `src/render/body.ts`; die Gegner haben dafür schon den Punkt `pt.top`).
- Die Puppe im Hangar über `dollImage` (`src/art/doll.ts`) in der gewählten Auflösung backen; heute vergrössert `src/ui/screens/doll.ts` sie hart.
- `tests/unit/art-raster.test.ts` bleibt für die Ausgabe ohne neue Optionen; die gewählte Fassung bekommt eigene Tests.

## Teil 1.3: Gegner, Mahlwerk, Prüfung

- Die sechs Gegner und Mahlwerk in der gewählten Fassung. Farben: Gegner in dunklem Eisen oder weisser Keramik mit Ofen-Orange als Akzent (Augen, Visier, Kern, Waffe); Cyan bleibt Null (E-051). Waffen gross und in eigener Farbe.
- `ENEMY_PAGES` (`src/art/cast/index.ts`) bewusst ändern, mit einer Grenze in MiB statt in Seiten, oder sparen (Spar-Hebel aus der Meldung von 1.1).
- **Schatten-Bogen:** jede Figur einfarbig in den acht Hauptrichtungen; Kopf, Arme und Waffen als getrennte Formen.
- **Kontrast-Test:** der Kontrast am Umriss jeder Figur gegen den Boden ist ein Unit-Test mit Grenzwert. Dazu die Prüfung von Hand: «Null ist neben einem weissen Gegner auf einen Blick zu erkennen.»
- Galerie neu (`npm run shots`, `q=high`), alle zwölf Bilder selbst ansehen; Wiki-Bilder mit `npm run wiki`.
- `docs/ART_SPEC.md` neu schreiben: Auflösung, Richtungen, Umriss-Regel, Farb-Regel, Formsprache je Hersteller im neuen Stil, Seitenzahlen.

## Fertig, wenn (nur Muss)

- [ ] 1.2: Null in allen Bauten in der gewählten Fassung, auch die Puppe im Hangar
- [ ] 1.3: die sechs Gegner und Mahlwerk in der gewählten Fassung, Schatten-Bogen erzeugt, Kontrast-Test grün
- [ ] Backzeit, Speicher, Atlas-Seiten und Bildzeit gegen Teil 1.1 gemessen und in `docs/ROADMAP.md`; Bildzeit am Handy-Modell nicht schlechter als vor dem Teil und im Budget von 16,7 ms (p95), soweit Paket 0 es erreicht hat
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`
- [ ] Galerie neu, `docs/ART_SPEC.md` neu; Wiki und `docs/DESIGN.md` nachgeführt, falls Spieldaten berührt

## Tabu

- Kampf-Regeln, Werte, Balance; Grösse in der Welt und Trefferflächen.
- Zwei Hände (Paket 2). Die neue Darstellung verbaut sie nicht: Waffen bleiben eigene Bilder je Hand, gespiegelt wird beim Backen, nie als umgeklapptes Bild.
- Ein neuer Zeichner (eigenes Paket, nur wenn Teil 1.1 zeigt, dass es ohne nicht reicht).
- Fertige Einzelbilder aus Bild-KIs für bewegte Figuren. Bild-KIs nur für Vorlagen und Standbilder (R8, `docs/RIGHTS.md`).
- Neue Gegner, Teile oder Lackierungen; die siebte Gegnerart kommt in Teil 4.3.

## Meldung an den Besitzer am Ende eines Teils

Sechs Zeilen auf Deutsch mit «du», ohne Fachwörter: was man jetzt erkennt (mit Vorher-nachher-Bild), ob das Spiel gleich schnell blieb (mit Zahl), was er am Handy prüfen soll, der nächste Schritt.
