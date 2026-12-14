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
| Finisher | C | 6 |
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

| Gegner | KI | Leben | Tempo | Panzer | Angriffe | Credits | Beschreibung |
|---|---|---|---|---|---|---|---|
| Schwarmdrohne | swarm | 12 | 88 | 0 % | melee | 1 | Kleine Flugdrohne, kommt in Gruppen. |
| Schlitzer | melee | 34 | 50 | 0 % | melee | 2 | Nahkampf-Droide mit Klingenarmen. |
| Schütze | ranged | 30 | 42 | 0 % | shot | 3 | Hält Abstand und feuert Salven. |
| Scharfschütze | sniper | 26 | 34 | 0 % | laser | 4 | Zielt lange, trifft hart. Der Laser verrät ihn. |
| Bomber | bomber | 18 | 96 | 0 % | explode | 2 | Rast heran und sprengt sich selbst. Rechtzeitig ausweichen. |
| Schildwache | shield | 70 | 38 | 0 % | melee | 5 | Blockt von vorn. Von hinten oder mit schweren Schlägen angreifen. |
| Läufer | mech | 260 | 30 | 35 % | burst, slam | 18 | Schwerer Zweibeiner mit Panzerung und Stampfangriff. |
| Relais | relay | 60 | 0 | 0 % | – | 6 | Feste Säule, die Schilde speist. |
| Übungsziel | dummy | 999999 | 0 | 0 % | – | 0 | Steht still und hält viel aus. |

### Getragene Ausrüstung

| Gegner | trägt |
|---|---|
| slasher | melee: blade, hammer; arms: ferrox_arms, nivex_arms |
| gunner | ranged: pulse, scatter; head: ferrox_head, nivex_head |
| shieldguard | melee: blade; torso: ferrox_torso, nivex_torso |
| mech | ranged: scatter; back: ferrox_back, nivex_back |
| elite_gunner | ranged: pulse, scatter; melee: blade, hammer; torso: ferrox_torso, nivex_torso |

## Bosse

| Boss | Leben | Panzer | Phasen | Angriffe | Credits | Schrott |
|---|---|---|---|---|---|---|
| Torwächter | 4200 | 35 % | 3 | charge, aimed, summon, slam, mines, dashChain, beam, lanes, shieldUp, spiral, laserGrid, nova, rain, teleport, sweep, ring, grab | 300 | 40 |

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
| 1 | 4 × Schlitzer, 6 × Schwarmdrohne | 0 % |
| 2 | 4 × Schlitzer, 3 × Schütze, 2 × Bomber | 0 % |
| 3 | 10 × Schwarmdrohne, 2 × Schildwache, 2 × Scharfschütze | 10 % |
| 4 | 1 × Läufer, 1 × Relais, 5 × Schlitzer, 3 × Schütze | 15 % |
| Boss | 1 × Torwächter | – |

Richtzeit für die Wertung: 300 s.

## Spielstand

- Version 2, 3 Plätze
