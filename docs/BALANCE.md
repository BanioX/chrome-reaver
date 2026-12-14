<!-- Automatisch erzeugt (npm run sim -- --out docs/BALANCE.md). Nicht von Hand bearbeiten. -->
# Balance: Simulation

**Stand Phase 1: nur Testarena.** Der Bot spielt die Arena mit der echten Spiellogik (fester Tick, Seed-Zufall), ohne Darstellung.
Läufe je Profil: 8, Bot-Geschick 0.8, Schwierigkeit normal. Gleiche Parameter ergeben dasselbe Ergebnis.

## Testarena, Profil blade

| Lauf | Ergebnis | Zeit (s) | Welle | Abschüsse | Schaden verteilt | Schaden erlitten | Tode | Wertung |
|---|---|---|---|---|---|---|---|---|
| 1 | verloren | 204 | 4 | 52 | 9337 | 116 | 1 | D |
| 2 | verloren | 142 | 4 | 52 | 16011 | 118 | 1 | D |
| 3 | verloren | 171 | 4 | 47 | 13761 | 108 | 1 | D |
| 4 | verloren | 161 | 4 | 50 | 22107 | 134 | 1 | D |
| 5 | verloren | 222 | 4 | 61 | 14127 | 168 | 1 | D |
| 6 | verloren | 319 | 4 | 72 | 16924 | 143 | 1 | D |
| 7 | verloren | 199 | 4 | 59 | 11367 | 122 | 1 | D |
| 8 | verloren | 175 | 4 | 53 | 13874 | 112 | 1 | D |

| Kennzahl | Wert |
|---|---|
| Siege | 0 von 8 |
| Mittlere Dauer bis zum Ende | 199 s |
| Mittlere Zeit der Siege | – |
| Tode je Lauf | 1 |
| Schaden verteilt je Lauf | 14689 |
| Schaden erlitten je Lauf | 128 |
| Abschüsse je Minute | 16,8 |
| Boss erreicht und besiegt | 0 von 8 |

## Später

- Bau-Profile (Nahkampf, Fernkampf, Rahmen, Teile) als weitere Einträge in `PROFILES`.
- Beute-Statistik (Funde je Raum, Seltenheiten, Pity) in einem eigenen Abschnitt, sobald es Beute gibt.
