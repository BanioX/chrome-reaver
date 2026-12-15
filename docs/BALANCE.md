<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

Der Bot spielt ganze Einsaetze ueber die Einsatz-Sitzung mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung. Jeder Lauf ist ein neuer Spielstand: zuerst der feste erste Einsatz, dann geseedete Einsaetze. Der Bot spielt wie ein Mensch der jeweiligen Stufe: Reaktionszeit auf Warnungen (nie unter 0,22 s), Zeitfehler beim Ausweichen und Parieren, Zielfehler, verpasste Gelegenheiten. Er liest nur, was ein Spieler sieht.
Laeufe je Stufe und Profil: 4, Einsaetze je Lauf: 2. Gleiche Parameter ergeben dasselbe Ergebnis. Zeiten sind Spielzeit.

## Ziele (Stufe Durchschnitt)

| Ziel | Soll | Ist | Erfuellt |
|---|---|---|---|
| Toetungszeit normaler Gegner (Median, gemischt) | 1 bis 3 s | 1,1 s | ja |
| Toetungszeit Elite (Median, gemischt) | 15 bis 25 s | 16,5 s | ja |
| Bosskampf (Median, gemischt) | 90 bis 150 s | 122 s | ja |
| Raumzeit Kampf und Elite (Median, gemischt) | 45 bis 90 s | 48 s | ja |
| Sekunden zwischen Belohnungen (Median, gemischt) | hoechstens 30 s | 3,4 s | ja |
| Erster Abriss und erstes Anlegen (alle Profile, schlechtester Median) | hoechstens 300 s | 91 s | ja |
| Erste Legende (alle Profile, schlechtester Median) | hoechstens 15 min | 185 s | ja |
| Gemischt gewinnt den ersten Einsatz | die meisten Seeds | 4 von 4 | ja |
| Ladung aus Perfekt-Ausweichen (gemischt) | unter 35 % | 34 % | ja |
| Ladung aus Perfekt-Ausweichen (Fernkampf) | unter 35 % | 50 % | nein |
| Nahkampf ist die groesste Ladungsquelle (gemischt) | ja | 37 % | ja |
| Ladeschuesse und Fernkampf-Faehigkeiten im Schaden (gemischt) | 25 bis 40 % | 38 % | ja |
| Nahkampf und Fernkampf beide tragfaehig (Einsatzzeit) | Faktor hoechstens 1.4 | Faktor 1,4 | ja |

## Alle Stufen und Profile

| Stufe | Profil | Siege | Tode | Einsatz (s) | normal (s) | zaeh (s) | Elite (s) | Boss (s) | Raum Kampf (s) | Raum Elite (s) | Finisher je Raum | Abrisse je Elite | Belohnung alle (s) | 1. Abriss (s) | 1. Anlegen (s) | 1. Legende (s) | 1. Signatur (s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfaenger | Nahkampf | 8 von 8 | 0 | 397 | 1,2 | 2,5 | 15,2 | 175 | 49 | 45 | 1,9 | 2,3 | 2,5 | 23 | 38 | 99 | 375 |
| Anfaenger | Fernkampf | 7 von 8 | 1 | 533 | 3,4 | 8,9 | 69,1 | 192 | 67 | 73 | 1,5 | 0,8 | 4,8 | 52 | 50 | 196 | 443 |
| Anfaenger | Gemischt | 8 von 8 | 0 | 335 | 1,2 | 4,3 | 14,4 | 122 | 47 | 42 | 1,8 | 1,5 | 3,1 | 34 | 38 | 123 | 303 |
| Durchschnitt | Nahkampf | 8 von 8 | 0 | 379 | 1,3 | 3,7 | 16,2 | 145 | 53 | 47 | 1,6 | 1,8 | 3 | 29 | 52 | 154 | 341 |
| Durchschnitt | Fernkampf | 7 von 8 | 1 | 524 | 3,1 | 8,8 | 63,2 | 203 | 64 | 67 | 1,3 | 1 | 4 | 91 | 62 | 185 | 696 |
| Durchschnitt | Gemischt | 8 von 8 | 0 | 340 | 1,1 | 3,6 | 16,5 | 122 | 49 | 46 | 1,5 | 1,3 | 3,4 | 19 | 47 | 144 | 320 |
| Gut | Nahkampf | 8 von 8 | 0 | 390 | 1,3 | 2,9 | 15,2 | 155 | 51 | 42 | 1,9 | 2 | 2,1 | 38 | 43 | 44 | 371 |
| Gut | Fernkampf | 8 von 8 | 0 | 518 | 2,8 | 6,7 | 67,4 | 188 | 65 | 71 | 1,2 | 1,3 | 4,3 | 101 | 64 | 200 | 431 |
| Gut | Gemischt | 8 von 8 | 0 | 355 | 1 | 4,2 | 15,9 | 133 | 47 | 46 | 1,5 | 1,5 | 3,9 | 34 | 46 | 145 | 325 |

Toetungszeit: vom ersten Treffer bis zum Tod, Median. Boss: Kampfzeit bis zum Sieg (Median der gewonnenen Bosskaempfe). Raumzeiten ohne Kisten- und Bossraum. Belohnungen: Funde mit Inszenierung, Abrisse, Anlegen, geoeffnete Kisten.

## Schaden und Ladung nach Quelle

| Stufe | Profil | Nahkampf | Schuesse | Ladeschuesse | Nahkampf-Faehigkeiten | Fernkampf-Faehigkeiten | Finisher | Sonstiges | Ladung: Nahkampf / Perfekt-Ausweichen / Konter / Finisher / Faehigkeit | Ausweichversuche | Perfekt |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Anfaenger | Nahkampf | 43 % | 0 % | 0 % | 34 % | 10 % | 6 % | 6 % | 63 % / 11 % / 11 % / 2 % / 12 % | 249 | 451 |
| Anfaenger | Fernkampf | 13 % | 31 % | 20 % | 12 % | 10 % | 5 % | 9 % | 30 % / 44 % / 9 % / 9 % / 7 % | 256 | 268 |
| Anfaenger | Gemischt | 17 % | 1 % | 28 % | 24 % | 14 % | 6 % | 11 % | 42 % / 28 % / 11 % / 11 % / 9 % | 234 | 300 |
| Durchschnitt | Nahkampf | 34 % | 0 % | 0 % | 35 % | 15 % | 6 % | 10 % | 55 % / 19 % / 10 % / 4 % / 13 % | 403 | 462 |
| Durchschnitt | Fernkampf | 13 % | 33 % | 18 % | 11 % | 12 % | 4 % | 9 % | 27 % / 50 % / 7 % / 9 % / 7 % | 349 | 298 |
| Durchschnitt | Gemischt | 16 % | 1 % | 27 % | 34 % | 11 % | 5 % | 6 % | 37 % / 34 % / 9 % / 9 % / 11 % | 321 | 327 |
| Gut | Nahkampf | 33 % | 0 % | 0 % | 33 % | 16 % | 6 % | 12 % | 52 % / 17 % / 12 % / 5 % / 14 % | 445 | 486 |
| Gut | Fernkampf | 13 % | 29 % | 18 % | 17 % | 11 % | 4 % | 7 % | 27 % / 50 % / 5 % / 9 % / 9 % | 414 | 337 |
| Gut | Gemischt | 17 % | 1 % | 25 % | 35 % | 12 % | 5 % | 5 % | 38 % / 33 % / 8 % / 9 % / 11 % | 414 | 362 |

Sonstiges: Beschwoerungen, Zustaende, reflektierte Geschosse, Umgebung. Faehigkeiten des Rahmens und des Kerns zaehlen zu den Nahkampf-Faehigkeiten.

## Toetungszeiten je Gegnerart im Stand (Starter-Build, Ziel wehrt sich nicht)

Ziele: normal 1 bis 3 s, zaeh 3 bis 5 s, Elite 15 bis 25 s. Reine Klingenkette gegen schwere Hiebe.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,2 | 0 | 1,3 | 1 | 19,6 | 2 |
| gunner | normal | 2,2 | 0 | 1,3 | 1 | 18,6 | 2 |
| ram_drone | normal | 2,2 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 7,1 | 1 | 3,4 | 1 | 32,5 | 3 |
| kamikaze | normal | 0,7 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,4 | 0 | 0,6 | 0 | – | – |
