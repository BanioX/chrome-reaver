# Vorlage: Paket 3 «Feste Einheiten, Werkbank, Meisterschaft»

> **Vorlage, Stand 21.12.2026.** Gebaut wird in Teilen (Zielbild, Abschnitt 6); die Übergabe für ein Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist.
> Teile von Paket 3:
> - **3.1** Entwurf mit der Liste der Einheiten (dem Besitzer zeigen), altes Beute-System stilllegen, feste Einheiten, Umzug des Spielstands mit Test, Simulation, Wiki, DESIGN, Begriffe. Darf zwei Sitzungen brauchen; braucht 2.3.
> - **3.2** Werkbank mit Puppe und Plätzen, ohne Mk. Braucht 1.2.
> - **3.3** Meisterschaft und Baum bis Stufe 5 für die fünf Familien, Stufenaufstieg zu sehen und zu hören.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R5 bis R7, R13, R14, Abschnitt 5 Demo-Schnitt, Abschnitt 6),
docs/ROADMAP.md, docs/DECISIONS.md und die Übergabe deines Teils vom Plan-Chat (docs/plan/UEBERGABE-TEIL-<n>.md).
Wo R5 bis R7 Seltenheit, Eigenschaften, Legenden oder Lager nennen, gilt R13.
Baue genau Teil <n> von Paket 3, nur «Muss». Erst der Entwurf in docs/plan/.
Am Ende Bilder der Werkbank (Desktop mit Gamepad, Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Gegenstände werden feste Einheiten mit Namen, Werten und eigenem Effekt (R13). Die Werkbank mit Puppe und Plätzen ersetzt die Hangar-Liste (R14); Waffen wechselt man dort und per Feldtausch. Die fünf Familien bekommen Meisterschaft und Baum bis Stufe 5 mit einer Gabelung (R5).

## Teile

- **Schritt 0, vor dem Entwurf:** zwei billige Versuche: den Abriss in drei Stärken als Handy-Video; das Blatt eines Fundes drei Sekunden zeigen und prüfen, ob man es liest.
- **3.1:** Entwurf `docs/plan/paket3-design.md`: Liste der etwa 20 Einheiten der Demo (Name, Platz, Familie, Werte, Effekt, woher; je Familie mindestens zwei Waffen), Umzug des Spielstands, Zahl der betroffenen Dateien. Waffen darf man zweimal besitzen (eine je Hand), das dritte Stück wird Schrott; Körperteile und Gadgets gibt es einmal. Stärke ohne Stufe: Jede Einheit trägt feste Werte in ihrer Tabelle, die Härte der Gegner hängt nicht mehr an der Gegenstandsstufe; die Zahlen legt der Entwurf fest. Die vier Sekundärplätze entfallen für die Demo und werden im Umzug zu Schrott (Rückkehr in Version 1.0 ist geparkt); alte Funde werden zur nächsten festen Einheit ihrer Art oder zu Schrott (Test). Das alte Beute-System wird stillgelegt: Der Spieler sieht ab jetzt nur noch feste Einheiten; alter Code aus der Liste «Fällt weg» in R13 darf bis nach dem Fest bleiben, wenn er hinter einer Naht liegt und kein Test ihn braucht (Eintrag in `docs/DECISIONS.md`). 3.1 stellt die vorhandenen Teile und Waffen um, Teil 4.3 baut den Rest bis etwa 20. Fertig, wenn Funde mit Namen und Effekt statt Seltenheit fallen. Der Besitzer sieht die Liste, bevor gebaut wird.
- **3.2:** Puppe gross, die Plätze Kopf, Torso, Arme, Beine, Rücken, Kern und zwei Hände, darunter die Reihe der eigenen Einheiten je Platz, daneben das Blatt mit Vergleich (R6); Reiter Bau. Bis Teil 4.2 bleibt die Werkbank im Hangar. Mk gibt es nicht: Mk I bis III kommen erst in Version 1.0, kosten Schrott und Fundstücke, nie Credits. Der Besitzer sieht: die Werkbank.
- **3.3:** Meisterschaft je Familie steigt durch Gebrauch; Baum mit einer Gabelung, bis Stufe 5, als Daten in `src/data`; Stufenaufstieg im Kampf zu sehen und zu hören. Die Fähigkeiten je Familie legt Teil 2.1 fest.

**Soll, nicht hier** (Zielbild Abschnitt 5): Rad im Kampf mit eigenem Wechsel-Griff (Soll 3), Kodex (Soll 5), Spezialangriffe und Reparaturspray (Soll 9), Gürtel (Soll 10).

## Fertig, wenn

- [ ] Das Muss von 3.1 bis 3.3 steht (oben): feste Einheiten statt gewürfelter Beute (die vorhandenen Teile und Waffen umgestellt; bis etwa 20 in Teil 4.3), Werkbank mit Puppe, Waffenwechsel dort und per Feldtausch, Meisterschaft bis Stufe 5
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`; `npm run sim`, `npm run wiki`, `npm run docs` nachgeführt; Tabelle der Begriffe (Zielbild, Abschnitt 12) in `CLAUDE.md`
- [ ] Texte Deutsch und Englisch; alles mit Touch, Maus, Tastatur und Gamepad; Spielstand-Umzug mit Test

## Tabu

Neue Zonen und Gegner, Karten und Abläufe (Paket 3b), Mk I bis III, neue Plätze, Aufbau auf Rang, Güte oder Stufe.

## Aus der Prüfung vom 20.12.2026

- **Umfang des Abbaus:** `rarity` steht in 43 Dateien von `src` und in 20 Test-Dateien; Gegenstandsstufe (`gs`), Güte (`quality`) und Rang (`rank`) je in 22 bis 24 Dateien (`grep -w`, Stand `2b57e58`). Betroffen: `src/core/items.ts` (`itemFactor` ist `power(gs)` mal `baseMul(quality, rank)`), `loot.ts`, `fieldloot.ts`, `affixes.ts`, `fieldswap.ts`, `src/data/parts.ts`, `legends.ts`, `bosses.ts`, `zones.ts` (`ZONE_GS_BASE` in `balance.ts`), Wiki, DESIGN, `scripts/sim.ts`.
- **Spielstand:** `SaveDataV2` in `src/core/types/run.ts` (`stash`, `rank`, `starcores`, `archive`, `pity`, `blanks`, `shards`, `dust`, `maxGs`); `mastery` und `codex` sind dort nur leere Platzhalter; `SECONDARY_SLOTS` in `src/core/types/ids.ts`; Umzug in `migrate()` von `src/core/save.ts`.
- **Tests, die brechen:** `tests/unit/slice.test.ts` (erste Legende in 15 Minuten), `items.test.ts`, `loot.test.ts`, `itemdata.test.ts`, `kitbuild.test.ts`: neu schreiben, nicht löschen. Hangar heute: `src/ui/screens/hangar.ts`, `doll.ts`, `src/ui/itemui.ts`.
- **Rad (Soll 3), Herkunft:** Repo `BanioX/aschenmond` (Lesezugriff), `src/ui/ring.ts` (318 Zeilen): `RingMenu` mit `open`, `update`, `close`, `RingItem`, `RingPage` (ziehen und loslassen, Maus, Mausrad, Stick, Seiten, Einrasten mit Ton und Vibration) übernehmen und an `src/input`, `audio` und `vibrate` in `src/platform/storage.ts` hängen; Aussehen und Texte neu. Ist das Repo nicht erreichbar, nach dieser Beschreibung neu schreiben statt kopieren. Herkunft nach `docs/DECISIONS.md`. Der Griff folgt dem Zielbild (R14): Q, E, LB und RB bleiben Fähigkeiten. Stolperstein: Select ist heute Pause (`PAD.pause` in `src/input/keys.ts`), die Belegung zieht um (`migrateKeys`). Wechsel-Knopf (Soll 3) und Gürtel-Knopf (Soll 10) sind die neunte und zehnte Bedienfläche am Handy; das Layout prüft, wer sie baut, mit Bildern quer.
- **Grösse:** 3 Teile, bis zu 4 Sitzungen (3.1 bis zwei). Abbau und Neubau (Einheiten, Werkbank, Baum) sind jeder für sich gross; darum zuerst 3.1 abnehmen.
