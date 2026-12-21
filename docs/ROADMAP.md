# Fahrplan

Die acht Phasen stammen aus `docs/AUFTRAG.md` (Abschnitt 13). Nach jeder Phase: `npm run typecheck && npm test && npm run build`, committen, kurze Meldung mit Screenshots (Desktop und Handy quer).

## Stand

Ab dem 20.12.2026 gilt das Zielbild 2027 (`docs/ZIELBILD-2027.md`). Stand: Korrekturrunde 1 vom 21.12.2026 nach der Prüfung der Pläne; Entscheide E-060 bis E-068 in `docs/DECISIONS.md`. Die Phasen 3 bis 8 sind ersetzt durch die Pakete 0 bis 6 (mit 3b und 5a, die Zone als Karte und die Laden-Seite) des Zielbilds, mit kleinerem Umfang für die Demo (Steam Next Fest, Juni 2027) und Version 1.0. Version 1.0 wird nach der Demo mit den gemessenen Zahlen aus den Paketen 1 bis 4 neu geplant. Seit dem 20.12.2026 wird Version 1.0 ein Story-Spiel von etwa 5 Stunden mit festen Einheiten statt Seltenheit (Zielbild R12, R13; `docs/GESCHICHTE.md`, `docs/plan/STORYSPIEL-5H.md`).

**Gebaut wird in Teilen, ein Teil je Sitzung** (Zielbild, Abschnitt 6; Liste unten). Fertig ist die Übergabe für Teil 1.1 (`docs/plan/UEBERGABE-TEIL-1.1.md`). Die Übergaben für Paket 1 bis 4 (`docs/plan/UEBERGABE-PAKET-1.md`, `-2.md`, `-3.md`, `-3B.md`, `-4.md`) sind Vorlagen; die Übergabe für einen Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist. Nächster Schritt: **Paket 0, der Besitzer spielt** (`docs/plan/UEBERGABE-PAKET-0.md`), dann Teil 1.1.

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
  - [x] Machbarkeit Laufzeit-Atlas gemessen (kleiner Messversuch, Commit 50a9245 bis eb68e95, danach entfernt)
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
  - [x] Spass-Prüfung durch den Besitzer (Tor 1, Paket 0): als Annahme bestanden (E-069, aus seinem Satz «bisher war Spielgefühl 1a»); seine Antworten auf die drei Fragen bis 27.12. gehen vor
  - [x] Galerie neu erzeugt und durchgesehen (`npm run shots`, alle zwölf Bilder, Stand 969685d); das Titelbild wartet jetzt, bis der Lade-Schriftzug weg ist
  - [x] Hinweise weichen der Nahaufnahme des Abrisses (E-055, Paket 0), mit Browser-Test
  - [ ] Lade-Signale im echten Kampf ansehen, Fahrer ohne Ausweichen wiederholen
  - [ ] 60 Bilder/s im Stresstest auf einem echten Handy messen: verschoben nach Paket 6 (E-069); Paket 0 schliesst ohne
  - Gemessen (Hauptthread je Bild, Leinwand verborgen, 844x390 Touch, Qualität low, Software-Rendering dieses Rechners, Stand 473a39a): normaler Raum, der Bot spielt: CPU 1x p50 2,6 / p95 7,1 ms, CPU-Drossel 4x p50 6,9 / p95 15,4 ms. Stresstest (120 Gegner, 600 Geschosse): CPU 1x p50 6,9 / p95 19,6 ms, CPU-Drossel 4x p50 23,0 / p95 43,3 ms (bei einem Logikschritt je Bild 20,9 / 38,5 ms). Das heisst: das normale Spiel hält das Budget von 16,7 ms je Bild auf dem Handy-Modell, der Stresstest noch nicht. Bilder pro Sekunde einer echten Grafikkarte lassen sich hier nicht messen.
  - [x] Leistungsrunde (E-054, Paket 0): Pools erst bei Bedarf, Bitmap-Schrift für Schadenszahlen, Randlicht nur ohne Gegnermassen, Anzeige ohne erzwungenes Neu-Ausmessen. Mittelwert je Bild 8 bis 15 % tiefer, die langsamsten Bilder unverändert
  - [ ] Rest der Leistungsrunde: Stresstest bei CPU-Drossel 4x p95 noch bei 54 bis 66 ms statt unter 16,7 ms (Gründe und Vorschlag in E-054); entschieden in Paket 6 nach der Messung am Handy; Paket 1 zeichnet die Figuren ohnehin neu (E-069)
  - [x] Spiel-Link mit Ja des Besitzers: https://chrome-reaver.hyseni-alban.workers.dev (E-056)
  - Phase 2 wird geschlossen, wenn Paket 0 auf `main` ist; Reste ausser den Punkten für Paket 0 stehen dann mit Paket-Nummer hier.
- [ ] **3. (ersetzt durch Paket 3: feste Einheiten statt Seltenheit, E-066) Beute-System komplett:** Seltenheiten, rote Legenden mit Wirkstufen, Archiv und Abdruck, Rang mit Übertrag, Sternkerne und Gleichtakt, Sätze, Pity, Lager, Werkstatt.
- [ ] **4. (ersetzt durch Paket 4 und die Neuplanung von Version 1.0) Inhalt:** 6 Rahmen, 24 Waffen-Grundtypen, alle Körperteile von 6 Herstellern, 24 Gegner, 12 Elite-Eigenschaften, 6 Zonen, 6 Wächter, 12 Bosse, Raum-Arten, 40 Protokolle, Ereignisse, Kopfgelder, Exo-Formen, Funksprüche.
- [ ] **5. (ersetzt durch das Zielbild, Abschnitte 4 und 8 nennen, was entfällt oder geparkt ist) Endspiel:** Bedrohung mit Regel-Pool, Einsatzbefehle, Boss-Jagd, Kodex, Meisterschaft, Kalibrierungsnetz, Wochen-Operation, Erfolge, Ziel-Anzeige.
- [ ] **6. Balance (bleibt, Paket 6; Paket 2 hält dafür nicht an, E-065):** Simulation, Kurve gegen Abschnitt 9, `docs/BALANCE.md`. Keine Waffe und kein Rahmen dominiert, Nah- und Fernkampf sind beide stark.
  - Offen nach dem Lade-Rhythmus (E-048, E-049; Durchschnitt, gemischter Bot, `npm run sim`):
    - Tötungszeit Elite 11,4 s, Ziel 15 bis 25 s.
    - Raumzeit Kampf und Elite 44 s, Ziel 45 bis 90 s.
    - Starke Kugeln und Fernkampf-Fähigkeiten 22 % des Schadens, Ziel 25 bis 40 %.
    - Nahkampf gegen Fernkampf Faktor 1,6 in der Einsatzzeit, Ziel höchstens 1,4 (die Grenze gleichzeitiger Gegner im ersten Einsatz trifft den Fernkampf am stärksten).
    - Beide Tasten halten gegen den Zyklus: 314 s gegen 304 s, also nur 3 % langsamer; der Zyklus soll sich deutlicher lohnen.
    - Die Einsatzzeit ist ein schwaches Mass für den Zyklus, weil das Tempo der Wellen und die Grenze gleichzeitiger Gegner sie bestimmen.
    - Paket 2 hält an diesen Zielen nicht an: Der Bot spielt dort fünf Bauten, die Werte stehen in `docs/BALANCE.md`; jede Abweichung vom Faktor 1,4 kommt als offener Punkt hierher (E-065).
- [ ] **7. (ersetzt durch Paket 6) Glanz:** Klang, Musik, Effekte, Barrierefreiheit, Tutorial im ersten Einsatz, Trainingsraum.
  - [ ] Einstellung Helligkeit (Boden-Kurve und Grundlicht je Gerät, siehe E-053)
- [ ] **8. (ersetzt durch Paket 5 und 6) Doku und Auslieferung:** README, Wiki DE/EN mit Bildern, `DESIGN.md`, Anleitung und Manual, E2E, Electron und Capacitor, Trailer (das Skript fehlt noch; Vorlage `scripts/trailer/` in `BanioX/Chipstorm`), Bericht.

## Pakete und Teile (Stand 21.12.2026)

Quelle: Zielbild, Abschnitt 6, und E-064, E-065. Je Teil ein Ziel, ein «Fertig, wenn» aus dem Muss und etwas, das der Besitzer spielen oder ansehen kann. Ab Paket 2 zeigt jede Meldung ein Bild oder kurzes Video der Desktop-Fassung mit Gamepad. Reihenfolge der Pakete: 0, 1, 2, 3, 5a, 3b, 4, 5, 6.

- [x] **Paket 0 Der Besitzer spielt** (Woche ab 21.12.2026, Tor 1): auf `main` seit 21.12.2026, Tor 1 als Annahme (E-069)
- [ ] **Paket 1 Aussehen** (28.12. bis 17.01.): 1.1 Bildprobe und Wahl (Tor 3), 1.2 Null im gewählten Aussehen, 1.3 sechs Gegner und Mahlwerk, Kontrast-Test, Galerie, Wiki-Bilder. Steht 1.3 am 17.01. nicht: nur Null und drei Gegner im neuen Aussehen, der Rest in die Reserve.
- [ ] **Paket 2 Zwei Hände** (18.01. bis 31.01.): 2.1 Kern, 2.2 Bild und Bedienung, 2.3 Kette, Ladung, Bot mit fünf Bauten. Am 31.01. Ist gegen Plan vergleichen; bei mehr als einer Woche Verzug sofort die zweite Ebene streichen.
- [ ] **Paket 3 Feste Einheiten** (01.02. bis 14.02.): 3.1 Entwurf, altes Beute-System stilllegen, feste Einheiten (zwei Sitzungen), 3.2 Werkbank, 3.3 Meisterschaft bis Stufe 5.
- [ ] **Paket 5a Laden-Seite** (01.02. bis 14.02., neben Paket 3): Namensprüfung, Bilder, Kurztext, Liste für den Besitzer; Konto, Name und jede Veröffentlichung entscheidet der Besitzer (Konto und Seite «Demnächst» bis 28.02., nur mit seinem Ja).
- [ ] **Paket 3b Zone als Karte** (15.02. bis 07.03.): 3b.1 Versuch (scheitert er: flache Karte, Entscheid des Besitzers), 3b.2 Karte (zwei Sitzungen), 3b.3 Kisten, Abkürzungen, Aufzug, Boss-Tor, 3b.4 Auftrag, Hinweis, Wegweiser, Kartenansicht, Abläufe (zwei Sitzungen), 3b.5 Funke folgt.
- [ ] **Paket 4 Inhalt der Demo** (08.03. bis 28.03.): 4.1 Entwurf und Schrotthalde mit 8 Abschnitten, 4.2 Anfang, Funke, Nest, Aufträge (zwei Sitzungen), 4.3 Einheiten bis etwa 20 und die siebte Gegnerart, 4.4 Mahlwerk, Ende, Schluss-Karte, 4.5 eine Kletterstelle und ein Seil (das «trotzdem» des Besitzers, Woche vom 22.03.; danach ist das Muss erreicht). Dabei einmal ein Windows-Paket bauen und an einem PC starten.
- [ ] **Reserve** (29.03. bis 11.04.): zuerst Verzug aufholen, dann Soll 1 bis 11 in der Reihenfolge des Demo-Schnitts; Inhalts-Stopp am 11.04.
- [ ] **Fremdtest** (12.04. bis 18.04.): ganze Demo, 3 bis 5 Personen, PC und Handy.
- [ ] **Tor 4** (19.04. bis 25.04.): die drei grössten Stolpersteine beheben; angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten. Anmeldeschluss Steam Next Fest am 25.04.2027 (ungeprüft übernommen; in der ersten Januarwoche neu lesen und mit Quelle eintragen).
- [ ] **Paket 5 Auftritt und Desktop, Paket 6 Schliff** (Mai, Fristen neu prüfen); Steam Next Fest 14. bis 21.06.2027.

Annahme: etwa zwei Bau-Sitzungen je Woche; das Muss mit Paket 5a braucht 20 bis 24 Sitzungen. Gelingt nur eine je Woche, fällt als Nächstes die zweite Ebene, danach die Meisterschaft auf drei Familien. Was fehlt, geht in die Reserve.

**Zu führen:** je Paket die verbrauchten Sitzungen, Arbeitsblöcke und Commits, damit Schätzung und Ist vergleichbar werden. Nach Teil 1.1: der gemessene Aufwand je neues Teil im neuen Aussehen (Zahl hier eintragen, die Zahl der Einheiten im Muss daran messen). Nach den Paketen 1 bis 4: Sitzungen je Abschnitt, je Gegnerart und je Einheit, daraus das Datum für Version 1.0 (bis dahin ungemessen).

### Ausgangswerte (Stand `2b57e58`, nachgezählt)

- 173 Commits auf `main`: 74 am 14.12., 68 am 15.12., 31 am 20.12.2026.
- `src`: 206 TypeScript-Dateien, `tests`: 60.
- Abstand heute zur Demo: 1 Zone als Folge von Räumen (Demo: 1 Karte mit 8 Abschnitten), 6 Gegnerarten (Demo: 7), 1 Boss ohne Wächter (Demo: Boss, Wächter als Paar ist Soll 1), 1 spielbarer Rahmen. Ein Einsatz dauert im Bot-Lauf rund 5 Minuten (304 bis 314 s), die Demo 30 bis 45 Minuten.
