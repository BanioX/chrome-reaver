# Vorlage: Paket 2 «Zwei Hände»

> **Vorlage, Stand 21.12.2026.** Gebaut wird in Teilen (Zielbild, Abschnitt 6); die Übergabe für ein Teil schreibt der Plan-Chat, wenn das Teil davor abgenommen ist.
> Teile von Paket 2, je eine Sitzung:
> - **2.1 Kern:** Versuch und Entwurf, zwei Hand-Plätze im Spielstand (Umzug mit Test), Kampf, leere Hand als Faust. Kann nach 1.1 laufen.
> - **2.2 Bild und Bedienung:** gespiegelte Bildsätze, Hammer einhändig, zwei Fernwaffen, Hand-Tasten, Touch, Hangar, Feldtausch. Braucht 1.2.
> - **2.3 Kette und Bot:** Kette über beide Hände, Ladung nach R4, Gegner mit zwei Nahkampfwaffen, Bot mit fünf Bauten, Simulation, Wiki, DESIGN, Begriffe.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R1 bis R4, Abschnitt 5 Demo-Schnitt, Abschnitt 6),
docs/ROADMAP.md, docs/DECISIONS.md und die Übergabe deines Teils vom Plan-Chat (docs/plan/UEBERGABE-TEIL-<n>.md).
Baue genau Teil <n> von Paket 2, nur «Muss». Erst Versuch oder Entwurf in docs/plan/, dann bauen.
Am Ende Bilder (Desktop mit Gamepad, Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Jede Waffe in jeder Hand, die leere Hand ist eine Faust, eine Kette über beide Hände, Ladung nach R4. Zweiter Leitsatz: Zwei Hände. Nimm, was du willst. Im Muss stehen fünf Familien: Faust, Klinge, Hammer, Pulsgewehr, Schrotarm. Neu gebaut wird nur die Faust; sie ist eine Familie wie jede andere und trägt ihre Fähigkeiten selbst, nicht das Arm-Teil. Pistole und Mehrlauf sind Soll 4: ein ausdrücklicher Wunsch des Besitzers, zurückgestellt, nicht gestrichen.

## Teile

- **2.1:** Versuch (ein kleiner Messversuch in einem eigenen Ordner, der vor dem Zusammenführen wieder entfernt wird; Vorbild: der Atlas-Versuch, Commit `50a9245` bis `eb68e95`, Messung wie `npm run bench:art`): Backzeit und Atlas-Seiten gespiegelter Bildsätze und einer Pose mit zwei Fernkampfwaffen, Zahlen in den Entwurf. Entwurf `docs/plan/paket2-design.md`, von einer zweiten Sicht geprüft (Kampfgefühl, Technik, Ausbaufähigkeit); er legt fest, wie viele Fähigkeiten jede Familie in diesem Paket trägt (Rahmen: 3 bis 4 je Familie in der Demo; der Baum kommt in Teil 3.3). Fertig, wenn Klinge und Klinge sowie Faust und Faust spielbar sind und der Umzug mit Test grün ist.
- **2.2:** Gespiegelt wird beim Backen, nie als umgeklapptes Bild (das Licht kommt aus fester Richtung, der Glanzpunkt spränge sonst); der Versuch zeigt einen Hieb links und rechts nebeneinander. Die Faust um den Griff gehört zum Waffenbild (Entscheid aus Teil 1.1) und wird mitgespiegelt. Fertig, wenn jede der fünf Familien in jeder Hand liegt, auch im Feldtausch; keine neue Bedienfläche am Handy. Der Besitzer sieht: jede Waffe in jeder Hand.
- **2.3:** Kette nach R3, Ladung nach R4, ein Gegner mit zwei Nahkampfwaffen (Ausrüstung einer bestehenden Art, keine neue Art). Bot mit fünf Bauten: Faust und Faust, Klinge und Hammer, Klinge und Pulsgewehr, Pulsgewehr und Schrotarm, zweimal dieselbe Waffe (eine Waffe darf man zweimal besitzen, R13). Die Werte stehen in `docs/BALANCE.md`; Ziel ist Faktor 1,4 vom besten Bau in der Einsatzzeit, eine Abweichung wird als offener Punkt für Paket 6 eingetragen und hält Paket 2 nicht auf; beide Tasten halten ist in keinem Bau schneller als der Zyklus. Der Besitzer sieht: die Tabelle der fünf Bauten.

**Soll, nicht hier** (Demo-Schnitt, Zielbild Abschnitt 5): Pistole und Mehrlauf mit Kette, zwei Fähigkeiten und Baum samt achter Gegnerart (Soll 4); Kung-Fu der Faust (Soll 9, R10: Kette mit Tritt am Ende, Aufwärtshaken; Sprungtritt und Wirbeltritt mit dem Baum).

## Fertig, wenn

- [ ] Das Muss von 2.1 bis 2.3 steht (oben); Spielstand-Umzug mit Test in `tests/unit/save.test.ts`
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`; `npm run sim`, `npm run wiki` und `npm run docs` nachgeführt, Begriffe in `CLAUDE.md`
- [ ] Texte Deutsch und Englisch; jedes Menü mit Touch, Maus, Tastatur und Gamepad

## Tabu

Neue Gegnerarten (die siebte baut Teil 4.3), neue Familien ausser der Faust, Werkbank (Paket 3), Rad (Soll 3), Karten (Paket 3b), Abbau der Seltenheit (Paket 3). Bis Paket 3 rechnet der Code noch mit Stufe, Güte und Rang: Paket 2 baut darauf nichts Neues, die Faust liest nur den fertigen Schadenswert des Arm-Teils (R2).

## Aus der Prüfung vom 20.12.2026

- **Fest verdrahtet heute:** `PRIMARY_SLOTS` (`melee`, `ranged`) in `src/core/types/ids.ts`; `Kit.melee` und `Kit.gun` in `src/core/types/kit.ts` (genau eine Nahkampf-, eine Fernwaffe); `buildKit` in `src/core/kit.ts` (Nahkampf-Gegenstand gibt Fähigkeits-Tasten 0 und 1, Fernkampf 2 und 3); `BodyLook.melee` und `.ranged` samt `forearmHidden` in `src/art/look.ts` (Nahkampf rechts, Fernkampf links); Bildsätze je Haltung (`SetId`, `setsFor` in `src/art/bake.ts`, Hammer als `melee:2h`); `variantLook` in `src/art/cast/enemies.ts` (Nahkampf oder Fernkampf); Gegnerteile `weapon_r` und `weapon_l` in `src/data/enemies.ts`; `SAVE_VERSION = 2` in `src/core/save.ts`; `attack`, `fire` und `PAD` in `src/input/keys.ts`, Hieb-Knopf in `src/input/touch.ts`; `Bot` in `src/core/bot.ts`, `scripts/sim.ts`; `WEAPON_BASE` in `src/data/balance.ts`.
- **Umfang:** `melee` und `ranged` stehen als eigenes Wort 691-mal in 79 Dateien von `src` (`grep -w`, Stand `2b57e58`). Grösse: 3 Teile, je eine Sitzung. Heute gibt es vier Familien und eine Signatur (`blade`, `hammer`, `pulse`, `scatter`, `shredder_fist`); die Familie Faust, ihre Fähigkeiten und ihr Kettenende sind neu.
- **Stolpersteine:** Fähigkeiten hängen heute am Gegenstand in der Hand, eine leere Hand hat keine; die Faust braucht eine eigene Quelle (Familie). Die Schredderfaust bleibt Signatur der Familie Faust. Gespiegelte Bildsätze kosten zusätzlich Backzeit und Atlas-Seiten; erst messen (Versuch in 2.1), dann bauen. Jede Meldung zeigt ab hier ein Bild oder kurzes Video der Desktop-Fassung mit Gamepad.
