# Übergabe: Teil 1.1 «Bildprobe und Wahl»

Stand 21.12.2026, Korrekturrunde 1 nach der Prüfung der Pläne vom 20.12.2026. Dieser Text ist der Auftrag für die nächste Bau-Sitzung. Der Besitzer gibt ihn so weiter, wie er ist. Erst starten, wenn Paket 0 übernommen ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R8, Abschnitte 6 und 12), docs/plan/ZIEL-AUSSEHEN.md,
docs/ART_SPEC.md, docs/ROADMAP.md, docs/DECISIONS.md (E-008, E-043, E-063, E-068)
und diese Übergabe: docs/plan/UEBERGABE-TEIL-1.1.md.
Baue genau Teil 1.1, Schritte 1 bis 5 unten. Kein Umbau im Spiel.
Am Ende der Bogen (Handy quer und Desktop) und eine Meldung in sechs Zeilen.
```

## Ziel

Der Besitzer sieht auf einem Bogen, wie nah der Code an `docs/plan/ziel-aussehen.png` herankommt und was jede Fassung kostet, und wählt (Tor 3). Was die Probe zeigt (Figuren, Fassungen A bis D, Posen), steht nur in `docs/plan/ZIEL-AUSSEHEN.md`, Abschnitt «Die Bildprobe». Diese Übergabe sagt, wie gebaut und gemessen wird. Teil 1.2 beginnt erst mit seiner Wahl.

## Schritte

1. **Ausgangswerte:** Fassung A (heute) nach der Messliste messen, bevor etwas dazukommt.
2. **Zusatz-Optionen:** Faktor K, Glätten, weiches Licht und dicke Tusche als neue Optionen neben den heutigen (`StackOpts` in `src/art/voxel.ts`); ohne sie bleibt jedes Bild wie heute. Runde Rezepte für Kopf, Hände und Waffe (Fassung D) im selben Gitter, nur vom Skript benutzt.
3. **Skript:** ein neues Skript unter `scripts/` (Muster `scripts/art-sheets.ts`) setzt die Figuren im echten Massstab des Spiels zusammen, weich gefiltert, auf dem Boden der Halle; je ein Bild 844x390 und 1280x720, Fassungen mit Buchstaben, daneben der Ausschnitt aus der Vorlage. Ausgabe nach `media/art/`.
4. **Messen** je Fassung nach der Messliste; Zahlen in `docs/ROADMAP.md`.
5. **Ansehen und melden:** jedes Bild selbst ansehen, dann die Meldung. Die Wahl des Besitzers trägt die Sitzung ein, die sie erhält: mit Datum in `docs/DECISIONS.md`, als nächster freier Eintrag nach E-068.

## Messliste (je Fassung A bis D)

- **Speicher:** MiB RGBA und Zahl der Bilder für ein ganzes Aussehen von Null (`bakeLook` in `src/art/bake.ts`) und für den Schlitzer mit allen Masken; hochgerechnet auf die sieben Gegnerarten im Muss der Demo und auf die etwa 20 Gegnerarten von Version 1.0 (Schätzung, als solche benannt). Dazu die Grösse der PNG-Dateien.
- **Atlas-Seiten** je Gruppe, immer zusammen mit MiB: Seiten sind verschieden gross (die Seiten der Besetzung auf die genutzte Höhe gekürzt, `usedHeight` in `src/art/cast/index.ts`) und sagen allein nichts über Speicher.
- **Backzeit ganzer Bau:** wie `npm run bench:art` (Node, dann Chromium mit Drossel 4x, Worker). Ziel heute laut `scripts/bench-art.ts`: ganzer Bau höchstens 1,0 s.
- **Backzeit Teiletausch:** vom Anlegen eines anderen Kopfes, bis das neue Bild steht, im Worker, Chromium mit Drossel 4x (Muster `scripts/bench-art.mjs`).
- **Backzeit beim Bauen:** `npm run art` (Besetzung und Kulissen, `scripts/build-art.ts`), heute gemessen und je Fassung hochgerechnet.
- **Bildzeit:** Hauptthread-ms am Handy-Modell nur als Unterschied zu heute, `npm run build && npm run bench:frame -- --cases phone4 --hidden`, mit `--dist` gegen einen zweiten Build mit der Fassung. Für die Bildzeit darf ein Wegwerf-Build mit der Fassung entstehen (nicht committet, nicht ausgerollt; nur Skript und Zusatz-Optionen, kein Umbau der Spielrezepte); `--dist` zeigt auf diesen Build. Nur wenn auch das nicht geht, heisst die Zahl «nicht gemessen» mit Grund. Massstab für die Empfehlung: Bildzeit am Handy-Modell nicht schlechter als bei Fassung A und im Budget von 16,7 ms (p95), soweit Paket 0 es erreicht hat.
- Jede Zahl mit Rechner, Renderer und Drossel. SwiftShader rechnet auf der CPU; Füllrate und Speichergrenze des Handys zeigt erst das echte Handy.

## Was die Prüfung im Code gefunden hat

Stand `2b57e58`. Paket 0 kann Code verschoben haben; darum stehen hier Dateien, Funktionen und Konstanten.

- **Die Auflösung ist der Hebel.** Ein Voxel ist ein Bildpunkt (`src/art/voxel.ts`), die Leinwand ist 720 hoch (`src/game/boot.ts`), das Sichtfeld 260 Weltpunkte am Handy und 320 am Desktop (`VIEW_SMALL`, `VIEW_H` in `src/game/run.ts`): jeder Voxel erscheint rund 2,8-fach (Desktop 2,25). Mehr als dreifach bringt darum nichts. Die Prüfung hat am Prüf-Rechner mit einem Skript ein K-fach vergrössertes Skelett gebacken: zweifach rund 5,8-mal Backzeit und 3,4-mal Fläche, dreifach rund 16-mal und 7,3-mal. Die Kosten wachsen mit dem Volumen, jeder Voxel wird achtfach abgetastet (`src/art/figure.ts`). Am Handy ist davon nichts gemessen.
- **Weg für B und C ohne neue Rezepte:** Alle Teile entstehen in `piece()` (`src/art/parts/registry.ts`); dort K-fach vergrössern und glätten. Alle Längen in Voxeln mal K: Drehpunkt, Andockpunkte, `SHADE` und `MOUNT_LEN` in `src/art/rig.ts`, `BACK_DEPTH` in `src/art/bake.ts`. Weiches Licht aus dem Tiefenbild (`wantDepth` in `src/art/raster.ts`). Gezeichnet wird mit Massstab 1/K: Gegner haben einen Massstab schon (`setScale` in `src/render/foeview.ts`, Elite 1,25), bei Null fehlt er in `put()` in `src/render/body.ts`. Runde Formen gibt es schon (`ell`, Kopf in `src/art/parts/nivex.ts`).
- **Teiletausch backt ganze Bildsätze neu.** Ein Kopf ändert `upperKey` (`src/art/look.ts`), damit werden beide Haltungssätze und der Ganzkörpersatz neu gebacken; bis dahin bleibt das alte Aussehen sichtbar (`request` in `src/art/atlas.ts`). Spar-Hebel, die die Meldung nennt und nicht entscheidet: zuerst Stand und Lauf backen (Reihenfolge `setsFor` in `src/art/bake.ts`), weniger Richtungen oder Zwischenbilder, zweifach statt dreifach, Gegnerbilder je Zone laden.
- **Feste Grenzen:** `ENEMY_PAGES = 2` in `src/art/cast/index.ts`; `scripts/build-art.ts` bricht ab und `tests/unit/art-cast.test.ts` wird rot, wenn Gegnerbilder mehr Seiten brauchen. `tests/unit/art-raster.test.ts` verlangt bildpunktgleiche Ausgabe wie der alte Zeichner. Darum ist in 1.1 alles Neue nur Option.
- **Umriss beim Backen.** Gegner bekommen ihn um die ganze Figur (`bakeHumanoids` in `src/art/cast/enemies.ts`, `outline: INK`). Null je Ebene: untere Hälfte, obere vorn und hinten (`renderSimple`, `renderUpper`, `finish` in `src/art/bake.ts`, getrennt an `SHADE.waist`). Dick gezeichnet gäbe das ein Band über der Hüfte; die Hüftnaht wird beim Backen ausgelassen, die Probe zeigt Null geteilt. Für Gegner nie ein Umriss zur Laufzeit.
- **Faust:** Die Hand ist heute ein Voxel (`src/art/parts/nivex.ts`, Kommentar `hand`); das Waffenbild liegt ganz vor oder ganz hinter dem Körper (Zeichenreihenfolge im Kopf von `src/art/bake.ts`, `behind` in `gripsOf`). Die Faust wird als Teil des Waffenbilds gebacken, die Hand der Figur endet am Handgelenk. Ein Pistolen-Modell gibt es nicht; für «Pistole in der Faust» steht `pulse` (Einhand-Waffe, Haltung `gun1h`, `src/art/parts/weapons.ts`).
- **Spiegeln beim Backen** (für Paket 2): als gespiegelte Pose, nie als umgeklapptes Bild. Das Licht kommt aus fester Richtung (`lightA` in `src/art/raster.ts`); umgeklappt spränge der Glanzpunkt auf die falsche Seite.
- **Randlicht:** `RIM` in `src/render/rim.ts`, eine versetzte farbige Kopie hinter der Figur; neben dickem Umriss bliebe aussen eine dünne farbige Linie. Darum an und aus.
- **Richtungen:** Null 16 (`DIRS` in `src/art/bake.ts`, auch fest in `src/render/body.ts`), menschenähnliche Gegner 8 (`ENEMY_DIRS`), Waffen 32 Drehstufen mal 7 Neigungen. Die Probe ändert das nicht.
- **Echter Massstab:** Die heutigen Bögen vergrössern hart auf einem Musterboden (`scripts/art-sheets.ts`). Das Spiel zeichnet weich (`smoothPixelArt` in `src/game/boot.ts`) und hebt den Boden mit einer Kurve (`liftFloor` in `src/render/roomground.ts`, Werte `floor` in `src/render/theme.ts`). Bausteine: `composeSplit` in `src/art/compose.ts`, `STARTER_LOOK` und `SAMPLE_LOOKS` (`ferrox`, `nivex`) in `src/art/looks.ts`, Schlitzer `HUMANOIDS.slasher` in `src/art/cast/enemies.ts`, Böden `p/floor/…` im Atlas `cast`.

## Fertig, wenn

- [ ] Das Skript erzeugt den Bogen nach `docs/plan/ZIEL-AUSSEHEN.md`, je ein Bild 844x390 und 1280x720; jedes Bild selbst angesehen
- [ ] Die Messliste ist für jede Fassung ausgefüllt und steht in `docs/ROADMAP.md`
- [ ] `npm run typecheck && npm test && npm run build` grün, Bildgleich- und Seiten-Test unverändert
- [ ] Meldung an den Besitzer geschickt (seine Wahl trägt die Sitzung ein, die sie erhält, mit Datum in `docs/DECISIONS.md`)

## Tabu

- Ausrollen: keine Fassung im Spiel ausser im Wegwerf-Build zum Messen, keine Änderung an Rezepten, die das Spiel benutzt (Teile 1.2 und 1.3).
- `ENEMY_PAGES`, Richtungen, Grösse in der Welt, Trefferflächen, Kampf-Regeln und Werte.
- Ein neuer Zeichner (eigenes Paket, nur wenn die Probe zeigt, dass es ohne nicht reicht).
- Neue Waffen, Gegner oder Teile im Spiel. Bilder aus Bild-KIs im Spiel: `docs/plan/ziel-aussehen.png` ist nur Vorlage.

## Offen beim Besitzer (nicht in dieser Sitzung lösen)

- Tor 2: gewählt, Bestätigung des abgelegten Bilds offen (`docs/plan/ZIEL-AUSSEHEN.md`). Die Probe nimmt das abgelegte Bild als Vorlage.

## Meldung an den Besitzer am Ende

Sechs Zeilen auf Deutsch mit «du», ohne Fachwörter: der Bogen (beide Bilder), die Empfehlung mit Grund, der Preis jeder Fassung in einfachen Worten (Wartezeit beim Anlegen eines Teils, Speicher) für die Demo und für Version 1.0, ehrlich, was zum Zielbild fehlt, die Bitte, den Bogen am Handy anzusehen, und eine Frage: «B, C oder D?».
