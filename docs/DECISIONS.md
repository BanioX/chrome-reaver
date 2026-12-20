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

Der Bot (`src/core/bot.ts`, Einsatz-Bot `src/core/botmission.ts`) hat drei Stufen (Anfänger, Durchschnitt, Gut in `src/data/bot.ts`) mit Reaktionszeit ab 0,22 s, Zeitfehler beim Ausweichen und Parieren, Zielfehler und verpassten Gelegenheiten, und drei Profile (Nahkampf, Fernkampf, Gemischt). Er liest nur, was ein Spieler sieht. Die Simulation spielt ganze Einsätze über die Sitzung, die Ziele gelten für die Stufe Durchschnitt.
Begründung: Ein Bot, der fast perfekt ausweicht, verfälscht die Ladung (74 % aus Perfekt-Ausweichen) und alle Zeiten.

## E-026 Abstimmung der Scheibe nach der Simulation (15.12.2026)

- Perfekt-Ausweichen füllt die Ladung auf 35 % des Maximums (x perfectChargeMul, beim Rahmen shade also 70 %) statt aufs Maximum, interne Abklingzeit 20 s statt 8 s, darin +5 statt +20. Der Überlauf des Rahmens shade greift damit nur noch, wenn schon Ladung da ist.
- Normaler Schuss 0,9 von REF_DPS (Pulsgewehr 2,7, Schrotarm 2,8 je Treffer), sonst ist reiner Fernkampf nicht tragfähig.
- Kampfraum 4 Wellen zu 8 bis 10, Eliteraum Elite plus 3 Wellen zu 5 bis 6: Räume dauern sonst 25 bis 30 s statt 45 bis 90 s.
- Boss-TTK 200 s statt 120 s: der Boss wird mit der Ausrüstung aus dem ersten Einsatz bekämpft, nicht mit dem Starter-Build. Leck trifft Bosse mit 0,2 % statt 2 % der Struktur je Sekunde (Leck war 60 % eines Boss-Siegs).
Begründung: Ziele aus A Abschnitt 9 und 14 und Design 9, gemessen in `docs/BALANCE.md`.

## E-027 Bildqualität in drei Stufen, automatisch nach Bildrate (15.12.2026)

Stufen hoch, mittel, niedrig als Daten in `src/render/quality.ts`. Start nach Gerät (Desktop hoch, Touch mittel, Software-Rendering niedrig); automatisch eine Stufe tiefer, wenn der Median der echten Bildzeiten der letzten 3 s über 20 ms liegt (höchstens alle 5 s, nie bei Pause, Finisher, Zeitlupe oder Inszenierung), höher erst nach einem ganzen Einsatz deutlich über 58 Bildern/s, höchstens bis zur Gerätestufe. Die erreichte Stufe gilt je Gerät (localStorage `reaver-quality`). Eine feste Wahl in den Einstellungen oder `?q=` schaltet die Automatik ab. Der Bloom auf halber Auflösung ist mit Phasers Filtern nicht möglich: mittel nutzt 2 Weichzeichner-Schritte.
Begründung: Die GPU eines echten Handys lässt sich hier nicht messen (Fakt F1); die Stufe muss sich auf dem Gerät selbst finden. Hauptthread im Stresstest: Feindgeschosse gebündelt, feste Tiefen in eigenen Ebenen, Schadenszahlen einmal je Bild gezeichnet.

## E-028 Boss Mahlwerk auf dem Bildschirm (15.12.2026)

Das Mahlwerk kommt aus dem Cast-Atlas (`src/render/bossview.ts`): Rumpf und drei Teile (Klaue, Trichter, Faust) als eigene Bilder, abgerissene Teile verschwinden, Schwachstellen pulsieren mit Messring und Aufforderung. Der Boss steht 1,3-fach, die Kamera rahmt Spieler und Boss gemeinsam (`BOSS_CAM` 0,33 in `src/render/feel.ts`), steht der Spieler hinter dem Boss, zeigt eine Silhouette ihn. Treffer tönen den Boss additiv warm statt einer weissen Fläche. Eine breite Boss-Leiste zeigt die Schichten, Kerben bei 66 % und 33 % und je Teil ein Bild mit Messleiste. Funksprüche (KILN orange, Null cyan) laufen als Zeile über der Fähigkeitenleiste, auf kleinen Bildschirmen oben links; die Boss-Musik ist eine eigene Ebene.
Begründung: Der Boss soll sich wie ein Gegner aus Teilen lesen, die man abreissen kann (Leitsatz). Eine weisse Fläche bei jedem Treffer liess ihn zum hellen Fleck werden und kam der Blitz-Grenze nahe.

## E-029 Signatur-Inszenierung wartet auf eine ruhige Lage (15.12.2026)

Der Abriss der Faust zeigt „SIGNATUR GEBORGEN“, Lichtsäule und Krone. Die Kamera fährt nur zum Fund, wenn keine Angriffs-Ankündigung näher als 200 px ist; sonst fährt sie nach dem Säubern des Raums hin. Bei „Bewegung reduzieren“ fährt sie nie.
Begründung: Eine Kamerafahrt mitten in einer Ankündigung nimmt dem Spieler die Sicht auf den Treffer, der ihn gleich trifft.

## E-030 Sichtfeld nach Fensterhöhe (15.12.2026)

Die Spielfläche zeigt 320 Welt-Pixel in der Höhe, bei Fenstern unter 540 css px Höhe 260 (`VIEW_H`, `VIEW_SMALL`, `VIEW_SMALL_H` in `src/game/run.ts`). Massgebend ist die Fensterhöhe, weil die interne Höhe immer 720 ist. Die Spielerfigur ist damit bei 844x390 etwa 50 css px gross (Ziel mindestens 46), bei 1280x720 mindestens 54.
Begründung: Auf dem Handy quer war die Figur zu klein, um Teile am Körper zu erkennen.

## E-031 Bot probiert seltenere Waffen (15.12.2026)

Der Einsatz-Bot legt eine Nah- oder Fernkampfwaffe höherer Seltenheit auch dann an, wenn seine Bewertung bis zu `BOT_TRY_RARER` (5) schlechter ist (`src/data/bot.ts`). Gemessen mit `npm run sim -- --runs 4 --missions 2`: erster Abriss und erstes Anlegen (schlechtester Median) 91 s vorher, 55 s nachher; Elite-Tötungszeit 16,5 s auf 20,6 s, Bosskampf 122 s auf 114 s, alle Ziele bleiben erfüllt (Fernkampf-Ladung aus Perfekt-Ausweichen bleibt mit 48 % über dem Ziel, wie vorher mit 50 %).
Begründung: Ein Spieler legt den frisch abgerissenen Schrotarm an, auch wenn eine Zahl knapp dagegen spricht. Ohne die Regel liess der Bot ihn bei einem Startwert liegen, und die Abnahme „abreissen und anlegen in 300 s“ war nicht prüfbar.

## E-032 Abnahme als Prüfungen (15.12.2026)

Die Abnahme der Scheibe ist automatisch: `tests/unit/slice.test.ts` spielt den ersten Einsatz mit dem Bot der Stufe Durchschnitt (Abriss und Anlegen des Schrotarms unter 300 s, erste Legende unter 15 min, Signatur aus dem ersten Bosssieg, angelegt und am Körper). Der Browser-Test in `tests/e2e/flow.spec.ts` prüft Titel bis Kampf unter 60 s mit einem Tipp ab dem Hangar und die Signatur an der Figur im Hangar. `?room=<art>` startet im ersten Raum dieser Art (Tests und Bilder).
Begründung: Die Ziele aus Design 0 sollen bei jeder Änderung gelten, nicht nur einmal.

## E-033 Altlasten der alten Code-Basis entfernt (15.12.2026)

Testarena, Funk-Fenster mit Porträts, Wellen- und Arenatabellen, alte Stapel- und Figurenmodelle, nicht mehr genutzte Texte und Stile sind weg. Gegner und Boss zeigen ihr Bild aus dem Cast-Atlas, die Bild-Prüfung im Inhalt-Test kennt nur noch diese.
Begründung: Toter Code führt Mitarbeitende und Werkzeuge in die Irre.

## E-034 Echte Umlaute, Galerie über Spielzeit (15.12.2026)

Deutscher Text in Anzeige, Wiki und Doku schreibt ä, ö, ü; verboten bleibt nur das scharfe s. Dateinamen im Wiki bleiben ASCII (`Ausruestung.md`), damit Links überall gehen. `tests/unit/umlauts.test.ts` sucht umschriebene Umlaute über eine Stammliste (echte Wörter wie Feuer, neue, Dauer, Steuerung, Quelle, aktuell bleiben frei). Einträge vor E-021 bleiben als Geschichte stehen. Die Galerie (`npm run shots`) zeigt Titel, Hangar nach dem ersten Einsatz, Kampf, Abriss, legendären Fund und Boss in zwei Grössen mit `q=high` und bewegt dafür die Spielzeit, statt zu warten.
Begründung: „ae“ statt „ä“ liest sich wie ein Fehler; Bilder, die von der Rechenzeit abhängen, sind nicht wiederholbar.

## E-035 Wracks, lose Beute und Türen lesbar (15.12.2026)

Wracks liegen dunkel versengt mit Brandfleck, Glut und Rauch für 6 s. Credits drehen sich als Goldchip, Schrott taumelt als Stahlsplitter mit Rostflocke (`PICKUP_LOOK` in `src/render/feel.ts`). Das Elite-Namensschild bleibt unter der Anzeige und innerhalb der Ränder. Eine Tür, die einen Gegenstand verspricht, zeigt die Bodenform des Platzes und seinen Namen.
Begründung: Was am Boden liegt, muss man auf einen Blick unterscheiden: tot oder lebendig, Geld oder Teil, welcher Platz hinter der Tür.

## E-036 CI lädt Desktop-Pakete nicht mehr bei jedem Push hoch (15.12.2026)

Die Desktop-Versionen (Linux und Windows, rund 460 MB je Lauf) baut die CI nur noch auf `main`, für Versions-Tags und von Hand (`workflow_dispatch` mit `desktop = true`). Der Web-Build wird nur auf `main` und für Tags angehängt. Beide Downloads bleiben 7 Tage liegen, und ein voller Speicher lässt die Prüfung nicht mehr scheitern. Typen, Tests, Build, Wiki-Abgleich und Browser-Tests laufen weiter bei jedem Push.
Begründung: Der Speicher für Build-Dateien gilt für das ganze GitHub-Konto. 19 Pushes der Phasen 1 und 2 hatten ihn mit rund 8,7 GB gefüllt, danach scheiterte jeder Lauf am Hochladen, auch in anderen Repos des Kontos. Vor einer Auslieferung wird der Desktop-Bau von Hand gestartet, damit das Packen geprüft bleibt.

## E-037 Abriss in zwei Grössen, das Teil fliegt sichtbar (15.12.2026)

Normale Gegner bekommen den kurzen Abriss (`FINISHER_SHORT`: 0,3 s, 70 ms Halt, keine Zeitlupe, kein Zoom, kleines Rütteln, eigenes Knacken `tearSnap`). Elite und Boss behalten den vollen Abriss mit Zeitlupe, Zoom und einem Blitz. In beiden Fällen bleibt der Gegner normal gezeichnet, nur das abgerissene Teil leuchtet; sein eigenes Bild (beim vollen Abriss doppelt gross) fliegt in einem Bogen mit Funken und Spur in Seltenheitsfarbe zum Fundort (`src/render/tearfx.ts`), „ABGERISSEN“ steht in Seltenheitsfarbe neben dem Gegner. Der Fundort liegt 40 px vom Spieler weg (`TEAR_LAND.dist`), die Beute erscheint erst, wenn das Teil landet (`TEAR_LAND.delay`). Der Todesstoss des Finishers zeigt keine Zahl und keine Funken. Mit „Bewegung reduzieren“ fallen Blitz, Zoom und Rütteln weg.
Begründung: Im Spieltest war der Abriss nicht zu sehen: Zahlen, Funken und der Blitz deckten das Teil zu, und es lag sofort unter dem Spieler, der es aufhob, bevor man es sah. Der volle Moment bei jedem normalen Gegner bremst den Fluss; die Wucht gehört den Elite und Bossen.

## E-038 Weniger Beute aus gewöhnlichen Kills, feste Ziele für den ersten Einsatz (15.12.2026)

Ein abgerissenes Teil fällt immer. Ein gewöhnlicher Kill eines normalen Gegners lässt nur noch selten einen Gegenstand fallen (`DROP.normalItemChance` 0,01, zähe Gegner 0,03), der Boss gibt neben seiner Signatur keine zusätzlichen seltenen Teile mehr (`DROP.bossRare` 0). Ziele für den durchschnittlichen gemischten Bot im ersten Einsatz: 8 bis 14 Abrisse, 12 bis 22 Funde im Lager, Signatur aus dem ersten Bosssieg in jedem Lauf. Die Simulation rechnet standardmässig 8 Läufe je Profil.
Begründung: Vorher lagen nach dem ersten Einsatz über 30 Funde im Lager, die meisten aus gewöhnlichen Kills. Der Leitsatz „Was ein Gegner trägt, kannst du haben“ wird erst spürbar, wenn das Abreissen der Weg zur Beute ist. Mit 4 Läufen schwankten die Mediane so stark, dass Ziele zufällig kippten.

## E-039 Wechsel zwischen Nah- und Fernkampf als Ereignis (15.12.2026)

Der erste Schuss nach Nahkampftreffern und der erste Nahkampftreffer nach Schüssen innerhalb von `SWITCH.window` (4 s) senden einmal das Ereignis `switch`: Ring und Glanz am Spieler in der Waffenfarbe (Klinge Cyan, Waffe Bernstein) und ein eigener Klang (`switchMelee`, `switchRanged`). Die gemischte Kombo zeigt „GEMISCHT“ als grossen Schriftzug am Spieler. Ein voll geladener Schuss bekommt einen Zusatzring und eine tiefe Klangschicht (`chargedShot2`). Der Hinweis zur Ladung erscheint erst, wenn die Ladung einmal voll war, und geht dem Halte-Hinweis vor; der Abriss-Hinweis bleibt zuerst.
Begründung: Das Wechseln ist der Kern des Kampfs, war aber unsichtbar und unhörbar. Ein Ereignis pro Wechsel (nicht pro Treffer) belohnt den Wechsel selbst, ohne das Bild zu fluten.

## E-040 Perfekt-Ausweichen einmal je Ausweichen, engeres Fenster (15.12.2026)

Ein Ausweichen zählt höchstens einmal als perfekt, auch wenn es mehrere Angriffe zugleich trifft. Das Fenster ist enger: 0,15 s vor bis 0,03 s nach dem Ende der Ausholbewegung (`PERFECT_WARN`). Ziel: höchstens 75 % perfekte Ausweichversuche beim durchschnittlichen gemischten Bot.
Begründung: Der Bot wich vorher fast immer perfekt aus (über 90 %), weil ein Ausweichen durch mehrere Angreifer mehrfach Ladung gab. Was fast immer gelingt, ist kein Können mehr.

## E-041 Kurve des ersten Einsatzes (15.12.2026)

Raum 3 des ersten Einsatzes ist leichter (`first_light`: 2 Wellen zu 8 bis 9 Gegnern). Die Elite in Raum 2 drückt stärker (Angriffspausen x 0,8), ihre Haltung bricht aber schon mit einer normalen Kette und einem schweren Hieb (`FIRST_ELITE_TUNE.posture` 0,55). Kampfräume haben 10 bis 12 Gegner je Welle. Tötungszeiten: normal 2,2 s, Elite 27 s, Boss 185 s.
Begründung: Im Spieltest war die erste Elite ein zäher Block und Raum 3 danach eine Durststrecke. Die Elite soll fordern und dann früh den ersten grossen Abriss schenken; danach braucht es eine Verschnaufpause vor dem Boss.

## E-042 Bosskamera auf die Mitte, schmale Boss-Leiste am Handy (15.12.2026)

Im Bosskampf zielt die Kamera auf die Mitte zwischen Spieler und Boss (`BOSS_VIEW` in `src/render/renderer.ts`). Sie zoomt bis auf 0,8 heraus, wenn beide nicht zwischen die Anzeige oben und die Bedienung unten passen, und hält den ganzen Boss samt Schwachstellen unter dem HUD und die Füsse des Spielers über den Tasten. Am Handy ist die Boss-Leiste schmal (ohne Teil-Symbole und ohne Einsatz-Streifen), der Funk steht unten links.
Begründung: Im Spieltest am Handy lag der Kopf des Mahlwerks unter der Boss-Leiste, gerade dort, wo seine Schwachstellen und Ausholbewegungen zu lesen sind. Ein Boss, den man nicht sieht, ist kein fairer Gegner.

## E-043 Randlicht an den Figuren (15.12.2026)

Jede Figur bekommt einen dünnen Rand aus einer flach eingefärbten Kopie ihres Bildes, knapp dahinter versetzt (`src/render/rim.ts`, `RIM`): die eigene Figur kühl Cyan von links, rechts und oben, Gegner warm Orange von oben. Der Ring unter der eigenen Figur ist kräftiger, und sie zeigt ihre Silhouette auch hinter den Klauen des Bosses.
Begründung: Auf dem dunklen Boden verschwammen Figuren im Gewühl. Kühl gegen warm trennt eigen und feindlich auf einen Blick, ohne Umrisse zu zeichnen, die nach fremdem Stil aussehen; eine Kopie je Gegner bleibt in der Menge billig.

## E-044 Hangar am Handy mit allen acht Plätzen und NEU (15.12.2026)

Der Hangar passt am Handy quer ohne Überlauf auf den Bildschirm: alle acht Plätze, eine grosse Puppe, darunter die Funde. Neue Funde stehen vorne und tragen „NEU“, die Zahl der Funde stimmt mit dem Ergebnis des Einsatzes überein. Die Vergleichskarte zeigt die Schadenszeilen einer Waffe, ein Legendärer nennt seinen Vorteil.
Begründung: Der Hangar ist der Ort, an dem die Beute zu Stärke wird. Musste man am Handy scrollen, um einen Platz zu finden, oder fand man den neuen Fund nicht, ging die Freude des Abreissens verloren.

## E-045 Schalter auch aus dem URL-Hash, Zeile Debug-Anzeige (15.12.2026)

Die URL-Schalter gelten auch als Hash (`#play`, `#bot`, `#stress`, `#stress-low|medium|high`), weil manche Gastgeber nur einen Hash weitergeben; sagen Query und Hash beide etwas, gewinnt die Query (`src/game/switches.ts`, rein und getestet). Andere Hash-Namen gehören dem Gastgeber und werden übergangen. Die Debug-Anzeige (F3) ist am Handy lesbar und lässt sich in den Einstellungen in einer eigenen Zeile einschalten; sie zeigt echte Bilder pro Sekunde, den Median der ms je Bild der letzten 3 s, die Qualitätsstufe mit „(auto)“, den Renderer, Gegner und Geschosse.
Begründung: Der Besitzer testet am Handy ohne Tastatur und über eingebettete Vorschauen; ohne Hash-Schalter und ohne Anzeige-Zeile kam er weder in den Kampf noch an die Messwerte.

## E-046 „Bewegung reduzieren“ streng (15.12.2026)

„Bewegung reduzieren“ (die Einstellung und die Systemeinstellung des Geräts) schaltet ab: Vollbild-Blitze, Wackeln der Kamera, jeden Zoom (auch Zoom-Stösse und die Nahaufnahme des Abrisses) und Funken. Was Information trägt, bleibt: das fliegende Teil, Ringe, Säulen und Texte. Die Bosskamera darf weiter herauszoomen, damit der Boss im Bild bleibt.
Begründung: Barrierefreiheit gilt ganz oder gar nicht; ein halber Schalter, der noch blitzt oder zoomt, hilft niemandem, dem Bewegung schadet.

## E-047 Die Nahaufnahme zeigt den Abriss (15.12.2026)

Das abgerissene Teil fliegt dorthin, wo die Ansicht es zeigt (`tearFlight` in `src/core/combat/finisher.ts`, `TEAR_FLIGHT`). Die Kamera schaut von Süden und oben liegt die Anzeige; ein Schlag nach Norden schickte das Teil hinter den Körper des Gegners und aus dem Bild. Darum wird eine Flugrichtung nach Norden zur Seite gebogen, zu der der Schlag neigt (gerade nach Norden: zur Seite mit mehr Platz, bei Gleichstand Osten), mit einem kleinen Zug zur Kamera. Ein Schlag steil nach Süden geht ebenso schräg zur Seite, sonst hinge der Bogen über dem Körper. Ist der Landeplatz durch Wand, Deckung oder Raumrand verbaut (weniger als 24 px frei), geht es zur anderen Seite, dann nach Süden, sonst in die freieste der geprüften Richtungen; ein Flug über den Spieler hinweg zählt nicht. Die Beute landet genau dort, die Fundstelle kündigt der Kern schon beim Start des Finishers an. Beim Start rückt der Spieler auf beide Radien plus 10 px vom Ziel ab (die gezeichneten Figuren sind breiter als ihre Radien), bei übereinander stehenden Figuren um bis zu 14 px mehr, weil sich die Körper in der Ansicht nach oben strecken (an einer Wand bleibt er stehen), damit die Figuren nicht ineinander stehen. Ein Elite-Abriss stösst den Gegner nicht mehr weg: er zuckt zurück und steht, bis sein Teil gelandet ist (0,75 s), damit das Paar in der Nahaufnahme ruhig bleibt und nichts in den Schriftzug läuft.
Die Nahaufnahme des vollen Abrisses rahmt einen Kasten statt eines Mittelpunkts: Spieler, den ganzen Gegner mit Platz für sein Schild, den Flug (Start, Bogenspitze, Landeplatz). Der Kasten liegt in der Mitte des freien Bereichs zwischen Anzeige und Bedienung, der Zoom ist höchstens `CAMERA.finisherZoom` und so klein, dass der Kasten passt (am Handy deutlich weniger), nie kleiner als normal; der Raumrand begrenzt die Kamera dabei nicht. Am Handy rückt der Kasten links neben die Touch-Tasten, soweit der Bildschirm es erlaubt, und „ABGERISSEN“ meidet die Tasten. Ein schneller nächster Finisher, während das Teil noch fliegt, nimmt der Nahaufnahme die Kamera nicht weg, und ein neuer Gegner im selben Speicherplatz zieht den Kasten nicht fort. Sie hält, bis das Teil gelandet ist, plus einen kurzen Schlag (`FINISHER_FX.closeUp` 1,85 s, die Unverwundbarkeit endet mit ihr). Das Teil fliegt beim vollen Abriss 0,75 s und verweilt an der Bogenspitze, damit man es in der Luft sieht; der kurze Abriss bleibt kurz, am Handy ist sein Teil grösser und heller. Das fliegende Teil wird höchstens 44 px gross gezeichnet, damit lange Teile (Arme) den Bogen nicht zudecken.
Die Bühne bleibt sauber: Das Schild der Elite blendet aus, solange ihr Teil fliegt (danach sieht man die Teil-Leiste dunkel werden), und klemmt mit dem Zoom richtig unter der Anzeige. „ABGERISSEN“ steht still an einer freien Stelle über oder neben dem Landeplatz, nie über Schild, Figur oder Teil. Die weissen Trefferblitze auf dem gerissenen Gegner und das Blinken des Spielers ruhen während der Nahaufnahme. Der Treffer des Abrisses zeigt keine Zahl, und neue Zahlen und Aufschriften auf dem Paar warten, bis das Teil gelandet ist. Das Teil wird vor beiden Figuren gezeichnet. Für Tests zeichnet der Renderer jeden Flug auf (`rend.tearFx.rec`, nur wenn `recOn` gesetzt ist; das Spiel selbst zahlt dafür nichts), `tests/e2e/tearoff.spec.ts` prüft die Regeln an der Wand und im offenen Raum.
Begründung: Der Abriss ist das Herz des Spiels („Was ein Gegner trägt, kannst du haben“). Die Prüfung des Leiters zeigte, dass er in echten Kämpfen oft nicht zu lesen war: das Teil flog hinter den Gegner und unter die Anzeige, Schild, Zahl und Schriftzug lagen auf dem Körper, die Figuren standen ineinander und die Kamera zog zu früh zurück.

## E-048 Die Ladeleiste ist ein Magazin: laden, entladen, leer (15.12.2026)

Nahkampf füllt die Ladeleiste (Kette: erster Treffer 7, jeder weitere 4, höchstens 16 je Hieb; schwerer Hieb 14; eine Kette am Übungsziel füllt rund 37 %; Perfekt-Ausweichen weiter 35 %). Ist sie voll, steht der Spieler im Zustand GELADEN (Klang und leuchtende Waffe, bis die Leiste leer ist). Starke Runden gehen nur aus der Fernkampf-Haltung los: kein Nahkampfschritt, keine gebundene Bewegung, 0,15 s nach dem letzten Nahkampf (`SHOULDER.stance`), und erst nach einem neuen Druck auf Feuer nach dem letzten Nahkampf (Abzugs-Regel). Puls: 4 Runden je s, je 8 Ladung, Schaden x 5,5 (gut 1,2 Kettentreffer), Haltung x 20. Streuer: 1,25 Stösse je s, je 25 Ladung, x 2,4. Eine volle Leiste hält 2,5 bis 3,5 s und macht mindestens 2,2 x REF_DPS (`STRONG_ROUND`). Die erste starke Runde einer Leiste, die mindestens halb voll ist, sendet einmal ENTLADEN (Ring und Glanz); die Leiste muss danach einmal leer gewesen sein und wieder die Hälfte erreichen, bevor es wieder kommt. Die letzte Runde endet mit LEER (trockenes Klicken, Leuchten erlischt, kein Blitz). Schüsse während des Nahkampfs („von der Schulter“) sind normale Schüsse mit 35 % der Kadenz und kosten nichts. Wer beide Tasten hält, feuert nie eine starke Runde. Fernkampf-Fähigkeiten kosten weiter Ladung. `CHARGED_MUL` und das Wechsel-Ereignis aus E-039 entfallen: das Ereignis `switch` heisst jetzt ENTLADEN.
Begründung: Vorher lohnte sich beides gleichzeitig zu halten, und die Ladung verpuffte in Schulterschüssen. Ein Magazin mit drei klaren Signalen macht aus Laden und Entladen einen Rhythmus, den man hört und sieht. Perfekt-Ausweichen füllt weiter 35 %: mit einer vollen Leiste je Ausweichen stieg der Anteil der Ladung aus Ausweichen in der Simulation auf 48 bis 62 %, das Abreissen und die Kette verloren ihren Wert. Ehrlich: in der Einsatzzeit ist der Zyklus nur knapp schneller als beide Tasten halten (siehe BALANCE.md), weil die starken Runden etwa so viel bringen wie die Nahkampfzeit, die sie kosten. Im Raum dauert ein Zyklus rund 20 s, weil das Füllen Wege einschliesst; im Duell sind es rund 8 s.

Nacharbeit: Der Abzug verzeiht. Er gilt genau dann, wenn der letzte Druck auf Feuer nach dem letzten Nahkampf-Druck kam; ein Druck während des letzten Hiebs oder eines gehaltenen schweren Hiebs zählt, und die starken Runden beginnen von selbst, sobald die Fernkampf-Haltung erreicht ist und Feuer noch gehalten wird. Feuer, das schon vor der Kette gehalten wurde, zählt nie; ein Nahkampf-Druck nach dem Feuer-Druck hebt den Abzug wieder auf. Die Anzeige zeigt den Zustand, nicht die Füllung: „GELADEN“ an der Leiste, am Ring und am Feuer-Knopf von voll bis die Entladung sie geleert hat, auch während sie sich leert; dazwischen füllt sich die Leiste nur. Im ersten Einsatz erklärt beim ersten GELADEN ein Hinweis den Zyklus mit der benutzten Feuer-Taste („Ladung voll: lös dich aus dem Nahkampf und drück … für starke Schüsse“), bis die erste starke Kugel fliegt; nicht während eines Finishers und nicht in den ersten 1,5 s eines Raums (Merker der Szene, nicht im Spielstand). Das Ziel für die Länge eines Zyklus gilt im Raum mit Wegen und Wellen: 12 bis 25 s (`CYCLE_TARGET.cycle`); im Duell an der Puppe dauert er rund 9 s, die Simulation zeigt beides.
Begründung der Nacharbeit: Wer Feuer einen Augenblick zu früh drückte und hielt, bekam bisher keine starken Kugeln und verstand nicht, warum. Ein Leuchten, das schon beim ersten Schuss erlosch, sagte nicht, dass sich Feuer jetzt lohnt. Das alte Zyklusziel von 5 bis 10 s war eine Duell-Zahl und konnte im Raum nie erreicht werden.

## E-049 Kurve des ersten Einsatzes, zweiter Schritt (15.12.2026)

Raum 2 und 3 des ersten Einsatzes haben eine Grenze für Gegner, die zugleich leben oder im Anflug sind (`aliveCap` 3); weitere Kapseln warten in einer Schlange. Raum 3 (`first_light`) hat 2 Wellen zu 6 bis 7. Im Elite-Raum (`firstElite`: 2 Wellen zu 4 bis 5) kommen die Begleiter erst nach dem ersten Abriss an der Elite oder 20 s nach ihrer Landung (`addsAfter`). Jedes abgerissene Teil der ersten Elite lässt eine Reparatur fallen (25 Struktur). Die beiden Räume vor dem Boss (`first_late`) haben eine Welle weniger und kleinere Wellen (Kampf 3 x 7 bis 8, Elite 2 x 4 bis 5) und ebenfalls die Grenze 3; jedes abgerissene Elite-Teil gibt dort auch eine Reparatur. Ein Fund, der in einer Wand landen würde, rückt auf den nächsten freien Platz (höchstens 64 px). Die Elite greift nicht mehr öfter an (`FIRST_ELITE_TUNE.cd` zurück auf 1), ihre Haltung bricht weiter schnell (0,55).
Begründung: Ein Spieler, der nie ausweicht, starb im Spieltest in Raum 2, weil Elite und Begleiter zugleich drückten. Die Elite soll zuerst allein stehen und den Abriss lehren; die Reparatur belohnt genau das. Die Grenze glättet die Spitzen. Mit den vollen Kampfräumen (4 Wellen zu 10 bis 12) starb derselbe Spieler im Raum vor dem Boss in jedem Lauf, auch mit einer Grenze von 5; mit der Grenze 4 starb er an drei bis vier gleichzeitigen normalen Gegnern noch in Raum 2, 3 oder 5. Ein abgerissenes Teil in einer Wand war unerreichbar (Seed 2 im Durchstich-Test).

## E-050 Aktionen eines Funds immer sichtbar, Hinweise nennen die benutzte Taste, Ausweich-Hinweis vor der Elite (15.12.2026)

Die Gegenstandskarte im Hangar hat eine feste Fusszeile mit „Ausrüsten“ und „Zerlegen“ in einer Reihe (Ausrüsten links, so erreicht das Gamepad es zuerst); nur die Wertezeilen darüber scrollen. Hinweise im Kampf nennen die Taste oder Maustaste, die der Spieler für diese Aktion zuletzt benutzt hat (`lastUsed` in `src/input/input.ts`, Wahl in `shownBinding()`), ohne Benutzung die erste Belegung; Touch zeigt den Text allein, das Gamepad seinen Knopf. In den ersten Einsätzen steht im Elite-Raum der Hinweis zum Ausweichen und zum Perfekt-Ausweichen (Zeitlupe und Ladung) ohne Ruhepause, bis der Spieler einmal ausgewichen ist; er geht den Hinweisen aus `src/core/hints.ts` vor und lebt nur in der Anzeige (`RunScene.sessionHint`). Kombo und Pause-Knopf haben auf Touch-Geräten getrennte Plätze, auch wenn gerade die Tastatur benutzt wird.
Begründung: Im zweiten Spieltest sah ein neuer Spieler am Handy nicht, wie der Fund an den Körper kommt, las auf J und K „[LMT]“ und starb in der Elite, ohne je ausgewichen zu sein. Was der Spieler tun soll, muss im Bild stehen, in seiner eigenen Sprache der Tasten.

## E-051 Cyan gehört dem Spieler, keine dunkle Fläche hinter der Anzeige (15.12.2026)

Die Zielklammern der Zielhilfe (Touch) sind weiss statt cyan: Cyan ist der Ring und die Farbe des Spielers, Orange die Warnung der Gegner. Die dunkle Fläche oben links hinter den Leisten war keine Tafel, sondern die Lichtkarte: nach einer Grössenänderung zeigte das Bild der Lichtkarte noch den alten Ausschnitt, so lag die ganze Lichtkarte gestaucht als dunkles Rechteck in der Ecke, und der Rest der Arena blieb unbeleuchtet. Das Bild übernimmt jetzt nach jeder Grössenänderung die Textur neu; die Leisten selbst stehen frei (Schatten nur als Textschatten). Die Ladeleiste zeigt leer als dünne, gedimmte Kontur und voll mit dem Wort „GELADEN“, der Feuer-Knopf ebenso; mit „Bewegung reduzieren“ leuchten die Zustände ruhig statt zu pulsieren.
Begründung: Der Spieler muss sich in der Menge auf einen Blick finden. Die Lichtkarte wirkt jetzt über die ganze Arena wie geplant; die Arena wirkt dadurch dunkler als in den bisherigen Bildern, Lampen und Spieler setzen die Lichtinseln.

## E-053 Boden heller: Kurve je Bildstimmung statt Canvas-Filter (15.12.2026)

Die Bodenplatten sind fast schwarz gemalt (Stahlplatte: Helligkeit 28 von 255). Nach Grundlicht und Vignette blieb der unbeleuchtete Boden am Handy bei rund 5 % Helligkeit: dunkle Gegner und Säulen verschwanden darin. Der Boden läuft jetzt vor der Lichtkarte durch eine Kurve der Bildstimmung (`floor` in `src/render/theme.ts`: gamma 0,62, gain 1,1, Sättigung 0,8). Sie hebt dunkle Platten stärker als hellen Sand, die Farbtöne bleiben. Das Grundlicht steigt von 0x9c968c auf 0xb4aea4, Wände bleiben fast schwarz. Gemessen an derselben Kampfszene (844x390, Qualität medium, gleicher Seed und Zeitpunkt): mittlere Bildhelligkeit 22,5 auf 34,8 von 255, unbeleuchteter Boden 13 auf 30. Die Kurve rechnet einmal je Raum auf den Bildpunkten des Bodenbilds (`liftFloor` in `src/render/roomground.ts`) und nicht mehr über den Canvas-Filter, den nicht jeder Browser kennt: dort blieb der Boden bisher ungefiltert.
Begründung: Lesbarkeit geht vor Stimmung. Gegner müssen sich als Umriss vom Boden abheben, Hindernisse muss man sehen, bevor man hineinläuft. Die Lichtinseln der Lampen und der Schein um die Spielerfigur bleiben, der Raum bleibt düster. Eine Einstellung für die Helligkeit folgt mit den Einstellungen in Phase 7.

## E-054 Paket 0: Leistungsrunde, Ziel im Stresstest noch nicht erreicht (20.12.2026)

Drei Massnahmen: (1) Die Bilder je Gegner (Körper, Überlagerung, Randlicht, Waffe, Schein, Lampe, Schatten, Ring), je Geschoss und je Beute entstehen erst, wenn ihr Platz im Pool zum ersten Mal gebraucht wird (`foeSlot`, `projSlot`, `pickupSlot` in `src/render/renderer.ts`, `FoeView.ensure`). Im Stresstest liegen dadurch rund 1400 statt 2869 Objekte in der Szene, die Phaser in jedem Bild sortiert und prüft. (2) Schadenszahlen sind Bitmap-Schrift (`src/render/dmgfont.ts`): die Ziffern werden einmal beim Start mit der dunklen Kontur gemalt, eine Zahl ist eine Reihe von Bildvierecken, gefärbt über die Tönung; Beschriftungen wie ABGERISSEN bleiben Text. Texturen hochgeladen je Bild: 3,7 vorher, 0,7 nachher. (3) Gegner günstiger: das warme Randlicht (eine Kopie je Gegner) fällt weg, solange mehr Gegner gezeichnet werden als `rimCrowd` der Qualitätsstufe (high 64, medium 48, low 32); die Räume des Spiels haben höchstens ein Dutzend Gegner zugleich und behalten es. Dazu startet die Anzeige Kombo, Credits, Schrott und Ladung neu, ohne die Seite neu auszumessen (`src/ui/replay.ts`).
Gemessen (Hauptthread je Bild, Leinwand verborgen, 844x390 Touch, Qualität low, Software-Rendering, alter und neuer Stand abwechselnd je dreimal auf demselben Rechner): CPU 1x p50 8,5 bis 9,3 auf 7,1 bis 8,4 ms, p95 unverändert bei 15 bis 17 ms. CPU-Drossel 4x p50 35 bis 39 auf 30 bis 38 ms, p95 bei 54 bis 66 ms in beiden Ständen. Der Rechner schwankt stark (eine reine Rechenschleife schwankt im p95 um Faktor 2); die Ausgangswerte vom 15.12.2026 (p50 23,0 / p95 43,3) sind darum nicht direkt vergleichbar, verglichen wird nur abwechselnd am selben Tag.
Offen und warum: Das Ziel p95 unter 16,7 ms bei Drossel 4x verlangt etwa ein Drittel der heutigen Arbeit je Bild. Die Zeit verteilt sich breit: Zeichnen durch Phaser rund ein Drittel (je sichtbares Bild ein fester Preis, rund 470 sichtbare Bilder im Stresstest), Aufbereiten der Bilder ein Drittel, Spiellogik rund ein Zehntel, die Spitzen im p95 kommen von Bildern mit mehreren Logikschritten. Keine einzelne Stelle bringt den Rest. Vorschlag: zuerst die Messung am echten iPhone (Schritt 4). Hält das Telefon im normalen Spiel 60 Bilder/s und im Stresstest mindestens 30, bleibt der Rest offen, bis Paket 1 die Figuren ohnehin neu zeichnet (dann mit weniger Bildern je Figur). Fällt das Telefon im normalen Spiel unter 60, kommt eine zweite Runde mit Entwurf in `docs/plan/`.
Begründung: Lieber den Rest offen benennen als das Aussehen der Räume für einen künstlichen Stresstest zu opfern.

## E-055 Hinweise weichen der Nahaufnahme des Abrisses (20.12.2026)

Solange die Nahaufnahme läuft oder ein abgerissenes Teil fliegt, ist der Hinweis-Kasten sofort unsichtbar (`Hud.closeUp`, Klasse `cu` in `src/ui/hud.css`); danach kommt er mit seiner restlichen Zeit zurück. Browser-Test: `tests/e2e/tearoff.spec.ts`, «der Hinweis-Kasten verdeckt die Nahaufnahme nicht».
Begründung: Am Handy lag der Kasten oben in der Mitte über ABGERISSEN und dem Teil (`media/shots/tearoff-phone.png`, Stand 969685d). Der Abriss ist der Kern des Spiels; in diesem Moment hat nichts anderes Vorrang.

## E-056 Spiel-Link auf Cloudflare (20.12.2026)

Mit dem ausdrücklichen Ja des Besitzers in der Bau-Sitzung von Paket 0 läuft das Spiel als Worker `chrome-reaver`: https://chrome-reaver.hyseni-alban.workers.dev. Nicht beworben; `index.html` trägt `noindex, nofollow`, der Worker schickt `X-Robots-Tag` (`scripts/cf-embed.mjs`). Cache des Service Workers `reaver-v4`.
Begründung: Die Spass-Prüfung (Zielbild, Tor 1) braucht das Spiel auf dem Handy des Besitzers.

