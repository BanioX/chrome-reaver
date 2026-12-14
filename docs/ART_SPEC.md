# Bildsprache (Art Spec)

Verbindliche Regeln für Grafik, Farben und Oberfläche von Chrome Reaver. Alles entsteht aus Code (`src/art`, `src/render`, `scripts/build-art.ts`, `scripts/brand.ts`). Keine fremden Assets, Namen oder typischen Looks.

## Welt

Die Recycling-Fabrik der Fabrik-KI **KILN**: Stahl und Chrom, Russ, Funken, flüssiges Metall. Der Boden ist dunkles Geschützmetall (Stahlplatten, Gitterrost über Glut, Beton, Warnstreifen). Davor stehen die Figuren hell und gut lesbar. Das Licht ist kühl und dunkel, warme Akzente kommen von Öfen und Pressen.

**Kurzfassung in fünf Zeilen**

1. Recycling-Fabrik von KILN: dunkler Stahl, Russ, Funken, flüssiges Metall. Lesbare Figuren vor dunklem Grund.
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
- **Einheiten von KILN:** dunkler Stahl, Warnstreifen, orangefarbene Augen und Visiere, glühende Kerne.

## Null (Platzhalter bis Phase 2)

Entlaufener Prototyp: schlank, blanker Chromschädel mit einer Kühlmittel-Visierlinie, offene Gelenke, Platten, die nicht zusammenpassen (eine Seite Chrom, die andere Grundierung), Kühlmittel im offenen Rückgrat. Nur Visier und Brustkern leuchten. Gebaut mit `humanRig(NULL_STYLE)` in `src/art/humanoid.ts`; der Rig (Becken, Beine, Torso, Kopf, Arme, Griff mit `hand` und `tip`) bleibt, bis Phase 2 den Körper aus Teilen baut. Die Energieklinge zeichnet der Renderer zur Laufzeit in Kühlmittel-Cyan.

## Gegner und Halle

- Gegner: Schwarmdrohne, Schlitzer, Schütze, Scharfschütze, Bomber, Schildwache (Cyborg), Läufer, Relais, Torwächter. Alle mit orangem Leuchten und Warnstreifen.
- Deckung: Stahlkiste, Warnkiste, Betonsperre, Rohrstutzen, Kühlmitteltank, Förderband, Presse (glüht, wirft Licht), Schrottmulde, Steuerpult von KILN.
- Halle: Stahlträger-Säulen, Wandplatten mit Rippen, Lüftungsgitter mit Ofenglut, Schott, niedrige Wand mit Warnkante.
- Boden (`M` in `src/core/level.ts`): Stahlplatten, Gitterrost, Beton, Warnstreifen, Schlacke.
- Licht (`src/render/theme.ts`): eine Stimmung `factory`, kühles Grundlicht, warme Ofen-Akzente, rauchiger Nebel. Kein Regen.

## Hersteller (Platzhalter)

Sechs erfundene Hersteller bekommen in einer späteren Phase je eine eigene Formsprache (Silhouette, Plattenform, Leuchtlinien, Muster). Hier folgt je Hersteller: Name, Formsprache, Leitfarbe innerhalb der Farbrollen, Beispielteil.

## Marke

- Zeichen: eine abgerissene Roboter-Klaue aus Chrom mit erlöschendem Auge von KILN in der Handfläche, Kabel und Funken am Riss. Leitsatz: Was ein Gegner trägt, kannst du haben.
- Schriftzug: CHROME REAVER in eigener 5×7-Pixelschrift, Chrom mit Horizontlinie, Kühlmittel-Kante und Ofen-Reflex.
- Dateien aus `npm run brand`: `public/logo.png` (durchsichtig, Titelbild), `public/favicon.png`, `public/icons/*`, `build/icon.png`, `resources/icon.png`, `resources/splash.png`.

## Oberfläche

- Dunkler Stahl mit Plattenfugen, Chrom-Schrift für Überschriften, Knöpfe als Stahlplatten mit abgeschrägten Ecken.
- Fokus und Hauptknopf: Kühlmittel-Cyan. Orange nur für KILN und Gefahr.
- Hangar: Null dreht sich langsam auf einer Bodenplatte (Ruhebilder durch 16 Richtungen), daneben Name, Ergebnis, „Einsatz starten“, Einstellungen. Quer- und Hochformat, Touch, Maus, Tastatur und Gamepad.
