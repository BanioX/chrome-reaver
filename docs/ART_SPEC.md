# Bildsprache (Art Spec)

Verbindliche Regeln für Grafik, Farben und Oberfläche von Chrome Reaver. Alles, was sich aus Teilen bewegt, entsteht aus Code (`src/art`, `src/render`, `scripts/build-art.ts`, `scripts/brand.ts`). Keine fremden Assets, Namen oder typischen Looks.

**Stand:** Teil 1.3 vom 21.12.2026 (E-068, E-071 bis E-073). Null, die Einheiten von KILN und der Boss Mahlwerk stehen in Fassung D2 (Bildprobe, Teil 1.1). Gegenstände, Halle und Marke sind noch im Aussehen von Phase 2.

## Aussehen D2 (Figuren)

Runde, kompakte Kämpfer mit dickem dunklem Umriss, glatten Flächen und weichem Licht. Vorlage: `docs/plan/ziel-aussehen.png` (nur Vorlage, kommt nicht ins Spiel; Herkunft in `docs/RIGHTS.md`). Technik wie bisher: Teile auf einem Skelett, gebacken in Bilder (E-008); runde Rezepte im selben Bäcker, kein neuer Zeichner.

| Regel | Wert | Code |
|---|---|---|
| Auflösung beim Backen | k = 2 (zwei Bildpunkte je Voxel der heutigen Grösse), geglättet hochgerechnet | `NULL_RES`, `CAST_RES` in `src/art/nullres.ts`, `src/art/hires.ts` |
| Auflösung im Atlas | Null 2; Einheiten, ihre Waffen und Mahlwerk 1,5 (nach dem Backen mit Flächenfilter auf drei Viertel verkleinert, Speicher); Puppe im Hangar 4; Gegenstände und Halle 1 | `CAST_SHRINK` in `src/art/cast/index.ts`, `DOLL_RES` |
| Zeichnen | mit 1/Auflösung, Grösse in der Welt und Trefferflächen bleiben | `res` der Sätze, `castInv` in `src/render/cast.ts` |
| Proportionen | grosser Kopf, kräftige kurze Glieder, grosse Stiefel und Fäuste, Waffen gross; Gesamthöhe wie früher | `ROUND_PROP`, runde Rezepte in `src/art/parts/round.ts` |
| Faust | gehört zum Waffenbild und schliesst sich um den Griff; Unterarm-Waffen ersetzen die Hand | `round.ts` |
| Umriss | 3 Bildpunkte Tusche aussen, beim Backen, nie zur Laufzeit; dazu Tusche innen an Tiefenkanten (ein Teil vor einem anderen); bei Null keine Tusche an der Hüftnaht | `inkTrim` in `src/art/raster.ts` |
| Kantenlicht | innen am Umriss 2 Bildpunkte (Puppe 4, Einheiten vor dem Verkleinern 3): dunkle Flächen hellen zu hellem Stahl `#d4dbe2` auf, helle bleiben | `edgeLight` in `src/art/raster.ts` |
| Licht | weiches Licht aus dem Tiefenbild, ein Glanz je Fläche; kein Randlicht zur Laufzeit um Null (E-071) | `soft` in `StackOpts` |
| Richtungen | Null 16, menschenähnliche Einheiten 8, Drohnen und Mahlwerk 16, Waffen 32 Gier-Stufen x 7 Neigungen | |
| Spiegeln | beim Backen, nie als umgeklapptes Bild (das Licht ist eingebacken) | |

**Farb-Regel:** Das Material kommt vom Teil, die Zugehörigkeit vom Licht. Eisen (`ferrox`) ist dunkel (`#5c626b`, ohne Rostkörnung), Keramik (`nivex`) weiss. Augen, Visiere, Lichtlinien, Kerne und Energie der Waffen tragen die Teamfarbe: Kühlmittel-Cyan an Null, Ofen-Orange an KILN. Cyan gehört Null allein. Ein Null in Eisen ist dunkel wie der Gegner, von dem die Teile stammen; man erkennt ihn am Cyan in Visier, Klinge, Rückenplatte und Auspuffmündungen (auch von hinten). Werte: `ROUND_MAKERS` in `src/art/parts/style.ts`.

**Lesbarkeits-Prüfung** (Zielbild R8): `tests/unit/art-legible.test.ts` misst den Kontrast am Umriss jeder Figur (Null in drei Bauten, jede Variante jeder Einheit in Ruhe und Ansage, Mahlwerk; je vier Richtungen) gegen jede Bodenart der Halle, wie das Spiel sie hebt: Median der Leuchtdichte im Tuschband oder im Kantenlicht, das bessere zählt, mindestens 1,75:1 (WCAG-Verhältnis). Dazu: kein Bild von KILN trägt Cyan, Null trägt es in jedem Bau. Schatten-Bogen (jede Figur einfarbig in acht Richtungen; Kopf, Arme und Waffen als getrennte Formen): `npm run art:legible` schreibt `media/art/schatten.png` (und `mahlwerk.png`). Von Hand: «Null ist neben einem weissen Gegner auf einen Blick zu erkennen» (Galerie, `npm run shots`).

## Welt

Die Recycling-Fabrik der Fabrik-KI **KILN**: Stahl und Chrom, Russ, Funken, flüssiges Metall. Der Boden ist dunkles Geschützmetall (Stahlplatten, Gitterrost über Glut, Beton, Warnstreifen). Davor stehen die Figuren mit dickem dunklem Umriss und hellem Kantenlicht. Das Licht ist kühl und dunkel, warme Akzente kommen von Öfen und Pressen.

**Kurzfassung in fünf Zeilen**

1. Recycling-Fabrik von KILN: dunkler Stahl, Russ, Funken, flüssiges Metall. Runde, lesbare Figuren mit dickem Umriss und hellem Kantenlicht vor dunklem Grund.
2. Kühlmittel-Cyan gehört Null und allem Freundlichen. Ofen-Orange bis Rotorange gehört KILN und allem Feindlichen.
3. Chromweiss nur für Glanzlichter. Seltenheitsfarben sind reserviert und haben immer ein Formmerkmal.
4. Androiden: Chromplatten, saubere Nähte, Lichtlinien. Cyborgs: synthetische Haut mit Narben und Nähten neben verschraubtem Metall, stilisiert, ohne Blut.
5. Eigener Look: kein Gelb-Glitch, keine Leuchtgitter-Welt, nichts, was wie ein bekanntes Spiel aussieht.

## Farbrollen (fest für das ganze Spiel)

Die Werte stehen in `src/art/palette.ts` (`P`) und als CSS-Variablen in `src/ui/style.css`.

| Rolle | Farbe | Wofür |
|---|---|---|
| Kühlmittel-Cyan | `#3fe0ff` (dunkel `#1590b8`, hell `#b6f4ff`) | Null, eigene Schüsse, Klinge, Leuchtring unter Null, Fokus in Menüs, Hauptknopf |
| Ofen-Orange | `#ff6a1f` (dunkel `#8a2a08`, hell `#ffb36b`) | KILN, Augen und Visiere der Gegner, feindliche Geschosse, Gefahr (Löschen, wenig Leben) |
| Glut Rotorange | `#ff4a2a` | Strahlen, Warnflächen, heisseste Stelle |
| Flüssiges Metall | `#ffd08a` | Funkenkern, Schmelze in Pressen, Kern feindlicher Kugeln |
| Chromweiss | `#f4f8fc` | Glanzlichter, Schrift |
| Stahl | `#0a0c10` bis `#5b616d` | Böden, Wände, Maschinen, Oberfläche |
| Warnocker | `#c98f1c` | Warnstreifen an Maschinen, Wänden, Boden. Bewusst gedämpft, damit es nie wie das Gelb von „Selten“ aussieht |

Eigene und feindliche Geschosse dürfen nie verwechselbar sein: Eigenes ist kühl (Cyan, Weiss im Kern), Feindliches ist warm (Orange mit dunklem oder geschmolzenem Kern). Die Darstellung bildet feindliche Farben aus der Logik über `foe()` in `src/render/renderer.ts` auf die Ofenfarben ab.

## Seltenheiten (reserviert)

Diese Farben stehen in der Oberfläche für nichts anderes. Jede Seltenheit hat zusätzlich ein Formmerkmal (Farbschwäche). Werte: `RARITY` in `src/art/palette.ts`, CSS `--r-*`.

| Seltenheit | Farbe | Zweitfarbe | Form |
|---|---|---|---|
| Normal | Weiss `#e6e9ee` | | schlichter Rahmen ○ |
| Verstärkt | Blau `#4a8cff` | | Balken am Rahmen ▬ |
| Selten | Gelb `#ffde3a` | | Kerbe (Dreieck) ▲ |
| Legendär | Rot `#ff2b2b` | | Rautenrahmen ◆ |
| Signatur | Rot `#ff2b2b` | goldene Krone `#ffc23a` | Krone ♛ |
| Satzteil | Grün `#3ee07a` | | Kettenglied (Sechseck) ⬡ |
| Uralt | Rot `#d8202a` | violetter Kern `#9a3cff` | Kern-Stern ✦ |

Folge für die Oberfläche: Stil-Rang, Erfolge, Währungen und Zustände nutzen Stahl, Chrom, Cyan oder Orange, nie Blau, Gelb, Grün oder Violett der Seltenheiten.

## Körpersprache

- **Androiden:** Chromplatten, saubere Nähte, Lichtlinien. Gelenke dürfen offen liegen.
- **Cyborgs:** synthetische Haut (`P.skin`) mit Narben und Nähten (`P.stitch`) neben verschraubtem Metall. Stilisiert, keine Wunden, kein Blut.
- **Einheiten von KILN:** dunkles Eisen oder weisse Keramik, orangefarbene Augen, Visiere, Kerne und Waffen-Energie, Warnstreifen an Drohnen und Mahlwerk.

## Null

Entlaufener Prototyp auf dem Rahmen `shade` (schlank, schnell). Ohne Teile zeigt sich das Skelett: Chromschädel mit einer Kühlmittel-Visierlinie, offene Gelenke, Platten, die nicht zusammenpassen (eine Seite Chrom, die andere Grundierung), Kühlmittel im offenen Rückgrat. Mit Teilen trägt Null, was er Gegnern abgerissen hat; das Start-Aussehen mischt Teile von `ferrox` und `nivex`. Die Figur aus `humanRig(NULL_STYLE)` (`src/art/humanoid.ts`) dient nur noch als Ersatzfigur, bis der Körper-Atlas geladen ist, sowie für Nachbilder und die Silhouette des verdeckten Spielers (`src/art/models.ts`).

## Gegner und Halle

- Gegner der Phase 2: Schlitzer, Schütze, Schildwache, Kamikaze-Puppe, Brecher-Drohne, Reparatur-Drohne und der Boss Mahlwerk (Abschnitt Besetzung). Gegner, Boss, Wände und Beute kommen aus dem Cast-Atlas (`src/art/cast`); im alten Atlas `atlas` stehen nur noch der Kühlmitteltank, das Übungsziel und die Ersatzfigur des Spielers (`src/art/models.ts`). Alle mit orangem Leuchten und Warnstreifen.
- Deckung: Stahlkiste, Warnkiste, Betonsperre, Rohrstutzen, Kühlmitteltank, Förderband, Presse (glüht, wirft Licht), Schrottmulde, Steuerpult von KILN.
- Halle: Stahlträger-Säulen, Wandplatten mit Rippen, Lüftungsgitter mit Ofenglut, Schott, niedrige Wand mit Warnkante.
- Boden (`M` in `src/core/level.ts`): Stahlplatten, Gitterrost, Beton, Warnstreifen, Schlacke.
- Licht (`src/render/theme.ts`): eine Stimmung `factory`, kühles Grundlicht, warme Ofen-Akzente, rauchiger Nebel. Kein Regen.

## Hersteller

Jeder Hersteller hat eine eigene Formsprache, im Spiel erkennbar an der Silhouette, nicht nur an der Farbe. Seltenheit ändert nie die Form, nur Zier und Leuchten (Farben aus `RARITY`). Augen und Lichtlinien tragen die Teamfarbe: an Null Kühlmittel-Cyan, an Einheiten von KILN Ofen-Orange (`hostile` im Stil).

| Hersteller | Formsprache im Aussehen D2 | Leitfarben | Beispielteil |
|---|---|---|---|
| `ferrox` | schweres, genietetes Industrie-Eisen: kantig und breit, eckige Schulterplatten, Plattenlinien aus der Tusche an Tiefenkanten, helleres Eisen statt Schablonen-Weiss, Sehschlitz; runder Helm mit Visier und grosse Stiefel (runde Rezepte) | dunkles Eisen, helleres Eisen, Teamlicht in Brustlampe, Rückenplatte und Auspuffmündungen | Rücken mit zwei Auspuffrohren |
| `nivex` | glatte weisse Keramikschalen, dunkle Gelenke dazwischen, dünne Lichtlinien, umlaufendes Visierband: schlank und rund | Keramikweiss, Blaugrau, Teamlicht | Rücken mit zwei steigenden Flossen |
| Rahmen `shade` (ohne Teil) | Skelett des Prototyps: Chrom und Grundierung, offene Gelenke, Kühlmittel im Rückgrat | Chrom, Grundierung, Cyan | Kühlmittelpumpe am Rücken |
| KILN-Maschinen (Drohnen, Mahlwerk) | von Hand gebaute Modelle, geglättet auf k = 2: Keil, Kugel, Kettenfahrzeug; Warnstreifen, glühende Ofen-Lichter, keine Rostkörnung | Graphit, Stahl, Warnocker, Ofen-Orange | Mahlmaul mit Glutkern |

Code: `src/art/parts/` (`ferrox.ts`, `nivex.ts`, `shade.ts`, `weapons.ts`, Register `registry.ts`, Stil `style.ts`). Andockpunkte: Torso `neck, shoulderL, shoulderR, back, waist`; Becken `waist, hipL, hipR`; Arm `hand, elbow`; Waffen `grip, tip` oder `muzzle` (Hammer zusätzlich `grip2`). Überdeckung über feste Ebenen (`LAYER`): Beine, Becken, Torso, Rücken, Kopf, Arme, Waffen.

## Spielerfigur: Körper aus Teilen (Laufzeit-Atlas)

Der Körper wird aus dem `BodyLook` des Kits (`src/core/types/kit.ts`, neu exportiert in `src/art/look.ts`) gebacken, im Worker (`src/art/bake.worker.ts`), sonst in Scheiben auf dem Hauptfaden. Das Start-Aussehen ist beim Build schon gebacken (`public/assets/gen/look.json`, `look<N>.png`).

- **Bildsätze** (je eigene Seiten bis 1024 x 1024, 16 Richtungen, Auflösung 2): `lower` (Becken und Beine: idle, run; Rückwärtslaufen = run rückwärts), `melee:1h|2h|fist` und `ranged:gun1h|armgun` (Oberkörper je Haltungsklasse: Stand und Lauf), `melee:…+` und `ranged:…+` (die Aktionen: atk1 bis atk5, heavyCharge, heavy bzw. aim, shoot; Spar-Hebel E-072: das neue Aussehen steht, sobald Stand und Lauf gebacken sind), `full` (ganzer Körper: dash, hurt, death, launch, air1, air2, slam, finisher, cast).
- **Waffen** sind eigene starre Bildsätze je (Modell, Hersteller, Seltenheit): `wpn:melee`, `wpn:ranged`, `wpn:trophy`, 32 Gier-Stufen x 7 Neigungen (-75 bis 75 Grad), Anker am Griff. Ein Waffenwechsel backt keinen Körper neu (ausser eine Unterarm-Waffe kommt oder geht: sie ersetzt den Unterarm).
- **Bildnamen**: Körper `<anim>/<frame>/<richtung>`, Waffen `<gier>/<neigung>`. Texturschlüssel einer Seite: `textureKey(setKey, seite)` (`look:<hash>:<n>`).
- **Daten je Bild**: Anker (Bodenpunkt), `waist` (unten und oben), `grip` (5 Halterungen: rechte Hand, linke Hand, Holster Nahkampf, Holster Fernkampf, Trophäenhand; je x, y, Gier, Neigung, dahinter), `use` (welche Waffe in der Hand ist), oben optional `back` (Ebene unter der unteren Hälfte).
- **Zeichenreihenfolge**: Waffen mit „dahinter“, obere Rückebene, untere Hälfte, obere Vorderebene (oder das Ganzkörperbild), übrige Waffen. Anker oben = Anker unten + `waist` unten - `waist` oben. Vorlage: `src/art/compose.ts`.
- **Schnittstelle für den Renderer**: `LookAtlas` in `src/art/atlas.ts` (`request(look)`, `current`, `frame(look, rolle, name)`, `adopt(startSätze)`, Ereignisse `onPage`, `onReady`, `onEvict`), Worker über `createBakeWorker`. Hangar-Drehteller: `dollImage(look, schritt)` in `src/art/doll.ts` (32 Schritte).
- Prüfen: `npm run art:sheets` (Kontaktbögen in `media/art/`), `npm run bench:art` (Zeiten).

## Besetzung: Einheiten von KILN, Boss, Gegenstände, Halle (Atlas `cast`)

Alles wird beim Build gebacken (`src/art/cast/`, `scripts/build-art.ts`), zur Laufzeit wird für Gegner nichts gebacken. Ausgabe in `public/assets/gen/`: `cast<N>.png` + `cast.json` (Phaser-Multi-Atlas, Schlüssel `cast`) und das Manifest `castmeta.json` (Arten, Varianten, Masken, Bildzahlen, Bilddaten je Bild unter `data`). Der Test `tests/unit/art-cast.test.ts` prüft, dass jedes Bild, das das Manifest nennt, gebacken ist, und dass jede Gruppe in ihrem Speicherrahmen bleibt (`CAST_MIB`: Gegner 72, Boss 32, Gegenstände und Halle je 4 MiB RGBA der genutzten Seitenhöhen; vorher eine feste Seitenzahl). Seiten (Teil 1.3): Gegner 4 (56,5 MiB), Boss 2 (28,5 MiB), Gegenstände und Halle 1, je 2048 breit. Einheiten, ihre Waffen (`w/…`) und Mahlwerk sind in D2 gebacken und auf Auflösung 1,5 verkleinert; das Manifest nennt sie unter `res` (`e`, `w`, `b`), Bilddaten stehen in Bildpunkten. Null: 13 Seiten bis 1024 x 1024 im Start-Aussehen.

**Einheiten von KILN** (`e/…`). Menschenähnliche aus demselben Teile-Register, denselben runden Rezepten und demselben Skelett wie Null, mit Ofen-Orange statt Cyan (`hostile` im Stil), alle Teile eines Herstellers. Ein Ganzkörper-Satz in 8 Richtungen (Winkel = dir/8 x 360 Grad, wie beim Spieler).

| Art | Varianten (id: Hersteller, Waffe) | Riss-Reihenfolge |
|---|---|---|
| `slasher` | 0 ferrox Klinge, 1 ferrox Hammer, 2 nivex Klinge, 3 nivex Hammer | Waffenarm rechts, Torso, Kopf |
| `gunner` | 0 ferrox Pulse, 1 ferrox Scatter, 2 nivex Pulse, 3 nivex Scatter | Waffenarm links, Rücken, Kopf |
| `shield_guard` | 0 ferrox, 1 nivex (Klinge und Frontschild) | Waffenarm rechts, Schildarm, Kopf |
| `kamikaze` | 0 ferrox Beine, 1 nivex Beine (entkleidete Puppe mit Ladung auf dem Rücken) | Ladung |
| `ram_drone`, `repair_drone` | 0 (Stapel, 16 Richtungen) | keine |

- Bildnamen: `e/<art>/<variante>/<maske>/<anim>/<bild>/<richtung>`. Animationen: `idle`, `move`, `windup` (deutliche Ankündigung: Waffe weit hinter dem Körper oder über dem Kopf, Waffe ruhig im Anschlag, Arme gespreizt), `attack`, `hurt`, `stagger` (zusammengesackt), `death`, dazu `wreck/0` (Lichter aus). Drohnen nutzen dieselben Namen (`windup` = Rammbock glüht bzw. Strahler heiss).
- **Masken** sind Präfixe der Riss-Reihenfolge: Maske m = die ersten m Teile fehlen. Masken unter der Teilzahl haben alle Animationen, die letzte nur `death` und `wreck`. Ein abgerissener Arm hinterlässt einen glühenden Stumpf, ein abgerissener Torso, Kopf oder Rücken zeigt das Skelett des Rahmens darunter. Das abgerissene Teil fliegt als `e/<art>/<variante>/part/<i>/<richtung>`.
- **Bilddaten** (`data[name]`): `grip` und `use` wie beim Spieler (die Waffe in der Hand ist ein eigenes Bild `w/<modell>/<hersteller>/<gier>/<neigung>`, gebacken nur für die benutzten Stufen), Punkte `pt.top` (Kopf), `pt.hit` (Rumpf), `pt.tear` (wo das nächste Teil reisst: Funken und Finisher), `pt.blink` (Lampe der Ladung, zum Blinken überlagern). Drohnen: `pt.prow` bzw. `pt.beam`.
- **Elite**: dieselben Bilder mit dem Massstab aus `src/data/figures.ts` (E-083), darunter `fx/elite_ring`, dahinter `fx/elite_glow` (weiss, ofenorange einfärben).

**Zur Laufzeit gebacken (E-083):** Die menschenähnlichen Einheiten zeichnet das Spiel aus Sätzen, die wie bei Null gebacken werden (`src/art/foebake.ts`, im Worker des Backens, `src/render/foeatlas.ts`): Fassung D2 mit Auflösung 2 und 16 Richtungen, je Kombination aus Art, Variante und abgerissenen Teilen (Bit 1 << k = Teil k der Riss-Reihenfolge, wie `Enemy.partMask`). Jeder Satz wird zwischengespeichert (im Speicher bis `FOE_BAKE.mib`, dazu in IndexedDB). `live` enthält `idle` bis `stagger`, `end` enthält `death` und `wreck`. Die Waffe liegt im selben Satz als `w/<gier>/<neigung>`, nur für die benutzten Stufen. Die Punkte heissen `top`, `hit`, `blink` und `tear<k>` (je Teil, das noch sitzt). Reisst ein Teil ab, fehlt genau dieses Teil. Die Präfix-Masken oben bleiben als Rückfall, bis der Satz da ist. Die Grösse auf dem Schirm steht in `src/data/figures.ts`: normale Einheiten 1 wie Null, Elite mal 1.18, Schildwache 1.12; vorher galt für Elite fest 1.25.

**Boss Mahlwerk** (`b/mahlwerk/…`, 16 Richtungen): Recycler auf zwei Ketten mit Mahlmaul vorne. Körper `b/mahlwerk/<zustand>/<bild>/<richtung>` ohne Teile; die Teile `claw` (linke Schulter), `hopper` (Trichter hinten), `fist` (rechter Arm: das Modell `shredder_fist` des Spielers in dreifacher Grösse mit Signatur-Zier) als eigene Bilder `b/mahlwerk/<teil>/<zustand>/<bild>/<richtung>` im selben Bildraum, also am selben Anker. `data.parts[teil] = [x, y, dahinter]`: Teile mit `dahinter` = 1 vor dem Körper zeichnen. Fehlt ein Teil, zeigt der Körper an seiner Stelle eine glühende Buchse. Zustände: `idle`, `move`, `sweepWindup`, `sweep`, `lob`, `suction`, `charge`, `exposed`, `staggered`. Schwachpunkte: `pt.weak_claw`, `pt.weak_hopper`, `pt.weak_fist` mit Radius `boss.weakR`, Marke `fx/weak`; offen glüht der Trichter flüssig. Dazu `b/mahlwerk/torn/<teil>/<0..7>` und `b/mahlwerk/wreck/0/<richtung>`.

**Gegenstände**: Icon `i/<basis>/<hersteller>` (40 x 40, Mitte als Anker; Basen `blade, hammer, pulse, scatter, shredder_fist, core, head, torso, arms, legs, back`), Rahmen `i/frame/<seltenheit>` (44 x 44, darunter zeichnen; Formmerkmal Balken, Kerbe, Raute, Krone, Sechseck, Kern-Stern), Bodenform `g/<basis>/<hersteller>/<0..7>` (kleiner Stapel, Anker = Mitte des Modells), Marker `m/<seltenheit>` (weiss zum Einfärben, Krone und Kern in eigener Farbe). Lichtsäule und Einfärben macht der Renderer.

**Halle** (`p/…`, `r/…`): Böden `p/floor/<plate|grate|concrete|hazard|slag|sand>/<0|1>` (32 x 32, Anker oben links), Förderband `p/belt/<0..3>` (läuft nach +x, für andere Richtungen drehen) mit `p/arrow/<off|on>`, Wände `p/wall/<plate|pillar|vent|low>/<0..3>`, Presse `p/press/<up|mid|down>/0` mit `p/presszone/0/0`, Schrott `p/scrap/<0..2>/<0..3>`, Mahlmaul der Boss-Halle `p/grinder/<0..3>/0`, Container `p/cache/<closed|open>/0`, Tür `p/door/<closed|open|locked>/0` mit `pt.icon` für das Belohnungs-Icon `r/<fight|elite|cache|boss>`.

Prüfen: `npm run art:sheets` schreibt die Bögen `h_enemies`, `h_anims`, `h_tear`, `i_boss`, `j_items`, `k_room` nach `media/art/`; `npm run art:legible` den Schatten-Bogen `schatten.png` und `mahlwerk.png`.

## Marke

- Zeichen: eine abgerissene Roboter-Klaue aus Chrom mit erlöschendem Auge von KILN in der Handfläche, Kabel und Funken am Riss. Leitsatz: Was ein Gegner trägt, kannst du haben.
- Schriftzug: CHROME REAVER in eigener 5×7-Pixelschrift, Chrom mit Horizontlinie, Kühlmittel-Kante und Ofen-Reflex.
- Dateien aus `npm run brand`: `public/logo.png` (durchsichtig, Titelbild), `public/favicon.png`, `public/icons/*`, `build/icon.png`, `resources/icon.png`, `resources/splash.png`.

## Oberfläche

- Dunkler Stahl mit Plattenfugen, Chrom-Schrift für Überschriften, Knöpfe als Stahlplatten mit abgeschrägten Ecken.
- Fokus und Hauptknopf: Kühlmittel-Cyan. Orange nur für KILN und Gefahr.
- Hangar: Null dreht sich langsam auf einer Bodenplatte (Ruhebilder durch 16 Richtungen), daneben Name, Ergebnis, „Einsatz starten“, Einstellungen. Quer- und Hochformat, Touch, Maus, Tastatur und Gamepad.
