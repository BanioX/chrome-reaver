<!-- Automatisch erzeugt aus den Spieldaten (npm run docs). Nicht von Hand bearbeiten. -->
# Chrome Reaver: Werte (Stand Phase 2)

Alle Zahlen stammen aus `src/data` und `src/core`. Rahmen, Teile, Beute und Fernkampf kommen in späteren Phasen dazu.

## Spielerfigur

| Wert | Grundwert |
|---|---|
| Struktur | 100 |
| Schild | 40 |
| Panzer | 30 |
| Tempo | 112 |
| Kritische Chance | 5 % |
| Kritischer Schaden | ×1,5 |
| Dashes in Folge | 2 |
| Dash-Abklingzeit (s) | 1,05 |
| Dash-Weite | 78 |
| Perfekt-Ausweichen: Zeitfenster (s) | 0,16 |
| Overclock-Dauer (s) | 0,6 |
| Finisher-Reichweite (px, nur im Taumel) | 40 |
| Kombo bleibt (s) | 2,6 |

## Stil-Ränge

| Stil-Rang | Ab Stilpunkten |
|---|---|
| D | 0 |
| C | 40 |
| B | 100 |
| A | 180 |
| S | 280 |
| SS | 400 |
| SSS | 560 |

## Steuerung

| Aktion | Tastatur und Maus | Gamepad (Knopf) |
|---|---|---|
| Hoch | W, ↑ | – |
| Runter | S, ↓ | – |
| Links | A, ← | – |
| Rechts | D, → | – |
| Angriff (halten: schwer) | Linke Maustaste, J | 2 |
| Feuern (halten) | Rechte Maustaste, K | 7 |
| Aufwärtsschlag | V, Mittlere Maustaste | 12 |
| Stampfer | B | 13 |
| Dash | ␣, ⇧ | 0 |
| Interagieren (halten: ganze Karte) | C | 6 |
| Fähigkeit 1 (Nahkampf) | Q | 3 |
| Fähigkeit 2 (Nahkampf) | E | 1 |
| Fähigkeit 3 (Fernkampf) | R | 4 |
| Fähigkeit 4 (Fernkampf) | F | 5 |
| Exo-Rahmen | X | – |
| Kamera links | , | 14 |
| Kamera rechts | . | 15 |
| Pause | Esc, P | 9, 8 |

## Nahkampfwaffen

| Nahkampfwaffe | Schaden | Kritisch | Kombo-Schläge | Beschreibung |
|---|---|---|---|---|
| Klinge | 15 | 5 % | 5 | Schlichte Energieklinge. Schnell, sauber, ohne Schnörkel. |

### Hiebe: blade

| Hieb | Dauer (s) | Schadensfaktor | Schaden | Reichweite | Winkel | Taumeln (s) |
|---|---|---|---|---|---|---|
| Kette 1 | 0,3 | ×0,68 | 10,2 | 30 | 140° | 0,24 |
| Kette 2 | 0,3 | ×0,72 | 10,8 | 30 | 140° | 0,24 |
| Kette 3 | 0,38 | ×0,95 | 14,3 | 33 | 110° | 0,24 |
| Kette 4 (Vorstoss) | 0,34 | ×0,9 | 13,5 | 40 | 50° | 0,24 |
| Kette 5 (Wirbel) | 0,52 | ×0,85 | 12,8 | 36 | 360° | 0,4 |
| Schwerer Hieb (halten) | 0,46 | ×3 | 45 | 42 | 190° | 0,7 |
| Aufwärtsschlag | 0,42 | ×1,2 | 18 | 32 | 140° | 1,1 |
| Luftschlag | 0,27 | ×1 | 15 | 32 | 170° | 0,5 |
| Stampfer | 0,42 | ×1,9 | 28,5 | 42 | 360° | 0,8 |

## Starter-Build (aus buildKit)

Rahmen shade, Nahkampfwaffe blade (Treffer 10), Fernkampfwaffe pulse (Treffer 1,8), Struktur 100, Schild 45, Panzer 30, Ladung 100.

| Platz | Fähigkeit | Schaden | Haltung | Abklingzeit (s) | Ladung |
|---|---|---|---|---|---|
| 1 | whirl_cut | 7 | 5 | 8 | 0 |
| 2 | storm_thrust | 24 | 16 | 7 | 0 |
| 3 | burst_volley | 6 | 4 | 4 | 30 |
| 4 | stasis_mine | 20 | 15 | 6 | 35 |

## Gegner

| Gegner | KI | Klasse | Schild / Panzer / Struktur | Tempo | Angriffe | Teile | Beschreibung |
|---|---|---|---|---|---|---|---|
| Schlitzer | melee | normal | 0 % / 30 % / 70 % | 60 | blade, hammer | weapon_r, torso, head | Nahkampf-Einheit von KILN. Trägt Klinge (schneller Doppelhieb) oder Hammer (langsamer Schlag von oben mit grosser Fläche). Beide Hiebe lassen sich kurz vor dem Treffer parieren. |
| Schütze | ranged | normal | 25 % / 10 % / 70 % | 48 | pulse, scatter | weapon_l, back, head | Hält Abstand und weicht seitlich aus. Ein Laserstrahl kündigt die Pulssalve an, der Schrotarm feuert einen breiten Kegel. |
| Brecher-Drohne | ram | normal | 0 % / 40 % / 60 % | 72 | ram | – | Rammt in gerader Linie, angekündigt durch eine Warnlinie. Prallt sie gegen eine Wand, ist sie kurz betäubt. |
| Schildwache | guard | tough | 0 % / 40 % / 50 % | 40 | blade | weapon_r, shield_arm, head | Blockt von vorn und dreht sich langsam. Von hinten angreifen, mit Haltungsschaden zum Taumeln bringen oder Schüsse in den Schild zurückwerfen. |
| Kamikaze-Puppe | kamikaze | normal | 0 % / 0 % / 45 % | 100 | blast | charge | Rennt heran, piept immer schneller und explodiert. Früh zerstört, trifft ihre Ladung nur die eigenen Leute. |
| Reparatur-Drohne | repair | normal | 40 % / 0 % / 50 % | 62 | – | – | Repariert Verbündete mit einem sichtbaren Strahl und hält Abstand. Zuerst ausschalten. |

### Getragene Ausrüstung

| Gegner | trägt |
|---|---|
| slasher | melee: blade, hammer; torso: ferrox_torso, nivex_torso; head: ferrox_head, nivex_head |
| gunner | ranged: pulse, scatter; back: ferrox_back, nivex_back; head: ferrox_head, nivex_head |
| shield_guard | melee: blade; arms: ferrox_arms, nivex_arms; head: ferrox_head, nivex_head |
| kamikaze | legs: ferrox_legs, nivex_legs |

## Bosse

| Boss | Schild / Panzer / Struktur | Phasen ab | Angriffe je Phase | Schwachpunkte | Signatur |
|---|---|---|---|---|---|
| Mahlwerk | 6 % / 14 % / 80 % | 100 % / 66 % / 33 % | P1: Klauenhieb, Schrottwurf, Bandstoss, Mahlstrom; P2: Ansaugen, Schrottdrohnen, Wandramme, Schrottwurf, Klauenhieb, Mahlstrom; P3: Splitterfächer, Bandsturm, Kopfstoss, Schrottwurf, Faustschlag | Klaue, Trichter, Schredderfaust | Schredderfaust |

| Angriff | Warnzeit | Schaden | Braucht |
|---|---|---|---|
| Klauenhieb | 0.95 s | 20 | Klaue |
| Schrottwurf | 1.15 s | 15 | – |
| Bandstoss | 1 s | – | – |
| Mahlstrom | 1.1 s | Wirbel | – |
| Ansaugen | 1 s | 7 / 0.3 s | Trichter |
| Schrottdrohnen | 0.9 s | – | Trichter |
| Wandramme | 1.05 s | 26 | – |
| Splitterfächer | 0.75 s | 8 | – |
| Bandsturm | 1 s | – | – |
| Kopfstoss | 0.8 s | 24 | – |
| Faustschlag | 1 s | 26 | Schredderfaust |

## Schwierigkeit

| Stufe | Gegner-Leben | Gegner-Schaden | Eigener Schaden |
|---|---|---|---|
| Leicht | ×0,6 | ×0,45 | ×1,25 |
| Normal | ×1 | ×1 | ×1 |
| Hart | ×1,35 | ×1,4 | ×0,95 |

## Testarena

| Arena | Grösse (Kacheln) | Deckungen | Säulen | Spawn-Punkte |
|---|---|---|---|---|
| test_hall | 40 × 32 | 9 | ja | 10 |

| Welle | Gegner | Elite-Chance |
|---|---|---|
| 1 | 3 × Schlitzer, 2 × Schütze | 0 % |
| 2 | 3 × Schlitzer, 2 × Brecher-Drohne, 2 × Kamikaze-Puppe | 0 % |
| 3 | 3 × Schütze, 1 × Schildwache, 1 × Reparatur-Drohne | 10 % |
| 4 | 1 × Schildwache, 4 × Schlitzer, 2 × Schütze, 2 × Kamikaze-Puppe, 1 × Reparatur-Drohne | 15 % |
| Boss | 1 × Mahlwerk | – |

Richtzeit für die Wertung: 300 s.

## Spielstand

- Version 2, 3 Plätze
