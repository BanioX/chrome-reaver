<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 2 (Verdrahtung): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil Starter-Build

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | Sieg | 243 | 4 | 68 | 8118 | 174 | 0 | B |
| 2 | Sieg | 362 | 4 | 67 | 8206 | 379 | 0 | B |
| 3 | Sieg | 259 | 4 | 62 | 7849 | 214 | 0 | B |
| 4 | Sieg | 241 | 4 | 64 | 6148 | 153 | 0 | B |
| 5 | Sieg | 305 | 4 | 69 | 7905 | 215 | 0 | B |
| 6 | Sieg | 309 | 4 | 53 | 6799 | 385 | 0 | B |
| 7 | Sieg | 243 | 4 | 65 | 7042 | 203 | 0 | B |
| 8 | Sieg | 313 | 4 | 71 | 7855 | 162 | 0 | B |

| Kennzahl | Wert |
|---|---|
| Siege | 8 von 8 |
| Mittlere Dauer bis zum Ende | 284 s |
| Mittlere Zeit der Siege | 284 s |
| Tode je Lauf | 0 |
| Schaden verteilt je Lauf | 7490 |
| Schaden erlitten je Lauf | 236 |
| Abschüsse je Minute | 13,7 |
| Boss erreicht und besiegt | 8 von 8 |
| Abrisse je Lauf | 3,4 |
| Gegenstände je Lauf (aufgehoben) | 9,5 |
| Seltenheiten gesamt | normal 36, reinforced 22, rare 16, legendary 2, signature 0 |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Kennzahlen aus Abschnitt 9 des Designs (Anteile Nahkampf/Schuss/Ladeschuss/Fähigkeit, Ladungsquellen, Zeit zwischen Belohnungen, Zeit bis zum ersten Abriss und zur ersten Legende).
