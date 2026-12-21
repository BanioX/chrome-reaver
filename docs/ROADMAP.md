# Fahrplan

Die acht Phasen stammen aus `docs/AUFTRAG.md` (Abschnitt 13). Nach jeder Phase: `npm run typecheck && npm test && npm run build`, committen, kurze Meldung mit Screenshots (Desktop und Handy quer).

## Stand

Ab dem 20.12.2026 gilt das Zielbild 2027 (`docs/ZIELBILD-2027.md`). Stand: Korrekturrunde 1 vom 21.12.2026 nach der Prüfung der Pläne; Entscheide E-060 bis E-068 in `docs/DECISIONS.md`. Die Phasen 3 bis 8 sind ersetzt durch die Pakete 0 bis 6 (mit 3b und 5a, die Zone als Karte und die Laden-Seite) des Zielbilds, mit kleinerem Umfang für die Demo (Steam Next Fest, Juni 2027) und Version 1.0. Version 1.0 wird nach der Demo mit den gemessenen Zahlen aus den Paketen 1 bis 4 neu geplant. Seit dem 20.12.2026 wird Version 1.0 ein Story-Spiel von etwa 5 Stunden mit festen Einheiten statt Seltenheit (Zielbild R12, R13; `docs/GESCHICHTE.md`, `docs/plan/STORYSPIEL-5H.md`).

**Gebaut wird in Teilen, ein Teil je Sitzung** (Zielbild, Abschnitt 6; Liste unten). Fertig ist die Übergabe für Teil 1.1 (`docs/plan/UEBERGABE-TEIL-1.1.md`). Die Übergaben für Paket 1 bis 4 (`docs/plan/UEBERGABE-PAKET-1.md`, `-2.md`, `-3.md`, `-3B.md`, `-4.md`) sind Vorlagen; die Übergabe für einen Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist. Paket 0 und Paket 1 (Teile 1.1 bis 1.3) sind auf `main` (Tor 1 und Tor 3 als Annahme, E-069, E-071; Teil 1.2: E-072; Teil 1.3: E-073). Teil 2.1 Zwei Hände, Kern ist auf `main` (E-075, Entwurf `docs/plan/paket2-design.md` mit den Messungen zu gespiegelten Bildsätzen). Teil 2.2 Bild und Bedienung ist auf `main` (E-076, Messungen unten). Teil 2.3 Kette und Abgleich ist auf `main` (E-079, die fünf Bauten unten und in `docs/BALANCE.md`); damit ist das Muss von Paket 2 gebaut. Teil 2.4 Einfache Steuerung ist auf `main` (E-080, Auftrag `docs/plan/TEIL-2.4.md`, Fremdentest `docs/plan/FREMDENTEST.md`). Teil 3.1a Feste Einheiten ist auf `main` (E-081, Umbau-Entwurf `docs/plan/UMBAU-PAKET-3.md`). Teil 3.1b Aufräumen ist auf `main` (E-082: alter Würfel weg, Effekte mit Wirkung, Härte nach Tiefe, Spielstand 5). Teil 3.2 Werkbank ist auf `main` (E-084: Puppe, Blatt, Fähigkeiten wählen, Rad als Daten, Spielstand 6). Die Gegnerbilder je Teil baut Chat 2.13 parallel. Nächster Schritt: **Teil 3.3 Meisterschaft**, daneben der **Fremdentest** mit 2 bis 3 Personen.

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
  - Offen nach dem Lade-Rhythmus (E-048, E-049) und Teil 2.3 (E-079; Durchschnitt, gemischter Bot, `npm run sim`, Stand 21.12.2026):
    - Tötungszeit Elite 12,1 s, Ziel 15 bis 25 s.
    - Raumzeit Kampf und Elite 43 s, Ziel 45 bis 90 s.
    - Erfüllt seit Teil 2.3: starke Kugeln und Fernkampf-Fähigkeiten 26 % des Schadens (vorher 22 %), Nahkampf gegen Fernkampf Faktor 1,3 (vorher 1,6), weil normale Schüsse jetzt wenig laden (R4).
    - Beide Tasten halten gegen den Zyklus: 308 s gegen 303 s, also nur 2 % langsamer; der Zyklus soll sich deutlicher lohnen.
    - **Fünf Bauten (Teil 2.3): Faktor 1,43 statt höchstens 1,4.** Langsamster Bau Pulsgewehr und Schrotarm (495 s), schnellster Klinge und Pulsgewehr (347 s); Faust und Faust 463 s, zweimal Klinge und Klinge und Hammer dazwischen. Hebel für Paket 6: Ladung aus Schüssen (`CHARGE_R4.shotPerSec`), Fernkampf-Fähigkeiten, die ohne Nahkampf schwer zu laden sind, Abriss ohne Nahkampfhand auf Interagieren.
    - Die Einsatzzeit ist ein schwaches Mass für den Zyklus, weil das Tempo der Wellen und die Grenze gleichzeitiger Gegner sie bestimmen.
    - Paket 2 hält an diesen Zielen nicht an: Der Bot spielt dort fünf Bauten, die Werte stehen in `docs/BALANCE.md`; jede Abweichung vom Faktor 1,4 kommt als offener Punkt hierher (E-065).
- [ ] **7. (ersetzt durch Paket 6) Glanz:** Klang, Musik, Effekte, Barrierefreiheit, Tutorial im ersten Einsatz, Trainingsraum.
  - [ ] Einstellung Helligkeit (Boden-Kurve und Grundlicht je Gerät, siehe E-053)
- [ ] **8. (ersetzt durch Paket 5 und 6) Doku und Auslieferung:** README, Wiki DE/EN mit Bildern, `DESIGN.md`, Anleitung und Manual, E2E, Electron und Capacitor, Trailer (das Skript fehlt noch; Vorlage `scripts/trailer/` in `BanioX/Chipstorm`), Bericht.

## Pakete und Teile (Stand 21.12.2026)

Quelle: Zielbild, Abschnitt 6, und E-064, E-065. Je Teil ein Ziel, ein «Fertig, wenn» aus dem Muss und etwas, das der Besitzer spielen oder ansehen kann. Ab Paket 2 zeigt jede Meldung ein Bild oder kurzes Video der Desktop-Fassung mit Gamepad. Reihenfolge der Pakete: 0, 1, 2, 3, 5a, 3b, 4, 5, 6.

- [x] **Paket 0 Der Besitzer spielt** (Woche ab 21.12.2026, Tor 1): auf `main` seit 21.12.2026, Tor 1 als Annahme (E-069)
- [x] **Paket 1 Aussehen** (28.12. bis 17.01.): 1.1 Bildprobe und Wahl (Tor 3; erledigt am 21.12.2026, Wahl als Annahme D2, E-071, Messungen unten), 1.2 Null im gewählten Aussehen (erledigt am 21.12.2026, E-072, Messungen unten), 1.3 sechs Gegner und Mahlwerk, Kontrast-Test, Galerie, Wiki-Bilder (erledigt am 21.12.2026, E-073, Messungen unten).
- [ ] **Paket 2 Zwei Hände** (18.01. bis 31.01.): 2.1 Kern (erledigt am 21.12.2026, E-075), 2.2 Bild und Bedienung (erledigt am 21.12.2026, E-076, Messungen unten), 2.3 Kette, Ladung, Bot mit fünf Bauten (erledigt am 21.12.2026, E-079, Werte unten). 2.4 Einfache Steuerung (erledigt am 21.12.2026, E-080: vier Knöpfe, Zielen von Hand, Abriss-Wahl, Wegweiser, Autopilot). Am 31.01. Ist gegen Plan vergleichen; bei mehr als einer Woche Verzug sofort die zweite Ebene streichen.
- [ ] **Paket 3 Feste Einheiten** (01.02. bis 14.02.; Entwurf `docs/plan/UMBAU-PAKET-3.md`): 3.1 in zwei Sitzungen, 3.2 Werkbank, 3.3 Meisterschaft bis Stufe 5, 3.4 Ringmenü im Kampf (neu, ersetzt Soll 3 und Soll 10).
  - [x] 3.1a Feste Einheiten (21.12.2026, E-081): 22 Einheiten, Beute nur noch Einheiten, Anzeige ohne Seltenheit, GS, Güte und Eigenschaften, Sammlung mit Grenze statt Zerlegen, Spielstand Version 4 mit Umzug und Test, Wiki, `DESIGN.md`, Begriffe in `CLAUDE.md`. Bilder: `media/shots/teil-3-1/`.
  - [x] 3.1b Aufräumen (21.12.2026, E-082): alter Würfel gelöscht (Seltenheit, GS, Güte, Eigenschaften, Legenden, Pity, Rang, Sternkerne, Archiv, Lager-Überlauf, Zerlegen); ein Fund ist nur noch `uid` und `unit`; Härte der Gegner nach Tiefe im Einsatz (`roomHard`); acht getragene Waffen mit einem Effekt, der etwas tut; Abriss-Blitz der Elite in der Elite-Farbe; `withHands` legt Einheiten an; Doppelte im Feld als «wird Schrott» gekennzeichnet; Spielstand Version 5 mit Umzug und Test; Simulation wieder auf den Zielen (Werte in E-082).
  - [ ] 3.1c Gegnerbilder je Teil statt nach Zahl der Abrisse (Mangel aus E-080; baut Chat 2.13 parallel, gleiche Technik und Grösse wie Null).
  - [x] 3.2 Werkbank (21.12.2026, E-084): Puppe gross in der Mitte, acht Plätze, Reihe, ein Blatt für jede Einheit mit Vergleich, Fähigkeiten wählen, Reiter «Rad» mit der Schnellwahl des Ringmenüs als Daten, Spielstand Version 6 mit Umzug und Test, die zwei Versuche aus R9. Der Hangar heisst Werkbank. Bilder und Videos: `media/shots/teil-3-2/` (`node scripts/r9.mjs`). Offen: Klingen eines Herstellers sehen gleich aus (Prototyp-Klinge und Rostschneide haben dieselbe Grundform); eigene Formen je Einheit gehören zu Teil 4.3.
  - [ ] 3.3 Meisterschaft (Zwischenstand vom 21.12.2026, E-085; offen: Abgleich, neue `docs/BALANCE.md`, volle Browser-Tests auch mit `E2E_CPU=4`, Kampfbilder): fünf Familien bis Stufe 5 mit einer Gabelung als Daten (`src/data/mastery.ts`), Stufenaufstieg im Kampf zu sehen und zu hören, Stufe und Baum am Blatt der Werkbank, Ergebnis je Familie, Spielstand Version 7 mit Umzug und Test; Blatt und Reihe der Werkbank ohne halbe Zeilen; zwei Klingen Faktor 1,35 (vorher 1,5, Ursache vor allem im Bot). Bilder: `media/shots/teil-3-3/` (`node scripts/r9.mjs meister media/shots/teil-3-3`). Offen: gemischt nur 8 % schneller als reiner Nahkampf (Ziel 15 %), geladener schwerer Hieb im Abgleich von Paket 4.
  - [ ] 3.4 Ringmenü im Kampf (`docs/plan/RINGMENU.md`): Halten öffnet in Zeitlupe, acht Felder, belegt sind die Hände und die Fähigkeiten; Touch: der Fähigkeiten-Knopf wird zum Rad-Knopf.
  - Nach Tor 4 (Wünsche des Besitzers, Entwurf Abschnitt 5): Schild anlegen (Feld Schutz), Ausbrechen (Feld Manöver), Androiden hacken (Feld Programme; Kandidat, um Soll 9 gleich gross zu ersetzen).
- [ ] **Paket 5a Laden-Seite** (01.02. bis 14.02., neben Paket 3): Namensprüfung, Bilder, Kurztext, Liste für den Besitzer; Konto, Name und jede Veröffentlichung entscheidet der Besitzer (Konto und Seite «Demnächst» bis 28.02., nur mit seinem Ja).
- [ ] **Paket 3b Zone als Karte** (15.02. bis 07.03.): 3b.1 Versuch (scheitert er: flache Karte, Entscheid des Besitzers), 3b.2 Karte (zwei Sitzungen), 3b.3 Kisten, Abkürzungen, Aufzug, Boss-Tor, 3b.4 Auftrag, Hinweis, Wegweiser, Kartenansicht, Abläufe (zwei Sitzungen), 3b.5 Funke folgt.
- [ ] **Paket 4 Inhalt der Demo** (08.03. bis 28.03.): 4.1 Entwurf und Schrotthalde mit 8 Abschnitten, 4.2 Anfang, Funke, Nest, Aufträge (zwei Sitzungen), 4.3 Einheiten bis etwa 20 und die siebte Gegnerart, 4.4 Mahlwerk, Ende, Schluss-Karte, 4.5 eine Kletterstelle und ein Seil (das «trotzdem» des Besitzers, Woche vom 22.03.; danach ist das Muss erreicht). Dabei einmal ein Windows-Paket bauen und an einem PC starten.
- [ ] **Reserve** (29.03. bis 11.04.): zuerst Verzug aufholen, dann Soll 1 bis 11 in der Reihenfolge des Demo-Schnitts; Inhalts-Stopp am 11.04.
- [ ] **Fremdtest** (12.04. bis 18.04.): ganze Demo, 3 bis 5 Personen, PC und Handy.
- [ ] **Tor 4** (19.04. bis 25.04.): die drei grössten Stolpersteine beheben; angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten. Anmeldeschluss Steam Next Fest am 25.04.2027 (ungeprüft übernommen; in der ersten Januarwoche neu lesen und mit Quelle eintragen).
- [ ] **Paket 5 Auftritt und Desktop, Paket 6 Schliff** (Mai, Fristen neu prüfen); Steam Next Fest 14. bis 21.06.2027.

Annahme: etwa zwei Bau-Sitzungen je Woche; das Muss mit Paket 5a braucht 20 bis 24 Sitzungen. Gelingt nur eine je Woche, fällt als Nächstes die zweite Ebene, danach die Meisterschaft auf drei Familien. Was fehlt, geht in die Reserve.

**Zu führen:** je Paket die verbrauchten Sitzungen, Arbeitsblöcke und Commits, damit Schätzung und Ist vergleichbar werden. Nach Teil 1.1: der gemessene Aufwand je neues Teil im neuen Aussehen (Zahl hier eintragen, die Zahl der Einheiten im Muss daran messen). Nach den Paketen 1 bis 4: Sitzungen je Abschnitt, je Gegnerart und je Einheit, daraus das Datum für Version 1.0 (bis dahin ungemessen).

### Teil 1.1 Bildprobe: Messungen (21.12.2026)

Bogen: `media/art/probe_844x390.png` (Handy quer, 844x390 CSS-Pixel bei doppelter Pixeldichte) und `media/art/probe_1280x720.png`, erzeugt mit `npm run art:probe`; Messungen mit `npm run bench:probe` (Node, dann Chromium) und einem Wegwerf-Build je Fassung (nicht committet, `VITE_PROBE`). Fassungen: A heute; B Teile 2x, geglättet, weiches Licht, dicke Tusche aussen und an Tiefenkanten; C dasselbe 3x; D wie C mit neuen Proportionen und runden Rezepten für Kopf, Faust und Waffe; **D2** wie D bei 2x (zusätzlich gemessen, weil B und C im echten Massstab fast gleich aussehen; Empfehlung, E-071).

Rechner: Cloud-Container, 4 Kerne, Node 22; Chromium von Playwright mit SwiftShader (Software-Rendering). Chromium-Zeiten schwanken zwischen zwei Läufen um 30 bis 50 %; wo zwei Läufe vorliegen, steht die Spanne. Die CPU-Drossel 4x greift nur im Seiten-Thread, nicht im Worker: die gedrosselten Zeiten sind darum dieselbe Backarbeit im Seiten-Thread gemessen (im Spiel läuft sie im Worker), daneben der Worker ungedrosselt. Füllrate und Speichergrenze eines Handys zeigt erst das echte Handy (Paket 6).

| | A | B | C | D | D2 |
|---|---|---|---|---|---|
| Null, ganzes Aussehen (`bakeLook`, Start-Bau): Bilder, Seiten, MiB RGBA | 2518, 7, 8,4 | 2447, 11, 29,2 | 2532, 19, 61,0 | 2567, 22, 68,0 | 2515, 12, 32,6 |
| Null, Seiten je Satz (MiB): Haltung Nahkampf, Ganzkörper | 1 (2,9), 1 (2,8) | 3 (10,0), 3 (9,9) | 6 (21,2), 6 (21,7) | 7 (24,6), 6 (22,7) | 3 (11,6), 3 (10,8) |
| Null, PNG der Seiten | 0,8 MiB | 4,0 MiB | 7,9 MiB | 9,3 MiB | 4,6 MiB |
| Schlitzer, alle Spielarten und Masken: Bilder, Seiten 2048 breit, MiB, PNG | 2240, 1, 8,8, 0,9 | 2240, 3, 32,5, 3,6 | 2240, 5, 68,5, 7,0 | 2240, 5, 70,7, 7,8 | 2240, 3, 33,8, 3,9 |
| Gegnerbilder der ganzen Besetzung heute (`npm run art`, Gruppe Gegner): Seiten, MiB | 2, 25,1 | 6, 86,7 | 12, 179,7 | 12, 185,4 | 6, 89,9 |
| Schätzung Gegnerbilder Demo (7 Arten) und Version 1.0 (etwa 20 Arten), heutige Besetzung (4 menschenähnliche Arten) hochgerechnet | 44 / 126 MiB | 152 / 434 MiB | 314 / 899 MiB | 324 / 927 MiB | 157 / 450 MiB |
| Null zur Laufzeit (altes und neues Aussehen beim Wechsel) | 17 MiB | 58 MiB | 122 MiB | 136 MiB | 65 MiB |
| Backzeit ganzer Bau: Node / Chromium Drossel 4x / Worker ohne Drossel (Ziel heute höchstens 1,0 s) | 0,15 / 0,7 bis 1,1 / 0,22 s | 1,1 / 5,2 bis 5,4 / 1,2 bis 1,4 s | 2,6 / 13,8 / 3,7 s | 2,9 / 16,1 / 4,4 s | 1,9 / 6,4 bis 10,3 / 1,6 bis 1,9 s |
| Backzeit Teiletausch (anderer Kopf, bis das neue Bild steht: beide Haltungssätze): Node / Drossel 4x / Worker | 0,08 / 0,37 bis 0,63 / 0,10 s | 0,52 / 2,5 bis 3,3 / 0,6 s | 1,8 / 5,9 / 1,6 s | 1,6 / 9,3 / 1,9 s | 0,63 / 3,2 bis 4,4 / 0,85 s |
| danach Ganzkörpersatz (Drossel 4x) | 0,3 bis 0,4 s | 2,3 bis 3,1 s | 5,8 s | 5,7 s | 2,2 bis 2,9 s |
| Backzeit beim Bauen, `npm run art` (Start-Aussehen und Besetzung, gemessen im Wegwerf-Build) | 6,4 s | 23,3 s | 46,0 s | 53,0 s | 25,6 s |
| Bildzeit Handy-Modell (Stresstest 844x390, Drossel 4x, `--hidden`), Render p50/p95 in zwei Läufen | 12,9/22,4 und 9,8/18,2 ms | 14,7/23,8 und 11,4/24,1 ms | 11,1/20,5 und 13,8/25,9 ms | nicht gebaut (Bildgrösse wie C) | nicht gebaut (Bildgrösse wie B) |

Bildzeit: Im Wegwerf-Build zeichnet das Spiel Null und die menschenähnlichen Gegner mit Massstab 1/k aus den grösseren Bildern. Ein sicherer Unterschied zu A ist nicht messbar (Rauschen zwischen zwei Läufen derselben Fassung rund 3 ms); die Tendenz ist 1 bis 2 ms mehr (p50) und 3 bis 5 ms mehr (p95) im Render. Der Stresstest liegt schon in A über 16,7 ms; das normale Spiel hält 16,7 ms bei Drossel 4x (E-069), mit B, C oder D2 dort nicht gemessen. Die feste Grenze `ENEMY_PAGES = 2` bricht ab B (6 Seiten), der Wegwerf-Build setzt sie auf 16.

Was die Zahlen sagen: Die Kosten wachsen mit der Fläche und der Tiefe (2x rund das 7-fache Backzeit und 3,5-fache Speicher, 3x das 17- bis 19-fache und 7- bis 8-fache). Im echten Massstab sieht C kaum besser aus als B: das Handy zeigt einen Voxel mit rund 2,8 Bildpunkten, mehr als zweifach bringt dort wenig. Der sichtbare Schritt zum Ziel kommt aus Tusche, weichem Licht und den runden Rezepten mit neuen Proportionen (D und D2 fast gleich). Spar-Hebel für Teil 1.2 (nicht entschieden): zuerst Stand und Lauf backen, weniger Zwischenbilder, Gegnerbilder je Zone laden, Null-Richtungen prüfen.

Aufwand je neues Teil im neuen Aussehen (geschätzt aus dieser Sitzung, nicht gemessen): die vier runden Rezepte (Kopf, Faust, Klinge, Pistole, `src/art/parts/round.ts`) zusammen etwa eine Stunde, je Teil rund 15 Minuten ohne Abstimmung.

### Teil 1.2 Null in D2: Messungen (21.12.2026)

Gleicher Rechner wie Teil 1.1 (Cloud-Container, 4 Kerne, Chromium mit SwiftShader). «Vorher» ist `main` vor Teil 1.2 (Fassung A im Spiel), gemessen im selben Lauf. Null wird in D2 mit Nulls Farben gebacken (E-072); der Teiletausch nimmt den Spar-Hebel «Stand und Lauf zuerst».

| | vorher (A) | Teil 1.2 (D2) |
|---|---|---|
| Null, ganzes Aussehen (Start-Bau): Bilder, Seiten, MiB RGBA, PNG | 2518, 9, 8,6, 0,8 MiB | 2515, 13, 32,9, 4,4 MiB |
| Seiten je Satz (MiB): Unterkörper, Klinge, Pulsgewehr, Nahkampf Stand und Lauf, Fernkampf Stand und Lauf, Nahkampf-Aktionen, Fernkampf-Aktionen, Trophäe, Ganzkörper | je 1 | 1 (2,0), 1 (2,3), 1 (1,0), 1 (2,9), 1 (2,8), 3 (9,0), 1 (1,2), 1 (0,8), 3 (10,8) |
| Null zur Laufzeit (altes und neues Aussehen beim Wechsel) | 17 MiB | 66 MiB |
| Backzeit ganzer Bau: Node / Chromium Drossel 4x / Worker ohne Drossel | 0,17 / 1,07 / 0,17 s | 1,27 / 6,2 / 1,5 s |
| Teiletausch (anderer Kopf) bis das neue Bild steht: Node / Drossel 4x / Worker | 0,03 / 0,18 / 0,04 s | 0,24 / 1,0 / 0,28 s (D2 ohne Spar-Hebel in Teil 1.1: 0,63 / 3,2 bis 4,4 / 0,85 s) |
| danach Aktionen und Ganzkörper: Node / Drossel 4x / Worker | 0,10 / 0,49 / 0,11 s | 0,87 / 4,0 / 0,93 s |
| `npm run art` gesamt (davon Start-Aussehen) | 6,6 s (0,7 s) | 9,8 s (3,5 s) |
| Gegnerbilder (`cast*.png`) | | bildpunktgleich (bleiben für Teil 1.3) |
| Puppe im Hangar | 1x, in ganzen Faktoren hochgezogen | 4x gebacken, rund 110x250 Bildpunkte je Winkel |
| Bildzeit Handy-Modell, normaler Raum mit Bot (`npm run bench:frame -- --cases phone4 --hidden --scene bot`), Hauptthread Update+Render p50/p95, vier Läufe | 10,7/23,8, 10,3/22,4, 8,9/18,4, 9,3/17,9 ms | 10,2/24,3, 10,0/28,5, 11,9/24,0, 9,0/21,4 ms |
| dasselbe ohne Drossel | 2,5/5,5, 2,3/5,0 ms | 2,5/5,3, 2,0/4,7 ms |
| Stresstest (120 Gegner, 600 Geschosse), Drossel 4x, zwei Läufe | 37,8/79,6, 25,9/56,1 ms | 33,2/68,9, 31,1/56,9 ms |

Was die Zahlen sagen: Der Spar-Hebel kürzt den Teiletausch um rund das 3-fache; bei Drossel 4x steht das neue Bild nach rund 1 s (vorher 0,2 bis 0,6 s), Aktionen und Ganzkörper folgen nach weiteren rund 4 s und kommen bis dahin aus dem vorigen Aussehen. Die Bildzeit im Mittel bleibt im Budget von 16,7 ms (p50 9 bis 12 ms bei Drossel 4x). Die langsamsten Bilder (p95) liegen an diesem Rechner schon vorher über 16,7 ms (18 bis 24 ms) und mit D2 1 bis 5 ms höher (21 bis 29 ms), vor allem im Render (p95 8,8 bis 11,1 gegen 7,5 bis 9,9 ms): grössere Bilder, die verkleinert gezeichnet werden. Das Rauschen zwischen zwei Läufen derselben Fassung ist 3 bis 6 ms. Messen am echten Handy: Paket 6 (E-069). Spar-Hebel für später, falls das Handy es verlangt: Mipmaps oder eine halbierte Kopie für kleine Zoomstufen, weniger Richtungen für die Aktionen.

### Teil 1.3 Gegner und Mahlwerk in D2: Messungen (21.12.2026)

Gleicher Rechner wie Teil 1.1 und 1.2 (Cloud-Container, 4 Kerne, Chromium mit SwiftShader). «Vorher» ist `main` vor Teil 1.3 (df950fe: Null in D2, Gegner und Mahlwerk in A), im selben Lauf gemessen. Gegner und Mahlwerk werden in D2 gebacken und auf 1,5-fach verkleinert (E-073).

| | vorher (A) | Teil 1.3 (D2, verkleinert auf 1,5) |
|---|---|---|
| Besetzung (`cast`): Bilder, Seiten | 8030, 4 | 8062, 7 |
| Gegnerbilder (Einheiten, Waffen, Teile): Seiten, MiB RGBA | 2, 25,1 | 4, 56,5 (ganz in k = 2: 7 Seiten, 98,0) |
| Mahlwerk: Seiten, MiB RGBA | 1, 12,9 | 2, 28,5 (ganz in k = 2: 4 Seiten, 49,8) |
| Texturen der Besetzung im Spiel (aus Phaser gelesen) | 39,3 MiB | 86,3 MiB |
| PNG der Besetzung (Download) | 4,3 MB | 17,2 MB; `dist` gesamt 15,8 → 28,7 MB |
| Speicher im Browser nach dem Laden eines Kampfraums (`?play`, 844x390 Touch, Summe Pss aller Chromium-Prozesse, zwei Läufe) | 668, 676 MiB (GPU-Prozess 247, 250) | 769, 766 MiB (GPU-Prozess 295, 296) |
| Schätzung Gegnerbilder und ein Boss: Demo (7 Arten) / Version 1.0 (etwa 20 Arten), hochgerechnet wie in Teil 1.1 (heutige Besetzung mal 7/4 bzw. 20/4) | 57 / 139 MiB | 127 / 311 MiB (ganz in k = 2: 222 / 540) |
| `npm run art` gesamt (davon Besetzung) | 9,8 s (6,0 s) | rund 40 s (36 s) |
| Bildzeit Handy-Modell, normaler Raum mit Bot (`npm run bench:frame -- --cases phone4 --hidden --scene bot`), Update+Render p50/p95, zwei Läufe | 6,7/15,3, 7,9/23,5 ms (Render 3,1/7,7, 3,4/10,0) | 7,1/24,7, 8,2/19,6 ms (Render 2,8/11,4, 3,7/8,7) |
| Stresstest (120 Gegner, 600 Geschosse), Drossel 4x, zwei Läufe | 22,5/57,3, 21,7/65,3 ms | 20,8/38,0, 23,9/50,8 ms |
| Kontrast am Umriss gegen jede Bodenart (`tests/unit/art-legible.test.ts`, Grenze 1,75:1) | 9 von 16 Figuren darunter (kleinster Wert 1,35, Schildwache in Eisen) | alle darüber (kleinster Wert 1,79) |

Was die Zahlen sagen: Der Speicher ist der Preis des neuen Aussehens. Die Verkleinerung auf 1,5 spart 44 % gegenüber k = 2 (85 statt 148 MiB Textur) und ist im echten Massstab kaum zu sehen. Im Browser kostet Teil 1.3 rund 95 MiB mehr, davon rund 47 im GPU-Prozess (Texturen) und 23 im Seitenprozess (die entpackten PNG, die Phaser für einen Kontextverlust behält). Die Bildzeit bleibt im Rauschen (p50 im normalen Raum 7 bis 8 ms bei Drossel 4x, Budget 16,7 ms). Offen: das echte Handy (Paket 6); der grössere Download (die Grenze des Workers vor dem nächsten Ausrollen prüfen); `npm run art` dauert rund 30 s länger (die CI baut mit). Spar-Hebel, falls das Handy es verlangt: Gegnerbilder je Zone laden (ab Version 1.0 nötig), Mahlwerk erst vor dem Boss-Raum laden, die entpackten PNG nach dem Hochladen freigeben, Mahlwerk in 8 statt 16 Richtungen (rund 14 MiB weniger). Version 1.0 passt ohne Laden je Zone nicht in ein Handy.

### Teil 2.2 Jede Waffe in jeder Hand: Messungen (21.12.2026)

Node auf diesem Rechner (Cloud-Container, 4 Kerne), Null in Fassung D2, ein warmer Lauf je Satz. «Erstes Bild»: Unterkörper, Waffen und Stand und Lauf beider Hände (dann wechselt das Aussehen, E-072); «alles»: dazu Aktionen, Abriss-Teil und Ganzkörper. Gleiche Sätze zählen einmal. Faktor Node zu Chromium mit Drossel 4x: rund 4,9.

| Bau | Haltungssätze | erstes Bild | alles | Bilder, Seiten, MiB RGBA |
|---|---|---|---|---|
| Klinge + Pulsgewehr (heute, Keramik) | `melee:1h`, `ranged:gun1h` | 0,35 s | 1,11 s | 2304, 12, 27,1 |
| Klinge + Klinge | `melee:1h`, `melee:1h@L` | 0,32 s | 1,30 s | 2528, 12, 32,3 |
| Faust + Faust | `melee:fist`, `melee:fist@L` | 0,27 s | 1,30 s | 2272, 11, 28,3 |
| Pulsgewehr + Schrotarm | `ranged:dual` | 0,22 s | 0,65 s | 1600, 8, 14,9 |
| Hammer + Pulsgewehr (Eisen), vorher mit `melee:2h` | `melee:1h`, `ranged:gun1h` | 0,61 s (vorher 0,55) | 1,94 s (vorher 2,03) | 2304, 13, 38,1 (vorher 2416, 14, 38,9) |
| Hammer + Hammer (Eisen) | `melee:1h`, `melee:1h@L` | 0,60 s | 2,36 s | 2528, 14, 46,5 |
| getauscht: Pulsgewehr + Hammer (Eisen) | `ranged:gun1h@R`, `melee:1h@L` | 0,62 s | 1,96 s | 2304, 13, 37,8 |

Was die Zahlen sagen: Der teuerste Fall aus Teil 2.1 (zwei Hämmer, geschätzt +14,7 MiB und +0,7 s bis zum ersten Bild bei Drossel 4x) kostet jetzt +8,4 MiB gegenüber Hammer und Pulsgewehr und gleich viel Zeit bis zum ersten Bild, weil der Hammer die Sätze der Klinge nutzt. Zwei Fernkampfwaffen sind der billigste Bau (ein gemeinsamer Satz). Der Bau von heute kostet nichts mehr. Bei Drossel 4x steht das erste Bild nach rund 1,6 bis 3 s (geschätzt), der Hangar backt vor dem ersten Raum. `npm run art` (Start-Aussehen) unverändert 9 Sätze, 13 Seiten. Die Simulation (`npm run sim`) gibt für den Bau von heute dieselben Zahlen wie vor Teil 2.2.

### Spieltest 21.12.2026 am iPhone (E-077)

Rückmeldung des Besitzers nach Teil 1.2: rote Ziel-Linien der Gegner stören, um Null ein grauer eckiger Kasten. Behoben: Linien standardmässig aus (Einstellung «Ziel-Linien der Gegner»), statt dessen ein kurzes Aufblitzen am Gegner vor dem Schuss; Licht- und Scheinkarte tasten bilinear statt in Pixelblöcken ab. Der Vorrats-Container hat am Handy jetzt seine Aufheben-Taste und auf jedem Gerät den Hinweis «Vorrat öffnen». Die Röntgen-Silhouette ist ein dünner Umriss in richtiger Grösse und zeigt sich nur, wenn Null wirklich verdeckt ist. Offen: Zielen von Hand statt automatischem Ziel (eigene Sitzung). Nachtrag (zweiter Spieltest, selber Tag): Das mitlaufende Viereck um Null kam aus der Scheinkarte (durchsichtiger Start, ADD mit DST_ALPHA dunkelte den Schein im ganzen Stempel-Quadrat ab); sie beginnt jetzt deckend schwarz, Bilder in `media/shots/fix-viereck/`.

### Düsenflug (E-078, 21.12.2026)

Wunsch des Besitzers «fliegen und springen», «jetpack mässig», Schubstrahl mit Wirkung: Ausweichen halten = Düsenflug (schweben und frei lenken, rund 2,6 s), über Kisten, Förderbänder, Pressen und Nahkampf. Schubstrahl je Düsenart aus dem Rückenteil (Feuer mit Brand, Blitz mit Schock, Druck mit Stoss; Frost und Säure nur in der Tabelle), Landung mit Aufschlag der Art. Wer einen Rücken abreisst, bekommt dessen Düsenart; jeder Abriss füllt den Balken. Bauwert `jetPower` vorbereitet. Offen: «Schild equippen, ausbrechen».

### Teil 2.4 Einfache Steuerung (21.12.2026)

- Gebaut: vier Knöpfe am Handy (Hieb, Feuer, Ausweichen, eine Fähigkeit), keine Wischgeste, Feuer als zweiter Stick mit höchstens etwa 10 Grad Zielhilfe, Auto-Hilfsziel als Einstellung (aus), Abriss-Wahl mit 2 bis 3 Karten (2 s, dann das erste Teil), blauer Wegweiser mit drei Pfeilen zur offenen Tür (an), Autopilot im Pausenmenü und in den Einstellungen (aus). Entscheidung E-080.
- Erledigt mit E-083: Die Körperbilder der Gegner werden je Teil gebacken, nicht mehr je Zahl der Abrisse (vorher zeigte eine Elite nach einem Abriss, der nicht die Waffe traf, den falschen Arm).
- Offen: Der Fremdentest (`docs/plan/FREMDENTEST.md`) ist noch nicht gemacht.
- Offen: Das Rad für die vier Fähigkeiten am Handy folgt in Paket 3 (`docs/plan/RINGMENU.md`). Bis dahin liegt die Wahl im Pausenmenü.

### Gegner wie Null gebacken (E-083, 21.12.2026)

Grössen auf dem Schirm (`npm run measure:figures`, deckender Körper im Stand ohne Waffe, Höhe in CSS-Bildpunkten, Verhältnis zu Null):

| Figur | vorher 844x390 | nachher 844x390 | vorher 1280x720 | nachher 1280x720 |
|---|---|---|---|---|
| Null | 57.6 | 57.6 | 86.4 | 86.4 |
| Schlitzer, Schütze normal | 57 bis 65 (0.99 bis 1.13) | 58 bis 65 (1.01 bis 1.13) | 86 bis 98 | 88 bis 101 |
| Schlitzer, Schütze Elite | 71 bis 81 (1.24 bis 1.41) | 67 bis 79 (1.17 bis 1.37) | 107 bis 122 | 103 bis 115 |
| Schildwache normal | 60 bis 65 (1.04 bis 1.13) | 67 bis 71 (1.17 bis 1.24) | 90 bis 98 | 100 bis 107 |
| Schildwache Elite | 75 bis 81 (1.30 bis 1.41) | 79 bis 84 (1.38 bis 1.46) | 113 bis 122 | 118 bis 126 |
| Kamikaze | 62 bis 64 (1.08 bis 1.11) | 58 (1.01) | 93 bis 96 | 88 |
| Brecher-Drohne, Reparatur-Drohne | 57, 45 | unverändert | 86, 68 | unverändert |

Die Spanne bei gleicher Art kommt von den Teilen der Hersteller (Ferrox-Helm höher als Nivex). Der Schlitzer mit zwei Klingen misst mit der zweiten Klinge im Bild mehr (1.6 bis 1.9).

Backen (Node, `npm run bench:foe`): ein Satz `live` 170 bis 660 ms, `end` 50 bis 200 ms, 1.6 bis 8.4 MiB je Satz.

Hauptthread (`npm run bench:frame`, p50/p95 bei 1 Tick in ms, SwiftShader, Qualität low; je zwei Läufe, Rauschen dieser Maschine etwa ±1 ms bei 1x und ±5 ms bei 4x):

| Fall | main ohne E-083 | mit E-083 |
|---|---|---|
| Stress 844x390, 1x | 6.53/14.6, 6.23/13.37 | 8.17/13.07, 7.03/14.53 |
| Stress 844x390, 4x | 33.23/64.87, 30.37/52.9 | 40.4/72.8, 33.37/62.8 |
| Stress 1280x720, 1x | 7.03/13.6, 7.93/17.17 | 7.47/14.7, 6.9/13.17 |
| Stress 1280x720, 4x | 39.2/80.67, 37.57/72.33 | 29.97/57.43, 36.37/74.33 |
| Bot 844x390, 1x | 2.73/5.7, 3.0/7.8 | 3.63/7.93, 3.03/6.13 |
| Bot 1280x720, 1x | 3.77/7.27, 2.87/6.47 | 3.6/7.17, 3.17/7.1 |

Gezielt gemessen (Stress, 116 Einheiten, 4x): Zeichnen und Aktualisieren der Gegner kosten mit E-083 etwa 0.5 ms mehr je Bild (bei 1x etwa 0.1 ms). In den ersten Sekunden, in denen neue Arten erscheinen, gehen ihre Seiten auf die Grafikkarte: Ein solches Bild kostet bei 1x 0.5 bis 1.5 ms mehr. Davon kommt der kleine Rest im Bot-Raum, der kurz nach Raumbeginn misst. `tests/e2e/perf.spec.ts`: p50 13.1 bis 16.6 ms (Grenze 60 ms), mit 4facher Drossel 42.2 ms; die Reihe mit `E2E_CPU=4` ist grün.

Offen: Den Cast-Atlas um die Präfix-Masken der Menschenähnlichen verkleinern, denn er dient nur noch als Rückfall. Das spart Grafikspeicher.

### Teil 2.3 Kette und Abgleich: fünf Bauten (21.12.2026)

Simulation (`npm run sim`, Stufe Durchschnitt, 8 Läufe zu 2 Einsätzen je Bau und Profil, Zeiten Spielzeit). Zyklus: Profil «Gemischt» mit diesen Händen; beide Tasten: beide Hand-Tasten dauernd gehalten. Der Bot behält den Bau (eine Waffe nur als Verbesserung derselben Familie in derselben Hand).

| Bau | Einsatz Zyklus (s) | Faktor | beide Tasten (s) | Boss (s) | geladene schwere Hiebe im Schaden | Ladeschüsse im Schaden |
|---|---|---|---|---|---|---|
| Faust und Faust | 463 | 1,33 | 530 | 173 | 13 % | – |
| Klinge und Hammer | 392 | 1,13 | 427 | 139 | 13 % | – |
| Klinge und Pulsgewehr | 347 | 1 | 355 | 136 | 0 % | 26 % |
| Pulsgewehr und Schrotarm | 495 | 1,43 | 539 | 170 | – | 32 % |
| zweimal Klinge | 451 | 1,30 | 486 | 155 | 14 % | – |

Gemessen und gewählt (E-079): `DUAL_FIRE.rate` 0,6 aus Teil 2.2 machte beide Tasten mit zwei Fernkampfwaffen schneller als den Zyklus (Pulsgewehr und Schrotarm 482 gegen 489 s, zweimal Pulsgewehr 455 gegen 542 s, je 4 Läufe); mit 0,5 nicht mehr (560 gegen 489 s, 568 gegen 539 s). Der geladene schwere Hieb ohne volles Aufziehen machte reinen Nahkampf im Bau von heute fast so schnell wie den Zyklus (Gemischt nur 3 % schneller, Ziel 15 %); mit vollem Aufziehen und Kosten 50 sind es 19 %. Die Faust mit Treffer 8 war 18 % unter zwei Klingen (`kitPower`), Faust und Faust brauchte 612 s; mit Treffer 9,5 sind es 3 % unter zwei Klingen und 463 s.

### Worker-Paket verkleinern (E-074, 21.12.2026)

| Schritt | gzip des Pakets |
|---|---|
| Stand nach Teil 1.3 (ein Worker, PNG) | 22638 KiB |
| Seiten als verlustfreies WebP, gleiche Bilder geteilt | 14662 KiB |
| Aufgeteilt: Haupt-Worker / Teil 1 / Teil 2 | 5771 / 4879 / 4011 KiB |

Grenze je Worker 10240 KiB gzip. Gemessen mit `node scripts/cf-embed.mjs` und `npx wrangler@4 deploy --dry-run` in `.cf`, `.cf/s1`, `.cf/s2`. Typecheck, 446 Unit-Tests, Build und 33 Browser-Tests grün. Nicht ausgerollt.

### Ausgangswerte (Stand `2b57e58`, nachgezählt)

- 173 Commits auf `main`: 74 am 14.12., 68 am 15.12., 31 am 20.12.2026.
- `src`: 206 TypeScript-Dateien, `tests`: 60.
- Abstand heute zur Demo: 1 Zone als Folge von Räumen (Demo: 1 Karte mit 8 Abschnitten), 6 Gegnerarten (Demo: 7), 1 Boss ohne Wächter (Demo: Boss, Wächter als Paar ist Soll 1), 1 spielbarer Rahmen. Ein Einsatz dauert im Bot-Lauf rund 5 Minuten (304 bis 314 s), die Demo 30 bis 45 Minuten.
