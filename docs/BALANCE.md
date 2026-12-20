<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 13,6 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 15,5 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 108 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 46 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,7 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 41 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 168 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 10,5 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 20,3 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 42 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 20 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 38 % | nein |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 49 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 36 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,5 | nein |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 395 | 1,1 | 2,3 | 11,9 | 156 | 53 | 41 | 2,5 | 2,8 | 3,1 | 20 | 25 | 124 | 369 |
| Anfänger | Fernkampf | 14 von 16 | 2 | 579 | 3,5 | 8,1 | 45,2 | 201 | 74 | 61 | 2 | 2 | 3,4 | 54 | 29 | 191 | 451 |
| Anfänger | Gemischt | 16 von 16 | 0 | 348 | 1,2 | 3,6 | 17,5 | 126 | 49 | 45 | 2 | 2,3 | 3,9 | 9 | 20 | 81 | 298 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 393 | 1,1 | 2,5 | 12,7 | 157 | 53 | 43 | 2,4 | 2,8 | 3,4 | 32 | 24 | 130 | 353 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 574 | 3,3 | 8,3 | 37,4 | 190 | 77 | 69 | 1,8 | 2 | 3,7 | 41 | 25 | 168 | 445 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 334 | 1,2 | 3,1 | 13,6 | 108 | 47 | 41 | 1,8 | 2,7 | 2,7 | 23 | 22 | 113 | 309 |
| Gut | Nahkampf | 16 von 16 | 0 | 400 | 0,8 | 2,4 | 9,8 | 153 | 55 | 46 | 2,2 | 2,6 | 3,5 | 34 | 27 | 141 | 357 |
| Gut | Fernkampf | 16 von 16 | 0 | 532 | 2,8 | 7,8 | 38 | 206 | 76 | 52 | 2 | 2,4 | 2,7 | 45 | 25 | 183 | 472 |
| Gut | Gemischt | 16 von 16 | 0 | 338 | 1,1 | 3 | 11,9 | 119 | 46 | 42 | 2 | 2,8 | 3 | 28 | 19 | 79 | 298 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 36 % | 0 % | 0 % | 42 % | 9 % | 7 % | 6 % | 63 % / 8 % / 11 % / 4 % / 13 % | 2498 | 619 | 592 |
| Anfänger | Fernkampf | 13 % | 28 % | 17 % | 21 % | 8 % | 5 % | 9 % | 32 % / 34 % / 10 % / 15 % / 9 % | 2045 | 514 | 320 |
| Anfänger | Gemischt | 19 % | 1 % | 28 % | 32 % | 9 % | 6 % | 6 % | 48 % / 19 % / 11 % / 12 % / 10 % | 1909 | 522 | 413 |
| Durchschnitt | Nahkampf | 34 % | 0 % | 0 % | 42 % | 11 % | 7 % | 6 % | 59 % / 7 % / 12 % / 7 % / 14 % | 2585 | 892 | 442 |
| Durchschnitt | Fernkampf | 10 % | 27 % | 15 % | 22 % | 9 % | 5 % | 12 % | 29 % / 38 % / 7 % / 15 % / 11 % | 2145 | 795 | 303 |
| Durchschnitt | Gemischt | 19 % | 0 % | 26 % | 34 % | 10 % | 6 % | 5 % | 49 % / 20 % / 8 % / 12 % / 11 % | 2041 | 785 | 330 |
| Gut | Nahkampf | 32 % | 0 % | 0 % | 45 % | 12 % | 7 % | 4 % | 60 % / 7 % / 11 % / 5 % / 17 % | 2815 | 1064 | 400 |
| Gut | Fernkampf | 10 % | 28 % | 15 % | 21 % | 10 % | 6 % | 10 % | 27 % / 40 % / 6 % / 16 % / 11 % | 2273 | 976 | 307 |
| Gut | Gemischt | 19 % | 0 % | 24 % | 36 % | 9 % | 6 % | 5 % | 49 % / 19 % / 7 % / 13 % / 12 % | 2114 | 915 | 322 |

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zäh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,5 | 0 | 1,3 | 1 | 24,7 | 2 |
| gunner | normal | 2,2 | 0 | 1,3 | 1 | 22 | 2 |
| ram_drone | normal | 2,5 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 6,4 | 1 | 2,7 | 1 | 32,5 | 3 |
| kamikaze | normal | 1,1 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,4 | 0 | 0,6 | 0 | – | – |
