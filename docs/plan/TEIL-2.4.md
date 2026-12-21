# Auftrag Teil 2.4: Einfache Steuerung (Entwurf des Orchestrators, 21.12.2026)

Grund: Spieltest des Besitzers am 21.12.2026. «Schiessen ist immer Auto-Target, das mag ich nicht.» «Hoch oder tief schlagen versteht nicht mal ich als Entwickler.» «Muss alles intuitiver sein.» Dazu wünscht er sich einen blauen Richtungspfeil und Autoplay, beides abschaltbar. Startet erst, wenn Teil 2.3 (Chat 2.7) und die Spieltest-Fixes (Chat 2.8) auf main sind.

## Ist-Stand (gelesen am 21.12.2026, Zeilen ungefähr)

- Touch: `src/input/touch.ts`. Es gibt Stick, Hieb, Feuer, Ausweichen, vier Fähigkeiten (ab1 bis ab4), Interagieren, Ult und Pause. Versteckte Wischgesten: Hieb hoch = Aufwärtshieb, runter = Abwärtshieb (:69-73, Intent `src/input/input.ts:164-165`). Feuer-Wisch = nächstes Ziel (:84-89).
- Zielen: `src/game/touchaim.ts`. Es gibt ein Hilfsziel mit Kegel 1.2 rad und Reichweite `AIM_ASSIST` (`src/data/balance.ts:242`). Das Ziel bleibt gesperrt. Auto-Feuer ist eine Einstellung (`autoFire`).
- Abriss: Welches Teil abgeht, folgt nur aus der Reihenfolge der Liste (`src/core/combat/finisher.ts:120, 211`). Körperzonen gibt es nicht.
- Pfadfindung: Es gibt nur ein BFS-Flow-Field im Bot (`src/core/bot.ts:74-120`). Die Ausgangstüren liegen oben (`src/core/roomgen.ts:119-125`).
- Bot: Er wird über `?bot` geschaltet (`src/game/switches.ts:33`) und läuft zur Laufzeit über `autoBot()` (`src/game/run.ts:207`). Einen Menüschalter gibt es nicht.
- Einstellungen: `src/ui/screens/settings.ts`. Eine neue Einstellung braucht Feld und Standardwert in `freshSettings()` (`src/core/save.ts`), `BoolKey`, `toggle()`, die Texte `set.x` und `set.x.hint` (de und en) und die Wirkung in `src/ui/settings-apply.ts`.

## Was gebaut wird

1. **Vier Knöpfe am Handy:** Angriff, Feuer, Ausweichen und eine Fähigkeit (die zuletzt gewählte). Die anderen Fähigkeiten wandern in den Pausen- oder Radplatz; das Rad kommt in Paket 3 (`docs/plan/RINGMENU.md`).
   - Die Wischgesten auf Hieb und Feuer fallen weg. Aufwärts- und Abwärtshieb bleiben nur als Teil einer Hiebkette, nicht als Geste.
2. **Feuer zielt von Hand:**
   - Ziehen auf dem Feuer-Knopf wirkt wie ein zweiter Stick.
   - Tippen schiesst in Blickrichtung.
   - Eine kleine Zielhilfe zieht höchstens etwa 10 Grad.
   - Das Auto-Hilfsziel ist standardmässig aus und bleibt als Einstellung (Barrierefreiheit).
   - Auto-Feuer ist standardmässig aus.
   - Tastatur und Maus zielen mit dem Zeiger, das Gamepad mit dem rechten Stick.
3. **Abriss-Wahl:** Taumelt ein Gegner und du startest den Finisher, zeigt die Zeitlupe 2 bis 3 grosse Bilder der Teile, die er trägt. Tippe eins an oder wähle per Stick und Taste. Dann geht genau dieses Teil ab.
   - Ohne Wahl nach etwa 2 s nimmt das Spiel das erste Teil.
   - Bosse behalten ihren Schwachpunkt.
   - Die Logik steckt in `src/core` (Auswahl als Intent), die Anzeige im HUD.
4. **Blauer Wegweiser:** Ein Pfeil am Boden vor Null zeigt zur nächsten offenen Ausgangstür, sobald der Raum frei ist.
   - Den Weg berechnet ein BFS-Flow-Field, aus dem Bot herausgelöst (`src/core/nav.ts`), damit 3b.4 es wiederverwenden kann.
   - Die Einstellung «Wegweiser» ist standardmässig an.
5. **Autopilot:** Ein Schalter im Pausenmenü und in den Einstellungen schaltet den bestehenden Bot (`autoBot`) ein und aus. Er ist standardmässig aus. Solange er läuft, steht deutlich sichtbar «Autopilot» im Bild.
6. **Fremdentest:** Ein Testplan für 2 bis 3 Personen und je 10 Minuten (`docs/plan/FREMDENTEST.md`). Er sagt, was sie ohne Erklärung können müssen: laufen, schlagen, zielen, ausweichen, ein Teil abreissen und anlegen, die Tür finden. Er sagt auch, was man beobachtet und was man fragt.

## Abnahme

- [ ] Keine Wischgeste mehr nötig. Ein Test zeigt, dass alle Aktionen über Knöpfe gehen.
- [ ] Feuer ohne Ziehen trifft in Blickrichtung, mit Ziehen in Zugrichtung. Ein Unit-Test für die Zielrichtung, dazu ein E2E-Test mit Touch.
- [ ] Bei der Abriss-Wahl geht das gewählte Teil ab und kein anderes (Unit-Test in `src/core`). Der Ablauf über Touch und Tastatur ist per E2E geprüft.
- [ ] Der Wegweiser zeigt in einem Raum mit Hindernis den kürzesten Weg (Unit-Test für `nav.ts`) und lässt sich abschalten (E2E).
- [ ] Der Autopilot lässt sich im Pausenmenü schalten und beendet einen Raum allein (E2E mit `window.reaver.fast`).
- [ ] Der Spielstand bricht nicht: neue Einstellungen haben einen Standardwert, und `migrateSettings` ist getestet.
- [ ] Texte de und en, ohne scharfes s. Wiki und Design-Dokument sind neu erzeugt. `npm run sim` zeigt keine Verschlechterung gegenüber `docs/BALANCE.md`.
- [ ] Bilder 844x390 Touch und 1280x720 mit `q=high`, dazu eine kurze Bildfolge der Abriss-Wahl.
