# Entscheidungen

Grundsatzentscheidungen mit Datum und Begründung. Neue Einträge kommen unten dazu. Der Auftrag selbst steht in `docs/AUFTRAG.md`, Abschnitte sind als A§ zitiert.

## E-001 Name und Kürzel (14.12.2026)

Das Spiel heisst „Chrome Reaver“, im Code `reaver` (Spielstand `reaver-slot-N`, `window.reaver`, Cache `reaver-vN`).
Begründung: Vorgabe aus A§0. Eine Websuche fand kein Spiel dieses Namens. Amtliche Markenregister wurden nicht abgefragt, das gehört vor eine Veröffentlichung.

## E-002 Code-Grundlage (14.12.2026)

Das Gerüst stammt aus einem früheren Spiel desselben Besitzers: Phaser 4, TypeScript strict, Vite, PWA, Electron, Capacitor, Vitest, Playwright. Namen, Geschichte, Figuren und Schleich-Einsätze des alten Spiels sind entfernt.
Begründung: A§3. Ein Test (`tests/unit/terms.test.ts`) hält fremde Namen, verbotene Begriffe und das scharfe s dauerhaft draussen.

## E-003 Farben mit Bedeutung (14.12.2026)

Kühlmittel-Cyan gehört Null und allem Freundlichen, Ofen-Orange gehört KILN und allem Feindlichen. Seltenheiten haben neben der Farbe immer eine eigene Form.
Begründung: Lesbarkeit im Gewühl (A§10) und Farbfehlsichtigkeit. Die Tabelle steht in `docs/ART_SPEC.md`.

## E-004 Erst die Verträge für das ganze Spiel, dann der Kampf-Kern (14.12.2026)

Die Typen für Gegenstände, Werte, Fähigkeiten, Effekte, Gegner, Räume und Spielstand sind von Anfang an für das ganze Spiel ausgelegt (`src/core/types/`). Phase 2 füllt davon nur einen Ausschnitt. Der alte Kampf-Code läuft daneben weiter, bis der neue ihn ablöst.
Begründung: Rang, Abdruck, Sternkerne und Sätze (Phase 3) hängen an denselben Datenformen. Ein späterer Umbau wäre teurer als die Vorarbeit, und jeder Zwischenstand bleibt lauffähig.

## E-005 Tippen und Halten statt vieler Tasten (14.12.2026)

Tippen ist die schnelle Aktion, Halten die grosse: schwerer Schlag aus dem Stand, Hochschleudern in der Kette, Aufschlag in der Luft. Drücken wählt selbst das Wichtigste: Abriss-Finisher vor Konter vor Kette.
Begründung: A§4 verlangt tiefen Kampf, der auch auf dem Handy mit zwei Daumen geht.

## E-006 Abriss nur im Taumel (14.12.2026)

Ein Gegner ist nur dann reif für den Abriss-Finisher, wenn seine Haltung gebrochen ist (Taumel). Wenig Struktur allein reicht nicht.
Begründung: Eine einzige, klar lesbare Regel. Haltung brechen wird so zum Ziel des Nahkampfs, und der Finisher bleibt eine Belohnung statt Zufall.

## E-007 Ladeschüsse (14.12.2026)

Ladung aus dem Nahkampf fliesst in jeden Schuss: Geladene Schüsse kosten Ladung und treffen doppelt so hart. Fernkampf-Fähigkeiten kosten 25 bis 60 Ladung.
Begründung: „Nahkampf lädt, Fernkampf entlädt“ (A§4) muss man in jeder Sekunde spüren, nicht nur beim Zünden einer Fähigkeit.

## E-008 Waffen sind eigene Bilder, nicht Teil des Körpers (14.12.2026)

Der Körper wird zur Laufzeit aus Teilen gebacken (untere und obere Hälfte getrennt, 16 Richtungen). Waffen liegen als eigene Bilder an einem Griffpunkt je Bild.
Begründung: Ein Waffentausch im Kampf (Feldtausch, A§7) braucht so keinen neuen Körper-Atlas. Die Machbarkeit ist gemessen: Ein ganzer Körper backt auf einem gebremsten Gerät in rund einer Sekunde, ohne ein Bild über 20 ms.

## E-009 Der erste Einsatz ist fest gebaut (14.12.2026)

Im ersten Einsatz eines neuen Spielstands stehen die Räume fest: kurzer Kampf, Elite-Schütze mit Streuarm, Kampf, Fundraum mit sicherer Legende, Kampf, Boss.
Begründung: Die Abnahme (A§14) verlangt Kampf in 60 Sekunden, einen abgerissenen und angelegten Elite-Arm in 5 Minuten und die erste rote Legende in 15 Minuten. Das darf nicht vom Zufall abhängen.

## E-010 Tod beendet den Einsatz, nimmt aber nichts weg (14.12.2026)

Bei Zerstörung endet der Einsatz. Alle Funde und Credits bleiben, verloren gehen nur die Protokolle. „Nochmal“ startet denselben Einsatz sofort neu.
Begründung: A§7 wörtlich.

## E-011 Kleine, gesicherte Schritte (14.12.2026)

Die Arbeit läuft in kleinen Schritten, die jeweils geprüft, übernommen und hochgeladen werden. Der Plan für Phase 2 steht in `docs/plan/phase2-design.md`, der Stand in `docs/ROADMAP.md`.
Begründung: Die erste Runde lief in ein Nutzungslimit und verlor laufende Arbeit. Was hochgeladen ist, kann nicht verloren gehen.

## E-012 Halten: schwerer Schlag oder Hochschleudern (14.12.2026)

Halten aus dem Stand oder während Kettenschritt 1 oder 2 gibt den schweren Schlag, Halten während der Schritte 3 bis 5 das Hochschleudern.
Begründung: Eine Regel „Tippen schnell, Halten gross“ (Design 2.1), ohne dass der Spieler mitten in der Kette eine zweite Taste braucht.

## E-013 Feuern auf der rechten Maustaste, neue Grundbelegung (14.12.2026)

Feuern liegt auf der rechten Maustaste (K, Gamepad RT, eigene Touch-Taste), Ausweichen auf Leertaste und linker Umschalttaste, Fähigkeiten auf Q E R F, Interagieren C, Hochschleudern V, Aufschlag B. Alte Einstellungen (Version 2) setzen die Tastenbelegung beim Laden zurück.
Begründung: Nah- und Fernkampf brauchen je eine Hand-Taste, damit das Wechseln Spass macht. Alte Belegungen kollidierten (Rechtsklick wich aus und feuerte, F interagierte und wirkte Fähigkeit 4).

## E-014 Hack ist eine Betäubung mit Fremdschlag, kein Seitenwechsel (14.12.2026)

Ein gehackter normaler Gegner steht still und schlägt in festen Abständen den nächsten anderen Gegner. Elite und Boss sind nur kurz ausgeschaltet. Zustände auf der Spielerfigur sind vereinfacht (Schaden über Zeit, Frost bremst, Korrosion frisst Panzer).
Begründung: Ein echter Seitenwechsel braucht eine KI für zwei Seiten. So bleibt die Wirkung sichtbar und der Schritt klein.

## E-015 Fähigkeiten tragen nur die Werte des Gegenstands (14.12.2026)

`buildKit` rechnet Grundwerte, Merkmal-Modifikatoren, Gegenstandsstufe, Güte und Rang in jede Fähigkeit. Angreiferwerte (Fähigkeitsschaden, Merkmal-Schaden, Abklingzeit-Verkürzung, Ladungskosten) wendet erst die Welt beim Wirken oder `applyDamage` an.
Begründung: Puffer und Zustände ändern diese Werte im Kampf. Stünden sie schon im Kit, würden sie doppelt oder veraltet gerechnet.

## E-016 Beute wird in der Beute-Schicht gewürfelt, nie in der Welt (14.12.2026)

Die Welt legt nur Beute-Wünsche in einen Ring (`dropQ`). Die Beute-Schicht (`src/core/fieldloot.ts`) würfelt sie mit dem Beute-Strom des Laufs und den Pity-Zählern des Spielstands und legt Gegenstände ins Feld. Darüberlaufen hebt sie auf, beim Sieg wandert alles Liegende ins Lager, bei Niederlage bleibt das Aufgehobene.
Begründung: Die Welt bleibt ohne Spielstand testbar, Funde sind je Raum wiederholbar, und Gegenstand und Hersteller entsprechen immer dem, was der Gegner sichtbar trug.

## E-017 Feldtausch behält Lage und Abklingzeiten (14.12.2026)

`world.setKit(kit)` behält das Verhältnis der Struktur, die Ladung und die Abklingzeit jeder Fähigkeit, die auf ihrem Platz bleibt. Ein Platz mit neuer Fähigkeit ist sofort bereit.
Begründung: Ein Tausch mitten im Kampf darf weder heilen noch strafen (Design 1.6).

## E-018 Gegner tragen echte Basen (14.12.2026)

Bis die sechs Gegner des Ausschnitts gebaut sind, tragen die bisherigen Gegnerarten eine einfache Liste echter Basen (Waffe zuerst, dazu ein Körperteil `<hersteller>_<platz>`). Ein Körperteil trägt immer den Hersteller seiner Basis.
Begründung: „Was ein Gegner trägt, kannst du haben“ gilt ab sofort für jeden Abriss, auch bevor die endgültigen Gegner kommen.

## E-019 Klingen-Kette auf REF_DPS geeicht (14.12.2026)

Die Kette der Klinge lief beim Hämmern 5 Hiebe in rund 0,75 s und machte etwa 50 Schaden je Sekunde, obwohl die Lebenspunkte der Gegner aus `REF_DPS` = 24 gebaut sind. Jetzt geht der nächste Hieb erst bei 80 % des Hiebs (`chainAt`), die Kette dauert rund 1,5 s (Design 2.8: etwa 1,6 s), und die Faktoren der Hiebe sind gesenkt (0,68 bis 0,95). Ein Test misst die echte Kette gegen `REF_DPS` (± 15 %).
Begründung: Normale Gegner sterben so in 1 bis 3 s, die Elite in 15 bis 25 s, ohne die Lebenspunkte und die Schusswaffen umzubauen. Der schwere Hieb (Faktor 3) wird dadurch im Verhältnis stärker: Halten lohnt sich.

## E-020 Energie setzt keinen Zustand (14.12.2026)

Schadensart Energie setzt standardmässig keinen Zustand mehr (vorher Schock). Design 2.7 nennt nur Elektro → Schock; so lösen Klinge und Pulsgewehr des Starter-Baus nicht von selbst die Schock-Kombos aus.

## E-021 Sechs Gegnerarten, Angriffe aus der getragenen Waffe (14.12.2026)

Die sechs Einheiten von KILN (Schlitzer, Schütze, Brecher-Drohne, Schildwache, Kamikaze-Puppe, Reparatur-Drohne) ersetzen die geerbten Arten und die Test-Elite. Varianten, Hersteller und Riss-Reihenfolge folgen dem Besetzungs-Manifest; die Angriffe eines Gegners kommen aus seiner Waffe (`ENEMY_ATTACKS`), damit das, was man bekämpft, auch fällt. Das Übungsziel bleibt für Tests (Rolle `special`, nie in Wellen).
Begründung: „Was ein Gegner trägt, kannst du haben“ gilt auch für das Verhalten.

## E-022 Lesbare Kämpfe: Mindest-Ausholzeit, Angriffs-Marken, Schonzeit (14.12.2026)

Jeder Gegnerangriff holt mindestens `TELEGRAPH_MIN` aus (auch mit Elite-Eigenschaft „beschleunigt“), höchstens `ATTACK_TOKENS` Gegner greifen zugleich an (die anderen kreisen oder halten Abstand), frische Gegner greifen `SPAWN_GRACE` lang nicht an.
Begründung: Treffer sollen fair und lesbar sein, Parade und Perfekt-Ausweichen brauchen sichtbare Ankündigungen.

## E-023 Haltung verdoppelt, Parade x12, schwerer Hieb 50 (14.12.2026)

Haltung normal 120, zäh 180, Elite 220 (Design: 60/90/110). Die Klingen-Kette landet 6 Treffer je 1,6 s; mit den alten Werten liess eine reine Kette normale Gegner vor dem Tod taumeln. Parade x12 (statt x3) lässt einen normalen Gegner sofort taumeln, ein schwerer Hieb macht 50. Nur Arten mit mindestens zwei Teilen werden Elite (Drohnen und Kamikaze nicht).
Begründung: Ziele aus Design 1.9: reine Kette tötet vor dem Taumel, Taumel kommt aus bewusstem Spiel; Elite 15 bis 25 s.

## E-024 Einsatz-Sitzung: Speicherpunkt am Raumeingang, Funde als Angebot (14.12.2026)

Die Sitzung (`src/core/session.ts`) besitzt den Laufstand. Gespeichert wird voll am Raumeingang (Zähler der Beute 0), dazu entprellt nach Aufheben und Anlegen und sofort beim Verlassen der Seite. Ein Neuladen beginnt den Raum am Eingang; nach einem Speichern mitten im Raum läuft der Beute-Zähler weiter, damit nichts doppelt fällt. Im Einsatz hebt Darüberlaufen nichts mehr auf: der nächste Fund ist ein Angebot (Anlegen, Einpacken, Zerlegen), was liegen bleibt, wandert beim Verlassen in die Tasche. Deckung bricht unter Hieben, Schüssen und Explosionen; die Vorschau einer Kampf-Tür ist ein Versprechen (Gegenstand des Platzes, Credits oder Schrott beim Säubern).

## E-025 Bot spielt wie ein Mensch, Abstimmung mit der Stufe Durchschnitt (15.12.2026)

Der Bot (`src/core/bot.ts`, Einsatz-Bot `src/core/botmission.ts`) hat drei Stufen (Anfaenger, Durchschnitt, Gut in `src/data/bot.ts`) mit Reaktionszeit ab 0,22 s, Zeitfehler beim Ausweichen und Parieren, Zielfehler und verpassten Gelegenheiten, und drei Profile (Nahkampf, Fernkampf, Gemischt). Er liest nur, was ein Spieler sieht. Die Simulation spielt ganze Einsaetze ueber die Sitzung, die Ziele gelten fuer die Stufe Durchschnitt.
Begruendung: Ein Bot, der fast perfekt ausweicht, verfaelscht die Ladung (74 % aus Perfekt-Ausweichen) und alle Zeiten.

## E-026 Abstimmung der Scheibe nach der Simulation (15.12.2026)

- Perfekt-Ausweichen fuellt die Ladung auf 35 % des Maximums (x perfectChargeMul, beim Rahmen shade also 70 %) statt aufs Maximum, interne Abklingzeit 20 s statt 8 s, darin +5 statt +20. Der Ueberlauf des Rahmens shade greift damit nur noch, wenn schon Ladung da ist.
- Normaler Schuss 0,9 von REF_DPS (Pulsgewehr 2,7, Schrotarm 2,8 je Treffer), sonst ist reiner Fernkampf nicht tragfaehig.
- Kampfraum 4 Wellen zu 8 bis 10, Eliteraum Elite plus 3 Wellen zu 5 bis 6: Raeume dauern sonst 25 bis 30 s statt 45 bis 90 s.
- Boss-TTK 200 s statt 120 s: der Boss wird mit der Ausruestung aus dem ersten Einsatz bekaempft, nicht mit dem Starter-Build. Leck trifft Bosse mit 0,2 % statt 2 % der Struktur je Sekunde (Leck war 60 % eines Boss-Siegs).
Begruendung: Ziele aus A Abschnitt 9 und 14 und Design 9, gemessen in `docs/BALANCE.md`.

## E-027 Bildqualitaet in drei Stufen, automatisch nach Bildrate (15.12.2026)

Stufen hoch, mittel, niedrig als Daten in `src/render/quality.ts`. Start nach Geraet (Desktop hoch, Touch mittel, Software-Rendering niedrig); automatisch eine Stufe tiefer, wenn der Median der echten Bildzeiten der letzten 3 s ueber 20 ms liegt (hoechstens alle 5 s, nie bei Pause, Finisher, Zeitlupe oder Inszenierung), hoeher erst nach einem ganzen Einsatz deutlich ueber 58 Bildern/s, hoechstens bis zur Geraetestufe. Die erreichte Stufe gilt je Geraet (localStorage `reaver-quality`). Eine feste Wahl in den Einstellungen oder `?q=` schaltet die Automatik ab. Der Bloom auf halber Aufloesung ist mit Phasers Filtern nicht moeglich: mittel nutzt 2 Weichzeichner-Schritte.
Begruendung: Die GPU eines echten Handys laesst sich hier nicht messen (Fakt F1); die Stufe muss sich auf dem Geraet selbst finden. Hauptthread im Stresstest: Feindgeschosse gebuendelt, feste Tiefen in eigenen Ebenen, Schadenszahlen einmal je Bild gezeichnet.
