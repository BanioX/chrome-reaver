<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 16,8 s | ja |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 22,3 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 117 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 48 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 3,7 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 41 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 170 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,9 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 19,9 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 41 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 19 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 37 % | nein |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 49 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 35 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,3 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 396 | 0,8 | 2,3 | 12 | 156 | 53 | 44 | 2,3 | 2,8 | 3,5 | 20 | 25 | 127 | 337 |
| Anfänger | Fernkampf | 14 von 16 | 2 | 534 | 3,6 | 7,8 | 58,5 | 198 | 76 | 80 | 2 | 1,8 | 3 | 54 | 29 | 206 | 484 |
| Anfänger | Gemischt | 16 von 16 | 0 | 340 | 1,3 | 3,4 | 16,5 | 118 | 48 | 45 | 1,9 | 2,3 | 2,9 | 9 | 20 | 54 | 294 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 396 | 0,9 | 3,1 | 15,6 | 149 | 54 | 43 | 2,3 | 2,8 | 3,2 | 32 | 24 | 130 | 346 |
| Durchschnitt | Fernkampf | 14 von 16 | 2 | 521 | 3,5 | 7,8 | 39,5 | 201 | 75 | 66 | 1,8 | 2 | 2,8 | 41 | 25 | 170 | 488 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 339 | 1,2 | 3,1 | 16,8 | 117 | 49 | 45 | 2 | 2,3 | 3,7 | 23 | 23 | 90 | 303 |
| Gut | Nahkampf | 16 von 16 | 0 | 375 | 0,7 | 3 | 12,6 | 145 | 52 | 41 | 2,1 | 2,7 | 3,4 | 34 | 27 | 138 | 343 |
| Gut | Fernkampf | 14 von 16 | 2 | 554 | 3,2 | 7,1 | 39,9 | 210 | 79 | 67 | 1,7 | 2 | 3,6 | 45 | 25 | 125 | 495 |
| Gut | Gemischt | 16 von 16 | 0 | 344 | 1,2 | 3,2 | 15,2 | 120 | 49 | 45 | 2 | 2,4 | 2,8 | 28 | 19 | 92 | 314 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 36 % | 0 % | 0 % | 43 % | 9 % | 7 % | 5 % | 61 % / 10 % / 10 % / 4 % / 14 % | 2647 | 654 | 599 |
| Anfänger | Fernkampf | 13 % | 28 % | 17 % | 20 % | 9 % | 5 % | 8 % | 31 % / 37 % / 9 % / 15 % / 8 % | 1975 | 485 | 338 |
| Anfänger | Gemischt | 19 % | 0 % | 29 % | 33 % | 7 % | 6 % | 6 % | 49 % / 21 % / 9 % / 12 % / 10 % | 1965 | 563 | 414 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 42 % | 12 % | 7 % | 6 % | 60 % / 8 % / 10 % / 6 % / 15 % | 2670 | 909 | 496 |
| Durchschnitt | Fernkampf | 11 % | 28 % | 16 % | 22 % | 8 % | 5 % | 9 % | 31 % / 37 % / 7 % / 14 % / 11 % | 2131 | 840 | 276 |
| Durchschnitt | Gemischt | 19 % | 0 % | 25 % | 34 % | 9 % | 6 % | 6 % | 49 % / 19 % / 9 % / 12 % / 12 % | 2072 | 773 | 320 |
| Gut | Nahkampf | 31 % | 0 % | 0 % | 45 % | 12 % | 7 % | 5 % | 60 % / 8 % / 10 % / 6 % / 16 % | 2519 | 985 | 410 |
| Gut | Fernkampf | 11 % | 28 % | 15 % | 23 % | 9 % | 5 % | 9 % | 28 % / 40 % / 6 % / 13 % / 12 % | 2265 | 1059 | 314 |
| Gut | Gemischt | 20 % | 0 % | 24 % | 36 % | 9 % | 6 % | 5 % | 50 % / 18 % / 7 % / 12 % / 12 % | 2199 | 943 | 317 |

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
