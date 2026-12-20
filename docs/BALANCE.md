<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 11,4 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 9,5 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 112 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 43 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,4 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 46 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 196 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,3 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 18 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 47 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 17 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 33 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 55 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 22 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,5 | nein |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 3 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 21,1 s (im Duell 8,7 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 19 % | ja |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 46 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 322 s gegen 306 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 374 | 0,8 | 1,8 | 12,7 | 165 | 48 | 39 | 2 | 2,8 | 3 | 22 | 25 | 119 | 331 |
| Anfänger | Fernkampf | 15 von 16 | 1 | 523 | 2,6 | 7 | 35,6 | 185 | 70 | 74 | 2,3 | 2,1 | 3,1 | 52 | 30 | 199 | 481 |
| Anfänger | Gemischt | 16 von 16 | 0 | 316 | 1,1 | 2,8 | 10,9 | 122 | 46 | 32 | 1,9 | 2,6 | 2,6 | 23 | 17 | 105 | 263 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 311 | 1,2 | 2,1 | 10,4 | 111 | 46 | 32 | 2 | 2,6 | 2,8 | 11 | 18 | 106 | 256 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 377 | 0,7 | 1,7 | 11,2 | 157 | 49 | 36 | 1,9 | 2,8 | 3,1 | 33 | 24 | 126 | 319 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 570 | 2,6 | 7,2 | 30,6 | 188 | 72 | 64 | 2,5 | 2,5 | 2,8 | 46 | 26 | 196 | 555 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 306 | 1,1 | 2,3 | 11,4 | 112 | 44 | 33 | 1,9 | 2,8 | 2,4 | 26 | 18 | 107 | 254 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 322 | 1,1 | 2,3 | 12,7 | 120 | 46 | 36 | 1,8 | 2,8 | 2,9 | 27 | 20 | 112 | 265 |
| Gut | Nahkampf | 16 von 16 | 0 | 370 | 0,8 | 2,4 | 10,8 | 153 | 49 | 34 | 1,9 | 2,8 | 2,6 | 32 | 27 | 120 | 313 |
| Gut | Fernkampf | 16 von 16 | 0 | 549 | 2,7 | 6,8 | 31,8 | 214 | 75 | 85 | 2,3 | 2,2 | 4 | 47 | 26 | 231 | 522 |
| Gut | Gemischt | 16 von 16 | 0 | 310 | 1,2 | 2,9 | 12,1 | 106 | 46 | 35 | 2 | 2,8 | 2,5 | 26 | 19 | 108 | 257 |
| Gut | Beide Tasten | 16 von 16 | 0 | 310 | 1,1 | 2,5 | 13,6 | 120 | 44 | 34 | 1,8 | 2,6 | 2,8 | 28 | 20 | 109 | 256 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 37 % | 0 % | 0 % | 42 % | 9 % | 7 % | 6 % | 73 % / 7 % / 7 % / 3 % / 10 % | 2319 | 506 | 567 |
| Anfänger | Fernkampf | 12 % | 36 % | 16 % | 18 % | 7 % | 6 % | 5 % | 36 % / 34 % / 7 % / 17 % / 6 % | 1975 | 404 | 328 |
| Anfänger | Gemischt | 16 % | 17 % | 17 % | 31 % | 8 % | 7 % | 6 % | 51 % / 19 % / 7 % / 13 % / 10 % | 1672 | 397 | 389 |
| Anfänger | Beide Tasten | 28 % | 20 % | 1 % | 33 % | 7 % | 7 % | 4 % | 59 % / 12 % / 8 % / 10 % / 10 % | 1731 | 397 | 396 |
| Durchschnitt | Nahkampf | 34 % | 0 % | 0 % | 46 % | 10 % | 7 % | 4 % | 72 % / 6 % / 6 % / 4 % / 11 % | 2378 | 727 | 399 |
| Durchschnitt | Fernkampf | 11 % | 33 % | 13 % | 22 % | 6 % | 7 % | 9 % | 36 % / 33 % / 5 % / 20 % / 6 % | 2075 | 627 | 281 |
| Durchschnitt | Gemischt | 16 % | 17 % | 16 % | 34 % | 6 % | 7 % | 4 % | 55 % / 17 % / 5 % / 13 % / 10 % | 1750 | 598 | 279 |
| Durchschnitt | Beide Tasten | 25 % | 21 % | 1 % | 34 % | 7 % | 6 % | 4 % | 62 % / 9 % / 8 % / 9 % / 12 % | 1896 | 614 | 265 |
| Gut | Nahkampf | 32 % | 0 % | 0 % | 45 % | 12 % | 7 % | 4 % | 68 % / 7 % / 6 % / 6 % / 14 % | 2532 | 864 | 373 |
| Gut | Fernkampf | 12 % | 35 % | 14 % | 20 % | 8 % | 7 % | 5 % | 37 % / 34 % / 4 % / 19 % / 7 % | 2222 | 790 | 259 |
| Gut | Gemischt | 17 % | 17 % | 14 % | 35 % | 7 % | 7 % | 4 % | 55 % / 16 % / 5 % / 14 % / 10 % | 1822 | 713 | 276 |
| Gut | Beide Tasten | 25 % | 20 % | 1 % | 36 % | 8 % | 6 % | 4 % | 63 % / 9 % / 6 % / 10 % / 12 % | 1953 | 694 | 271 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 70 % | – | 96 | 0 | 0 |
| Anfänger | Fernkampf | 3 % | 49 | 65 | 257 | 433 |
| Anfänger | Gemischt | 4 % | 22,1 | 94 | 301 | 347 |
| Anfänger | Beide Tasten | 54 % | 12,1 | 111 | 80 | 66 |
| Durchschnitt | Nahkampf | 53 % | – | 94 | 0 | 0 |
| Durchschnitt | Fernkampf | 2 % | 33 | 57 | 237 | 468 |
| Durchschnitt | Gemischt | 3 % | 21,1 | 92 | 284 | 312 |
| Durchschnitt | Beide Tasten | 42 % | 15,6 | 110 | 82 | 67 |
| Gut | Nahkampf | 47 % | – | 88 | 0 | 0 |
| Gut | Fernkampf | 3 % | 39,7 | 66 | 232 | 482 |
| Gut | Gemischt | 4 % | 25 | 98 | 262 | 270 |
| Gut | Beide Tasten | 34 % | 19,1 | 106 | 79 | 62 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus 8,7 s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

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
