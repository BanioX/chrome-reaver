# Vorlage: Paket 4 «Die Demo: Akt 1 in der Schrotthalde»

> **Vorlage, Stand 21.12.2026.** Gebaut wird in Teilen (Zielbild, Abschnitt 6); die Übergabe für ein Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist.
> Teile von Paket 4 (braucht 3b.4 und 3b.5; 4.3 braucht 3.1 und 1.3):
> - **4.1** Entwurf (Karte, Gegner, Einheiten, Funksprüche als Liste an den Besitzer) und die Schrotthalde mit 8 Abschnitten begehbar mit Platzhaltern.
> - **4.2** Anfang auf dem Band, Befreiung von Funke, Weg ins Nest, Nest als Abschnitt mit Werkbank, Aufträge. Darf zwei Sitzungen brauchen.
> - **4.3** Einheiten der Zone bis etwa 20, die siebte Gegnerart, Gegner in der Karte.
> - **4.4** Mahlwerk in der Karte, Ende, Schluss-Karte, Funksprüche.
> - **4.5** Eine Kletterstelle und ein Seil in der Schrotthalde (R10; das «trotzdem» des Besitzers): hier ist das Muss erreicht.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (Abschnitt 5 Demo-Schnitt, Abschnitt 6, R15 bis R17),
docs/GESCHICHTE.md (Akt 1, Aufträge), docs/plan/STORYSPIEL-5H.md, docs/ROADMAP.md, docs/DECISIONS.md
und die Übergabe deines Teils vom Plan-Chat (docs/plan/UEBERGABE-TEIL-<n>.md).
Baue genau Teil <n> von Paket 4, nur «Muss». Bei 4.1 erst der Entwurf mit der Karte der Schrotthalde.
Am Ende ein Video der ersten fünf Minuten, Bilder (Desktop mit Gamepad, Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Die Demo als ganzes Stück Spiel: 30 bis 45 Minuten Schrotthalde mit Anfang, Mitte und Höhepunkt. Ein neuer Spieler ist nach 60 Sekunden im Kampf und hat nach 5 Minuten ein abgerissenes Teil angebaut (Auftrag §14).

## Teile

- **4.1:** Entwurf `docs/plan/paket4-design.md`: Karte der Schrotthalde (8 Abschnitte im Muss, bis 12 im Soll; in Version 1.0 etwa 12 bis 15), Hauptweg und Abzweige, zwei Ebenen (oder flach nach dem Entscheid aus 3b.1), Lage von Kisten, zwei Abkürzungen, Aufzug mit Werkbank, Boss-Tor und vier Abläufen, dazu die Stelle für die Kletterstelle und der Abgrund für das Seil (Teil 4.5); die siebte Gegnerart; die Einheiten der Zone; Funksprüche von Akt 1 (höchstens 40) und die Aufträge (`docs/GESCHICHTE.md`). Der Besitzer sieht die Listen, bevor gebaut wird. Dann die Karte begehbar mit Platzhaltern; er spielt den Weg bis zum Boss-Tor.
- **4.2:** Anfang auf dem Band, Befreiung von Funke, Weg ins Nest, das Nest als Abschnitt der Karte mit der Werkbank (bisher der Hangar), die Aufträge von Akt 1. Texte (Funksprüche, Aufträge) in beiden Sprachen.
- **4.3:** Einheiten der Zone bis etwa 20 (feste Einheiten nach R13), die siebte Gegnerart mit Bild im gewählten Aussehen, Verhalten und Wiki, Gegner in der Karte.
- **4.4:** Mahlwerk in der Karte, Ende mit der Serienfertigung und Schluss-Karte, restliche Funksprüche. Schluss-Karte und Sprecher dürfen Platzhalter aus Code sein; die Bilder kommen über `BanioX/art-pipeline` (Paket 5; für die Figuren der Geschichte gilt nur Auftrag 0007). Dazu ein Beobachtungsblatt für den Fremdtest (was beobachten, welche Fragen). Der Besitzer spielt die Demo von Anfang bis Schluss.
- **4.5:** Eine markierte Kletterstelle (Leiter, Rohr oder Kante mit Griffen) verbindet zwei Flächen ohne Treppe; ein Seil spannt sich zwischen zwei Ankern über einen Abgrund (R10: am ersten Anker mit der Aktion werfen, darüber laufen; auf dem Seil kann man schiessen, nicht ausweichen). Keine neue Taste. Der Wegweiser folgt beiden, der Bot benutzt beide. Wie Gegner damit umgehen, legt der Entwurf des Teils fest. Ist die Karte nach dem Entscheid aus 3b.1 flach, bleibt das Seil über einem Abgrund; über die Kletterstelle entscheidet dann der Besitzer. Er spielt beide Stellen.

**Soll und Kann, nicht hier** (Zielbild Abschnitt 5; je Stück ein Teil in der Reserve, in fester Reihenfolge, zuerst der Wächter als Paar mit Kombo, R15): Soll 1 bis 11, darunter Kodex, drei Nebenaufträge, fünf Befreite und der Zähler «Befreit», DNA-Paare, Gadgets mit Kettenreaktionen (R16). Das Kann beginnt vor Tor 4 nicht.

## Fertig, wenn

- [ ] Das Muss steht (Zielbild Abschnitt 5): sieben Gegnerarten, etwa 20 feste Einheiten, die Schrotthalde als Karte mit 8 Abschnitten, zwei Ebenen, Kisten, zwei Abkürzungen, einem Aufzug mit Werkbank, einem Auftrag mit Schritten, Hinweis nach Stillstand, Wegweiser, Kartenansicht, Boss-Tor und vier Abläufen (oder flach nach dem Entscheid aus 3b.1), einer Kletterstelle und einem Seil, Anfang auf dem Band, Funke als Begleiter, das Nest, Mahlwerk, Schluss-Karte, Funksprüche für Akt 1; Abriss so gut wie heute oder besser
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`; `npm run sim`, `npm run wiki`, `npm run docs` nachgeführt; Texte Deutsch und Englisch; alles mit Touch, Maus, Tastatur und Gamepad
- [ ] Einmal ein Windows-Paket gebaut (`npm run dist:win`) und an einem PC gestartet; geht der Bau in der Sitzung nicht, steht das mit Grund in der Meldung, und der Besitzer baut es am eigenen PC
- [ ] Die Meldung nennt, wie viele Sitzungen ein Abschnitt, eine Gegnerart und eine Einheit gekostet haben (Grundlage für Version 1.0)

Der Fremdtest der ganzen Demo (12.04. bis 18.04.2027, 3 bis 5 Personen, PC und Handy) und Tor 4 liegen beim Besitzer (Zielbild, Abschnitt 7), nicht bei der Sitzung.

## Tabu

Zonen nach der Schrotthalde, Exo-Rahmen (nur das Bild im Ausblick), Inhalte von Akt 2 und 3, Soll und Kann vor dem Muss.

## Aus der Prüfung vom 20.12.2026

- **Heute:** eine Zone, `ZONES` in `src/data/zones.ts`, mit sechs Gegnerarten: `slasher`, `gunner`, `ram_drone`, `shield_guard`, `kamikaze`, `repair_drone` (`src/data/enemies.ts`, Bilder in `src/art/cast/enemies.ts`). Die siebte kommt neu; der Gegner mit zwei Nahkampfwaffen aus Teil 2.3 ist eine Ausrüstung, keine Art. `BOSSES` in `src/data/bosses.ts` enthält nur das Mahlwerk (Halle: `src/core/shredhall.ts`); ein Wächter ist nicht definiert, `guardian` in `TtkClass` (`balance.ts`) ist nur eine Zeitklasse. Ein Einsatz hat sechs Räume (`MISSION_ROOMS`).
- **Fehlt im Code ganz:** Anfang auf dem Band, Funke, das Nest als Abschnitt, Funksprüche, Aufträge, Schluss-Karte, Sprecher-Bilder; Texte entstehen in `src/i18n`.
- **Grösse:** 5 Teile, bis 6 Sitzungen (4.2 bis zwei). Jede Karte, Gegnerart und Einheit hat Daten, Bild, Text in zwei Sprachen und Tests.
- **Stolpersteine:** Die Fremd-Probe kann keine Sitzung leisten (Personen und Link braucht der Besitzer; ein Link nur mit seinem Ja).
