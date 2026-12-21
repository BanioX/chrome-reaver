# Vorlage: Paket 3b «Die Zone als Karte»

> **Vorlage, Stand 21.12.2026.** Gebaut wird in Teilen (Zielbild, Abschnitt 6); die Übergabe für ein Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist.
> Teile von Paket 3b (braucht 2.1; 3b.3 braucht 3.2):
> - **3b.1** Versuch: drei Abschnitte mit zwei Ebenen und Treppe, gemessen am Handy-Modell; Entscheid Ebenen oder flach.
> - **3b.2** Karte: Abschnitte als Daten, Arenen, Speichern in der Karte, Wegsuche über Ebenen, Bot läuft durch. Darf zwei Sitzungen brauchen.
> - **3b.3** Kisten, Abkürzungen, Aufzug mit Werkbank, Boss-Tor.
> - **3b.4** Auftrag mit Schritten, Hinweis nach Stillstand, Wegweiser, Kartenansicht, Abläufe als Daten. Darf zwei Sitzungen brauchen.
> - **3b.5** Funke folgt mit Licht und Hinweis, als Platzhalter-Figur.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main. Lesezugriff auf BanioX/A1X (mit Verlauf bis 50afc01) wird gebraucht.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R10, R11, R12, Abschnitt 5 Demo-Schnitt, Abschnitt 11),
docs/GESCHICHTE.md, docs/plan/STORYSPIEL-5H.md, docs/ROADMAP.md, docs/DECISIONS.md
und die Übergabe deines Teils vom Plan-Chat (docs/plan/UEBERGABE-TEIL-<n>.md).
Baue genau Teil <n> von Paket 3b, nur «Muss». Der Entwurf kommt vor dem Bauen.
Am Ende Bilder und ein kurzes Video eines Wegs durch die Probe-Karte (Desktop mit Gamepad, Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Aus dem Gang von Raum zu Raum wird eine zusammenhängende Karte mit Ebenen, Kisten, Abkürzungen, Aufzug, Auftrag, Hinweisen und Boss-Tor (R10 bis R12). Dieses Paket baut das System und eine Probe-Karte aus 3 bis 4 Abschnitten, die jeden Baustein einmal zeigt. Die Schrotthalde baut Paket 4.

## Teile

- **3b.1:** Drei verbundene Abschnitte, zwei Ebenen (0 und 1) mit Treppe, mit der Logik aus A1X (unten). Prüfen: Liest man am Handy, wer oben und wer unten steht? Finden die Gegner ihren Weg? Hält die Bildzeit (16,7 ms am Handy-Modell, `npm run bench:frame`)? Was kostet ein Abschnitt? Kletterstelle und Seil gehören nicht in den Versuch (sie sind Muss, kommen aber erst in Teil 4.5). Geht er nicht auf: drei Sätze an den Besitzer mit Vorschlag «flache Karte mit Abgrund-Kacheln» (`T_VOID` gibt es schon); er entscheidet. Der Besitzer sieht die Probe-Karte (Video und Bilder; ein Vorschau-Link nur mit seinem Ja).
- **3b.2:** Entwurf `docs/plan/paket3b-design.md` zuerst: Datenformat einer Karte, eines Ablaufs (Auslöser und Schritte), eines Auftrags, Speichern, Kamera; das Format der Karte sieht Kletterstelle und Seil als Verbindungen schon vor (gebaut werden sie in Teil 4.5). Dann Abschnitte als Daten (Höhenkarte aus Zeilen), Arenen mit Schotten, Speichern in der Karte, Wegsuche über Ebenen; der Bot spielt die Probe-Karte zu Ende. Es gilt R12: Kisten, Tore, Abkürzungen und Befreite bleiben erledigt; normale Gegner und Arenen füllen sich neu, wenn man durchs Nest gegangen ist (bis Teil 4.2 ist das Nest der Hangar); Aufzüge sind Speicherpunkt und Schnellreise; wer zerstört wird, steht am letzten Aufzug und verliert nichts. Der Besitzer spielt einen Einsatz ohne Raum-Wechsel.
- **3b.3:** Kiste, Abkürzung, ein Aufzug mit der Werkbank aus 3.2 und ein Boss-Tor, je einmal in der Probe-Karte.
- **3b.4:** Auftrag mit Schritten (oben im Bild), Hinweis nach Stillstand, Wegweiser, Kartenansicht, Abläufe als Daten: ein Ablauf ist eine Schrittliste in `src/data`, kein Code je Moment. Der Besitzer sieht Auftrag, Hinweis und Wegweiser in der Probe-Karte.
- **3b.5:** Funke folgt mit Licht und Hinweis, als Platzhalter-Figur; er fliegt mit, auch über Abgründe. Befreiung und Aussehen kommen in Paket 4, Schweissen ist Soll 11.

**Nicht hier** (Zielbild Abschnitt 5): Kletterstelle und Seil (Muss, Teil 4.5); die zweite Kletterstelle und das zweite Seil (Soll 2), Laser-Falle und Ausweich-Sprung (Soll 8), Fundstücke und DNA-Paare (Soll 7), dritte Ebene, weitere Kletterstellen und Seile, zweiter Aufzug, Schweissen, Tagebuch (Soll 11); Teile, die Wege öffnen (Kann).

## Fertig, wenn

- [ ] Die Probe-Karte zeigt: zwei Ebenen mit Treppe, Arena mit Schotten, Kiste, Abkürzung, Aufzug mit Werkbank, Ablauf, Auftrag mit Schritten, Hinweis nach Stillstand, Wegweiser, Kartenansicht, Boss-Tor; Funke folgt; der Bot spielt sie zu Ende
- [ ] 16,7 ms je Bild am Handy-Modell; Spielstand-Umzug mit Test; Logik aus A1X mit Herkunft in `docs/DECISIONS.md`
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`; `npm run sim`, `npm run wiki`, `npm run docs` nachgeführt, Begriffe (Abschnitt, Arena, Kiste, Abkürzung, Ablauf, Aufzug) in `CLAUDE.md`
- [ ] Texte Deutsch und Englisch; Kartenansicht und alle Menüs mit Touch, Maus, Tastatur und Gamepad

## Tabu

Neue Gegner, Waffen, Bosse; Texte der Geschichte über Platzhalter hinaus (Paket 4); Kletterstellen und Seile (Teil 4.5; mehr davon Soll 2 und 11).

## Aus der Prüfung vom 20.12.2026

- **Heute:** einzelne geschlossene, flache Räume. `Level` in `src/core/level.ts` kennt Kachelarten (`T_FREE` bis `T_VOID`), keine Höhe; `generateRoom` in `src/core/roomgen.ts` baut eine geschlossene Rechteck-Arena; `buildMission` in `src/core/mission.ts` einen Graph aus `MISSION_ROOMS = 6` Räumen (`balance.ts`); `Session` in `src/core/session.ts` baut je Raum eine neue `World`, jeder Raumeintritt ist ein Speicherpunkt; die Wegsuche der Gegner reicht nur begrenzt (`src/core/ai.ts`, Grenze `nd > 120`); der Boden ist ein Bild je Raum (`paintGround` in `src/render/roomground.ts`); die Kamera dreht frei (`src/render/view.ts`); Bot in `src/core/botmission.ts`. Neu und im Code nicht vorhanden: Schotten, Kisten, Abkürzungen, Aufzug, Auftrag, Hinweise, Wegweiser, Boss-Tor, Kartenansicht, Abläufe als Daten, Begleiter.
- **Herkunft (A1X):** Repo `BanioX/A1X` mit Lesezugriff, Stand `50afc01` (93 Commits hinter dem heutigen Stand). Aus `src/terrain.ts` die reine Logik, die Klasse `Terrain` (Höhenkarte aus Zeilen, `bfs`, `field`, `exitField`, `pass`, `walkable`, `next`, `path`; etwa die ersten 215 von 360 Zeilen); `bake` (Zeichnen) wird neu in Phaser geschrieben. Den Wegweiser (`guide` und `trail` in `src/render2.ts`) nur als Vorbild. Am heutigen Stand ist die Datei eine andere (217 Zeilen). Ist der Stand nicht erreichbar, neu schreiben nach der Beschreibung (Ziffer = Ebene, `#` Mauer, `~` Abgrund, begehbar bei Unterschied höchstens 1, Wegfeld per Breitensuche) statt kopieren.
- **Stolperstein:** Chrome Reaver hat keine Höhe je Kachel; die Höhenlogik passt nur mit Umbau von `Level`, Sichtlinie, Geschossen, Kamera und Wegsuche.
- **Grösse:** 5 Teile, bis zu 7 Sitzungen (3b.2 und 3b.4 je bis zwei). Das ist das technisch grösste Paket; die Kürz-Regeln stehen im Zielbild (Abschnitt 11, Kalender in Abschnitt 6).
