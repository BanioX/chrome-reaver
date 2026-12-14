<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 2 (Verdrahtung): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil Starter-Build

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | Sieg | 229 | 4 | 67 | 6933 | 150 | 0 | B |
| 2 | Sieg | 246 | 4 | 71 | 8075 | 143 | 0 | B |
| 3 | Sieg | 294 | 4 | 63 | 6841 | 288 | 0 | B |
| 4 | Sieg | 180 | 4 | 65 | 6503 | 76 | 0 | B |
| 5 | Sieg | 192 | 4 | 60 | 6521 | 104 | 0 | B |
| 6 | Sieg | 287 | 4 | 70 | 6900 | 246 | 0 | B |
| 7 | Sieg | 251 | 4 | 65 | 7407 | 273 | 0 | A |
| 8 | Sieg | 312 | 4 | 66 | 7135 | 306 | 0 | B |

| Kennzahl | Wert |
|---|---|
| Siege | 8 von 8 |
| Mittlere Dauer bis zum Ende | 249 s |
| Mittlere Zeit der Siege | 249 s |
| Tode je Lauf | 0 |
| Schaden verteilt je Lauf | 7039 |
| Schaden erlitten je Lauf | 198 |
| Abschüsse je Minute | 15,9 |
| Boss erreicht und besiegt | 8 von 8 |
| Abrisse je Lauf | 2,3 |
| Gegenstände je Lauf (aufgehoben) | 9,4 |
| Seltenheiten gesamt | normal 40, reinforced 20, rare 13, legendary 2, signature 0 |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Kennzahlen aus Abschnitt 9 des Designs (Anteile Nahkampf/Schuss/Ladeschuss/Fähigkeit, Ladungsquellen, Zeit zwischen Belohnungen, Zeit bis zum ersten Abriss und zur ersten Legende).
