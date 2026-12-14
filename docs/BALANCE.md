<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 2 (Gegner und Eliten): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil Starter-Build

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | Sieg | 271 | 4 | 40 | 13574 | 264 | 0 | A |
| 2 | Sieg | 267 | 4 | 61 | 13469 | 189 | 0 | A |
| 3 | Sieg | 272 | 4 | 59 | 14804 | 271 | 0 | A |
| 4 | Sieg | 351 | 4 | 60 | 13634 | 354 | 0 | B |
| 5 | Sieg | 216 | 4 | 41 | 10787 | 167 | 0 | B |
| 6 | Sieg | 334 | 4 | 67 | 15370 | 316 | 0 | B |
| 7 | Sieg | 362 | 4 | 57 | 14164 | 287 | 0 | B |
| 8 | Sieg | 337 | 4 | 71 | 13114 | 185 | 0 | B |

| Kennzahl | Wert |
|---|---|
| Siege | 8 von 8 |
| Mittlere Dauer bis zum Ende | 301 s |
| Mittlere Zeit der Siege | 301 s |
| Tode je Lauf | 0 |
| Schaden verteilt je Lauf | 13615 |
| Schaden erlitten je Lauf | 254 |
| Abschüsse je Minute | 11,4 |
| Boss erreicht und besiegt | 8 von 8 |
| Abrisse je Lauf | 1,9 |
| Gegenstände je Lauf (aufgehoben) | 9,8 |
| Seltenheiten gesamt | normal 35, reinforced 15, rare 23, legendary 5, signature 0 |

## Toetungszeiten je Gegnerart (Starter-Build, Ziel steht still)

Ziele: normal 1 bis 3 s, zaeh 3 bis 5 s, Elite 15 bis 25 s. Eine reine Klingenkette toetet normale Gegner vor dem Taumel, schwere Hiebe bringen sie zum Taumeln.

| Gegner | Klasse | Klinge (s) | Taumel | Schwere Hiebe (s) | Taumel | Elite, Klinge (s) | Taumel |
|---|---|---|---|---|---|---|---|
| slasher | normal | 2 | 0 | 2,7 | 1 | 17,7 | 2 |
| gunner | normal | 1,8 | 0 | 2,7 | 1 | 15,9 | 2 |
| ram_drone | normal | 2,3 | 0 | 2,7 | 1 | – | – |
| shield_guard | tough | 5,3 | 1 | 3,4 | 1 | 24,7 | 3 |
| kamikaze | normal | 0,7 | 0 | 0,6 | 0 | – | – |
| repair_drone | normal | 1,6 | 0 | 1,3 | 1 | – | – |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Kennzahlen aus Abschnitt 9 des Designs (Anteile Nahkampf/Schuss/Ladeschuss/Fähigkeit, Ladungsquellen, Zeit zwischen Belohnungen, Zeit bis zum ersten Abriss und zur ersten Legende).
