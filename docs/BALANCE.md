<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 4, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 20,6 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 114 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 48 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,3 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 55 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 209 s | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 4 von 4 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 32 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 48 % | nein |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 38 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 35 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,3 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 8 von 8 | 0 | 383 | 1 | 2,4 | 14,5 | 149 | 50 | 44 | 2 | 2,5 | 2,8 | 22 | 23 | 149 | 342 |
| Anfänger | Fernkampf | 8 von 8 | 0 | 529 | 3,4 | 7,5 | 65,6 | 185 | 69 | 74 | 1,5 | 1,5 | 4,3 | 75 | 24 | 220 | 469 |
| Anfänger | Gemischt | 8 von 8 | 0 | 336 | 1,2 | 3,5 | 16,6 | 129 | 46 | 41 | 1,6 | 1,2 | 2,8 | 32 | 19 | 32 | 313 |
| Durchschnitt | Nahkampf | 8 von 8 | 0 | 381 | 0,7 | 2,5 | 16,9 | 147 | 50 | 47 | 2 | 2,3 | 2,8 | 28 | 24 | 104 | 349 |
| Durchschnitt | Fernkampf | 8 von 8 | 0 | 513 | 2,5 | 6,7 | 74,1 | 189 | 63 | 79 | 1,3 | 1,2 | 2,8 | 55 | 26 | 209 | 469 |
| Durchschnitt | Gemischt | 8 von 8 | 0 | 346 | 1,2 | 3,8 | 20,6 | 114 | 48 | 44 | 1,5 | 1,8 | 2,3 | 19 | 20 | 138 | 307 |
| Gut | Nahkampf | 8 von 8 | 0 | 395 | 1 | 2,9 | 15,1 | 152 | 51 | 42 | 1,8 | 2,5 | 3,1 | 37 | 27 | 152 | 374 |
| Gut | Fernkampf | 8 von 8 | 0 | 539 | 2,7 | 7,6 | 54,1 | 173 | 71 | 63 | 1,5 | 1,3 | 3,9 | 63 | 25 | 227 | 453 |
| Gut | Gemischt | 8 von 8 | 0 | 359 | 1,3 | 4,4 | 14,4 | 129 | 53 | 45 | 1,7 | 2 | 3 | 34 | 21 | 145 | 333 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 37 % | 0 % | 0 % | 35 % | 12 % | 6 % | 9 % | 61 % / 14 % / 10 % / 3 % / 12 % | 254 | 408 |
| Anfänger | Fernkampf | 16 % | 25 % | 19 % | 18 % | 9 % | 5 % | 8 % | 31 % / 43 % / 8 % / 11 % / 8 % | 237 | 296 |
| Anfänger | Gemischt | 18 % | 1 % | 28 % | 29 % | 11 % | 5 % | 8 % | 44 % / 26 % / 11 % / 10 % / 9 % | 208 | 295 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 41 % | 12 % | 6 % | 7 % | 55 % / 17 % / 8 % / 6 % / 14 % | 364 | 464 |
| Durchschnitt | Fernkampf | 14 % | 28 % | 17 % | 19 % | 10 % | 5 % | 8 % | 28 % / 48 % / 6 % / 10 % / 9 % | 311 | 303 |
| Durchschnitt | Gemischt | 17 % | 0 % | 26 % | 35 % | 9 % | 5 % | 7 % | 38 % / 32 % / 9 % / 10 % / 12 % | 357 | 342 |
| Gut | Nahkampf | 33 % | 0 % | 0 % | 38 % | 15 % | 6 % | 8 % | 57 % / 15 % / 9 % / 3 % / 16 % | 461 | 491 |
| Gut | Fernkampf | 12 % | 27 % | 16 % | 20 % | 11 % | 5 % | 9 % | 23 % / 50 % / 6 % / 12 % / 10 % | 410 | 317 |
| Gut | Gemischt | 15 % | 1 % | 24 % | 33 % | 14 % | 5 % | 8 % | 37 % / 34 % / 7 % / 10 % / 12 % | 410 | 401 |

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten.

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
