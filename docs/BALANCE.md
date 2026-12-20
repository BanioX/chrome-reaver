<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,2 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 11,4 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 11,2 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 109 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 44 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,4 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 46 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 227 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 17,8 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 47 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 16 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 32 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 54 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 22 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,6 | nein |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 3 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 20,3 s (im Duell 8,7 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 18 % | ja |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 48 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 314 s gegen 304 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 381 | 0,8 | 1,9 | 12,5 | 159 | 52 | 33 | 2,2 | 2,8 | 3,4 | 22 | 25 | 122 | 316 |
| Anfänger | Fernkampf | 15 von 16 | 1 | 558 | 3,1 | 8,2 | 33,7 | 212 | 69 | 81 | 2,2 | 2,3 | 4 | 52 | 30 | 210 | 476 |
| Anfänger | Gemischt | 16 von 16 | 0 | 313 | 1,1 | 2,4 | 10,8 | 122 | 45 | 34 | 1,9 | 2,8 | 2,5 | 23 | 17 | 107 | 271 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 315 | 1,1 | 2 | 11,9 | 114 | 45 | 35 | 1,9 | 2,7 | 3 | 11 | 18 | 108 | 259 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 373 | 0,8 | 2,5 | 11,7 | 146 | 52 | 35 | 1,9 | 2,8 | 2,9 | 33 | 24 | 121 | 325 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 584 | 2,7 | 7,2 | 37,1 | 206 | 76 | 74 | 2,5 | 2,5 | 3,5 | 46 | 26 | 227 | 511 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 304 | 1,2 | 2,3 | 11,4 | 109 | 44 | 33 | 2 | 2,7 | 2,4 | 26 | 18 | 104 | 249 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 314 | 1,2 | 2,6 | 14,1 | 112 | 45 | 35 | 1,7 | 2,6 | 3 | 27 | 20 | 112 | 266 |
| Gut | Nahkampf | 16 von 16 | 0 | 371 | 0,8 | 2,7 | 11 | 150 | 52 | 39 | 2,2 | 2,8 | 3,1 | 32 | 27 | 125 | 326 |
| Gut | Fernkampf | 16 von 16 | 0 | 560 | 2,5 | 6,1 | 39,9 | 202 | 68 | 68 | 2,4 | 2,3 | 3,3 | 47 | 26 | 227 | 532 |
| Gut | Gemischt | 16 von 16 | 0 | 310 | 1,1 | 2,8 | 14 | 110 | 45 | 34 | 1,9 | 2,8 | 2,5 | 26 | 19 | 110 | 261 |
| Gut | Beide Tasten | 16 von 16 | 0 | 321 | 1,2 | 2,5 | 13,6 | 125 | 45 | 34 | 1,5 | 2,6 | 2,4 | 28 | 20 | 116 | 269 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 37 % | 0 % | 0 % | 43 % | 9 % | 7 % | 4 % | 71 % / 9 % / 8 % / 3 % / 10 % | 2359 | 486 | 579 |
| Anfänger | Fernkampf | 14 % | 38 % | 15 % | 16 % | 6 % | 6 % | 4 % | 36 % / 34 % / 7 % / 17 % / 6 % | 1907 | 423 | 323 |
| Anfänger | Gemischt | 16 % | 17 % | 18 % | 32 % | 6 % | 7 % | 4 % | 51 % / 22 % / 6 % / 13 % / 9 % | 1697 | 409 | 425 |
| Anfänger | Beide Tasten | 28 % | 20 % | 1 % | 33 % | 7 % | 7 % | 4 % | 62 % / 11 % / 8 % / 9 % / 10 % | 1795 | 405 | 428 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 43 % | 12 % | 7 % | 6 % | 71 % / 6 % / 6 % / 5 % / 12 % | 2303 | 715 | 386 |
| Durchschnitt | Fernkampf | 12 % | 36 % | 13 % | 21 % | 6 % | 6 % | 7 % | 34 % / 32 % / 6 % / 21 % / 7 % | 2210 | 627 | 280 |
| Durchschnitt | Gemischt | 16 % | 17 % | 16 % | 34 % | 7 % | 7 % | 3 % | 54 % / 16 % / 6 % / 14 % / 10 % | 1720 | 596 | 279 |
| Durchschnitt | Beide Tasten | 25 % | 21 % | 1 % | 36 % | 8 % | 6 % | 4 % | 63 % / 8 % / 6 % / 11 % / 11 % | 1859 | 621 | 276 |
| Gut | Nahkampf | 33 % | 0 % | 0 % | 43 % | 11 % | 7 % | 5 % | 67 % / 7 % / 8 % / 5 % / 13 % | 2400 | 822 | 360 |
| Gut | Fernkampf | 12 % | 35 % | 12 % | 21 % | 7 % | 6 % | 7 % | 33 % / 35 % / 4 % / 20 % / 7 % | 2166 | 819 | 261 |
| Gut | Gemischt | 16 % | 18 % | 13 % | 35 % | 8 % | 6 % | 4 % | 56 % / 15 % / 5 % / 14 % / 11 % | 1857 | 710 | 265 |
| Gut | Beide Tasten | 25 % | 21 % | 1 % | 35 % | 9 % | 6 % | 4 % | 63 % / 9 % / 5 % / 9 % / 13 % | 1935 | 707 | 282 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 68 % | – | 91 | 0 | 0 |
| Anfänger | Fernkampf | 3 % | 41,1 | 63 | 273 | 479 |
| Anfänger | Gemischt | 4 % | 20,9 | 82 | 307 | 368 |
| Anfänger | Beide Tasten | 55 % | 12,6 | 115 | 85 | 63 |
| Durchschnitt | Nahkampf | 54 % | – | 90 | 0 | 0 |
| Durchschnitt | Fernkampf | 3 % | 40,8 | 60 | 241 | 477 |
| Durchschnitt | Gemischt | 3 % | 20,3 | 88 | 279 | 318 |
| Durchschnitt | Beide Tasten | 40 % | 13,8 | 111 | 82 | 71 |
| Gut | Nahkampf | 47 % | – | 94 | 0 | 0 |
| Gut | Fernkampf | 3 % | 50,4 | 52 | 216 | 467 |
| Gut | Gemischt | 3 % | 20,5 | 82 | 255 | 278 |
| Gut | Beide Tasten | 33 % | 18,5 | 99 | 79 | 82 |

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
