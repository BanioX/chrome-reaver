<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 11,1 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 12,4 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 114 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 43 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,2 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 46 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 215 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,5 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 18 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 51 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 16 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 33 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 55 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 23 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,5 | nein |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 4 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 20,2 s (im Duell 8,7 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 16 % | ja |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 43 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 307 s gegen 305 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 378 | 0,8 | 2,2 | 10,9 | 153 | 51 | 38 | 2,2 | 2,9 | 3 | 22 | 26 | 127 | 320 |
| Anfänger | Fernkampf | 16 von 16 | 0 | 555 | 2,9 | 7 | 32,7 | 190 | 69 | 77 | 2,4 | 2,4 | 3,2 | 52 | 30 | 210 | 477 |
| Anfänger | Gemischt | 16 von 16 | 0 | 311 | 1,2 | 2,4 | 9,6 | 114 | 46 | 32 | 2 | 2,8 | 1,9 | 23 | 17 | 105 | 252 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 319 | 1,2 | 2 | 11,6 | 122 | 45 | 32 | 2,2 | 2,8 | 2,5 | 11 | 18 | 106 | 259 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 365 | 0,9 | 2,2 | 13,8 | 144 | 51 | 40 | 2,2 | 2,8 | 2,7 | 33 | 24 | 125 | 316 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 537 | 2,5 | 7,5 | 33,1 | 190 | 69 | 69 | 2,3 | 2,3 | 3,2 | 46 | 27 | 215 | 491 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 305 | 1,1 | 2,6 | 11,1 | 114 | 44 | 33 | 2 | 2,8 | 2,2 | 26 | 19 | 109 | 251 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 307 | 1,2 | 2,2 | 11,3 | 118 | 45 | 34 | 1,9 | 2,7 | 2,7 | 27 | 20 | 111 | 255 |
| Gut | Nahkampf | 16 von 16 | 0 | 374 | 0,8 | 1,9 | 11,4 | 145 | 51 | 37 | 2 | 2,8 | 2,8 | 32 | 26 | 124 | 321 |
| Gut | Fernkampf | 16 von 16 | 0 | 541 | 2,5 | 6,5 | 30,2 | 206 | 66 | 69 | 2,4 | 2,2 | 3,1 | 47 | 26 | 229 | 493 |
| Gut | Gemischt | 16 von 16 | 0 | 304 | 1,1 | 2,6 | 10,3 | 116 | 44 | 33 | 2 | 2,8 | 2,3 | 26 | 19 | 106 | 253 |
| Gut | Beide Tasten | 16 von 16 | 0 | 311 | 1,2 | 2,4 | 13,1 | 114 | 44 | 35 | 1,8 | 2,7 | 2,6 | 28 | 20 | 114 | 265 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 39 % | 0 % | 0 % | 40 % | 9 % | 7 % | 5 % | 72 % / 6 % / 9 % / 4 % / 9 % | 2288 | 510 | 537 |
| Anfänger | Fernkampf | 15 % | 33 % | 15 % | 19 % | 6 % | 7 % | 5 % | 38 % / 32 % / 6 % / 18 % / 5 % | 1908 | 438 | 350 |
| Anfänger | Gemischt | 16 % | 16 % | 18 % | 33 % | 6 % | 7 % | 4 % | 51 % / 20 % / 7 % / 13 % / 9 % | 1723 | 420 | 412 |
| Anfänger | Beide Tasten | 28 % | 20 % | 1 % | 34 % | 6 % | 7 % | 3 % | 60 % / 12 % / 10 % / 9 % / 9 % | 1852 | 444 | 407 |
| Durchschnitt | Nahkampf | 33 % | 0 % | 0 % | 41 % | 13 % | 7 % | 7 % | 70 % / 5 % / 8 % / 5 % / 11 % | 2284 | 718 | 372 |
| Durchschnitt | Fernkampf | 12 % | 36 % | 14 % | 21 % | 6 % | 6 % | 5 % | 35 % / 33 % / 5 % / 20 % / 7 % | 2111 | 590 | 259 |
| Durchschnitt | Gemischt | 16 % | 18 % | 16 % | 32 % | 7 % | 7 % | 4 % | 55 % / 16 % / 6 % / 14 % / 9 % | 1675 | 540 | 278 |
| Durchschnitt | Beide Tasten | 25 % | 21 % | 1 % | 35 % | 7 % | 7 % | 5 % | 62 % / 7 % / 7 % / 11 % / 13 % | 1793 | 573 | 271 |
| Gut | Nahkampf | 34 % | 0 % | 0 % | 44 % | 12 % | 7 % | 3 % | 71 % / 5 % / 7 % / 5 % / 12 % | 2398 | 786 | 350 |
| Gut | Fernkampf | 11 % | 37 % | 13 % | 20 % | 7 % | 7 % | 5 % | 33 % / 34 % / 4 % / 21 % / 7 % | 2202 | 791 | 240 |
| Gut | Gemischt | 16 % | 17 % | 14 % | 35 % | 7 % | 7 % | 3 % | 55 % / 15 % / 5 % / 14 % / 11 % | 1872 | 676 | 261 |
| Gut | Beide Tasten | 23 % | 21 % | 1 % | 36 % | 8 % | 6 % | 4 % | 62 % / 9 % / 7 % / 10 % / 12 % | 1958 | 690 | 280 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 70 % | – | 93 | 0 | 0 |
| Anfänger | Fernkampf | 4 % | 38,5 | 74 | 271 | 486 |
| Anfänger | Gemischt | 4 % | 23,7 | 81 | 301 | 351 |
| Anfänger | Beide Tasten | 55 % | 11,3 | 123 | 83 | 64 |
| Durchschnitt | Nahkampf | 53 % | – | 91 | 0 | 0 |
| Durchschnitt | Fernkampf | 3 % | 45,1 | 62 | 231 | 460 |
| Durchschnitt | Gemischt | 4 % | 20,2 | 99 | 273 | 298 |
| Durchschnitt | Beide Tasten | 41 % | 13 | 108 | 79 | 64 |
| Gut | Nahkampf | 48 % | – | 91 | 0 | 0 |
| Gut | Fernkampf | 3 % | 46,3 | 54 | 224 | 462 |
| Gut | Gemischt | 4 % | 22,9 | 100 | 257 | 288 |
| Gut | Beide Tasten | 34 % | 17,3 | 101 | 79 | 69 |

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
