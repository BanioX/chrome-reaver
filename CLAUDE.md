# Chrome Reaver: Regeln für die Arbeit an diesem Repo

Cyborg-Looter mit Nah- und Fernkampf: Räume freikämpfen, Gegnern Teile abreissen, den eigenen Körper daraus bauen. Phaser 4, TypeScript strict, Vite, PWA, Electron, Capacitor. Code-Grundlage war Byte-Ninja (gleicher Besitzer), Zielbild für den Lieferumfang ist Siliziumnacht.

- Der vollständige Auftrag steht in `docs/AUFTRAG.md` (Abschnitte 0 bis 14). Er ist die Messlatte.
- Zielbild 2027 (Nachtrag zum Auftrag, gilt bei Widerspruch): `docs/ZIELBILD-2027.md`. Gebaut wird in Paketen 0 bis 6 (mit 3b und 5a), ein Teil je Sitzung (Teile und Reihenfolge: Zielbild, Abschnitt 6).
- Stand und nächste Schritte: `docs/ROADMAP.md`. Grundsatzentscheidungen mit Begründung: `docs/DECISIONS.md`.
- Regeln anderer Repos (A1X, DBX, studio, Siliziumnacht, Byte-Ninja …) gelten hier nicht. Es gilt nur diese Datei.

**Leitsatz: Was ein Gegner trägt, kannst du haben.** Das oberste Ziel ist Spass: Fühlt sich der Treffer wuchtig an? Will ich noch einen Raum spielen? Habe ich gerade etwas bekommen, das mich freut?

## Immer

- Vor jedem Commit: `npm run typecheck && npm test && npm run build`. Nur committen, wenn alles fehlerfrei durchläuft.
- Nach Änderungen an Spieldaten (`src/data/*`, Texte in `src/i18n/*`): `npm run wiki` und `npm run docs`, `wiki/` und `docs/DESIGN.md` mitcommitten. Die CI prüft das Wiki.
- Nach Änderungen an Balance-Werten: `npm run sim` und die Ziele in `docs/BALANCE.md` prüfen. Alle Zahlen des Zahlenrahmens stehen in `src/data/balance.ts`.
- Neue Texte nur über `t('…')`, immer Deutsch und Englisch (`src/i18n/*`). Deutsch ist Standard.
- **Kein ß, nirgends** (Schweizer Schreibweise, immer „ss“): Texte, Kommentare, Doku, Wiki. Ein Test prüft das.
- Spielstand nie brechen: neue Felder mit Standardwert in `fresh()`, Umzüge in `migrate()` (`src/core/save.ts`), `SAVE_VERSION` hochzählen, Test in `tests/unit/save.test.ts`.
- Logik in `src/core` kennt weder Phaser noch DOM, läuft mit festem Tick (1/60 s) und Seed-Zufall. Inhalte stehen als Daten in `src/data`.
- Grafik, Musik und Geräusche entstehen aus Code (`src/art`, `scripts/build-art.ts`, `scripts/brand.ts`, `src/audio`). Keine fremden Assets, Namen, Figuren oder typischen Looks. Ausnahme: Standbilder (Titelbild, Bilder für den Laden, später Boss-Bilder) und Vorlagen dürfen aus Bild-KIs kommen, wenn sie mit Werkzeug, Datum und Prompt in `docs/RIGHTS.md` stehen; alles, was sich aus Teilen bewegt, bleibt Code.
- Jedes Menü ist mit Touch, Maus, Tastatur und Gamepad bedienbar (`src/ui/nav.ts`).
- Neue Entscheidungen mit Begründung in `docs/DECISIONS.md` eintragen.
- Antworten an den Nutzer auf Deutsch, mit „du“, ohne ß.

- Charakter-Porträts, Items sowie Aktions- und Interaktionsmenüs sind eine eigene Gestaltungsaufgabe mit Liebe zum Detail, nie Platzhalter (Regel des Besitzers, 21.12.2026). Hintergrund und Vorschläge: `docs/plan/AKTIONSANZEIGEN.md`.

## Verboten

- Namen und Inhalte aus Byte-Ninja: Byte, ECHO, Kowloon, Katana, die alte Geschichte, Schleich-Einsätze.
- Begriffe des Vorbilds für die Ausrüstungstiefe, in Anzeige, Wiki und Doku: Essenz, Legendärer Edelstein, Resonanz, Paragon, Ältestenriss, Wappen, Helliquarium (auch auf Englisch: Essence, Legendary Gem, Resonance, Paragon, Elder Rift, Crest). Ebenso seine Bilder und sein Geldmodell.
- Namen, die an bestehende Marken erinnern (Cyberpunk, Deus Ex, Nier, Detroit, Warframe, Armored Core, MechWarrior, Diablo und Ähnliche). Kein Nemesis-System.
- Käufe und Werbung. Nichts Kaufbares macht stärker, keine Zufallsboxen gegen Geld, nichts, was Drops beschleunigt.
- Stärke gegen Credits: Stärke kommt aus Funden. Credits sind für die Werkstatt.

## Begriffe (fest, in Anzeige, Wiki und Doku)

Seit Teil 3.1a (E-081) gelten feste Einheiten statt Seltenheit (Zielbild R13): Seltenheit, Gegenstandsstufe, Güte, Eigenschaft, Legendäre Eigenschaft und Wirkstufe, Abdruck und Archiv, Rang, Sternkern und Gleichtakt, Satz, Leerkern, Legenden-Splitter, Kernstaub, Zerlegen, Umschmieden, Nachrüsten, Protokoll, Lager und Werkstatt sowie die vier Sekundärteile kommen in der Anzeige nicht mehr vor. Seit Teil 3.1b (E-082) sind `rarity`, `gs`, `quality`, `prop` und `legend` aus Gegenstand, Beute und Spielstand gelöscht: ein Fund ist `uid` plus `unit`, alle Werte stehen in `src/data/units.ts`. Nur der Bild-Vertrag von `src/art` (`LookPart.rarity`) kennt noch den Glanz `signature` oder `normal`. Die Härte der Gegner hängt an der Tiefe im Einsatz (`hard`, nie als Stufe angezeigt). Weitere Begriffe des Zielbilds: `docs/ZIELBILD-2027.md`, Abschnitt 12.

| Deutsch | Englisch | Im Code |
|---|---|---|
| Rahmen | Frame | `frame` |
| Platz | Slot | `slot` |
| Nahkampfwaffe, Fernkampfwaffe | Melee weapon, Ranged weapon | `melee`, `ranged` |
| Rechte Hand, Linke Hand, Faust (die leere Hand) | Right hand, Left hand, Fist | `handR`, `handL`, `fist` |
| Handwechsel (Kette über beide Hände) | Hand swap | `handSwap` |
| Geladener schwerer Hieb | Charged heavy | `heavyCharged` |
| Kopf, Torso, Arme, Beine, Rücken, Kern | Head, Torso, Arms, Legs, Back, Core | `head`, `torso`, `arms`, `legs`, `back`, `core` |
| Ladung | Charge | `charge` |
| Haltung, Taumel | Posture, Stagger | `posture`, `stagger` |
| Abriss-Finisher | Tear-off Finisher | `tearoff` |
| Teil-Leiste | Parts bar | `partsBar` |
| Konter | Counter | `counter` |
| Perfekt-Ausweichen | Perfect Dodge | `perfect` |
| Merkmal (Sprung, Wirbel, Stoss, Strahl, Geschoss, Fläche, Feld, Beschwörung, Falle, Bewegung) | Trait (Leap, Whirl, Thrust, Beam, Projectile, Area, Field, Summon, Trap, Movement) | `tag` |
| Abwehr-Schichten: Schild, Panzer, Struktur | Defense layers: Shield, Armor, Structure | `shield`, `armor`, `structure` |
| Schadensarten: Energie, Elektro, Kinetisch, Explosiv, Wucht, Thermisch, Korrosiv | Energy, Electric, Kinetic, Explosive, Impact, Thermal, Corrosive | `energy`, `electric`, `kinetic`, `explosive`, `impact`, `thermal`, `corrosive` |
| Zustände: Brand, Schock, Frost, Korrosion, Erschütterung, Hack, Blutung | Burn, Shock, Frost, Corrosion, Concussion, Hack, Leak | `burn`, `shock`, `frost`, `corrosion`, `concussion`, `hack`, `leak` |
| Einheit (feste Einheit), Effekt, Sammlung | Unit (fixed unit), Effect, Collection | `unit`, `effect`, `collection` |
| Signatur (der Glanz einer Boss-Einheit) | Signature | `signature` |
| Mk (Ausbaustufe, erst Version 1.0) | Mk | `mk` |
| Hersteller | Maker | `maker` |
| Schrott, Credits | Scrap, Credits | `scrap`, `credits` |
| Einsatz, Raum, Tür, Zone | Mission, Room, Door, Zone | `mission`, `room`, `door`, `zone` |
| Wächter, Boss, Elite, Kopfgeld | Guardian, Boss, Elite, Bounty | `guardian`, `boss`, `elite`, `bounty` |
| Feldtausch | Field swap | `fieldSwap` |
| Exo-Rahmen (Ult) | Exo-Frame (Ult) | `exo` |
| Bedrohung | Threat | `threat` |
| Einsatzbefehl, Peilsender, Boss-Jagd | Mission Order, Tracker, Boss Hunt | `order`, `tracker`, `hunt` |
| Kodex, Meisterschaft, Kalibrierungsnetz | Codex, Mastery, Calibration Grid | `codex`, `mastery`, `calib` |
| Werkbank (früher Hangar), Bau (Loadout), Blatt | Workbench (formerly Hangar), Build, Sheet | `bench`, `build`, `sheet` |
| Rad (das Ringmenü) mit acht Feldern: Rechte Hand, Linke Hand, Schutz, Manöver, Programme, Treibstoff, Ampullen, Gadgets | Wheel: Right hand, Left hand, Guard, Manoeuvres, Programs, Fuel, Vials, Gadgets | `ring`: `handR`, `handL`, `guard`, `move`, `program`, `fuel`, `vial`, `gadget` |

Kürzel im Code: `reaver` (Spielstand `reaver-slot-N`, `window.reaver`, Cache des Service Workers `reaver-vN`).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core` | Logik ohne Phaser und DOM: Welt eines Raums (fester Tick), Kampf, Fähigkeiten, Schaden, Zustände, KI, Bosse, Wellen, Einsatz-Graph, Beute, Ausrüstung und Werte, Werkstatt, Spielstand, Bot |
| `src/data` | Inhalte als Tabellen: Balance, Rahmen, Waffen, Fähigkeiten, Teile, Hersteller, feste Einheiten (`units.ts`), Gegner, Elite, Wächter, Bosse, Zonen, Protokolle … |
| `src/game` | Phaser-Szenen |
| `src/render` | Darstellung: Sicht, Boden, Figuren, Licht, Partikel, Bildeffekte |
| `src/art` | Voxel-Rezepte: Körperteile je Hersteller, Waffen, Gegner, Kulissen; Laufzeit-Atlas der Spielerfigur |
| `src/audio` | Synthesizer, Geräusche, Musik in Ebenen |
| `src/ui` | DOM-Oberfläche: Titel, Werkbank (`screens/bench.ts`, Bilder aus dem Worker in `pics/`), HUD, Einstellungen |
| `src/input` | Tastatur, Maus, Gamepad, Touch |
| `src/i18n` | Sprachtabellen Deutsch und Englisch |
| `scripts` | Atlas, Marke, Simulation, Design-Dokument, Wiki, Screenshots, Trailer, Worker-Paket |
| `tests/unit`, `tests/e2e` | Vitest und Playwright |

## Testen

- `npm run dev` (Port 5177) oder `npm run build && npm run preview` (Port 4177).
- Browser-Tests: `npm run build && npm run test:e2e`.
- URL-Schalter: `?play` (direkt in den Kampf), `?bot` (Bot spielt), `?stress` (120 Gegner, 600 Geschosse), `?seed=`. Debug-Anzeige F3.
- Bildqualität: drei Stufen (`src/render/quality.ts`): `high` (Desktop), `medium` (Touch: Bloom mit 2 Schritten, keine Farbsäume), `low` (keine Kamera-Filter, kleinere Partikel- und Lichtbudgets; Software-Rendering wie SwiftShader und llvmpipe). Automatisch geht das Spiel eine Stufe tiefer, wenn der Median der letzten 3 s über 20 ms je Bild liegt, und merkt sich die Stufe je Gerät. `?q=high|medium|low` und die Einstellung Bildqualität erzwingen eine Stufe. Bilder für Menschen (Galerie, Wiki, Spieltest-Bilder) immer mit `q=high`. Die aktive Stufe steht in `window.reaver.quality` und in der F3-Anzeige.
- Hauptthread messen: `npm run build && npm run bench:frame` (Stresstest 844x390 Touch und 1280x720, CPU-Drossel 1x und 4x; `--hidden` ohne Rückstau des Software-GPU-Prozesses). Budget-Test: `tests/e2e/perf.spec.ts`.
- `?safe` (Tests): die Spielerfigur nimmt keinen Schaden, damit Layout- und Steuerungstests nicht vom Kampfverlauf abhängen.
- Browser-Tests warten nie eine feste Zeit: sie fragen den Spielstand ab (`expect.poll`, `waitForFunction`) und bewegen die Spielzeit mit `window.reaver.fast`. Hilfen in `tests/e2e/helpers.ts`. Robustheit: `E2E_CPU=4 npm run test:e2e` (CPU-Drossel 4x) muss ebenso grün sein.
- Zahlen zur Leistung nur gemessen nennen: echte Bilder pro Sekunde, Hauptthread-ms je Bild (Update, Render), Schritt-ms, mit Grösse, Qualität, Renderer und CPU-Drossel (`node scripts/stress.mjs --q low|high`).
- Im Browser: `window.reaver` (App, Szene, Welt), `window.reaver.fast(sekunden)`.
- Eigener Spielstand für Tests: `VITE_SAVE_KEY=<name> npm run dev`.

## Veröffentlichen

- Web: `npm run deploy` (Cloudflare Worker `chrome-reaver` über `scripts/cf-embed.mjs`). Nur nach ausdrücklichem Okay des Besitzers. Vorher die Cache-Version in `public/sw.js` hochzählen.
- Desktop: `npm run dist:linux`, `npm run dist:win` (Ausgabe in `release/`, nicht im Repo).
- Mobil: `npm run cap:android`, `npm run cap:ios`.
