<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 2 (Gegner und Eliten): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil Starter-Build

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | Sieg | 324 | 4 | 67 | 6235 | 290 | 0 | B |
| 2 | Sieg | 203 | 4 | 42 | 5068 | 214 | 0 | B |
| 3 | Sieg | 274 | 4 | 50 | 6487 | 170 | 0 | B |
| 4 | Sieg | 230 | 4 | 45 | 5816 | 117 | 0 | B |
| 5 | Sieg | 259 | 4 | 46 | 6263 | 247 | 0 | B |
| 6 | Sieg | 252 | 4 | 57 | 6825 | 202 | 0 | B |
| 7 | Sieg | 296 | 4 | 50 | 7252 | 303 | 0 | B |
| 8 | Sieg | 343 | 4 | 64 | 6703 | 325 | 0 | B |

| Kennzahl | Wert |
|---|---|
| Siege | 8 von 8 |
| Mittlere Dauer bis zum Ende | 273 s |
| Mittlere Zeit der Siege | 273 s |
| Tode je Lauf | 0 |
| Schaden verteilt je Lauf | 6331 |
| Schaden erlitten je Lauf | 233 |
| Abschüsse je Minute | 11,6 |
| Boss erreicht und besiegt | 8 von 8 |
| Abrisse je Lauf | 2,1 |
| Gegenstände je Lauf (aufgehoben) | 9,3 |
| Seltenheiten gesamt | normal 38, reinforced 12, rare 20, legendary 4, signature 0 |

## Toetungszeiten je Gegnerart (Starter-Build, Ziel steht still)

Ziele: normal 1 bis 3 s, zaeh 3 bis 5 s, Elite 15 bis 25 s. Eine reine Klingenkette toetet normale Gegner vor dem Taumel, schwere Hiebe bringen sie zum Taumeln.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2,2 | 0 | 1,3 | 1 | 19,6 | 2 |
| gunner | normal | 2,2 | 0 | 1,3 | 1 | 18,6 | 2 |
| ram_drone | normal | 2,2 | 0 | 1,3 | 1 | – | – |
| shield_guard | tough | 7,1 | 1 | 3,4 | 1 | 32,5 | 3 |
| kamikaze | normal | 0,7 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,4 | 0 | 0,6 | 0 | – | – |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Kennzahlen aus Abschnitt 9 des Designs (Anteile Nahkampf/Schuss/Ladeschuss/Fähigkeit, Ladungsquellen, Zeit zwischen Belohnungen, Zeit bis zum ersten Abriss und zur ersten Legende).
