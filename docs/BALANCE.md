<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 16, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 15,9 s | ja |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 14,8 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 93 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 48 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 10,7 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 41 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,1 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 18,4 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 16 von 16 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 41 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 16 von 16 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 12 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 12 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 46 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 25 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,3 | ja |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 6 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 23,3 s (im Duell 8,4 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 8 % | nein |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 30 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 330 s gegen 318 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 16 von 16 | ja |
| Fünf Bauten tragfähig: langsamster gegen schnellsten (Einsatzzeit, Zyklus) | Faktor höchstens 1,4 | Faktor 1,4 | ja |
| Beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus (Einsatzzeit) | ja | in keinem | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 32 von 32 | 0 | 347 | 0,9 | 2,1 | 10,4 | 104 | 57 | 38 | 2,4 | 2,7 | 11,6 | 34 | 27 | 291 |
| Anfänger | Fernkampf | 31 von 32 | 1 | 474 | 2,6 | 6,8 | 44,4 | 144 | 67 | 78 | 2,5 | 2,5 | 16,3 | 41 | 22 | 455 |
| Anfänger | Gemischt | 32 von 32 | 0 | 320 | 1,1 | 2,7 | 22,8 | 106 | 48 | 40 | 2 | 2,5 | 10,2 | 11 | 12 | 269 |
| Anfänger | Beide Tasten | 32 von 32 | 0 | 328 | 1,2 | 2,3 | 16,8 | 102 | 49 | 38 | 2,1 | 2,7 | 10,1 | 11 | 18 | 279 |
| Durchschnitt | Nahkampf | 32 von 32 | 0 | 345 | 0,8 | 1,9 | 11,3 | 94 | 55 | 39 | 2,5 | 2,7 | 11,3 | 41 | 31 | 293 |
| Durchschnitt | Fernkampf | 32 von 32 | 0 | 454 | 2,3 | 7,2 | 37,2 | 142 | 62 | 70 | 2,3 | 2,3 | 15,7 | 38 | 20 | 458 |
| Durchschnitt | Gemischt | 32 von 32 | 0 | 318 | 1,1 | 2,9 | 15,9 | 93 | 50 | 35 | 1,9 | 2,6 | 10,7 | 19 | 16 | 260 |
| Durchschnitt | Beide Tasten | 32 von 32 | 0 | 330 | 1,2 | 2,7 | 18,2 | 106 | 50 | 39 | 2 | 2,6 | 10,5 | 21 | 19 | 276 |
| Gut | Nahkampf | 32 von 32 | 0 | 355 | 0,9 | 2,1 | 10,1 | 95 | 58 | 37 | 2,3 | 2,8 | 11,8 | 37 | 29 | 296 |
| Gut | Fernkampf | 32 von 32 | 0 | 461 | 2,3 | 6,9 | 43,7 | 141 | 62 | 79 | 2,2 | 2,5 | 16 | 38 | 20 | 463 |
| Gut | Gemischt | 32 von 32 | 0 | 313 | 1,2 | 3,1 | 17,1 | 94 | 48 | 37 | 2 | 2,6 | 10,2 | 26 | 17 | 261 |
| Gut | Beide Tasten | 32 von 32 | 0 | 331 | 1,2 | 2,8 | 14,9 | 99 | 49 | 36 | 2,1 | 2,7 | 10,5 | 28 | 21 | 277 |

Einsatzzeit: Mittel der gewonnenen Einsätze (ein Tod beendet den Einsatz früh und zählt nie als schneller, E-082). Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit / Schüsse | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 20 % | 28 % | 0 % | 0 % | 38 % | 2 % | 8 % | 3 % | 60 % / 10 % / 10 % / 11 % / 9 % / 0 % | 3908 | 1099 | 857 |
| Anfänger | Fernkampf | 8 % | 2 % | 17 % | 29 % | 24 % | 4 % | 7 % | 9 % | 18 % / 13 % / 4 % / 11 % / 3 % / 51 % | 2851 | 706 | 481 |
| Anfänger | Gemischt | 13 % | 0 % | 11 % | 20 % | 35 % | 6 % | 7 % | 8 % | 43 % / 15 % / 7 % / 11 % / 9 % / 15 % | 3377 | 875 | 800 |
| Anfänger | Beide Tasten | 24 % | 0 % | 15 % | 2 % | 39 % | 6 % | 8 % | 7 % | 48 % / 8 % / 8 % / 7 % / 9 % / 21 % | 3799 | 960 | 813 |
| Durchschnitt | Nahkampf | 19 % | 27 % | 0 % | 0 % | 40 % | 3 % | 8 % | 3 % | 59 % / 10 % / 9 % / 12 % / 10 % / 0 % | 4050 | 1543 | 648 |
| Durchschnitt | Fernkampf | 7 % | 3 % | 18 % | 29 % | 24 % | 3 % | 6 % | 10 % | 16 % / 12 % / 3 % / 11 % / 3 % / 54 % | 2812 | 970 | 351 |
| Durchschnitt | Gemischt | 13 % | 0 % | 12 % | 19 % | 35 % | 7 % | 7 % | 8 % | 46 % / 12 % / 5 % / 11 % / 9 % / 16 % | 3723 | 1323 | 549 |
| Durchschnitt | Beide Tasten | 22 % | 0 % | 15 % | 1 % | 39 % | 8 % | 7 % | 8 % | 50 % / 6 % / 6 % / 6 % / 10 % / 23 % | 4060 | 1267 | 556 |
| Gut | Nahkampf | 19 % | 25 % | 0 % | 0 % | 41 % | 4 % | 8 % | 4 % | 59 % / 10 % / 8 % / 11 % / 11 % / 0 % | 4399 | 1820 | 666 |
| Gut | Fernkampf | 6 % | 2 % | 19 % | 30 % | 24 % | 4 % | 6 % | 9 % | 13 % / 14 % / 2 % / 11 % / 3 % / 57 % | 3057 | 1321 | 351 |
| Gut | Gemischt | 14 % | 0 % | 12 % | 18 % | 35 % | 7 % | 7 % | 7 % | 46 % / 12 % / 5 % / 11 % / 9 % / 17 % | 3762 | 1519 | 546 |
| Gut | Beide Tasten | 21 % | 0 % | 15 % | 1 % | 40 % | 8 % | 8 % | 8 % | 47 % / 5 % / 6 % / 6 % / 10 % / 25 % | 4170 | 1581 | 523 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 24 % | 22 | 376 | 353 | 0 |
| Anfänger | Fernkampf | 2 % | 33,3 | 127 | 497 | 4467 |
| Anfänger | Gemischt | 7 % | 20,3 | 269 | 689 | 711 |
| Anfänger | Beide Tasten | 59 % | 10,5 | 242 | 161 | 120 |
| Durchschnitt | Nahkampf | 19 % | 23,2 | 322 | 297 | 0 |
| Durchschnitt | Fernkampf | 2 % | 43,1 | 107 | 413 | 4890 |
| Durchschnitt | Gemischt | 6 % | 23,3 | 250 | 637 | 701 |
| Durchschnitt | Beide Tasten | 47 % | 11,9 | 217 | 155 | 144 |
| Gut | Nahkampf | 20 % | 23,1 | 313 | 289 | 0 |
| Gut | Fernkampf | 2 % | 39,8 | 79 | 346 | 5346 |
| Gut | Gemischt | 6 % | 20,1 | 260 | 607 | 676 |
| Gut | Beide Tasten | 42 % | 11,8 | 219 | 159 | 135 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus 8,4 s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Fünf Bauten (Teil 2.3, Stufe Durchschnitt)

Der Bot spielt jeden Bau ab einem neuen Spielstand, rechte Hand zuerst («Faust» ist die leere Hand). Er behält den Bau: eine gefundene Waffe nimmt er nur in die Hand, die schon dieselbe Familie trägt (als Verbesserung). Zyklus: Profil «Gemischt» mit diesen Händen (mit Fernkampfwaffe: laden im Nahkampf, entladen auf Abstand; ohne Fernkampfwaffe: entladen mit geladenen schweren Hieben; zwei Nahkampfwaffen: jeder Hieb aus der anderen Hand; zwei Fernkampfwaffen: der Schrotarm nah, sonst die andere Waffe). Beide Tasten: beide Hand-Tasten dauernd gehalten (im Bau Klinge und Pulsgewehr wie oben: Kette mit gehaltener Feuertaste). Zahlen: Handwechsel 0,7-fache Schrittzeit, Schüsse laden 7 je Sekunde Feuer, geladener schwerer Hieb kostet 50 und trifft 3,6-fach, zwei Fernkampfwaffen zugleich je 0,5-faches Tempo.

| Bau | Siege | Einsatz Zyklus (s) | Faktor zum schnellsten | Einsatz beide Tasten (s) | Boss (s) | Elite (s) | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Fähigkeiten | Finisher | Ladung aus Schüssen | Handwechsel je Einsatz | Geladene schwere Hiebe je Einsatz |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faust und Faust | 32 von 32 | 408 | 1,4 | 455 | 112 | 13,3 | 17 % | 25 % | 0 % | 0 % | 47 % | 9 % | 0 % | 153 | 42 |
| Klinge und Hammer | 32 von 32 | 361 | 1,2 | 401 | 116 | 11,3 | 18 % | 26 % | 0 % | 0 % | 43 % | 8 % | 0 % | 126 | 37 |
| Klinge und Pulsgewehr | 32 von 32 | 295 | 1 | 326 | 98 | 21,1 | 11 % | 0 % | 14 % | 34 % | 27 % | 5 % | 18 % | 0 | 0 |
| Pulsgewehr und Schrotarm | 32 von 32 | 385 | 1,3 | 401 | 117 | 39,3 | 0 % | 0 % | 29 % | 36 % | 19 % | 3 % | 79 % | 0 | 0 |
| zweimal Klinge | 32 von 32 | 398 | 1,3 | 451 | 122 | 15,6 | 18 % | 26 % | 0 % | 0 % | 43 % | 8 % | 0 % | 150 | 43 |

## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zäh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,8 | 0 | 1,3 | 1 | 60 | 1 |
| gunner | normal | 2,5 | 0 | 1,3 | 1 | 60 | 1 |
| ram_drone | normal | 2,8 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 6,1 | 1 | 2,7 | 1 | 60 | 1 |
| kamikaze | normal | 1,1 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,9 | 0 | 1 | 0 | – | – |
