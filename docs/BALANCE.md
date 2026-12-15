<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 4, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 15,2 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 125 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 48 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,3 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 56 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 541 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 10,5 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 21,5 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 4 von 4 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 48 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 4 von 4 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 23 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 37 % | nein |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 45 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 35 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,4 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 8 von 8 | 0 | 371 | 0,8 | 2,2 | 12,7 | 159 | 50 | 44 | 2,1 | 2,7 | 3,6 | 21 | 22 | 132 | 333 |
| Anfänger | Fernkampf | 7 von 8 | 1 | 520 | 3,5 | 6,9 | 47,4 | 223 | 69 | 76 | 1,6 | 2,2 | 1,8 | 51 | 24 | 223 | 464 |
| Anfänger | Gemischt | 8 von 8 | 0 | 327 | 1,2 | 3,4 | 15,5 | 118 | 46 | 49 | 1,8 | 2,5 | 2,7 | 29 | 19 | 125 | 292 |
| Durchschnitt | Nahkampf | 8 von 8 | 0 | 385 | 0,7 | 2 | 13,2 | 163 | 47 | 53 | 1,9 | 2,8 | 2,9 | 33 | 25 | 137 | 339 |
| Durchschnitt | Fernkampf | 6 von 8 | 2 | 538 | 3,8 | 10,6 | 50,2 | 212 | 82 | 66 | 1,9 | 2,3 | 2 | 56 | 26 | 541 | 673 |
| Durchschnitt | Gemischt | 8 von 8 | 0 | 335 | 1,2 | 3,7 | 15,2 | 125 | 47 | 48 | 2 | 2,7 | 2,3 | 29 | 20 | 128 | 297 |
| Gut | Nahkampf | 8 von 8 | 0 | 370 | 0,8 | 2,9 | 10 | 142 | 46 | 44 | 1,9 | 2,8 | 1,6 | 37 | 29 | 137 | 347 |
| Gut | Fernkampf | 8 von 8 | 0 | 536 | 2,4 | 7,9 | 25,8 | 191 | 72 | 61 | 1,7 | 1,8 | 2,4 | 45 | 25 | 150 | 396 |
| Gut | Gemischt | 8 von 8 | 0 | 339 | 1,1 | 3 | 11,9 | 121 | 44 | 49 | 2 | 2,5 | 2,3 | 27 | 20 | 85 | 308 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 41 % | 0 % | 0 % | 40 % | 8 % | 7 % | 5 % | 63 % / 9 % / 11 % / 4 % / 13 % | 1185 | 288 | 274 |
| Anfänger | Fernkampf | 14 % | 30 % | 17 % | 18 % | 8 % | 5 % | 8 % | 35 % / 38 % / 7 % / 10 % / 9 % | 1018 | 265 | 173 |
| Anfänger | Gemischt | 20 % | 1 % | 28 % | 33 % | 8 % | 6 % | 4 % | 47 % / 22 % / 10 % / 11 % / 11 % | 935 | 234 | 206 |
| Durchschnitt | Nahkampf | 35 % | 0 % | 0 % | 43 % | 11 % | 6 % | 5 % | 62 % / 7 % / 12 % / 6 % / 13 % | 1310 | 402 | 207 |
| Durchschnitt | Fernkampf | 11 % | 28 % | 15 % | 20 % | 8 % | 5 % | 13 % | 31 % / 37 % / 9 % / 14 % / 10 % | 1006 | 396 | 123 |
| Durchschnitt | Gemischt | 18 % | 0 % | 26 % | 36 % | 9 % | 6 % | 5 % | 45 % / 23 % / 8 % / 13 % / 11 % | 1027 | 362 | 172 |
| Gut | Nahkampf | 32 % | 0 % | 0 % | 44 % | 13 % | 6 % | 5 % | 61 % / 6 % / 10 % / 6 % / 17 % | 1255 | 469 | 192 |
| Gut | Fernkampf | 10 % | 26 % | 13 % | 25 % | 8 % | 5 % | 12 % | 27 % / 42 % / 5 % / 15 % / 12 % | 1072 | 465 | 134 |
| Gut | Gemischt | 19 % | 0 % | 25 % | 37 % | 8 % | 6 % | 5 % | 52 % / 16 % / 7 % / 13 % / 12 % | 988 | 432 | 150 |

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zäh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,2 | 0 | 1,3 | 1 | 19,6 | 2 |
| gunner | normal | 2,2 | 0 | 1,3 | 1 | 18,6 | 2 |
| ram_drone | normal | 2,2 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 7,1 | 1 | 3,4 | 1 | 32,5 | 3 |
| kamikaze | normal | 0,7 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,4 | 0 | 0,6 | 0 | – | – |
