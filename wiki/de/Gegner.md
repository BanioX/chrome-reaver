<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->
# Gegner

Alle Gegner der Fabrikhalle. Eliten tragen zusätzlich eine Eigenschaft und halten mehr aus.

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

### Schwarmdrohne

<img src="../img/e_drone.png" alt="Schwarmdrohne" width="84" height="84">

Kleine Flugdrohne, kommt in Gruppen.

### Schlitzer

<img src="../img/e_slasher.png" alt="Schlitzer" width="81" height="135">

Nahkampf-Droide mit Klingenarmen.

### Schütze

<img src="../img/e_gunner.png" alt="Schütze" width="112" height="164">

Hält Abstand und feuert Salven.

### Scharfschütze

<img src="../img/e_sniper.png" alt="Scharfschütze" width="92" height="112">

Zielt lange, trifft hart. Der Laser verrät ihn.

### Bomber

<img src="../img/e_bomber.png" alt="Bomber" width="84" height="100">

Rast heran und sprengt sich selbst. Rechtzeitig ausweichen.

### Schildwache

<img src="../img/e_shieldguard.png" alt="Schildwache" width="112" height="164">

Blockt von vorn. Von hinten oder mit schweren Schlägen angreifen.

### Läufer

<img src="../img/e_mech.png" alt="Läufer" width="126" height="165">

Schwerer Zweibeiner mit Panzerung und Stampfangriff.

### Relais

<img src="../img/e_pylon.png" alt="Relais" width="57" height="162">

Feste Säule, die Schilde speist.

### Übungsziel

<img src="../img/e_dummy.png" alt="Übungsziel" width="100" height="136">

Steht still und hält viel aus.

## Bosse

| Boss | Leben | Panzer | Phasen | Angriffe | Credits | Schrott |
|---|---|---|---|---|---|---|
| Torwächter | 4200 | 35 % | 3 | charge, aimed, summon, slam, mines, dashChain, beam, lanes, shieldUp, spiral, laserGrid, nova, rain, teleport, sweep, ring, grab | 300 | 40 |

### Torwächter

<img src="../img/b_b_warden.png" alt="Torwächter" width="224" height="264">

Platzhalter-Boss der Testarena. Nutzt alle Angriffsarten der Boss-Maschine.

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

