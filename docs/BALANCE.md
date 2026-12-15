<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 14,8 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 16,4 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 121 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 47 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,6 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 42 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 173 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,8 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 19,3 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 40 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 19 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 40 % | nein |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 50 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 34 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,4 | nein |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 382 | 1 | 2,2 | 10,6 | 156 | 51 | 41 | 2,4 | 2,8 | 2,5 | 21 | 22 | 84 | 342 |
| Anfänger | Fernkampf | 14 von 16 | 2 | 544 | 3,6 | 7,8 | 52,5 | 205 | 85 | 60 | 2,1 | 2,5 | 3,5 | 54 | 29 | 168 | 468 |
| Anfänger | Gemischt | 16 von 16 | 0 | 335 | 1,2 | 2,9 | 13,4 | 118 | 49 | 41 | 2,2 | 2,7 | 2,3 | 9 | 20 | 42 | 300 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 389 | 1 | 2,7 | 12,2 | 153 | 51 | 45 | 2,3 | 2,8 | 3,1 | 33 | 24 | 130 | 344 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 548 | 3,2 | 7,7 | 46,3 | 187 | 76 | 65 | 1,7 | 2 | 2,4 | 42 | 25 | 173 | 460 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 339 | 1,2 | 3,4 | 14,8 | 121 | 47 | 43 | 1,8 | 2,4 | 2,6 | 23 | 21 | 114 | 296 |
| Gut | Nahkampf | 16 von 16 | 0 | 389 | 0,8 | 3,4 | 9,7 | 149 | 53 | 46 | 2,1 | 2,8 | 3,1 | 35 | 27 | 145 | 366 |
| Gut | Fernkampf | 16 von 16 | 0 | 537 | 2,9 | 7,2 | 36,5 | 199 | 74 | 59 | 1,9 | 2,2 | 2,7 | 47 | 25 | 142 | 440 |
| Gut | Gemischt | 16 von 16 | 0 | 335 | 1,2 | 3,4 | 15,4 | 116 | 47 | 40 | 2,2 | 2,7 | 3 | 28 | 19 | 44 | 306 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 36 % | 0 % | 0 % | 41 % | 9 % | 7 % | 6 % | 61 % / 8 % / 13 % / 5 % / 13 % | 2410 | 607 | 551 |
| Anfänger | Fernkampf | 14 % | 25 % | 18 % | 19 % | 7 % | 6 % | 11 % | 33 % / 35 % / 11 % / 13 % / 8 % | 2009 | 497 | 349 |
| Anfänger | Gemischt | 18 % | 1 % | 29 % | 32 % | 8 % | 7 % | 6 % | 47 % / 19 % / 11 % / 13 % / 11 % | 1815 | 496 | 362 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 44 % | 11 % | 7 % | 5 % | 60 % / 8 % / 10 % / 7 % / 15 % | 2564 | 901 | 457 |
| Durchschnitt | Fernkampf | 11 % | 28 % | 15 % | 22 % | 9 % | 5 % | 11 % | 30 % / 40 % / 6 % / 13 % / 11 % | 2275 | 856 | 288 |
| Durchschnitt | Gemischt | 19 % | 0 % | 26 % | 35 % | 9 % | 6 % | 5 % | 50 % / 19 % / 8 % / 11 % / 11 % | 2090 | 813 | 325 |
| Gut | Nahkampf | 31 % | 0 % | 0 % | 45 % | 12 % | 7 % | 5 % | 60 % / 7 % / 11 % / 6 % / 17 % | 2633 | 1078 | 445 |
| Gut | Fernkampf | 11 % | 28 % | 15 % | 22 % | 9 % | 5 % | 10 % | 29 % / 39 % / 6 % / 14 % / 11 % | 2282 | 961 | 301 |
| Gut | Gemischt | 18 % | 0 % | 24 % | 35 % | 10 % | 6 % | 6 % | 48 % / 20 % / 8 % / 13 % / 12 % | 2189 | 942 | 352 |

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
