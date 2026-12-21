<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsätze über die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsätze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Läufe je Stufe und Profil: 16, Einsätze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfüllt |
|---|---|---|---|
| Tötungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,4 s | ja |
| Tötungszeit Elite (Median, gemischt) | 15 bis 25 s | 18,4 s | ja |
| Elite des ersten Einsatzes (Median, gemischt) | unter der Elite-Tötungszeit | 16,6 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 99 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 49 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | höchstens 30 s | 11,3 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | höchstens 300 s | 39 s | ja |
| Abrisse im ersten Einsatz (Mittel, gemischt) | 8 bis 14 | 7,8 | nein |
| Funde im Lager nach dem ersten Einsatz (Mittel, gemischt) | 12 bis 22 | 17,1 | ja |
| Signatur aus dem ersten Bosssieg (gemischt) | jeder Lauf | 15 von 16 | nein |
| Perfekt-Ausweichen je Ausweichversuch (gemischt) | höchstens 75 % | 41 % | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 16 von 16 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 13 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 14 % | ja |
| Nahkampf ist die grösste Ladungsquelle (gemischt) | ja | 44 % | ja |
| Ladeschüsse und Fernkampf-Fähigkeiten im Schaden (gemischt) | 25 bis 40 % | 25 % | nein |
| Nahkampf und Fernkampf beide tragfähig (Einsatzzeit) | Faktor höchstens 1,4 | Faktor 1,2 | ja |
| Kampfzeit mit Ladung ab 95 % (gemischt) | unter 30 % | 7 % | ja |
| Länge eines Lade-Zyklus im Raum, GELADEN bis GELADEN (Mittel, gemischt) | 12 bis 25 s | 21,6 s (im Duell 8,4 s) | ja |
| Gemischt schneller als reiner Nahkampf (Einsatzzeit) | mindestens 15 % | 12 % | nein |
| Gemischt schneller als reiner Fernkampf (Einsatzzeit) | mindestens 15 % | 28 % | ja |
| Beide Tasten halten ist langsamer als der Zyklus (Einsatzzeit) | ja | 327 s gegen 325 s | ja |
| Anfänger gewinnt den ersten Einsatz (gemischt) | die meisten Seeds | 16 von 16 | ja |
| Fünf Bauten tragfähig: langsamster gegen schnellsten (Einsatzzeit, Zyklus) | Faktor höchstens 1,4 | Faktor 1,5 | nein |
| Beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus (Einsatzzeit) | ja | zweimal Klinge | nein |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zäh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 32 von 32 | 0 | 362 | 1 | 2,4 | 11,1 | 114 | 58 | 38 | 2,2 | 2,8 | 11,2 | 40 | 30 | 308 |
| Anfänger | Fernkampf | 32 von 32 | 0 | 459 | 2,5 | 7,5 | 32,3 | 140 | 64 | 64 | 2,3 | 2,7 | 15,3 | 38 | 22 | 416 |
| Anfänger | Gemischt | 32 von 32 | 0 | 320 | 1,2 | 2,8 | 12,1 | 104 | 51 | 36 | 1,9 | 2,7 | 11,2 | 18 | 14 | 265 |
| Anfänger | Beide Tasten | 32 von 32 | 0 | 330 | 1,3 | 2,4 | 15,3 | 108 | 50 | 37 | 2,3 | 2,7 | 10,8 | 10 | 20 | 264 |
| Durchschnitt | Nahkampf | 32 von 32 | 0 | 368 | 1 | 2,6 | 10,5 | 108 | 58 | 37 | 2,3 | 2,9 | 10,6 | 39 | 31 | 303 |
| Durchschnitt | Fernkampf | 32 von 32 | 0 | 454 | 2,5 | 7,5 | 33,5 | 141 | 66 | 65 | 2,4 | 2,6 | 14,7 | 36 | 21 | 439 |
| Durchschnitt | Gemischt | 32 von 32 | 0 | 325 | 1,4 | 3,1 | 18,4 | 99 | 51 | 37 | 1,9 | 2,6 | 11,3 | 25 | 18 | 258 |
| Durchschnitt | Beide Tasten | 32 von 32 | 0 | 327 | 1,3 | 2,7 | 13,4 | 104 | 49 | 34 | 2 | 2,7 | 10,4 | 27 | 21 | 266 |
| Gut | Nahkampf | 32 von 32 | 0 | 368 | 1 | 2,8 | 8,8 | 107 | 58 | 36 | 2,4 | 2,9 | 11,7 | 29 | 30 | 309 |
| Gut | Fernkampf | 32 von 32 | 0 | 477 | 2,3 | 7,3 | 34,4 | 152 | 69 | 67 | 2,5 | 2,6 | 13,8 | 35 | 21 | 443 |
| Gut | Gemischt | 32 von 32 | 0 | 314 | 1,3 | 3,1 | 13,3 | 94 | 49 | 33 | 2 | 2,7 | 10,3 | 26 | 18 | 253 |
| Gut | Beide Tasten | 32 von 32 | 0 | 333 | 1,4 | 2,7 | 11,9 | 109 | 51 | 34 | 2,1 | 2,7 | 10,4 | 26 | 20 | 266 |

Einsatzzeit: Mittel der gewonnenen Einsätze (ein Tod beendet den Einsatz früh und zählt nie als schneller, E-082). Tötungszeit: vom ersten Treffer bis zum Tod, Median. Die Elite des ersten Einsatzes bricht mit Absicht schneller (E-041); sie zählt zur Elite-Tötungszeit und hat zusätzlich eine eigene Zeile bei den Zielen. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskämpfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geöffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Nahkampf-Fähigkeiten | Fernkampf-Fähigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Fähigkeit / Schüsse | Dashes | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 23 % | 20 % | 0 % | 0 % | 39 % | 6 % | 7 % | 5 % | 60 % / 11 % / 7 % / 10 % / 11 % / 0 % | 4255 | 1258 | 1015 |
| Anfänger | Fernkampf | 8 % | 2 % | 19 % | 30 % | 21 % | 5 % | 7 % | 8 % | 18 % / 15 % / 3 % / 10 % / 3 % / 51 % | 2948 | 764 | 488 |
| Anfänger | Gemischt | 13 % | 0 % | 12 % | 20 % | 34 % | 6 % | 7 % | 8 % | 42 % / 18 % / 6 % / 11 % / 9 % / 14 % | 3417 | 909 | 799 |
| Anfänger | Beide Tasten | 26 % | 0 % | 16 % | 1 % | 36 % | 7 % | 7 % | 7 % | 48 % / 9 % / 6 % / 8 % / 9 % / 21 % | 3860 | 934 | 807 |
| Durchschnitt | Nahkampf | 21 % | 18 % | 0 % | 0 % | 42 % | 7 % | 7 % | 4 % | 62 % / 9 % / 6 % / 9 % / 14 % / 0 % | 4740 | 1778 | 791 |
| Durchschnitt | Fernkampf | 6 % | 2 % | 19 % | 31 % | 24 % | 4 % | 6 % | 8 % | 14 % / 14 % / 2 % / 12 % / 4 % / 56 % | 2912 | 1062 | 353 |
| Durchschnitt | Gemischt | 13 % | 0 % | 13 % | 17 % | 36 % | 7 % | 6 % | 8 % | 44 % / 13 % / 5 % / 11 % / 10 % / 17 % | 3887 | 1447 | 592 |
| Durchschnitt | Beide Tasten | 22 % | 0 % | 16 % | 1 % | 37 % | 8 % | 7 % | 8 % | 46 % / 5 % / 6 % / 7 % / 10 % / 25 % | 3893 | 1293 | 555 |
| Gut | Nahkampf | 21 % | 15 % | 0 % | 0 % | 40 % | 9 % | 8 % | 7 % | 61 % / 9 % / 6 % / 9 % / 14 % / 0 % | 4701 | 2077 | 739 |
| Gut | Fernkampf | 6 % | 1 % | 19 % | 28 % | 26 % | 4 % | 7 % | 9 % | 12 % / 14 % / 2 % / 12 % / 4 % / 56 % | 3484 | 1588 | 395 |
| Gut | Gemischt | 13 % | 0 % | 13 % | 18 % | 36 % | 7 % | 6 % | 7 % | 45 % / 11 % / 4 % / 11 % / 10 % / 17 % | 3785 | 1620 | 503 |
| Gut | Beide Tasten | 21 % | 0 % | 16 % | 1 % | 38 % | 9 % | 7 % | 7 % | 45 % / 6 % / 5 % / 7 % / 10 % / 26 % | 4206 | 1615 | 574 |

## Lade-Zyklus (E-048)

| Stufe | Profil | Kampfzeit mit Ladung ab 95 % | Zyklus (s) | GELADEN | ENTLADEN | LEER |
|---|---|---|---|---|---|---|
| Anfänger | Nahkampf | 44 % | 36,6 | 230 | 170 | 0 |
| Anfänger | Fernkampf | 2 % | 34,3 | 114 | 444 | 5214 |
| Anfänger | Gemischt | 7 % | 22 | 249 | 712 | 641 |
| Anfänger | Beide Tasten | 60 % | 11 | 244 | 154 | 117 |
| Durchschnitt | Nahkampf | 33 % | 39,2 | 234 | 163 | 0 |
| Durchschnitt | Fernkampf | 2 % | 32,4 | 84 | 355 | 5166 |
| Durchschnitt | Gemischt | 7 % | 21,6 | 262 | 611 | 594 |
| Durchschnitt | Beide Tasten | 46 % | 12,4 | 218 | 154 | 151 |
| Gut | Nahkampf | 29 % | 35,6 | 227 | 143 | 0 |
| Gut | Fernkampf | 2 % | 33,8 | 88 | 348 | 4893 |
| Gut | Gemischt | 6 % | 20,4 | 218 | 613 | 691 |
| Gut | Beide Tasten | 41 % | 12,7 | 216 | 164 | 131 |

Zyklus: Sekunden von einem GELADEN (Ladung voll) bis zum nächsten im selben Raum, solange der Raum kämpft; das schliesst Wege und Wellen ein. Im Duell (Starter-Build an einer stehenden Puppe: Klingenkette bis GELADEN, dann Feuer bis LEER) dauert ein Zyklus 8,4 s. GELADEN, ENTLADEN (erste starke Kugel einer Entladung) und LEER (die Entladung findet die Ladung leer): Anzahl der Signale über alle Läufe. Beide Tasten: Nahkampfkette mit dauernd gehaltener Feuertaste, ohne je hinauszutreten.

Sonstiges: Beschwörungen, Zustände, reflektierte Geschosse, Umgebung. Fähigkeiten des Rahmens und des Kerns zählen zu den Nahkampf-Fähigkeiten. Dashes: alle Dashes der Spielerfigur. Ausweichversuche: Dashes, die der Bot gegen einen angekündigten Angriff plant. Perfekt: Perfekt-Ausweichen, höchstens eines je Dash (auch aus Dashes ohne Plan, etwa aus Bossflächen).

## Fünf Bauten (Teil 2.3, Stufe Durchschnitt)

Der Bot spielt jeden Bau ab einem neuen Spielstand, rechte Hand zuerst («Faust» ist die leere Hand). Er behält den Bau: eine gefundene Waffe nimmt er nur in die Hand, die schon dieselbe Familie trägt (als Verbesserung). Zyklus: Profil «Gemischt» mit diesen Händen (mit Fernkampfwaffe: laden im Nahkampf, entladen auf Abstand; ohne Fernkampfwaffe: entladen mit geladenen schweren Hieben; zwei Nahkampfwaffen: jeder Hieb aus der anderen Hand; zwei Fernkampfwaffen: der Schrotarm nah, sonst die andere Waffe). Beide Tasten: beide Hand-Tasten dauernd gehalten (im Bau Klinge und Pulsgewehr wie oben: Kette mit gehaltener Feuertaste). Zahlen: Handwechsel 0,7-fache Schrittzeit, Schüsse laden 7 je Sekunde Feuer, geladener schwerer Hieb kostet 50 und trifft 3,6-fach, zwei Fernkampfwaffen zugleich je 0,5-faches Tempo.

| Bau | Siege | Einsatz Zyklus (s) | Faktor zum schnellsten | Einsatz beide Tasten (s) | Boss (s) | Elite (s) | Nahkampf | Geladene schwere Hiebe | Schüsse | Ladeschüsse | Fähigkeiten | Finisher | Ladung aus Schüssen | Handwechsel je Einsatz | Geladene schwere Hiebe je Einsatz |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Faust und Faust | 28 von 32 | 482 | 1,5 | 497 | 160 | 13,6 | 24 % | 14 % | 0 % | 0 % | 52 % | 9 % | 0 % | 47 | 13 |
| Klinge und Hammer | 32 von 32 | 391 | 1,3 | 398 | 135 | 10 | 22 % | 15 % | 0 % | 0 % | 51 % | 7 % | 0 % | 46 | 15 |
| Klinge und Pulsgewehr | 32 von 32 | 312 | 1 | 338 | 99 | 14,9 | 12 % | 0 % | 16 % | 33 % | 25 % | 6 % | 18 % | 0 | 0 |
| Pulsgewehr und Schrotarm | 32 von 32 | 423 | 1,4 | 441 | 118 | 28,3 | 0 % | 0 % | 33 % | 40 % | 15 % | 3 % | 76 % | 0 | 0 |
| zweimal Klinge | 32 von 32 | 470 | 1,5 | 465 | 154 | 19,3 | 26 % | 14 % | 0 % | 0 % | 49 % | 7 % | 0 % | 47 | 14 |

## Tötungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zäh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,8 | 0 | 1,3 | 1 | 52,6 | 2 |
| gunner | normal | 2,5 | 0 | 1,3 | 1 | 47,8 | 2 |
| ram_drone | normal | 2,8 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 6,1 | 1 | 2,7 | 1 | 60 | 2 |
| kamikaze | normal | 1,1 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,9 | 0 | 1 | 0 | – | – |
