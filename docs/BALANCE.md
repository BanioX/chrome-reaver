<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 8, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 12,1 s | nein |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 13,4 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 103 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 43 s | nein |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 2,4 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 36 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | höchstens 15 min | 144 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 9,6 | ja |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 18,9 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 8 von 8 | ja |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 46 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 8 von 8 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 14 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 15 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 43 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 26 % | ja |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,3 | ja |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 4 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 22 s (im Duell 8,7 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 19 % | ja |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 37 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 308 s gegen 303 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 8 von 8 | ja |
| Fünf Bauten tragfähig: langsamster gegen schnellsten (Einsatzzeit, Zyklus) | Faktor höchstens 1,4 | Faktor 1,4 | nein |
| Beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus (Einsatzzeit) | ja | in keinem | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 16 von 16 | 0 | 374 | 0,7 | 2,3 | 12 | 123 | 53 | 36 | 1,9 | 2,7 | 3,2 | 40 | 31 | 138 | 319 |
| Anfänger | Fernkampf | 16 von 16 | 0 | 477 | 2,6 | 6,9 | 20,1 | 174 | 67 | 54 | 3,3 | 2,8 | 4,3 | 36 | 23 | 151 | 398 |
| Anfänger | Gemischt | 16 von 16 | 0 | 312 | 1,2 | 2,7 | 10,6 | 111 | 46 | 34 | 2,1 | 2,6 | 3,1 | 17 | 17 | 107 | 264 |
| Anfänger | Beide Tasten | 16 von 16 | 0 | 311 | 1,2 | 2,4 | 11,2 | 115 | 45 | 33 | 2,1 | 2,7 | 2,6 | 26 | 19 | 110 | 261 |
| Durchschnitt | Nahkampf | 16 von 16 | 0 | 373 | 0,8 | 2,4 | 15,2 | 123 | 55 | 38 | 1,9 | 2,9 | 3,6 | 33 | 26 | 128 | 335 |
| Durchschnitt | Fernkampf | 16 von 16 | 0 | 482 | 2,4 | 6,5 | 25,7 | 179 | 67 | 56 | 2,8 | 2,8 | 4,3 | 36 | 23 | 144 | 403 |
| Durchschnitt | Gemischt | 16 von 16 | 0 | 303 | 1,1 | 2,3 | 12,1 | 103 | 44 | 33 | 2,2 | 2,7 | 2,4 | 20 | 17 | 104 | 262 |
| Durchschnitt | Beide Tasten | 16 von 16 | 0 | 308 | 1,2 | 2,5 | 12,1 | 116 | 45 | 32 | 1,8 | 2,7 | 3,2 | 26 | 20 | 103 | 253 |
| Gut | Nahkampf | 16 von 16 | 0 | 363 | 0,8 | 2,5 | 11,9 | 116 | 56 | 40 | 1,9 | 2,8 | 2,4 | 41 | 31 | 138 | 317 |
| Gut | Fernkampf | 16 von 16 | 0 | 475 | 2 | 6,5 | 20 | 196 | 60 | 48 | 2,6 | 2,7 | 3,8 | 36 | 24 | 135 | 387 |
| Gut | Gemischt | 16 von 16 | 0 | 298 | 1,1 | 2,8 | 14 | 108 | 43 | 33 | 1,9 | 2,6 | 2,6 | 25 | 18 | 107 | 252 |
| Gut | Beide Tasten | 16 von 16 | 0 | 317 | 1,2 | 2,5 | 12,2 | 111 | 45 | 34 | 1,7 | 2,8 | 2,7 | 26 | 19 | 109 | 269 |

Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit / Schüsse | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 24 % | 18 % | 0 % | 0 % | 39 % | 7 % | 6 % | 5 % | 62 % / 13 % / 6 % / 8 % / 11 % / 0 % | 2214 | 587 | 566 |
| Anfänger | Fernkampf | 12 % | 2 % | 24 % | 24 % | 17 % | 6 % | 9 % | 6 % | 21 % / 16 % / 3 % / 15 % / 3 % / 41 % | 1664 | 409 | 332 |
| Anfänger | Gemischt | 15 % | 0 % | 15 % | 19 % | 32 % | 7 % | 7 % | 5 % | 43 % / 15 % / 6 % / 12 % / 8 % / 15 % | 1611 | 428 | 388 |
| Anfänger | Beide Tasten | 29 % | 0 % | 20 % | 1 % | 32 % | 8 % | 7 % | 4 % | 50 % / 8 % / 6 % / 8 % / 8 % / 20 % | 1825 | 422 | 418 |
| Durchschnitt | Nahkampf | 24 % | 15 % | 0 % | 0 % | 43 % | 8 % | 7 % | 4 % | 62 % / 11 % / 6 % / 8 % / 13 % / 0 % | 2347 | 793 | 418 |
| Durchschnitt | Fernkampf | 9 % | 2 % | 28 % | 26 % | 17 % | 5 % | 8 % | 6 % | 18 % / 15 % / 3 % / 14 % / 3 % / 47 % | 1890 | 547 | 211 |
| Durchschnitt | Gemischt | 15 % | 0 % | 16 % | 18 % | 32 % | 7 % | 7 % | 5 % | 43 % / 14 % / 5 % / 13 % / 9 % / 17 % | 1672 | 553 | 256 |
| Durchschnitt | Beide Tasten | 25 % | 0 % | 20 % | 2 % | 35 % | 8 % | 6 % | 4 % | 47 % / 6 % / 6 % / 8 % / 9 % / 24 % | 1806 | 628 | 289 |
| Gut | Nahkampf | 23 % | 15 % | 0 % | 0 % | 42 % | 9 % | 7 % | 4 % | 63 % / 9 % / 6 % / 7 % / 14 % / 0 % | 2370 | 950 | 364 |
| Gut | Fernkampf | 8 % | 2 % | 29 % | 27 % | 17 % | 6 % | 8 % | 3 % | 17 % / 17 % / 2 % / 13 % / 4 % / 47 % | 1959 | 695 | 209 |
| Gut | Gemischt | 16 % | 0 % | 15 % | 15 % | 35 % | 8 % | 6 % | 4 % | 46 % / 14 % / 4 % / 11 % / 9 % / 16 % | 1751 | 683 | 286 |
| Gut | Beide Tasten | 23 % | 0 % | 21 % | 2 % | 33 % | 10 % | 6 % | 5 % | 46 % / 7 % / 5 % / 7 % / 9 % / 26 % | 2000 | 739 | 299 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 43 % | 43,1 | 120 | 93 | 0 |
| Anfänger | Fernkampf | 3 % | 38,5 | 76 | 272 | 2069 |
| Anfänger | Gemischt | 5 % | 19,8 | 92 | 308 | 504 |
| Anfänger | Beide Tasten | 59 % | 11,4 | 117 | 83 | 89 |
| Durchschnitt | Nahkampf | 32 % | 75,2 | 107 | 74 | 0 |
| Durchschnitt | Fernkampf | 2 % | 38,1 | 51 | 199 | 2363 |
| Durchschnitt | Gemischt | 4 % | 22 | 107 | 285 | 498 |
| Durchschnitt | Beide Tasten | 46 % | 11,5 | 124 | 80 | 85 |
| Gut | Nahkampf | 27 % | 59,2 | 107 | 65 | 0 |
| Gut | Fernkampf | 1 % | 45,9 | 38 | 183 | 2757 |
| Gut | Gemischt | 5 % | 20,8 | 97 | 266 | 407 |
| Gut | Beide Tasten | 39 % | 14,6 | 110 | 81 | 107 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus 8,7 s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Fünf Bauten (Teil 2.3, Stufe Durchschnitt)

Der Bot spielt jeden Bau ab einem neuen Spielstand, rechte Hand zuerst («Faust» ist die leere Hand). Er behält den Bau: eine gefundene Waffe nimmt er nur in die Hand, die schon dieselbe Familie trägt (als Verbesserung). Zyklus: Profil «Gemischt» mit diesen Händen (mit Fernkampfwaffe: laden im Nahkampf, entladen auf Abstand; ohne Fernkampfwaffe: entladen mit geladenen schweren Hieben; zwei Nahkampfwaffen: jeder Hieb aus der anderen Hand; zwei Fernkampfwaffen: der Schrotarm nah, sonst die andere Waffe). Beide Tasten: beide Hand-Tasten dauernd gehalten (im Bau Klinge und Pulsgewehr wie oben: Kette mit gehaltener Feuertaste). Zahlen: Handwechsel 0,8-fache Schrittzeit, Schüsse laden 6 je Sekunde Feuer, geladener schwerer Hieb kostet 50 und trifft 2,5-fach, zwei Fernkampfwaffen zugleich je 0,5-faches Tempo.

| Bau | Siege | Einsatz Zyklus (s) | Faktor zum schnellsten | Einsatz beide Tasten (s) | Boss (s) | Elite (s) | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Fähigkeiten | Finisher | Ladung aus Schüssen | Handwechsel je Einsatz | Geladene schwere Hiebe je Einsatz |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faust und Faust | 16 von 16 | 463 | 1,3 | 530 | 173 | 13,7 | 27 % | 13 % | 0 % | 0 % | 52 % | 7 % | 0 % | 51 | 15 |
| Klinge und Hammer | 16 von 16 | 392 | 1,1 | 427 | 139 | 15,9 | 27 % | 13 % | 0 % | 0 % | 51 % | 7 % | 0 % | 41 | 12 |
| Klinge und Pulsgewehr | 16 von 16 | 347 | 1 | 355 | 136 | 12,9 | 17 % | 0 % | 19 % | 26 % | 30 % | 7 % | 15 % | 0 | 0 |
| Pulsgewehr und Schrotarm | 16 von 16 | 495 | 1,4 | 539 | 170 | 23,3 | 0 % | 0 % | 46 % | 32 % | 9 % | 7 % | 68 % | 0 | 0 |
| zweimal Klinge | 16 von 16 | 451 | 1,3 | 486 | 155 | 17,7 | 29 % | 14 % | 0 % | 0 % | 50 % | 6 % | 0 % | 49 | 14 |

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
