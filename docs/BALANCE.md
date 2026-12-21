<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 10,9 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 9,4 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 107 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 43 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 9,9 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 35 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 17,9 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 46 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 12 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 16 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 46 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 24 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,3 | ja |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 5 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 22,1 s (im Duell 7,9 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 14 % | nein |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 34 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 308 s gegen 304 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |
| Fünf Bauten tragfähig: langsamster gegen schnellsten (Einsatzzeit, Zyklus) | Faktor höchstens 1,4 | Faktor 1,4 | ja |
| Beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus (Einsatzzeit) | ja | zweimal Klinge | nein |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 15 von 16 | 1 | 351 | 0,8 | 2,2 | 8,7 | 125 | 54 | 37 | 1,7 | 2,8 | 10 | 41 | 33 | 313 |
| Anfänger | Fernkampf | 16 von 16 | 0 | 454 | 2,1 | 6,3 | 21,3 | 190 | 61 | 50 | 2,7 | 2,8 | 11,4 | 36 | 22 | 392 |
| Anfänger | Gemischt | 16 von 16 | 0 | 306 | 1,1 | 2,6 | 10,2 | 112 | 44 | 30 | 2 | 2,7 | 9,6 | 26 | 17 | 245 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 312 | 1,1 | 1,8 | 11,7 | 113 | 49 | 32 | 2 | 2,6 | 8,1 | 21 | 19 | 255 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 355 | 0,7 | 2,5 | 13,8 | 128 | 53 | 33 | 1,9 | 2,7 | 10,5 | 35 | 27 | 303 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 461 | 1,9 | 6,4 | 26,4 | 189 | 64 | 55 | 2,8 | 2,7 | 12 | 33 | 21 | 380 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 304 | 1,1 | 2,8 | 10,9 | 107 | 45 | 31 | 1,9 | 2,8 | 9,9 | 25 | 18 | 252 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 308 | 1 | 2,2 | 11,2 | 115 | 48 | 30 | 1,8 | 2,5 | 9,6 | 26 | 19 | 256 |
| Gut | Nahkampf | 16 von 16 | 0 | 363 | 0,7 | 2,5 | 8,5 | 136 | 53 | 33 | 1,8 | 2,8 | 10,4 | 40 | 31 | 325 |
| Gut | Fernkampf | 16 von 16 | 0 | 475 | 2 | 6,3 | 19 | 184 | 62 | 48 | 2,8 | 2,6 | 12,5 | 35 | 23 | 385 |
| Gut | Gemischt | 16 von 16 | 0 | 310 | 1,1 | 2,9 | 8,8 | 110 | 47 | 31 | 1,9 | 2,8 | 8,5 | 15 | 13 | 241 |
| Gut | Beide Tasten | 16 von 16 | 0 | 308 | 1,1 | 2,7 | 10,2 | 110 | 46 | 30 | 1,9 | 2,7 | 9,3 | 15 | 17 | 257 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit / Schüsse | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 28 % | 17 % | 0 % | 0 % | 39 % | 7 % | 6 % | 4 % | 64 % / 12 % / 6 % / 8 % / 10 % / 0 % | 2074 | 534 | 515 |
| Anfänger | Fernkampf | 9 % | 1 % | 28 % | 29 % | 15 % | 6 % | 8 % | 4 % | 17 % / 20 % / 3 % / 13 % / 3 % / 45 % | 1600 | 345 | 300 |
| Anfänger | Gemischt | 15 % | 0 % | 16 % | 20 % | 28 % | 7 % | 7 % | 8 % | 44 % / 15 % / 5 % / 12 % / 8 % / 15 % | 1604 | 424 | 363 |
| Anfänger | Beide Tasten | 28 % | 0 % | 19 % | 1 % | 31 % | 7 % | 7 % | 7 % | 48 % / 8 % / 7 % / 8 % / 9 % / 19 % | 1823 | 426 | 374 |
| Durchschnitt | Nahkampf | 24 % | 17 % | 0 % | 0 % | 41 % | 8 % | 7 % | 4 % | 64 % / 9 % / 5 % / 8 % / 14 % / 0 % | 2113 | 702 | 354 |
| Durchschnitt | Fernkampf | 9 % | 1 % | 28 % | 28 % | 15 % | 6 % | 8 % | 5 % | 18 % / 16 % / 2 % / 14 % / 3 % / 47 % | 1673 | 485 | 216 |
| Durchschnitt | Gemischt | 15 % | 0 % | 16 % | 17 % | 32 % | 7 % | 7 % | 7 % | 46 % / 12 % / 4 % / 12 % / 9 % / 17 % | 1721 | 529 | 243 |
| Durchschnitt | Beide Tasten | 25 % | 0 % | 19 % | 1 % | 34 % | 8 % | 6 % | 7 % | 50 % / 6 % / 5 % / 7 % / 10 % / 22 % | 1813 | 576 | 252 |
| Gut | Nahkampf | 23 % | 14 % | 0 % | 0 % | 43 % | 8 % | 6 % | 4 % | 63 % / 9 % / 5 % / 8 % / 15 % / 0 % | 2380 | 845 | 344 |
| Gut | Fernkampf | 8 % | 1 % | 28 % | 25 % | 18 % | 7 % | 8 % | 5 % | 16 % / 17 % / 1 % / 14 % / 3 % / 49 % | 1768 | 642 | 209 |
| Gut | Gemischt | 15 % | 0 % | 16 % | 15 % | 33 % | 8 % | 7 % | 7 % | 45 % / 14 % / 3 % / 12 % / 10 % / 16 % | 1832 | 719 | 268 |
| Gut | Beide Tasten | 24 % | 0 % | 20 % | 1 % | 33 % | 9 % | 6 % | 7 % | 47 % / 6 % / 6 % / 7 % / 10 % / 23 % | 1916 | 679 | 252 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 45 % | 46,7 | 118 | 90 | 0 |
| Anfänger | Fernkampf | 2 % | 43,9 | 61 | 235 | 2524 |
| Anfänger | Gemischt | 5 % | 23,2 | 103 | 328 | 474 |
| Anfänger | Beide Tasten | 59 % | 11,2 | 128 | 84 | 63 |
| Durchschnitt | Nahkampf | 33 % | 40,9 | 133 | 96 | 0 |
| Durchschnitt | Fernkampf | 2 % | 49,9 | 57 | 201 | 2571 |
| Durchschnitt | Gemischt | 5 % | 22,1 | 110 | 295 | 403 |
| Durchschnitt | Beide Tasten | 48 % | 12,2 | 114 | 78 | 70 |
| Gut | Nahkampf | 29 % | 40,6 | 122 | 82 | 0 |
| Gut | Fernkampf | 2 % | 48 | 49 | 187 | 2512 |
| Gut | Gemischt | 5 % | 21,6 | 108 | 289 | 388 |
| Gut | Beide Tasten | 43 % | 13,4 | 109 | 80 | 79 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus 7,9 s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Fünf Bauten (Teil 2.3, Stufe Durchschnitt)

Der Bot spielt jeden Bau ab einem neuen Spielstand, rechte Hand zuerst («Faust» ist die leere Hand). Er behält den Bau: eine gefundene Waffe nimmt er nur in die Hand, die schon dieselbe Familie trägt (als Verbesserung). Zyklus: Profil «Gemischt» mit diesen Händen (mit Fernkampfwaffe: laden im Nahkampf, entladen auf Abstand; ohne Fernkampfwaffe: entladen mit geladenen schweren Hieben; zwei Nahkampfwaffen: jeder Hieb aus der anderen Hand; zwei Fernkampfwaffen: der Schrotarm nah, sonst die andere Waffe). Beide Tasten: beide Hand-Tasten dauernd gehalten (im Bau Klinge und Pulsgewehr wie oben: Kette mit gehaltener Feuertaste). Zahlen: Handwechsel 0,8-fache Schrittzeit, Schüsse laden 6 je Sekunde Feuer, geladener schwerer Hieb kostet 50 und trifft 2,5-fach, zwei Fernkampfwaffen zugleich je 0,5-faches Tempo.

| Bau | Siege | Einsatz Zyklus (s) | Faktor zum schnellsten | Einsatz beide Tasten (s) | Boss (s) | Elite (s) | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Fähigkeiten | Finisher | Ladung aus Schüssen | Handwechsel je Einsatz | Geladene schwere Hiebe je Einsatz |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faust und Faust | 16 von 16 | 466 | 1,3 | 495 | 165 | 14,5 | 28 % | 15 % | 0 % | 0 % | 49 % | 7 % | 0 % | 51 | 16 |
| Klinge und Hammer | 16 von 16 | 387 | 1,1 | 424 | 159 | 10 | 25 % | 12 % | 0 % | 0 % | 53 % | 6 % | 0 % | 38 | 13 |
| Klinge und Pulsgewehr | 16 von 16 | 355 | 1 | 381 | 146 | 12 | 16 % | 0 % | 19 % | 30 % | 26 % | 6 % | 15 % | 0 | 0 |
| Pulsgewehr und Schrotarm | 16 von 16 | 486 | 1,4 | 548 | 161 | 22,7 | 0 % | 0 % | 47 % | 35 % | 7 % | 6 % | 71 % | 0 | 0 |
| zweimal Klinge | 16 von 16 | 481 | 1,4 | 478 | 181 | 17,4 | 29 % | 14 % | 0 % | 0 % | 50 % | 6 % | 0 % | 47 | 15 |

## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zäh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,5 | 0 | 1,3 | 1 | 24,9 | 2 |
| gunner | normal | 2,2 | 0 | 1,3 | 1 | 22 | 2 |
| ram_drone | normal | 2,5 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 6,1 | 1 | 2,7 | 1 | 31 | 3 |
| kamikaze | normal | 1,1 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,4 | 0 | 0,6 | 0 | – | – |
