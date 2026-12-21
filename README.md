# Chrome Reaver

Cyborg-Looter mit Nah- und Fernkampf: Du kämpfst Räume frei, reisst Gegnern Teile ab und baust deinen eigenen Körper daraus. Was ein Gegner trägt, kannst du haben. Die Fabrik-KI recycelt jeden Androiden, der nicht mehr gehorcht; du bist Null, ein ausgemusterter Prototyp, und baust dich Raum für Raum und Boss für Boss neu auf.

**Stand: Phase 1 von 8 (Gerüst).** Es gibt den Titel, drei Spielstand-Plätze, die Werkbank und eine Testarena mit der Klinge, acht Gegnerarten und einem Boss (Torwächter). Fernkampf, Körperteile, Beute und Zonen folgen in den nächsten Phasen, siehe [docs/ROADMAP.md](docs/ROADMAP.md). Der volle Auftrag steht in [docs/AUFTRAG.md](docs/AUFTRAG.md).

Technik: Phaser 4, TypeScript (strict), Vite, PWA, Electron, Capacitor. Grafik, Musik und Geräusche entstehen aus Code, es gibt keine fremden Assets.

## Schnellstart

```bash
npm install            # bei Electron-Problemen: ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm install
npm run dev            # Entwicklung auf http://localhost:5177 (baut zuerst den Bild-Atlas)
npm run build          # Atlas, Typprüfung, Vite-Build nach dist/
npm run preview        # gebauten Stand ansehen auf http://localhost:4177
```

## Prüfen

Vor jedem Commit: `npm run typecheck && npm test && npm run build`.

| Befehl | Was er macht |
|---|---|
| `npm run typecheck` | TypeScript ohne Ausgabe |
| `npm test` | Unit-Tests (Vitest), darunter Regeln für Schreibweise und verbotene Begriffe |
| `npm run build && npm run test:e2e` | Browser-Tests (Playwright, Vorschau auf Port 4178) |
| `npm run sim` | Bot-Simulation der Testarena; `npm run sim -- --runs 8 --out docs/BALANCE.md` schreibt den Bericht |
| `npm run docs` | erzeugt `docs/DESIGN.md` aus den Spieldaten |
| `npm run wiki` | erzeugt `wiki/` (Deutsch) und `wiki/en/` aus den Spieldaten; `npm run wiki:check` prüft nur (CI) |
| `npm run shots` | Bildergalerie aus dem echten Spiel nach `media/shots/` (1280 x 720 und 844 x 390) |

Nach Änderungen an Spieldaten: `npm run docs` und `npm run wiki`, `docs/DESIGN.md` und `wiki/` mitcommitten (die CI prüft beides).

## URL-Schalter

| Schalter | Wirkung |
|---|---|
| `?play` | direkt in den Kampf, ohne Titel und Werkbank |
| `?bot` | der Bot spielt |
| `?stress` | hält 120 Gegner am Leben (Leistungstest) |
| `?endless` | Wellen laufen immer wieder durch, ohne Boss |
| `?seed=123` | fester Zufall |
| F3 | Debug-Anzeige (FPS, Gegner, Partikel) |

Im Browser: `window.reaver` mit `game`, `app`, `scene`, `world` und `fast(sekunden)`. Eigener Spielstand für Tests: `VITE_SAVE_KEY=<name> npm run dev`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core` | Logik ohne Phaser und DOM: Welt, Kampf, Schaden, Zustände, KI, Boss, Wellen, Spielstand, Bot |
| `src/data` | Inhalte als Tabellen: Nahkampfwaffen, Gegner, Boss, Arenen |
| `src/game` | Phaser-Szenen (Start, Kampf) |
| `src/render` | Darstellung: Boden, Figuren, Licht, Partikel |
| `src/art` | Voxel-Rezepte für Figuren, Gegner und Kulissen |
| `src/audio` | Synthesizer, Geräusche, Musik |
| `src/ui` | DOM-Oberfläche: Titel, Werkbank, Einstellungen, Anzeige im Kampf |
| `src/input` | Tastatur, Maus, Gamepad, Touch |
| `src/i18n` | Sprachtabellen Deutsch und Englisch |
| `scripts` | Atlas, Marke, Simulation, Design-Dokument, Wiki, Bildergalerie, Worker-Paket |
| `tests/unit`, `tests/e2e` | Vitest und Playwright |
| `docs` | Auftrag, Fahrplan, Entscheidungen, erzeugte Werte und Balance |
| `wiki` | Spieler-Wiki, erzeugt aus den Spieldaten |
| `electron`, `capacitor.config.ts` | Hüllen für Desktop und Handy |

## Veröffentlichen

Web: `npm run deploy` (Cloudflare Worker `chrome-reaver`), nur nach ausdrücklichem Okay des Besitzers; vorher die Cache-Version in `public/sw.js` hochzählen. Desktop: `npm run dist:linux`, `npm run dist:win`, `npm run dist:mac`. Handy: `npm run cap:android`, `npm run cap:ios`.
