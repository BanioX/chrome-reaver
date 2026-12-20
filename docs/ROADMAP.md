# Fahrplan

Die acht Phasen stammen aus `docs/AUFTRAG.md` (Abschnitt 13). Nach jeder Phase: `npm run typecheck && npm test && npm run build`, committen, kurze Meldung mit Screenshots (Desktop und Handy quer).

## Stand

Ab dem 20.12.2026 gilt das Zielbild 2027 (`docs/ZIELBILD-2027.md`): Die Phasen 3 bis 8 werden durch die Pakete 0 bis 6 (mit 3b, die Zone als Karte) dort ersetzt, mit kleinerem Umfang für Demo (Steam Next Fest, Juni 2027) und Version 1.0. Seit dem 20.12.2026 wird Version 1.0 ein Story-Spiel von etwa 5 Stunden mit festen Einheiten statt Seltenheit (Zielbild R12, R13; `docs/GESCHICHTE.md`, `docs/plan/STORYSPIEL-5H.md`). Nächstes Paket: **Paket 0, der Besitzer spielt** (Übergabe: `docs/plan/UEBERGABE-PAKET-0.md`), danach Paket 1 bis 4 (Übergaben `docs/plan/UEBERGABE-PAKET-1.md`, `-2.md`, `-3.md`, `-3B.md`, `-4.md`).

Phase 1 ist fertig. Phase 2 ist spielbar und liegt auf `main`: Kampf-Kern, Abriss-Finisher, Lade-Rhythmus, erster Einsatz mit Boss und Signaturteil. Offen sind drei Punkte: die Spass-Prüfung durch den Besitzer, die Leistungsrunde für den Stresstest (das normale Spiel hält das Budget von 16,7 ms je Bild auf dem Handy-Modell, der Stresstest noch nicht) und die Messung auf einem echten Handy. Der Entwurf steht in `docs/plan/phase2-design.md`, die Schritte stehen unten, die Abnahme prüfen `tests/unit/slice.test.ts` und `tests/e2e/flow.spec.ts`.

## Phasen

- [x] **1. Gerüst:** neues Repo, Code-Basis übernommen und umbenannt, alles Fremde entfernt, Titel, leerer Hangar, CI grün.
  - [x] Umbenannt: Paket, Spielstand-Schlüssel `reaver-slot-N`, `window.reaver`, Cache `reaver-v1`, Electron, Capacitor
  - [x] Fremde Namen, Geschichte und Schleich-Einsätze entfernt
  - [x] Titel, drei Spielstand-Plätze, Hangar, Testarena (Klinge, 8 Gegnerarten, Boss Torwächter)
  - [x] Werkzeug: `npm run sim` (Bericht in `docs/BALANCE.md`), `npm run docs`, `npm run wiki` (Deutsch und Englisch, mit Bildern), `npm run shots`
  - [x] Tests: Regeln für Schreibweise und verbotene Begriffe, Texte in beiden Sprachen, Browser-Tests (Fluss, Einstellungen, Bot, Stresstest, Handy quer)
  - [x] CI: Typen, Unit-Tests, Build, Wiki- und Design-Prüfung, Browser-Tests, Wiki-Upload nur auf `main`
- [ ] **2. Kampf-Kern (Vertical Slice):** Rahmen Schemen, Teile-Körper mit Laufzeit-Atlas, 2 Nahkampf- und 2 Fernkampfwaffen mit Fähigkeiten, Ladung, Konter, Haltung, Abriss-Finisher, 1 Zone mit 6 Räumen und Türen-Wahl, 6 Gegner, 1 Boss mit Signatur und Inszenierung, Feldtausch. Spass-Prüfung, 60 FPS im Stresstest.
  - [x] Entwurf mit drei Gegenprüfungen (Kampfgefühl, Technik, Ausbaufähigkeit): `docs/plan/phase2-design.md`
  - [x] Machbarkeit Laufzeit-Atlas gemessen (`spike/bake/`)
  - [x] Verträge: Typen für das ganze Spiel, Zahlenrahmen, Werte, Test-Kit
  - [x] A1 Kampfgefühl: Ketten, schwerer Schlag, Hochschleudern, Aufschlag, Ausweichen, Konter, Haltung, Taumel, Abriss-Finisher
  - [x] A2 Fähigkeiten, Effekte, Zustände und Kombos, Ladung und Ladeschüsse
  - [x] B1 Gegenstände, Daten des Ausschnitts, Bau wird zu Kampfwerten
  - [x] B2 Beute, Spielstand Version 2, Hangar-Logik
  - [x] Verdrahtung: Spieler-Kit aus dem Spielstand (buildKit), Beute-Schicht legt Gegenstände ins Feld, Feldtausch in der Welt, `?play` mit dem Starter-Build
  - [x] C Gegner, Elite, Räume mit Türen, erster Einsatz, Boss Mahlwerk, Bot, Simulation
  - [x] D Körper aus Teilen mit Laufzeit-Atlas, Waffen als eigene Bilder, Gegner mit Abriss-Masken
  - [x] E Darstellung, Eingabe (Tastatur, Gamepad, Touch), HUD, Ablauf Hangar, Einsatz, Feldtausch
  - [x] F Zusammenbau: Boss auf dem Bildschirm, Signatur-Inszenierung, Abnahme als Prüfungen, Altlasten entfernt, Galerie, Spass-Prüfung, Meldung
  - [x] Feinschliff Bildschirm nach dem Spieltest: Bosskamera auf die Mitte von Spieler und Boss (Boss ganz unter dem HUD am Handy), schmale Boss-Leiste, eigene Figur mit kühlem Rand, Gegner mit warmem Rand, Hangar am Handy ohne Überlauf mit den neuen Funden vorne, Schadenszeilen der Waffen in der Vergleichskarte, Warnflächen hell, gleiche Aufschriften zusammengefasst, Hinweise mit Pause, Schalter aus dem URL-Hash, Debug-Anzeige in den Einstellungen, strenges „Bewegung reduzieren“
  - [x] Feinschliff Abriss (E-047): das Teil fliegt zur sichtbaren Seite und landet nie hinter dem Gegner, in einer Wand oder auf dem Spieler; der Spieler rückt beim Finisher vom Ziel ab; die Nahaufnahme rahmt Spieler, Gegner und Flug im freien Bereich zwischen Anzeige und Bedienung und hält bis zur Landung; Schild, Zahl und „ABGERISSEN“ liegen nie auf Körper oder Teil; kurzer Abriss am Handy grösser
  - [x] Anzeige nach dem zweiten Spieltest (E-050, E-051): Aktionen eines Funds immer sichtbar, Hinweise nennen die benutzte Taste, Ausweich-Hinweis vor der Elite, Cyan nur für die eigene Figur, keine dunkle Fläche hinter der Anzeige
  - [x] Lade-Rhythmus (E-048) und Kurve des ersten Einsatzes (E-049): die Ladeleiste ist ein Magazin mit den Signalen GELADEN, ENTLADEN und LEER, der Abzug verzeiht, ein Hinweis erklärt den Zyklus; in den frühen Räumen des ersten Einsatzes leben höchstens drei Gegner zugleich
  - [x] Boden heller (E-053), Schredderfaust als übergrosse Mahlfaust
  - [ ] Spass-Prüfung durch den Besitzer: Macht der Wechsel aus Nah- und Fernkampf Freude, fühlt sich der Abriss gut an, will man den Boss nochmal?
  - [x] Galerie neu erzeugt und durchgesehen (`npm run shots`, alle zwölf Bilder, Stand 969685d); das Titelbild wartet jetzt, bis der Lade-Schriftzug weg ist
  - [ ] Am Handy kann der Hinweis-Kasten oben in der Mitte die Nahaufnahme des Abrisses und das Wort ABGERISSEN verdecken (zu sehen in `media/shots/tearoff-phone.png`): Hinweise während der Nahaufnahme ausblenden
  - [ ] Lade-Signale im echten Kampf ansehen, Fahrer ohne Ausweichen wiederholen
  - [ ] 60 Bilder/s im Stresstest auf einem echten Handy messen (hier nur Software-Rendering)
  - Gemessen (Hauptthread je Bild, Leinwand verborgen, 844x390 Touch, Qualität low, Software-Rendering dieses Rechners, Stand 473a39a): normaler Raum, der Bot spielt: CPU 1x p50 2,6 / p95 7,1 ms, CPU-Drossel 4x p50 6,9 / p95 15,4 ms. Stresstest (120 Gegner, 600 Geschosse): CPU 1x p50 6,9 / p95 19,6 ms, CPU-Drossel 4x p50 23,0 / p95 43,3 ms (bei einem Logikschritt je Bild 20,9 / 38,5 ms). Das heisst: das normale Spiel hält das Budget von 16,7 ms je Bild auf dem Handy-Modell, der Stresstest noch nicht. Bilder pro Sekunde einer echten Grafikkarte lassen sich hier nicht messen.
  - [ ] Leistungsrunde: Pools je Gegner erst bei Bedarf, Bitmap-Schrift für Schadenszahlen, günstigeres Zeichnen der Gegner (Ziel: Stresstest im Budget bei CPU-Drossel 4x)
- [ ] **3. Beute-System komplett:** Seltenheiten, rote Legenden mit Wirkstufen, Archiv und Abdruck, Rang mit Übertrag, Sternkerne und Gleichtakt, Sätze, Pity, Lager, Werkstatt.
- [ ] **4. Inhalt:** 6 Rahmen, 24 Waffen-Grundtypen, alle Körperteile von 6 Herstellern, 24 Gegner, 12 Elite-Eigenschaften, 6 Zonen, 6 Wächter, 12 Bosse, Raum-Arten, 40 Protokolle, Ereignisse, Kopfgelder, Exo-Formen, Funksprüche.
- [ ] **5. Endspiel:** Bedrohung mit Regel-Pool, Einsatzbefehle, Boss-Jagd, Kodex, Meisterschaft, Kalibrierungsnetz, Wochen-Operation, Erfolge, Ziel-Anzeige.
- [ ] **6. Balance:** Simulation, Kurve gegen Abschnitt 9, `docs/BALANCE.md`. Keine Waffe und kein Rahmen dominiert, Nah- und Fernkampf sind beide stark.
  - Offen nach dem Lade-Rhythmus (E-048, E-049; Durchschnitt, gemischter Bot, `npm run sim`):
    - Tötungszeit Elite 11,4 s, Ziel 15 bis 25 s.
    - Raumzeit Kampf und Elite 44 s, Ziel 45 bis 90 s.
    - Starke Kugeln und Fernkampf-Fähigkeiten 22 % des Schadens, Ziel 25 bis 40 %.
    - Nahkampf gegen Fernkampf Faktor 1,6 in der Einsatzzeit, Ziel höchstens 1,4 (die Grenze gleichzeitiger Gegner im ersten Einsatz trifft den Fernkampf am stärksten).
    - Beide Tasten halten gegen den Zyklus: 314 s gegen 304 s, also nur 3 % langsamer; der Zyklus soll sich deutlicher lohnen.
    - Die Einsatzzeit ist ein schwaches Mass für den Zyklus, weil das Tempo der Wellen und die Grenze gleichzeitiger Gegner sie bestimmen.
- [ ] **7. Glanz:** Klang, Musik, Effekte, Barrierefreiheit, Tutorial im ersten Einsatz, Trainingsraum.
  - [ ] Einstellung Helligkeit (Boden-Kurve und Grundlicht je Gerät, siehe E-053)
- [ ] **8. Doku und Auslieferung:** README, Wiki DE/EN mit Bildern, `DESIGN.md`, Anleitung und Manual, E2E, Electron und Capacitor, Trailer, Bericht.
