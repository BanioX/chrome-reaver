<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 13,6 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 12,4 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 115 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 43 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,2 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 46 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 219 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,6 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 18,3 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 47 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 16 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 34 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 54 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 23 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,5 | nein |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 4 % | ja |
| Länge eines Lade-Zyklus, GELADEN bis GELADEN (Mittel, gemischt) | 5 bis 10 s | 22,1 s | nein |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 15 % | nein |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 43 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 308 s gegen 311 s | nein |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 378 | 0,8 | 2,2 | 10,9 | 153 | 51 | 38 | 2,2 | 2,9 | 3 | 22 | 26 | 127 | 320 |
| Anfänger | Fernkampf | 16 von 16 | 0 | 570 | 3,3 | 7,6 | 32,7 | 194 | 73 | 82 | 2,7 | 2,3 | 3,2 | 52 | 30 | 237 | 526 |
| Anfänger | Gemischt | 16 von 16 | 0 | 311 | 1,1 | 2,6 | 10 | 118 | 46 | 31 | 2,2 | 2,7 | 2,3 | 23 | 17 | 104 | 258 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 320 | 1,2 | 2 | 11,8 | 122 | 45 | 33 | 2,1 | 2,8 | 2,5 | 11 | 18 | 106 | 259 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 365 | 0,9 | 2,2 | 13,8 | 144 | 51 | 40 | 2,2 | 2,8 | 2,7 | 33 | 24 | 125 | 316 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 544 | 2,5 | 8,2 | 30,5 | 209 | 69 | 69 | 2,2 | 2,3 | 2,6 | 46 | 27 | 219 | 488 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 311 | 1,1 | 2,4 | 13,6 | 115 | 45 | 34 | 1,9 | 2,6 | 2,2 | 26 | 19 | 110 | 258 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 308 | 1,2 | 2,4 | 12,6 | 112 | 45 | 34 | 1,8 | 2,7 | 2,7 | 27 | 20 | 111 | 255 |
| Gut | Nahkampf | 16 von 16 | 0 | 374 | 0,8 | 1,9 | 11,4 | 145 | 51 | 37 | 2 | 2,8 | 2,8 | 32 | 26 | 124 | 321 |
| Gut | Fernkampf | 16 von 16 | 0 | 534 | 2,4 | 7,1 | 27,3 | 200 | 68 | 72 | 2,6 | 2,2 | 3,1 | 47 | 26 | 185 | 483 |
| Gut | Gemischt | 16 von 16 | 0 | 303 | 1,1 | 2,7 | 11,1 | 110 | 44 | 33 | 1,9 | 2,7 | 2,2 | 26 | 19 | 102 | 254 |
| Gut | Beide Tasten | 16 von 16 | 0 | 310 | 1,1 | 2,6 | 13,1 | 114 | 44 | 35 | 1,8 | 2,7 | 2,6 | 28 | 20 | 114 | 265 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 39 % | 0 % | 0 % | 40 % | 9 % | 7 % | 5 % | 72 % / 6 % / 9 % / 4 % / 9 % | 2288 | 510 | 537 |
| Anfänger | Fernkampf | 14 % | 34 % | 15 % | 19 % | 6 % | 7 % | 4 % | 35 % / 34 % / 6 % / 20 % / 5 % | 1983 | 421 | 331 |
| Anfänger | Gemischt | 16 % | 16 % | 18 % | 32 % | 6 % | 7 % | 4 % | 49 % / 21 % / 7 % / 15 % / 9 % | 1759 | 452 | 413 |
| Anfänger | Beide Tasten | 29 % | 20 % | 1 % | 34 % | 6 % | 7 % | 4 % | 60 % / 12 % / 9 % / 9 % / 9 % | 1863 | 456 | 411 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 41 % | 13 % | 7 % | 7 % | 70 % / 5 % / 8 % / 5 % / 11 % | 2284 | 718 | 372 |
| Durchschnitt | Fernkampf | 11 % | 39 % | 14 % | 20 % | 6 % | 6 % | 3 % | 35 % / 34 % / 5 % / 19 % / 7 % | 2004 | 543 | 250 |
| Durchschnitt | Gemischt | 16 % | 17 % | 16 % | 33 % | 7 % | 7 % | 4 % | 54 % / 16 % / 6 % / 14 % / 10 % | 1798 | 594 | 282 |
| Durchschnitt | Beide Tasten | 25 % | 21 % | 1 % | 35 % | 7 % | 7 % | 4 % | 63 % / 7 % / 7 % / 10 % / 12 % | 1805 | 582 | 260 |
| Gut | Nahkampf | 34 % | 0 % | 0 % | 44 % | 12 % | 7 % | 3 % | 71 % / 5 % / 7 % / 5 % / 12 % | 2398 | 786 | 350 |
| Gut | Fernkampf | 11 % | 34 % | 12 % | 21 % | 7 % | 7 % | 8 % | 32 % / 35 % / 4 % / 22 % / 7 % | 2076 | 729 | 259 |
| Gut | Gemischt | 16 % | 17 % | 14 % | 36 % | 7 % | 7 % | 3 % | 54 % / 17 % / 4 % / 14 % / 11 % | 1833 | 690 | 268 |
| Gut | Beide Tasten | 23 % | 21 % | 1 % | 36 % | 9 % | 6 % | 4 % | 61 % / 10 % / 8 % / 9 % / 12 % | 1989 | 691 | 295 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 70 % | – | 93 | 0 | 0 |
| Anfänger | Fernkampf | 4 % | 41,8 | 66 | 280 | 494 |
| Anfänger | Gemischt | 4 % | 26,5 | 92 | 305 | 358 |
| Anfänger | Beide Tasten | 55 % | 10,8 | 123 | 83 | 63 |
| Durchschnitt | Nahkampf | 53 % | – | 91 | 0 | 0 |
| Durchschnitt | Fernkampf | 3 % | 45,8 | 51 | 225 | 471 |
| Durchschnitt | Gemischt | 4 % | 22,1 | 88 | 291 | 309 |
| Durchschnitt | Beide Tasten | 42 % | 13,7 | 110 | 76 | 62 |
| Gut | Nahkampf | 48 % | – | 91 | 0 | 0 |
| Gut | Fernkampf | 3 % | 48,1 | 58 | 223 | 437 |
| Gut | Gemischt | 3 % | 31,4 | 79 | 268 | 264 |
| Gut | Beide Tasten | 35 % | 15,8 | 103 | 79 | 66 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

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
