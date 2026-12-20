# Übergabe: Paket 2 «Zwei Hände»

Stand 20.12.2026, Plan-Chat. Auftrag für die Sitzung «Reaver Bau P2». Erst starten, wenn Paket 1 übernommen ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R1 bis R4, R10 Kung-Fu, Demo-Schnitt),
docs/ROADMAP.md, docs/DECISIONS.md und diese Übergabe: docs/plan/UEBERGABE-PAKET-2.md.
Baue genau Paket 2 aus dem Zielbild. Erst den Versuch, dann der Entwurf in docs/plan/, dann bauen.
Am Ende Bilder (Desktop und Handy quer), ein kurzes Video der fünf Bauten und eine Meldung in sechs Zeilen.
```

## Ziel

Jede Waffe in jeder Hand, die leere Hand ist eine Faust, eine Kette über beide Hände, Ladung nach R4. Zweiter Leitsatz: Zwei Hände. Nimm, was du willst.

## Schritte

1. **Versuch** (wie `spike/bake/`): Kosten gespiegelter Bildsätze und einer Pose mit zwei Fernkampfwaffen an Backzeit und Atlas-Seiten. Ergebnis mit Zahlen in den Entwurf.
2. **Entwurf** `docs/plan/paket2-design.md` mit Gegenprüfung (Kampfgefühl, Technik, Ausbaufähigkeit), Entscheidungen nach `docs/DECISIONS.md`.
3. **Bauen:** R1 bis R4; die drei neuen Familien Faust, Pistole, Mehrlauf als Daten neben Klinge, Hammer, Pulsgewehr, Schrotarm; ein Gegner mit zwei Nahkampfwaffen; Spielstand-Umzug mit Test.
4. **Kung-Fu der Faust** (R10, Stufe «Soll»): Kette mit Tritt am Ende und Aufwärtshaken; Sprungtritt und Wirbeltritt kommen mit dem Baum in Paket 3.
5. **Bot und Simulation:** die fünf Bauten aus dem Zielbild, kein Bau über Faktor 1,4 vom besten; beide Tasten halten klar langsamer als der Zyklus.

## Fertig, wenn

Die Liste unter «Paket 2» im Zielbild erfüllt ist, `npm run typecheck && npm test && npm run build` und die Browser-Tests (auch `E2E_CPU=4`) grün sind, Wiki, `docs/DESIGN.md` und die Begriffe in `CLAUDE.md` nachgeführt sind.

## Tabu

Neue Gegnerarten ausser dem einen mit zwei Waffen, Werkbank und Rad (Paket 3), Karten (Paket 3b), Abbau der Seltenheit (Paket 3).
