# Übergabe: Paket 3 «Feste Einheiten, Werkbank, Rad»

Stand 20.12.2026, Plan-Chat. Auftrag für die Sitzung «Reaver Bau P3». Erst starten, wenn Paket 2 übernommen ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R5 bis R7, R13, R14, R16, R17, Demo-Schnitt),
docs/ROADMAP.md, docs/DECISIONS.md und diese Übergabe: docs/plan/UEBERGABE-PAKET-3.md.
Baue genau Paket 3 aus dem Zielbild: zuerst alles «Muss», dann «Soll». Erst der Entwurf in docs/plan/.
Am Ende Bilder der Werkbank und des Rads (Desktop und Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Gegenstände werden feste Einheiten mit Namen und Effekt (R13), die Werkbank mit Puppe und neun Plätzen ersetzt die Hangar-Liste, das Rad wechselt Waffen im Kampf (R14), die Waffenfamilien bekommen Meisterschaft und Baum (R5).

## Schritte

1. **Entwurf** `docs/plan/paket3-design.md`: Liste der rund 30 Einheiten der Demo (Tabelle: Name, Platz, Familie, Werte, Effekt, woher), Umzug des Spielstands, Aufbau der Werkbank als Skizze.
2. **Abbau** (Muss): Seltenheit, Eigenschaften, Legenden, Gegenstandsstufe, Güte, Rang, Abdruck, Protokolle aus Code, Daten, Wiki und `CLAUDE.md`-Begriffen; Simulation anpassen. Spielstand: alte Funde werden zur nächsten festen Einheit ihrer Art oder zu Schrott (Test).
3. **Feste Einheiten** und Mk I bis III in der Werkstatt (Muss).
4. **Werkbank** (Muss): Puppe gross, neun Plätze, Reihe der Einheiten je Platz, Blatt mit Vergleich (R6), Reiter Bau, Sammlung, Tagebuch, Karte (Tagebuch und Karte leer bis Paket 3b).
5. **Rad** (Muss): Logik und Bedienung aus `BanioX/aschenmond` `src/ui/ring.ts` übernehmen (Herkunft in `docs/DECISIONS.md`), Aussehen neu; je Hand bis acht Waffen und die Faust; Zeitlupe.
6. **Meisterschaft und Baum** (Muss) für die sieben Familien bis Stufe 5 mit einer Gabelung; **Spezialangriffe** für drei Familien (Soll, R17).
7. **Gürtel** (Soll, R16): Platz, Knopf, kleines Rad, Ladungen, Abriss füllt eine Ladung; Reparaturspray mit drei Ladungen (R17). Die vier Gadgets selbst kommen in Paket 4.
8. **Kodex** (Muss, R17): Einträge je Gegnerart in drei Stufen, Belohnung Mk II.

## Fertig, wenn

Die Liste unter «Paket 3» im Zielbild erfüllt ist, alles mit Touch, Maus, Tastatur und Gamepad geht, Prüfungen, Simulation, Wiki und `docs/DESIGN.md` grün und nachgeführt sind.

## Tabu

Neue Zonen und Gegner, Karten und Abläufe (Paket 3b), die Gadgets selbst (Paket 4).
