<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 2 (Verdrahtung): Testarena mit dem Starter-Build aus buildKit und echter Beute-Schicht.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil Starter-Build

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | Sieg | 428 | 4 | 85 | 8349 | 503 | 0 | B |
| 2 | Sieg | 425 | 4 | 74 | 7468 | 624 | 0 | B |
| 3 | Sieg | 421 | 4 | 67 | 9064 | 509 | 0 | B |
| 4 | Sieg | 419 | 4 | 65 | 7530 | 575 | 0 | B |
| 5 | Sieg | 287 | 4 | 74 | 7300 | 200 | 0 | B |
| 6 | Sieg | 366 | 4 | 74 | 7003 | 510 | 0 | B |
| 7 | Sieg | 342 | 4 | 78 | 8924 | 262 | 0 | B |
| 8 | Sieg | 265 | 4 | 63 | 7308 | 274 | 0 | B |

| Kennzahl | Wert |
|---|---|
| Siege | 8 von 8 |
| Mittlere Dauer bis zum Ende | 369 s |
| Mittlere Zeit der Siege | 369 s |
| Tode je Lauf | 0 |
| Schaden verteilt je Lauf | 7868 |
| Schaden erlitten je Lauf | 432 |
| Abschüsse je Minute | 11,8 |
| Boss erreicht und besiegt | 8 von 8 |
| Abrisse je Lauf | 2,8 |
| Gegenstände je Lauf (aufgehoben) | 9,3 |
| Schaden nach Quelle | melee 30 %, ranged 33 %, ability 28 %, reflect 1 %, finisher 8 % |
| Ladung nach Quelle | Nahkampf 20 %, Perfekt-Ausweichen 73 %, Konter 1 %, Finisher 1 %, Fähigkeit 4 % |
| Zeit bis zum ersten Abriss | 47 s (7 von 8) |
| Zeit bis zur ersten Legende | 64 s (4 von 8) |
| Sekunden zwischen Belohnungen | 13 s (8 von 8) |
| Seltenheiten gesamt | normal 42, reinforced 12, rare 16, legendary 4, signature 0 |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Weitere Kennzahlen aus Abschnitt 9 des Designs: Ladeschüsse getrennt von normalen Schüssen, Abschusszeiten je Klasse, Zeit bis zur ersten Signatur, Kampfzeit des Bosses.
