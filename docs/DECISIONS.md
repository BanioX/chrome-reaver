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

Teilweise ersetzt durch E-068 (21.12.2026).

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

## E-060 Zielbild 2027: zwei Hände, Fähigkeiten an der Waffe, lesbare Figuren (20.12.2026)

Am 20.12.2026 wurde das Zielbild 2027 festgelegt (`docs/ZIELBILD-2027.md`, Regeln R1 bis R18). Es ergänzt den Auftrag und gilt bei Widerspruch; die Tabelle der Änderungen steht dort in Abschnitt 4. Die Einträge E-061 bis E-063 halten die Teile fest, die am 20.12. entschieden wurden, E-064 bis E-068 die Korrekturrunde 1 vom 21.12.2026. Die Kernpunkte dieses Eintrags:

- Zwei Hand-Plätze statt eines Nahkampf- und eines Fernkampf-Platzes. Jede Waffe passt in jede Hand, alle Waffen sind einhändig (auch der Hammer). Eine leere Hand schlägt als Faust. Eine Kette von fünf Schritten läuft über beide Hände, die Ladung gilt für jedes Paar (R1 bis R4).
- Fähigkeiten und Baum gehören der Waffenfamilie, nicht dem Charakter. Die Meisterschaft steigt durch Benutzen und gehört der Familie im Spielstand, nie dem einzelnen Fund (R5). Eine Waffe zeigt Fähigkeiten, die man wählt, nicht auswürfelt.
- Lesbare Figuren (R8): Die Technik bleibt (Teile auf einem Skelett, gebacken in den Laufzeit-Atlas, E-008); geändert wird, was man sieht. Das Aussehen steht in E-063 und E-068.
- Zweiter Leitsatz neben dem ersten: «Zwei Hände. Nimm, was du willst.»

Begründung: Wunsch des Besitzers nach freier Kombination von Waffen und nach Figuren, die man lesen kann. Eine Familie hinzuzufügen heisst eine Tabelle zu füllen; sieben Familien ergeben 28 Paare, ohne dass ein Paar eigenen Inhalt braucht.

Zur Zählung: E-052 wurde nie vergeben. E-054 bis E-056 trägt Paket 0 auf dem Zweig der Bau-Sitzung, E-057 bis E-059 bleiben für sie frei. Darum springt die Zählung hier von E-053 auf E-060. Wer auf einen Entscheid dieser Runde verweist, nennt die Nummer aus diesen Einträgen.

## E-061 Geschichte in drei Akten (20.12.2026)

Das Spiel bekommt eine Geschichte (`docs/GESCHICHTE.md`, Arbeitsnamen): Der Tiegel ist eine Fabrik in Form eines Turms, gesteuert von der Fabrik-KI KILN mit dem Befehl «Nichts verlässt den Tiegel unfertig». Null ist der ausgemusterte Prototyp, Funke eine Schweiss-Einheit in einer Presse, die Sammlerin ein alter Cyborg mit einem Versteck für freie Einheiten (dem Nest). Drei Akte (Fremdmaterial, Störfall, Bedrohung) in fünf Zonen; KILN nennt Null je Akt anders. Der Eintrag gibt den Stand nach der Korrekturrunde 1 wieder: Der Name der letzten Zone und Funkes Rückkehr wurden am 21.12.2026 festgelegt (E-064, E-066).

- Erzählt wird durch das, was man tut: Funksprüche, Abläufe an Orten, Fundstücke als DNA-Paare (eine Probe, ein Code, R18), das Nest und Nulls Körper. Keine Zwischensequenz über 20 Sekunden, jede überspringbar, keine Entscheidungen mit mehreren Enden in Version 1.0.
- Das Spielziel ist der Ring: ein Teilchenbeschleuniger in Form eines Möbius-Bands, der Mensch und Maschine zu einem Strang verbinden sollte (R18). Die letzte Zone heisst «der Ring»; «KILN-Kern» heisst nur der Endboss.
- Funke ist der einzige Begleiter (R15). Er gesteht am Ende von Akt 2, verlässt Null und fehlt die ganze Fertigung; er kehrt an der letzten Tür im Ring zurück.
- Der Anfang ist spielbar (30 Sekunden auf dem Band, mit blossen Fäusten); die Demo endet nach dem Mahlwerk mit der Serienfertigung und einer Schluss-Karte.

Begründung: Wunsch des Besitzers: «Solche Spielmechanik mit cooler Story!» Jeder grosse Moment der Geschichte ist zugleich ein Moment der Mechanik; so kostet sie kein neues System.

## E-062 Story-Spiel von etwa fünf Stunden in einer bleibenden Welt, feste Einheiten (20.12.2026)

Das Spiel wird ein Story-Spiel von etwa 5 Stunden (3 Stunden Hauptgeschichte, 2 Stunden Nebenaufträge) in einer zusammenhängenden Welt (R12; `docs/plan/STORYSPIEL-5H.md`). Das ersetzt den Beutezug in Einsätzen aus Auftrag §7. In der Mitte liegt das Nest, von dort führen Aufzüge in fünf Zonen; jede Zone ist eine von Hand gebaute Karte nach R11. Was einmal getan ist, bleibt getan (E-066 legt die Regel fest).

Gegenstände sind feste Einheiten (R13): eigener Name, eigenes Aussehen, feste Werte, ein eigener Effekt. Sie kommen von Gegnerarten (jede trägt feste Teile), von Bossen und Wächtern (Signatur) und aus Kisten und Nebenaufträgen. Man besitzt jede Einheit einmal; Doppelte werden zu Schrott (Waffen siehe E-066). Das Inventar ist die Sammlung, ein Raster-Inventar gibt es nicht; die Werkbank zeigt Puppe und neun Plätze (R14).

Begründung: Der Besitzer hat es freigestellt, die Legendär-Klassen wegzunehmen und feste Einheiten zu haben. Gewürfelte Seltenheit und Eigenschaften machen tausend ähnliche Funde; ein Story-Spiel lebt von wenigen, die man nicht vergisst. Der Leitsatz «Was ein Gegner trägt, kannst du haben» wird klarer: Was der Gegner trägt, ist genau das, was du bekommst.

## E-063 Ziel-Aussehen: runde, kompakte Figuren mit dickem Umriss und weichem Licht; Stand von Tor 2 (20.12.2026)

Das Ziel ist ein rundes Aussehen (`docs/plan/ZIEL-AUSSEHEN.md`, Vorlage `docs/plan/ziel-aussehen.png`): kompakte Kämpfer mit grossem Kopf, kräftigen kurzen Gliedern, grossen Händen, Füssen und Waffen, einem dicken dunklen Umriss, glatten Flächen, einem weichen Glanzpunkt je Material und keinen sichtbaren Pixeln. Jede Waffe sitzt sauber in der Hand. Das Bild ist nur Vorlage und kommt nicht ins Spiel; wie nah der Code kommt, zeigt die Bildprobe (E-068). Heute sehen die Figuren laut Besitzer «zu pixelig, nicht rund genug, nicht schön genug» aus, «wie Blobs».

Stand von Tor 2: Abgelegt ist `docs/plan/ziel-aussehen.png`, Versuch C1 der Figur `reaver-look-c2` in `BanioX/art-pipeline` (Auftrag 0004, Waffen in der Hand). Die Worte des Besitzers («Runder deutlich schöner und besser», «C2 ist super schön») galten dem Versuch C2 der Figur `reaver-look` (Auftrag 0003). Das abgelegte Bild ist eine Empfehlung von Claude: dasselbe Aussehen, die Waffen sitzen in den Händen. Tor 2 steht darum auf «gewählt, Bestätigung des abgelegten Bilds offen». Herkunft des Bilds: `docs/RIGHTS.md`.

Begründung: Auf einen Blick lesbare Figuren sind Voraussetzung für zwei Hände, Waffenvielfalt und Teile, die man erkennt (R8). Die Wahl steht beim Besitzer; was nicht belegt ist, wird nicht als bestätigt geführt.

## E-064 Demo-Schnitt mit genau einer Stufe je Stück (21.12.2026)

Jedes Stück der Demo hat genau eine Stufe. Die Tabelle steht im Zielbild, Abschnitt 5, und gilt nur dort; die Listen «Fertig, wenn» der Pakete nennen nur das Muss. In Kurzform:

- **Muss:** runde, lesbare Figuren; sieben Gegnerarten (die sechs von heute und eine neue); zwei Hände mit fünf Familien (Faust, Klinge, Hammer, Pulsgewehr, Schrotarm); ein Gegner mit zwei Nahkampfwaffen; etwa 20 feste Einheiten; Werkbank mit Puppe, Waffenwechsel an der Werkbank und per Feldtausch; Meisterschaft je Familie bis Stufe 5 mit einer Gabelung; die Schrotthalde als Karte (8 Abschnitte, zwei Ebenen, Kisten, zwei Abkürzungen, ein Aufzug mit Werkbank, ein Auftrag mit Schritten, Hinweis, Wegweiser, Kartenansicht, Boss-Tor, vier Abläufe); eine Kletterstelle und ein Seil (Teil 4.5); Anfang auf dem Band, Funke mit Licht und Hinweis, das Nest, Mahlwerk, Schluss-Karte, Funksprüche für Akt 1; Abriss so gut wie heute oder besser.
- **Soll, in dieser Reihenfolge:** 1 Wächter als Paar mit Kombo, 2 eine zweite Kletterstelle und ein zweites Seil, 3 Rad im Kampf, 4 Pistole und Mehrlauf mit der achten Gegnerart, 5 Kodex mit 8 Einträgen, 6 drei Nebenaufträge, fünf Befreite und der Zähler «Befreit», 7 drei DNA-Paare, 8 Laser-Falle und Ausweich-Sprung, 9 drei Spezialangriffe, Reparaturspray, Kung-Fu der Faust, 10 Gürtel mit vier Gadgets und zwei Kettenreaktionen, 11 mehr Umfang (Abschnitte 9 bis 12, dritte Ebene, Einheiten 21 bis 30, Abläufe 5 bis 8, zweiter Aufzug, weitere Kletterstellen und Seile, Funke schweisst, Tagebuch im Pause-Menü).
- **Kann**, vor Tor 4 nicht beginnen: Terminal mit Konsole, Funkmast, Übertakten; Geleit; Teile, die Wege öffnen (zwei Stellen); ein Teil mit Sprung oder Tarnung.
- **Nicht in der Demo:** Mk I bis Mk III (Version 1.0); zweiter Durchgang (nach Version 1.0); die Turm-Karte entfällt, ersetzt durch die Weltkarte mit «Du bist hier» im Reiter Karte.

Weitere Festlegungen:

- Pistole und Mehrlauf sind ein ausdrücklicher Wunsch des Besitzers und werden zurückgestellt (Soll 4), nicht gestrichen. Ebenso das Rad im Kampf (Soll 3). Klettern und Seile hat der Besitzer am 20.12.2026 mit «trotzdem» für die Demo verlangt; darum stehen eine Kletterstelle und ein Seil im Muss, als eigenes Teil 4.5 mit eigener Woche, und nur was darüber hinausgeht, ist zurückgestellt (Soll 2 und 11). Fällt die zweite Ebene, bleibt das Seil über einem Abgrund im Muss, und über die Kletterstelle entscheidet der Besitzer. Paket 2 baut keine neuen Familien ausser der Faust. Die Faust ist eine Familie wie jede andere und trägt ihre Fähigkeiten selbst, nicht das Arm-Teil; wie viele Fähigkeiten jede Familie in Paket 2 trägt, legt der Entwurf von Teil 2.1 fest (Rahmen: 3 bis 4), der Baum kommt in Teil 3.3.
- Mk kommt erst in Version 1.0 und kostet Schrott und Fundstücke, nie Credits: Mk macht stärker, und Stärke gibt es nicht gegen Credits.
- Das alte Beute-System wird in Teil 3.1 stillgelegt: Der Spieler sieht ab dann nur noch feste Einheiten. Alter Code darf bis nach dem Fest bleiben, wenn er hinter einer Naht liegt und kein Test ihn mehr braucht; die Zahl der betroffenen Dateien zählt der Entwurf von Teil 3.1. Die Stärke einer Einheit ohne Gegenstandsstufe regelt ein Satz in der Vorlage für Paket 3, die Zahlen kommen aus diesem Entwurf.
- Die vier Sekundärplätze (Nervenchip, Herzpumpe, Synapse, Kühlkreis) entfallen für die Demo und werden im Umzug des Spielstands zu Schrott. Ob sie in Version 1.0 wiederkommen, ist geparkt.
- Funke: Keine Party und kein kämpfender Begleiter ausser ihm. Er fliegt mit, auch über Abgründe, fehlt die ganze Fertigung und kehrt an der letzten Tür im Ring zurück. In der Demo sind Licht und Hinweis Muss, Schweissen ist Soll 11.
- Das Nest ist in der Demo ein Abschnitt der Karte mit Werkbank (gebaut in Teil 4.2); bis dahin bleibt der Hangar. Für Schluss-Karte und Sprecher sind in Paket 4 Platzhalter aus Code erlaubt; die Bilder kommen über `BanioX/art-pipeline`.

Begründung: Der Kalender bis zum 25.04.2027 hatte keine Reserve, und der Umfang war am 20.12.2026 stark gewachsen. Die Stufen standen in zwei Schichten, die sich widersprachen (Zielbild und Übergaben); jetzt stehen sie an einer Stelle.

## E-065 Ein Teil je Sitzung, Kalender mit Reserve, Fremdtest vor Tor 4, Stopp für neue Ideen, Laden-Seite als Paket 5a (21.12.2026)

- **Ein Teil je Sitzung** statt eines Pakets (Zielbild, Abschnitt 6). Jedes Teil hat ein Ziel, ein «Fertig, wenn» aus dem Muss und endet mit etwas, das der Besitzer spielen oder ansehen kann. Die Übergabe für ein Teil schreibt der Plan-Chat erst, wenn das Teil davor abgenommen ist; fertig steht nur die Übergabe für Teil 1.1. Die Übergaben für die Pakete 1 bis 4 bleiben als Vorlagen. Reihenfolge der Pakete: 0, 1, 2, 3, 5a, 3b, 4, 5, 6. Das Muss mit Paket 5a braucht 20 bis 24 Sitzungen, bei etwa zwei Bau-Sitzungen je Woche.
- **Kalender:** 21.12. bis 27.12.2026 kein Bau (der Besitzer spielt Paket 0, Tor 1); 28.12. bis 17.01. Teile 1.1 bis 1.3 (steht 1.3 am 17.01. nicht: nur Null und drei Gegner im neuen Aussehen, der Rest in die Reserve); 18.01. bis 31.01. Teile 2.1 bis 2.3 (am 31.01. Ist gegen Plan vergleichen, bei mehr als einer Woche Verzug sofort die zweite Ebene streichen); 01.02. bis 14.02. Teile 3.1 bis 3.3 und daneben Paket 5a; 15.02. bis 07.03. Teile 3b.1 bis 3b.5 (scheitert der Versuch 3b.1: flache Karte, Entscheid des Besitzers); 08.03. bis 21.03. Teile 4.1 bis 4.4; 22.03. bis 28.03. Teil 4.5 (eine Kletterstelle und ein Seil, danach ist das Muss erreicht); 29.03. bis 11.04. Reserve (Verzug aufholen, dann Soll in fester Reihenfolge; Inhalts-Stopp am 11.04.); 12.04. bis 18.04. Fremdtest; 19.04. bis 25.04. Stolpersteine beheben, Tor 4, Anmelden; Mai Pakete 5 und 6; 14. bis 21.06.2027 Steam Next Fest. Gelingt nur eine Sitzung je Woche, fällt als Nächstes die zweite Ebene, danach die Meisterschaft auf drei Familien.
- **Fremdtest vor Tor 4:** Die ganze Demo wird in der Woche vom 12.04. bis 18.04.2027 von 3 bis 5 Personen an PC und Handy gespielt; die Personen findet der Besitzer. Tor 4 folgt in der Woche danach. Angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten.
- **Stopp für neue Ideen:** Bis Tor 4 kommt nichts Neues in die Demo, auch nicht durch die Planung. Neue Ideen gehen nach Zielbild, Abschnitt 8, mit einem Satz Grund. Einzige Ausnahme: Eine Idee ersetzt ein gleich grosses oder grösseres Stück derselben Stufe.
- **Paket 5a Laden-Seite:** Namensprüfung (Auftrag §0), Titelbild und Laden-Bilder über `BanioX/art-pipeline`, Kurztext Deutsch und Englisch, die Schritte für den Besitzer als Liste zum Abhaken. Konto, Name und jede Veröffentlichung entscheidet der Besitzer; die Termine sind Vorschläge an ihn. In der ersten Januarwoche werden die Regeln des Fests neu gelesen (Anmeldeschluss, Frist für die Demo, Prüfzeiten) und mit Quelle eingetragen; bis dahin gilt der 25.04.2027 als ungeprüft übernommen.
- **Balance in Paket 2:** Das Paket hält nicht an Balance-Zielen an. Der Bot spielt fünf Bauten, die Werte stehen in `docs/BALANCE.md`, Ziel ist Faktor 1,4; eine Abweichung wird als offener Punkt für Paket 6 eingetragen. Beide Tasten halten ist in keinem Bau schneller als der Zyklus.
- **Desktop:** Ab Paket 2 zeigt jede Meldung ein Bild oder kurzes Video der Desktop-Fassung mit Gamepad. Einmal im März wird ein Windows-Paket gebaut und an einem PC gestartet.
- **Code aus anderen Repos:** Jede Vorlage nennt das Repo, die Funktionen mit Namen, was neu geschrieben wird und was gilt, wenn der Stand nicht erreichbar ist (neu schreiben nach Beschreibung statt kopieren). Herkunft: Höhenkarte, Wegfelder und Sichtlinie aus `BanioX/A1X` (`src/terrain.ts`, `src/gen.ts`, Stand 50afc01); Rad aus `BanioX/aschenmond` (`src/ui/ring.ts`); Intro und Zeichen des Hauses aus `BanioX/A1X` (`src/brand/`, Paket 5). Alles eigener Code desselben Besitzers.
- **Version 1.0:** Die Angaben «eine Zone je Monat, eine bis zwei Sitzungen je Paket» sind ungeprüfte Schätzungen. Nach der Demo wird Version 1.0 mit den gemessenen Zahlen aus den Paketen 1 bis 4 neu geplant.

Begründung: Phase 1 und 2 brauchten 173 Commits in drei Tagen, viele aus parallelen Zweigen; «ein Paket je Sitzung» war für die Pakete 1 bis 4 nicht erreichbar, und niemand hätte rechtzeitig gemerkt, dass ein Paket zu spät ist. Der Fremdtest hatte vor dem Anmeldeschluss keinen Platz, und der grösste Umbau lag im kürzesten Fenster. Die Teile, die Reserve und die Stopp-Regeln machen Verzug früh sichtbar. Die Regel vom Nachrutschen am Stichtag und die Kürz-Reihenfolge aus Abschnitt 11 des Zielbilds gelten daneben weiter.

## E-066 Regeln bereinigt: feste Einheiten ohne Seltenheit, eine bleibende Welt, Rad mit eigenem Griff, Begriffe (21.12.2026)

- **Gestrichen, nicht geparkt:** alles aus der Liste «Fällt weg» in R13 des Zielbilds (Seltenheit, Legenden, Rang, Lager mit Plätzen und der Rest dort); R1, R2, R5 bis R7 und R9 sind darauf umgeschrieben. Paket 2 baut nichts Neues auf Rang, Güte oder Stufe.
- **Dieselbe Waffe zweimal:** Waffen darf man zweimal besitzen (eine je Hand), das dritte Stück wird Schrott. Körperteile und Gadgets gibt es einmal.
- **Rad mit eigenem Griff:** Gamepad Select halten (linker Stick wählt die linke Hand, rechter Stick die rechte), Tastatur Tab halten und mit der Maus zeigen (linke oder rechte Maustaste legt in die Hand), Touch ein kleiner Wechsel-Knopf über den beiden Hand-Knöpfen (halten und ziehen). Q, E, LB und RB bleiben Fähigkeiten. Das Rad ist Soll 3; bis dahin wechselt man an der Werkbank und per Feldtausch. Im Muss kommt am Handy keine neue Bedienfläche dazu; der Wechsel-Knopf wäre die neunte, der Gürtel-Knopf (Soll 10) die zehnte. Darum bleibt die freie Sprung-Taste geparkt.
- **Wer baut die Karte:** Paket 3b baut das System und eine Probe-Karte aus 3 bis 4 Abschnitten, die jeden Baustein einmal zeigt; Paket 4 baut die Schrotthalde. Sie hat in der Demo 8 Abschnitte im Muss (bis 12 im Soll) und bleibt auch in Version 1.0 bei etwa 12 bis 15; die anderen Zonen haben je etwa 25.
- **Eine bleibende Welt:** R12 gilt vor R11. Die Karte bleibt gleich; Kisten, Tore, Abkürzungen und Befreite bleiben erledigt; normale Gegner und Arenen füllen sich neu, wenn man durchs Nest gegangen ist; Aufzüge sind Speicherpunkt und Schnellreise; wer zerstört wird, steht am letzten Aufzug und verliert nichts. Das Story-Spiel ist die Form des Spiels und nicht mehr geparkt. Ein zweiter Durchgang kommt nach Version 1.0. Die Welt hat fünf Zonen; die letzte heisst «der Ring», «KILN-Kern» nur der Endboss.
- **Begriffe:** Das Zielbild hat einen Abschnitt 12 «Begriffe» (Deutsch, Englisch, im Code). «Karte» heisst nur die Landkarte; Schlüssel heissen «Passwort» statt «Code» (Code bleibt die Hälfte eines DNA-Paars); Ausbauen gehört zur Werkbank, «Werkstatt» entfällt als Ort. Die Bau-Sitzung überträgt die Tabelle nach `CLAUDE.md`, wenn sie das Stück baut.
- **Kodex und Menüs:** Reiter der Werkbank: Bau, Kodex (Einheiten, Gegner, DNA-Paare, Befreite), Tagebuch (Aufträge, Schlüssel-Tasche), Karte. Pause-Menü: Karte, Tagebuch, Kodex, Einstellungen. Der Kodex ist Soll 5 und kommt in der Demo ohne Belohnung in Mk.
- **Händler:** Der Händler im Nest verkauft nie Einheiten und keine Mk-Stufen. Er tauscht Credits gegen Lackierungen, Hinweise auf Verstecke und das Auffüllen von Gadget-Ladungen und nimmt Doppelte gegen Schrott.
- **Zahlen für Version 1.0:** 5 Bosse und 5 Wächter (Wächter als Paare, der Endboss ist zweiteilig), 10 Signaturen, Körperteile etwa 53, Summe der Einheiten etwa 120.

Begründung: Die Regeln widersprachen sich: R1, R2, R5 bis R7 und R9 sprachen noch von Seltenheit, Legenden, Rang und Lager, R11 und R12 widersprachen sich bei der Frage, ob sich die Welt neu mischt, und das Story-Spiel stand zugleich als Form und als geparkt. Wer abbaut, muss eine Liste haben, sonst bleiben halb entfernte Systeme in Code und Spielstand. Ein Händler, der Einheiten verkauft, würde Stärke gegen Credits geben.

## E-067 Bilder aus Bild-KIs: Standbilder und Vorlagen mit Eintrag in `docs/RIGHTS.md`; nur Bildauftrag 0007 gilt (21.12.2026)

Standbilder (Titelbild, Bilder für den Laden, später Boss-Bilder) und Vorlagen dürfen aus Bild-KIs kommen, wenn sie mit Werkzeug, Datum und Prompt in `docs/RIGHTS.md` stehen (Zielbild R8). Alles, was sich aus Teilen bewegt, bleibt Code. `CLAUDE.md` trägt denselben Satz, und der Satz am Kopf des Zielbilds («Die Regeln aus `CLAUDE.md` gelten») nennt diese Ausnahme. `docs/RIGHTS.md` hat zwei Abschnitte: «Im Spiel und im Laden» (noch leer) und «Vorlagen, nicht im Spiel»; der erste Eintrag ist `docs/plan/ziel-aussehen.png`.

Für die Figuren der Geschichte gilt nur der Auftrag 0007 in `BanioX/art-pipeline`; 0005 und 0006 sind zurückgezogen, Verweise auf 0005 gehen auf 0007.

Begründung: Der Besitzer will jedes Bild einer Bild-KI vermerkt haben, auch eine Vorlage; so ist später belegt, was woher kommt. `CLAUDE.md` verlangte bisher Grafik nur aus Code und stand damit im Widerspruch zum Zielbild.

## E-068 Bildprobe als Teil 1.1, Umriss beim Backen, Farben nach Material und Licht (21.12.2026)

**Bildprobe.** Es gibt genau eine Beschreibung der Bildprobe, in `docs/plan/ZIEL-AUSSEHEN.md`; Zielbild und Übergabe verweisen nur darauf. Die Probe ist Teil 1.1 und endet mit der Wahl des Besitzers (Tor 3), ohne Ausrollen. Ein Skript, kein Umbau im Spiel, alles Neue als Zusatz-Option (der Standard bleibt bildgleich). Figuren: Null in drei Bauten (Start gemischt, ganz Eisen, ganz Keramik) und ein Gegner (Schlitzer) in Eisen und in Keramik. Fassungen: A heute; B Teile zweifach vergrössert und geglättet, weiches Licht, dicke Tusche; C dasselbe dreifach; D wie C mit neuen Proportionen und runden Rezepten für Kopf, Hände und Waffe; daneben der Ausschnitt aus `docs/plan/ziel-aussehen.png`. Gemessen je Fassung: Speicher, Backzeit für einen Teiletausch, Backzeit für einen ganzen Bau, Backzeit beim Bauen (`npm run art`), Atlas-Seiten, Bildzeit am Handy-Modell. Meldung an den Besitzer: sechs Zeilen, eine Empfehlung, eine Frage («B, C oder D?»), ehrlich, was zum Zielbild fehlt.

**Was die Prüfung im Code fand.** Die Auflösung ist der Hebel (am Prüf-Rechner mit einem Skript gemessen, nicht am Handy: zweifach rund 5,8-mal Backzeit und 3,4-mal Fläche, dreifach rund 16-mal und 7,3-mal; Teil 1.1 misst neu). Der Teiletausch im Kampf backt ganze Bildsätze neu. Feste Grenzen im Code (zum Beispiel die Seitenzahl der Gegnerbilder) brechen bei grösseren Bildern. Der Umriss entsteht immer beim Backen; für Null wird die Hüftnaht ausgelassen. Die Faust wird als Teil des Waffenbilds gebacken. «Runde Teile» heisst runde Rezepte im selben Bäcker; ein neuer Zeichner kommt nur als eigenes Paket, wenn die Probe zeigt, dass es ohne nicht reicht. Gespiegelt wird beim Backen, nicht beim Zeichnen.

**Umriss und Randlicht (ersetzt die Begründung von E-043, soweit sie Umrisse ausschliesst).** E-043 wählte das Randlicht, um keine Umrisse zu zeichnen, «die nach fremdem Stil aussehen». Das Ziel-Aussehen verlangt jetzt einen dicken dunklen Umriss; das ist der Wunsch des Besitzers vom 20.12.2026 (E-063). Der Umriss ist kein fremder Look: Er gehört zu einem Aussehen, das aus der eigenen Spielszene des Besitzers entstanden ist, und es wird keine Figur und kein Bild eines anderen Spiels nachgebaut; die Regel in `CLAUDE.md` gegen typische Looks fremder Spiele gilt weiter. Die Probe zeigt das Randlicht einmal an und einmal aus; ob es bleibt, steht mit der Wahl in Tor 3.

**Farben.** Das Material kommt vom Teil, die Zugehörigkeit vom Licht: Gegner in dunklem Eisen oder weisser Keramik mit Ofen-Orange als Akzent (Augen, Visier, Kern, Waffe); Cyan gehört Null allein. Der Test misst den Kontrast am Umriss jeder Figur gegen den Boden (heller Rand um dunkle Figuren zählt). In die Lesbarkeits-Prüfung kommt: «Null ist neben einem weissen Gegner auf einen Blick zu erkennen.» Das ersetzt «Gegner mit grossen Flächen in Ofen-Orange» und den Test «Figur heller als Boden».

Begründung: Zwei Beschreibungen derselben Probe widersprachen sich. Das gewählte Bild zeigt dunkles Eisen und weisse Keramik; im Code kommt die Körperfarbe vom getragenen Teil, ein Null in Eisen-Teilen ist dunkel wie sein Gegner. Wo `docs/ART_SPEC.md` und dieser Eintrag sich widersprechen, gilt dieser Eintrag; die Datei wird nach Tor 3 in Teil 1.3 neu geschrieben.

## E-069 Paket 0 auf `main`, Tor 1 und Handy-Messung als Annahme (21.12.2026)

Der Besitzer schrieb dem Orchestrator am 21.12.2026: «Triff Annahmen, mache dich vollständig selbständig» und «Für jeden Prozess Annahmen treffen!». Darum: (1) Tor 1 gilt als bestanden, gestützt auf seinen Satz nach dem Spielen «bisher war Spielgefühl 1a». Die drei Fragen (Wechsel Nah- und Fernkampf, Abriss, Boss nochmal) gelten als Ja. (2) Die Messung am echten Handy wandert nach Paket 6, wo sie ohnehin steht; bis dahin gilt die Messung auf diesem Rechner (E-054): das normale Spiel hält 16,7 ms je Bild bei CPU-Drossel 4x, der Stresstest nicht. (3) Paket 0 ist damit übernommen und auf `main`; Teil 1.1 beginnt am 28.12.2026 nach `docs/plan/UEBERGABE-TEIL-1.1.md`.
Begründung: Der Plan wartet sonst eine Woche auf zwei Antworten, deren Richtung schon bekannt ist; Paket 1 zeichnet die Figuren neu und ändert die Leistung ohnehin. Wenn der Besitzer eine der drei Fragen mit Nein beantwortet oder das Handy im normalen Spiel unter 60 Bilder/s fällt, geht das vor: dann kommt ein Teil 0.1 vor Teil 1.1.


## E-070 Baupause aufgehoben, Tore 3 und weitere als Annahme (21.12.2026)

Der Besitzer schrieb dem Orchestrator am 21.12.2026: «Bau einfach weiter, wenn du willst, engagiere neue Agenten. Mach mir mein Spiel fertig.» Das hebt die Baupause vom 21.12. bis 27.12. auf (Zielbild, Kalender). Teil 1.1 beginnt sofort in einer neuen Bau-Sitzung, danach die Teile in der Reihenfolge von Zielbild Abschnitt 6, weiter ein Teil je Sitzung. Wo ein Tor die Wahl des Besitzers verlangt (Tor 3: Fassung der Bildprobe), wählt die Bau-Sitzung nach ihrer Empfehlung als Annahme, trägt sie mit Datum ein und zeigt ihm den Bogen; seine spätere Wahl geht vor. Unverändert beim Besitzer: Veröffentlichen (Ausrollen des Spiel-Links, Laden, Anmeldung), Geld, Namen.
Begründung: Sein ausdrücklicher Wunsch; der Kalender gewinnt eine Woche Reserve.

## E-071 Tor 3 als Annahme: Fassung D2 (runde Rezepte und neue Proportionen bei zweifacher Auflösung), Randlicht aus (21.12.2026)

Teil 1.1 ist gebaut (`docs/plan/UEBERGABE-TEIL-1.1.md`): der Bogen `media/art/probe_844x390.png` und `media/art/probe_1280x720.png` (`npm run art:probe`), die Messliste in `docs/ROADMAP.md` (Abschnitt «Teil 1.1 Bildprobe»). Alles Neue ist Option neben den heutigen (`src/art/hires.ts`: Faktor k, Glätten, Stapel-Optionen `soft`, `ink`, `crease` in `StackOpts`; runde Rezepte in `src/art/parts/round.ts`, nur vom Skript benutzt); ohne sie bleibt jedes Bild bildpunktgleich, `ENEMY_PAGES` und Richtungen sind unverändert. Zu den Fassungen A bis D kam **D2** dazu: D (neue Proportionen, runde Rezepte für Kopf, Faust und Waffe) bei der Auflösung von B.

Nach E-070 wählt die Bau-Sitzung als Annahme, die spätere Wahl des Besitzers geht vor. Gewählt ist **D2**:
- **Aussehen:** Im echten Massstab sieht C kaum besser aus als B (ein Voxel erscheint am Handy rund 2,8-fach, Desktop 2,25-fach); der sichtbare Schritt zum Ziel kommt aus dicker Tusche, weichem Licht und den runden Rezepten mit neuen Proportionen. D und D2 sehen fast gleich aus.
- **Preis:** D2 kostet etwa so viel wie B und rund die Hälfte von C und D: Teiletausch 3 bis 4 s statt 6 bis 9 s bei Drossel 4x, Gegnerbilder der heutigen Besetzung 90 statt 180 MiB, für die Demo geschätzt rund 160 statt 320 MiB. C und D sprengen den Speicher eines Handys, sobald die sieben Arten der Demo dazukommen.
- **Randlicht aus:** Neben der dicken Tusche bleibt vom Randlicht nur eine dünne farbige Linie aussen um den Umriss; Null erkennt man an Cyan in Visier, Linien und Klinge. Für Gegner galt schon: nie ein Umriss zur Laufzeit.

Bedingungen für Teil 1.2 (aus den Messungen): Der Teiletausch dauert bei D2 auf einem langsamen Gerät mehrere Sekunden (heute 0,4 bis 0,6 s); das alte Aussehen bleibt bis dahin sichtbar (wie heute). Teil 1.2 nimmt mindestens einen Spar-Hebel (zuerst Stand und Lauf backen, weniger Zwischenbilder) und misst wieder. `ENEMY_PAGES = 2` reicht ab 2x nicht mehr (6 Seiten): Teil 1.3 lädt Gegnerbilder je Zone oder hebt die Grenze mit Messung. Bildzeit: kein sicherer Unterschied zu A messbar (Rauschen rund 3 ms, Tendenz 1 bis 2 ms mehr im Render).

Ehrlich, was zum Zielbild fehlt (auch bei D2): die Farben (Eisen ist mittelgrau statt dunkel, die Rost-Sprenkel der Eisen-Rezepte bleiben als Körnung sichtbar), glatte grosse Flächen mit Plattenlinien und je ein klarer Glanzpunkt, kürzere kräftigere Beine, grosse Füsse und Hände, die Faust sauber um jeden Griff (heute nur Klinge und Pistole), Schild am Arm. Das sind Rezepte und Farben (Teile 1.2 und 1.3), kein neuer Zeichner.

Begründung: Der Auftrag des Besitzers, selbständig weiterzubauen (E-070); die Wahl folgt dem Massstab der Übergabe (Bildzeit nicht schlechter als A, Kosten tragbar) und dem Bild. Wählt der Besitzer B, C oder D, gilt seine Wahl; die Skripte und Optionen bleiben dieselben, nur die Zeile in `scripts/art-probe-def.ts` ändert sich.

## E-072 Teil 1.2: Null in Fassung D2 im Spiel, Spar-Hebel «Stand und Lauf zuerst», Puppe vierfach (21.12.2026)

Teil 1.2 ist gebaut. Null wird im Spiel, im Start-Aussehen (`npm run art`) und in der Puppe im Hangar in Fassung D2 gebacken (`src/art/nullres.ts`: zweifache Auflösung, geglättet, runde Rezepte und neue Proportionen, dicke Tusche, weiches Licht). Alle anderen Bilder (Gegner, Boss, Gegenstände) bleiben bei k = 1 und bildpunktgleich bis Teil 1.3 (geprüft: `cast*.png` gleich, nur die Signatur ändert sich). Der Bäcker setzt die Auflösung je Backschritt und stellt sie vor jedem Zwischenhalt zurück (`withRes` in `src/art/hires.ts`); eine Einstellung durch ein Skript (Bildprobe, Messungen, Tests) geht vor. Jeder Satz trägt `res` (Bildpunkte je Weltpunkt); der Renderer zeichnet mit 1/res, Grösse in der Welt und Trefferflächen bleiben. Die Höhe der Figur (`top`) liest der Renderer weiter aus den Bilddaten. Das Randlicht des Spielers ist aus (`RIM.ownOn`, E-071). `ART_VERSION` 2, damit gespeicherte Sätze im Browser neu gebacken werden.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Spar-Hebel: Stand und Lauf zuerst.** Jeder Haltungssatz ist geteilt: `melee:1h` trägt nur Stand und Lauf, `melee:1h+` die Aktionen (Hiebe, Schwerer Schlag; beim Fernkampf Zielen und Schuss). Das neue Aussehen erscheint, sobald Unterkörper, Waffen und Stand und Lauf beider Haltungen stehen; Aktionen und Ganzkörper folgen. Bis dahin zeichnet der Renderer Aktionen aus dem vorigen Aussehen (nur dessen eigene Sätze), wie bisher schon den Ganzkörper. Gewählt statt «weniger Zwischenbilder», weil weniger Zwischenbilder die Hiebe ruckeln liessen (Wucht ist das oberste Ziel) und dieser Hebel allein den Teiletausch um rund das 3-fache kürzt.
- **Nulls Farben** (nur bei Null, `ROUND_MAKERS` in `src/art/parts/style.ts`): Eisen dunkel (Grundton 0x5c626b statt 0x8c929b), keine Rostkörnung (`worn` malt glatt), Schablonen-Flächen als helleres Eisen statt Cremeweiss (die cremefarbenen Flecken lasen sich wie Tarnmuster). Plattenlinien kommen aus der Tusche an Tiefenkanten, der Glanzpunkt je Fläche ist etwas kräftiger, das Grundlicht heller (Keramik liest sich weiss).
- **Rezepte:** kürzere, kräftigere Beine (aus D2) mit grossen runden Stiefeln; die Faust sitzt um jeden Griff einer Handwaffe (Klinge, Pulsgewehr, neu der Hammer). Waffen am Unterarm (Schrotarm, Schredderfaust) ersetzen die Hand und haben keinen Griff. Schild am Arm gibt es heute bei Null nicht.
- **Puppe im Hangar:** vierfach gebacken (`DOLL_RES`), Tusche, Licht und Kanten mit k mitgewachsen, glatt auf die Grösse im Hangar gezogen statt in ganzen Faktoren hochgezogen. Die Wiki-Bilder der Spielerfigur nehmen die Puppe ohne Vergrösserung.

Tests: Zwei bestehende Tests sind bewusst für Null angepasst: der Naht-Test (`tests/unit/art-bake.test.ts`) vergleicht jetzt mit einem Ganzkörperbild in D2 statt in A (sonst verglich er zwei Auflösungen), der Test der Bildprobe (`tests/unit/art-hires.test.ts`) setzt für Fassung A die Einstellung ausdrücklich. `tests/unit/art-raster.test.ts` (Ausgabe ohne neue Optionen) und die Gegnerbilder bleiben unverändert. Neue Tests für Null in `tests/unit/art-null.test.ts`.

Begründung: Auftrag Teil 1.2 (Zielbild, Abschnitt 6) mit den Bedingungen aus E-071; Messungen in `docs/ROADMAP.md` (Abschnitt «Teil 1.2»).

## E-073 Teil 1.3: Gegner und Mahlwerk in D2, Speicher mit Verkleinerung, Lesbarkeits-Prüfung als Test (21.12.2026)

Teil 1.3 ist gebaut. Die sechs Gegnerarten, ihre Waffen und der Boss Mahlwerk werden in Fassung D2 gebacken wie Null (`CAST_RES` in `src/art/nullres.ts`: runde Rezepte, neue Proportionen, dicke Tusche, weiches Licht, Materialien aus `ROUND_MAKERS`: dunkles Eisen, weisse Keramik, Licht der Zugehörigkeit Ofen-Orange). Drohnen und Mahlwerk sind von Hand gebaute Modelle; sie werden mit `voxAtRes` geglättet auf k = 2 gebracht, Drehpunkte und Andockpunkte wachsen mit. Die Rost-Sprenkel fallen im runden Aussehen weg (auch bei Drohnen und Mahlwerk). Gegenstände und Halle bleiben bei k = 1. Grösse in der Welt, Trefferflächen, Kampf-Regeln und Werte bleiben unverändert.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Speicher: Grenze in MiB statt Seiten, dazu Verkleinerung auf 1,5-fach.** `ENEMY_PAGES = 2` ist ersetzt durch `CAST_MIB` (Gegner 72, Boss 32, Gegenstände und Halle je 4 MiB RGBA der genutzten Seitenhöhen); `npm run art` bricht ab und `tests/unit/art-cast.test.ts` wird rot, wenn eine Gruppe den Rahmen sprengt. Gegner und Mahlwerk werden in D2 (k = 2) gebacken und danach mit einem Flächenfilter auf drei Viertel verkleinert (`CAST_SHRINK`, Auflösung 1,5; Null bleibt 2). Gemessen: ganz in k = 2 wären es 98 + 50 = 148 MiB Textur, mit der Verkleinerung 56,5 + 28,5 = 85 MiB (vorher 39 MiB). Gewählt statt «Gegnerbilder je Zone laden», weil die einzige Zone alle sechs Arten und den Boss braucht: Laden je Zone spart heute im Kampf nichts. Laden je Zone bleibt der Hebel für Version 1.0 (rund 20 Arten). Im echten Massstab ist der Unterschied zwischen 2 und 1,5 kaum zu sehen (am Handy zeigt ein Weltpunkt rund 3 Bildpunkte, ein Bildpunkt der Gegner damit rund 2 statt 1,5).
- **Kantenlicht** (`StackOpts.edge`, `edgeLight` in `src/art/raster.ts`): innen am Umriss werden dunkle Flächen 2 Bildpunkte breit zu hellem Stahl hin aufgehellt, helle Flächen bleiben fast gleich. Gebacken, nie zur Laufzeit; bei Null und den Gegnern. So hebt sich dunkles Eisen vom dunklen Boden ab (der helle Rand um dunkle Figuren zählt, E-068). Die Breite wächst mit der Auflösung (Puppe 4, Gegner vor der Verkleinerung 3).
- **Licht der Zugehörigkeit auch hinten:** Eisen-Rücken (`ferrox`) tragen im runden Aussehen die Teamfarbe in den Auspuffmündungen und der Rückenplatte. Ein Null ganz in Eisen zeigt so auch von hinten Cyan, ein Gegner Orange.
- **Ruhe-Posen** (`src/art/cast/enemy-anims.ts`, nur Bild): Hammer und Pulsgewehr stehen im Stand vom Körper weg, damit sie im Schatten als eigene Form lesbar sind. Nur `idle` (und damit die Grundhaltung beim Laufen des Hammers) ändert sich; Ansagen, Angriffe und ihre Zeiten nicht.
- **Lesbarkeits-Prüfung** (`src/art/legible.ts`): Figuren so zusammengesetzt, wie der Renderer sie zeichnet. Der Test `tests/unit/art-legible.test.ts` misst den Kontrast am Umriss (Median der Leuchtdichte im Tuschband und im Kantenlicht, das bessere zählt) gegen jede Bodenart der Halle, wie das Spiel sie hebt; Grenzwert 1,75:1. Fassung A verfehlt ihn bei 9 von 16 Figuren, D2 erreicht ihn bei allen (kleinster Wert 1,79). Dazu: kein Gegnerbild trägt Cyan, Null trägt Cyan in jedem Bau und jeder geprüften Richtung. Schatten-Bogen: `npm run art:legible` schreibt `media/art/schatten.png` (und `mahlwerk.png`) (jede Figur einfarbig in acht Richtungen, daneben in Farbe auf dem Boden mit dem kleinsten Kontrast).
- **Renderer:** Bilddaten (Punkte, Griffe, Teile von Mahlwerk) bleiben in Bildpunkten; das Manifest nennt je Bildgruppe die Auflösung (`res`: `e`, `w`, `b` = 1,5), der Renderer zeichnet mit `castInv` und rechnet die Punkte mit dem Massstab des Bilds um (`foeview`, `bossview`, Abriss-Flug, Trümmer).

Begründung: Auftrag Teil 1.3 (Zielbild R8, Abschnitt 6) mit der Pflicht aus E-071 (Seitengrenze, Speicher am Handy); Messungen in `docs/ROADMAP.md` (Abschnitt «Teil 1.3»).

## E-074 Worker-Paket unter der Grenze: verlustfreies WebP, gleiche Bilder teilen sich einen Platz, Paket auf drei Worker verteilt (21.12.2026)

Seit Teil 1.3 war `dist/` 28 MB gross, das Worker-Paket gzip 22638 KiB (Grenze eines Worker-Skripts: 10 MiB gzip). Gewählt, in dieser Reihenfolge (alles nur Ausliefern und Verpacken, kein Bild ändert sich):

- **WebP statt PNG für `look<N>` und `cast<N>`** (`scripts/png.ts`: `encodeWebp`, mit `sharp` als Entwicklungs-Abhängigkeit): verlustfrei (`lossless`, `exact`), Bildpunkte bleiben gleich, auch die Farbe unter Alpha 0. Etwa 40 % kleiner als das PNG (cast0: 2,94 auf 1,72 MB Probe; Seiten cast0 bis cast5 gesamt 12,7 MB). Der Atlas der Effekte (`atlas0.png`) bleibt PNG (0,46 MB). Phaser und der Browser lesen WebP ohne Änderung am Lader, weil die Dateinamen aus `cast.json` und `look.json` kommen.
- **Gleiche Bilder teilen sich einen Platz** (`packCast`): in der Besetzung sind 1644 von 8062 Bildern (19 % der Fläche) bildpunktgleich zu einem anderen (z. B. gespiegelte oder wiederholte Posen). Sie zeigen auf dasselbe Rechteck, nur der Ankerpunkt bleibt je Name. Das spart auch Speicher am Handy: sieben Seiten wurden sechs.
- **Drei Worker statt einem** (`scripts/cf-embed.mjs`, `scripts/cf-deploy.mjs`): nach den zwei Schritten blieb das Paket bei gzip 14662 KiB, verlustfrei geht es nicht weiter (Probe mit fast verlustfreier Stufe: nur 14 % mehr, und nicht pixelgleich). Das Skript verteilt die Dateien nach gepackter Grösse: Haupt-Worker (Seite, Skripte, kleine Bilder) bis 6 MiB, der Rest auf Teil-Worker `chrome-reaver-s1`, `-s2` (je höchstens 6 MiB). Der Haupt-Worker leitet deren Pfade per Service-Binding weiter (Pfad, Cache-Kopf und ETag kommen unverändert vom Teil-Worker). `npm run deploy` rollt erst die Teile aus, zuletzt den Haupt-Worker.
- **Nicht gewählt:** Gegnerbilder beim Start backen (Backzeit der Besetzung rund 120 s auf dem Build-Rechner, am Handy untragbar); kürzere Schlüssel in den JSON-Dateien (gzip packt sie schon auf einen Bruchteil, Gewinn klein).

Messung (`wrangler deploy --dry-run`, gzip): Haupt-Worker 5771 KiB, Teil 1 4879 KiB, Teil 2 4011 KiB, jeder weit unter 10 MiB (Ziel unter 8 MiB je Worker erfüllt); vorher ein Worker mit 22638 KiB. Ladezeit am Handy: der Spieler lädt dieselben Pfade, jetzt etwa 40 % weniger Bytes für die Bilder. Der Sprung über den Teil-Worker kostet im selben Rechenzentrum nur einen internen Aufruf.

Begründung: Auftrag des Orchestrators (Paket unter die Grenze, ohne sichtbare Änderung und ohne schlechtere Ladezeit). Hinweis für das Ausrollen: beim ersten Mal entstehen zwei neue Worker `chrome-reaver-s1` und `-s2`; die Cache-Version in `public/sw.js` vorher hochzählen (neue Dateinamen `*.webp`).

## E-075 Teil 2.1: zwei Hand-Plätze, die Faust als Familie mit vier Fähigkeiten, Tasten je Hand (21.12.2026)

Teil 2.1 ist gebaut (Entwurf `docs/plan/paket2-design.md`, von einer zweiten Sicht geprüft). Spielstand Version 3: statt der Plätze `melee` und `ranged` zwei Hand-Plätze `handR` und `handL`; `migrate()` legt die alte Nahkampfwaffe rechts, die alte Fernkampfwaffe links ab (Test). Jede Waffe passt in jede Hand; eine leere Hand schlägt als Faust. Die Tasten bleiben `attack` (rechte Hand) und `fire` (linke Hand); die Welt übersetzt sie nach den Waffen in den Händen (`src/core/combat/hands.ts`), der Bau von heute bleibt unverändert (Simulation gleich).

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Jede Familie trägt in Paket 2 vier Fähigkeiten**, die Faust bekommt vier neue (Raketenstoss, Bodenschlag, Schockballen, Faustwirbel). Mit drei hätte «Faust und Faust» eine doppelte oder leere Taste. Trägt die zweite Hand eine Fähigkeit der ersten, nimmt sie die nächste freie der Familie (R5).
- **Die Faust nimmt den Faktor des Arm-Teils** (wie jede Waffe heute aus Stufe, Güte und Rang); ohne Arm-Teil die Faust des Rahmens (Stufe 1, Güte 50). Werte: Treffer 8, Kette 1,4 s, Haltung x1,2, Wucht; knapp unter der Klinge. Die Faust ist kein Fund und nie im Lager.
- **Stammhände:** Nahkampf rechts, Fernkampf links, wie das Bild heute. Ein Fund geht in die Hand mit derselben Art, sonst in eine leere Hand. Die Wahl der Hand im Hangar kommt mit 2.2; bis dahin `?play&hands=blade,blade` (frischer Stand, nie gespeichert).
- **Zwei Fernkampfwaffen** feuern in 2.1 abwechselnd (die zuletzt gedrückte, jede mit eigener Abklingzeit); unabhängiges Feuern zugleich kommt mit 2.2. Der Abriss geht auch ohne Nahkampfwaffe.
- **Gespiegelte Bildsätze** (gemessen): ein gespiegelter Satz kostet so viel wie sein Vorbild, Spiegeln rund 1 %; teuerster Fall zwei Hämmer mit rund +0,7 s bis zum ersten Bild bei Drossel 4x und +14,7 MiB; eine Pose mit zwei Fernkampfwaffen +0,5 s und +3,9 MiB. Teil 2.2 spiegelt nur, was ein Bau braucht.

Begründung: Auftrag Teil 2.1 (Zielbild R1, R2, R5, Abschnitt 6).


## E-076 Teil 2.2: jede Waffe in jeder Hand, gespiegelt beim Backen, Hammer einhändig, zwei Fernkampfwaffen zugleich (21.12.2026)

Teil 2.2 ist gebaut (Entwurf `docs/plan/paket2-design.md`, Abschnitt 7 und 10). Das Aussehen kennt keine Nahkampf- und Fernkampfwaffe mehr, sondern zwei Hände (`BodyLook.handR`, `handL`, `ART_VERSION` 3). Jede Hand hat ihren Haltungssatz (`stanceOf` in `src/art/bake.ts`): eine Nahkampfwaffe oder die leere Hand schlägt mit dem Satz ihrer Klasse, für die linke Hand gespiegelt (`melee:1h@L`, `melee:fist@L`); eine Fernkampfwaffe zielt mit dem Satz ihrer Klasse, für die rechte Hand gespiegelt (`ranged:gun1h@R`); zwei Fernkampfwaffen teilen den Satz `ranged:dual` (beide Arme zielen). Gespiegelt wird beim Backen: der Bau mit getauschten Händen wird posiert, dann werden die Voxel an der Mittelebene der Figur gespiegelt (`mirrorPosed` in `src/art/figure.ts`), erst danach gerastert; das Licht kommt so aus derselben Richtung wie immer. Die Griffe werden aus der gespiegelten Pose gelesen und in derselben Reihenfolge ausgegeben (rechte Hand zuerst). Die Faust um den Griff gehört zum Waffenbild und wird mitgespiegelt, die leere Hand zeigt die runde Faust des Arm-Teils. Beide Hände halten ihre Waffe immer in der Hand; im Abriss nimmt das Teil die linke Hand, deren Waffe geht auf den Rücken.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Der Hammer ist einhändig und schwingt mit dem Satz der Klinge** (Haltungsklasse `1h`). Sein Gewicht steckt in seinen Hieben (langsamere Schritte, mehr Haltung, Wucht), nicht in eigenen Bildern. Der Satz `melee:2h` fällt weg, Hammer und Klinge teilen sich alle Körpersätze; zwei Hämmer kosten so viel wie zwei Klingen. Gewählt statt «eigene Einhand-Hammer-Bilder», weil diese je Hand einen weiteren Satz gekostet hätten (rund +6 MiB und +0,6 s je Bau) und die Hiebe der Klinge den Hammer schon tragen (Wucht kommt aus Zeitlupe, Treffer-Stopp und Klang). Gegner mit Hammer behalten ihre beidhändigen Bilder (eigene Besetzung).
- **Waffenbilder werden nicht gespiegelt gebacken**, nur ihre Lage: alle Handwaffen sind seitlich gleich gebaut, ein gespiegeltes Waffenbild wäre bildgleich. Gespart: je Bau bis zu zwei Waffensätze.
- **Zwei Fernkampfwaffen feuern zugleich**, jede mit eigener Abklingzeit und Streuung (`Player.gunCd`, `gunBloom`, `fireMask`). Beide gehalten feuert jede mit 0,6-fachem Tempo (`DUAL_FIRE` in `src/data/balance.ts`, zusammen 1,2-mal eine Waffe), damit beide halten eine Wahl zweier Wirkungen ist, nicht doppelter Schaden; die Mündungen liegen 4 px links und rechts der Ziellinie. Die Zahl prüft die Simulation der fünf Bauten in Teil 2.3. Der Bau von heute ist bildpunktgleich (die Simulation gibt dieselben Zahlen wie vorher).
- **Bedienung:** Die Tasten bleiben `attack` (rechte Hand) und `fire` (linke Hand). Am Touch zeigen die zwei grossen Knöpfe das Zeichen ihrer Waffe (Klinge, Faust, Fadenkreuz), der Ladungsring sitzt auf dem Knopf der Fernkampfhand; keine neue Bedienfläche. Mit Tastatur und Gamepad stehen zwei Hand-Felder mit Zeichen und Taste links neben den Fähigkeiten. Der Abriss-Hinweis zeigt die Taste der ersten Nahkampfhand, bei zwei Fernkampfwaffen die Taste Interagieren.
- **Hangar:** Statt der Plätze Nahkampf- und Fernkampfwaffe stehen die zwei Hände in der Liste; eine Hand zeigt alle Waffen, die Karte legt eine Waffe in die rechte oder linke Hand oder leert ihre Hand (Faust). Im Feldtausch bietet die Vergleichskarte beide Hände an (die Hand mit derselben Art zuerst); das schnelle Anlegen nimmt diese Hand. Der Hangar stösst das Backen des Baus an, damit beide Hände vor dem ersten Raum stehen.

Messung (Node, dieser Rechner, ein warmer Lauf je Satz; Faktor zu Chromium mit Drossel 4x rund 4,9, Teil 1.2): siehe `docs/ROADMAP.md`, Abschnitt «Teil 2.2».

Begründung: Auftrag Teil 2.2 (Zielbild R1, R2, R3 «zwei Fernkampfwaffen feuern unabhängig», R8 «gespiegelt beim Backen, nie als umgeklapptes Bild»).

## E-077 Spieltest 21.12.2026 am iPhone: Ziel-Linien der Gegner aus, Licht um Null weich (21.12.2026)

**Spieltest (Besitzer, iPhone quer, Stand `cb2c178`, Teil 1.2), wörtlich:** «Die Roten Indikatoren der Gegner nerven das muss ich nie sehen ausweichen ist intuitiv aber aktuell ist schiessen und so immer auto target das mag ich nicht» und «Dann mein Held hat komischen graubox 4eck wo lichtmässig wie mitleuft also schatten». Auf seinen Bildern: rote Linien quer durch den Raum (die Warnflächen der Schützen und Rammer), um Null ein heller, eckiger Kasten, der mitläuft. Das Zielen von Hand kommt in einer eigenen Sitzung.

Gewählt (nach E-070 als Annahme der Bau-Sitzung; der Besitzer kann jede ändern):
- **Ziel-Linien standardmässig aus.** Die Linien-Warnung gewöhnlicher Gegner (Pulsgewehr-Salve, Rammstoss, Schnitt im Sprint, Laser: Form 1) wird nicht mehr als Streifen durch den Raum gezeichnet. Statt dessen blitzt der Gegner in den letzten 0,35 s vor dem Schuss an der Mündung auf: ein wachsender Punkt mit kurzem Strich in Schussrichtung (höchstens rund 9 Welt-Bildpunkte), die letzten 0,1 s weiss flackernd (`aimFlash` in `src/render/renderer.ts`). Dazu leuchtet der Gegner beim Ausholen wie bisher auf. Kreise und Kegel (Nahkampf, Bomben) und alle Warnungen der Bosse bleiben, sie zeigen eine Fläche, keine Linie quer durch den Raum. Die Logik ändert sich nicht: die Warnfläche lebt weiter, Bot und Simulation lesen sie wie bisher.
- **Einstellung «Ziel-Linien der Gegner»** (aus/an) unter Barrierefreiheit, Deutsch und Englisch über `t()`. Einstellungen Version 5 (`aimLines`, Standard aus, `migrateSettings`, Test in `tests/unit/save.test.ts`).
- **Der graue Kasten** kam aus der Lichtkarte: das Spiel läuft mit `smoothPixelArt` (Phaser 4), und das galt auch für die Licht- und Scheinkarte. Sie hat die halbe (hoch, mittel) oder ein Viertel (niedrig) der Auflösung und wird 2- bis 5-fach aufgezogen; mit `smoothPixelArt` wird sie in Blöcken abgetastet statt verlaufen, das helle Licht um Null zeigt so Treppen und harte Kanten. Beide Karten tasten jetzt bilinear ab (`setSmoothPixelArt(false)`, `LINEAR`), auf allen drei Stufen. Belegt mit Bildern 844x390, dreifache Pixeldichte, `q=medium` und `q=low`, vorher und nachher; Browser-Test in `tests/e2e/polish.spec.ts`.
- **Die «Mittelkonsole» (Nachtrag, wörtlich: «Dann die mittelkonsole oder so da denkt man ist irgendwas zum aktivieren oder so aber es gibt keine aktionstaste»):** Der Block mitten im Raum ist der Vorrats-Container des Vorratsraums (oranges Schlosslicht, gelb-schwarze Streifen, Ring am Boden). Er ist bedienbar (Interagieren öffnet ihn, darin liegt die Belohnung des Raums), aber am Touch zeigte sich die Aufheben-Taste nur bei Funden und Abriss-Gegnern, nie beim Container: am Handy war die Belohnung unerreichbar. Die Annahme des Orchestrators (Licht und Ring weg, reine Kulisse) hätte den Raum leer gemacht; gewählt ist darum das Gegenteil: in Reichweite des geschlossenen Containers erscheint am Touch die Aufheben-Taste (`Session.containerNear`), auf jedem Gerät steht der Hinweis «Vorrat öffnen» mit der Taste des Geräts (Tastatur, Gamepad) bzw. «Aufheben-Knopf: Vorrat öffnen» am Touch. Licht und Ring bleiben, weil sie jetzt die Wahrheit sagen. Die anderen Kulissen geprüft: Säulen, Kisten, Kühltanks und Schrotthaufen tragen keine Leuchtfelder oder Ringe zum Bedienen (Tanks und Kisten sind zerstörbare Deckung), Türen öffnen sich durch Hineinstellen (Füllring), Landeringe der Kapseln und Pressen sind Warnungen. Browser-Test in `tests/e2e/polish.spec.ts`.
- **Röntgen-Silhouette** (Nachtrag des Orchestrators zu den Bildern des Besitzers: ein grosser türkiser Fleck, der nervt): Sie kopierte nur das Bild des Oberkörpers, ohne dessen Massstab (Fassung D2 wird zweifach gebacken und halb gezeichnet), und war eine gefüllte Fläche. Neu (`src/render/xray.ts`): alle Körperbilder des Bilds (Beine, Rücken, Oberkörper, Waffen) in ihrem Massstab, flach türkis in eine kleine Textur in dreifacher Auflösung, nach acht Seiten versetzt, dann radiert die Figur selbst ihre Innenfläche weg: ein dünner Umriss um die ganze Figur. Sie zeigt sich nur noch, wenn Null wirklich verdeckt ist: eine hohe Kulisse oder Wand, die vor ihm gezeichnet wird, muss an mindestens zwei von vier Punkten seines Körpers (Kopf bis Hüfte) eigene deckende Bildpunkte haben (Alpha-Maske je Bildausschnitt, einmal gelesen); neben einer Wand oder vor der hinteren Wand zählt das nicht mehr. Bilder vorher und nachher (hinter einer Säule, an der Seitenwand, an der hinteren Wand, frei); Browser-Test in `tests/e2e/polish.spec.ts`.
- **Nachtrag: das Viereck um Null, zweiter Teil** (Spieltest des Besitzers am selben Tag, iPhone Safari quer, wörtlich: «Dort wo ich violett eingezeichnet habe sieht man immer wie ein viereck das mitläuft unschöne Schattierungen. Wie wenn der held in einem png läuft checkst was ich meine? Die gegner haben das lustigerweise nicht.»; Bild `media/feedback/2026-12-21-viereck-um-null.jpg`). Das Abtasten war behoben, ein Rest blieb. Gemessen mit Differenzbildern (Bild mit minus Bild ohne Nulls Lichtstempel, Figur ausgeblendet, Spielschleife angehalten) bei 844x390 Touch auf allen drei Stufen: auf `high` und `medium` machte Nulls Licht ein scharf begrenztes Quadrat um seine Füsse **dunkler** (bis 14 von 255 Helligkeitsstufen), auf `low` nicht. Ursache war die Scheinkarte (`glowmap`, nur `high` und `medium`): Sie begann jedes Bild durchsichtig (`clear()`), und Phasers ADD ist `(ONE, DST_ALPHA)`. Jeder Stempel rechnet darum «neu = Stempel + alt × Deckkraft von alt», auf der ganzen quadratischen Fläche des Stempels, auch in seinen leeren Ecken. Wo der Schein der Raumlichter halbdurchsichtig lag, schnitt Nulls Licht ein dunkleres Viereck mit harten Kanten heraus und trug es mit. Gegner haben kein eigenes Licht, darum hatten sie es nicht; dieselbe Rechnung machte auch die Überlappungen der Raumlichter eckig. Mit iOS hat es nichts zu tun: Mischen ist feste Hardware-Rechnung, keine Shader-Präzision (`mediump`), und es zeigt sich ebenso unter SwiftShader; am iPhone fällt es auf dem dunklen Boden nur stärker auf. Fix in `src/render/renderer.ts`: die Scheinkarte beginnt jedes Bild deckend schwarz (`clear().fill(0x000000, 1)`). Mit Deckkraft 1 überall addiert ADD wirklich, Schwarz fügt der Szene nichts hinzu. Die Lichtkarte war nie betroffen (sie beginnt deckend in der Grundhelligkeit). Folge: Wo Raumlichter sich überlappen, scheint es so stark, wie es gedacht war; das Bild ist auf `high` und `medium` im Mittel etwa 8 % heller (gemessener Mittelwert 31,5 bis 31,7 → 34,1 bis 34,2), `low` unverändert. Belege: `media/shots/fix-viereck/` (vorher und nachher je Stufe: ganzes Bild, vergrösserter Ausschnitt mit Kontrast, Lichtanteil von Null). Browser-Test in `tests/e2e/polish.spec.ts`: Nulls Licht darf auf dem Schirm nirgends abdunkeln, auf Licht- und Scheinkarte kein Texel Licht verlieren, und in den Ecken seines Stempel-Quadrats darf sich auf der Scheinkarte nichts ändern (vorher: −14 auf dem Schirm, −255 auf der Karte; nachher 0).

Begründung: Sein Satz «ausweichen ist intuitiv»: die Linien kosten Ruhe im Bild und sagen ihm nichts, was er nicht schon liest. Ein kleines Zeichen am Gegner hält das Ausweichen fair, ohne den Raum zu durchschneiden. Wer die Linien will, schaltet sie ein.

## E-078 Düsenflug: Ausweichen halten = fliegen, Schubstrahl je Düsenart (21.12.2026)

**Wunsch des Besitzers (21.12.2026, über den Orchestrator), wörtlich:** «Ich will asap fliegen und springen können.» Davor: «Fliegen kurzstrecke, springen, Schild equippen, ausbrechen!» Nachträge: «[Name eines Comic-Helden] jetpack mässig» (Name hier weggelassen, Regel gegen fremde Marken) und «mit schub effekt also rauch oder dampf oder sog muss sehbar sein feuer muss an den gegner brennen erzeugen blitzen schockt sie taser mässig und und und».

Gewählt (nach E-070 als Annahme der Bau-Sitzung; der Besitzer kann jede ändern):
- **Kein neuer Knopf.** Teil 2.4 plant vier Knöpfe am Handy. Der Ausweichen-Knopf (Taste, Gamepad, Touch) hat zwei Wirkungen: Tippen weicht aus wie bisher, Halten (ab 0,2 s, `JET.holdT`) zündet die Düsen. Das Ausweichen startet weiter sofort beim Druck, der Flug kostet dem Perfekt-Ausweichen also keine Reaktionszeit: ein gehaltener Druck weicht zuerst aus und hebt dann ab (ohne freie Dash-Ladung hebt er direkt ab). Ein Start je Halten.
- **Echter Flug statt Hüpfer** (Nachtrag «[Name eines Comic-Helden] jetpack mässig» (Name hier weggelassen, Regel gegen fremde Marken), nur die Mechanik, kein fremder Look): Solange gehalten und Balken übrig, schwebt Null in 18 px Höhe (rund eine Figurenhöhe im Bild) und fliegt frei mit dem Stick, mit 1,25-fachem Lauftempo und etwas Trägheit. Der volle Balken trägt rund 2,6 s. Loslassen oder leer: Null sinkt und landet mit Aufschlag. Hieb geht in der Luft (Null bleibt dabei in der Höhe, Halten des Hiebs = Stampfer), Feuer ebenso. In der Luft gelten Kisten und Abgründe nicht als Wand, hohe Wände, Säulen und Türen schon (`Level.collide(..., flying)`). Förderbänder, Pressen und Nahkampf am Boden treffen in der Schwebehöhe nicht, **Geschosse schon** (sie treffen bis 20 px): der Flug ist Bewegung, keine Unverwundbarkeit.
- **Schubstrahl wirkt** (Nachtrag 2): unter und hinter Null ein Strahl aus dem Rücken mit weissem Kern, Rauch oder Dampf steigt vom Boden auf, der Boden wird kurz angesengt. Gegner im Strahl bekommen im Takt Schaden und einen Zustand, über die vorhandenen Zustände und `applyDamage`. Die Art kommt aus dem Rückenteil, als Tabelle `src/data/jets.ts`:
  - **Thermisch** (Standard ohne Rückenteil): Feuerstrahl, löst Brand aus. Landung: Feuerring.
  - **Elektro** (Rücken von Nivex): Blitzbögen zu den zwei nächsten Gegnern wie ein Taser, löst Schock aus. Landung: Entladung. Höchstens 3 Bögen-Salven je Sekunde (Takt 0,34 s), mit «Bewegung reduzieren» dünner und kürzer.
  - **Kinetisch** (Rücken von Ferrox): Druckwelle stösst Gegner weg (negativer Wert = Sog, in der Tabelle vorbereitet), Druckringe am Boden. Landung: starker Stoss.
  - **Frost** und **Korrosiv** stehen in der Tabelle (Frost, Korrosion), mit schlichter Optik, noch ohne Quelle.
- **Leitsatz:** Wer einem Gegner den Rücken abreisst, bekommt seine Düsenart (bis zum nächsten Raum, Anzeige «Düse: Blitz»). Jeder Abriss füllt ausserdem den Düsen-Balken ganz.
- **Balken:** 100, sinkt im Flug um 38 je Sekunde, füllt sich ohne Flug mit 14 je Sekunde; Start ab 15. Anzeige neben den Dash-Ladungen, hell, sobald ein Start möglich ist. Zahlen in `JET` (`src/data/balance.ts`).
- **Vorbereitet, nicht ausgebaut:** Wert `jetPower` im Bau (Gruppe Bewegung, Standard 100 %, 50 bis 200 %) verlängert den Flug und erhöht das Tempo. Später geben ihn Beine und Rücken von Gegnern.
- **Bot:** benutzt den Flug nicht. Simulation unverändert.
- **Optik aus Code**, im eigenen Stil (Strahl mit weissem Kern in den Farben der Art), keine fremden Rüstungen oder Handstrahler. Der Schatten wird mit der Höhe kleiner (gab es schon). Der Dauerstrahl hält das Partikel-Budget klein (auf der niedrigen Stufe jedes zweite Bild), damit Treffer und Landung Platz haben.

Begründung: Fliegen ohne neuen Knopf hält die vier Knöpfe von Teil 2.4 und lehrt sich selbst («Tippen = schnell, Halten = gross»). Der Strahl als Waffe macht den Flug zum Angriff, und die Düsenart aus dem Rücken bindet ihn an den Leitsatz. Offen: «Schild equippen, ausbrechen» (eigene Sitzung).

## E-079 Teil 2.3: Kette über beide Hände mit Handwechsel, Ladung für jedes Paar, Schlitzer mit zwei Klingen, Bot mit fünf Bauten (21.12.2026)

Teil 2.3 ist gebaut (Entwurf `docs/plan/paket2-design.md`, Abschnitt 11). Damit ist das Muss von Paket 2 gebaut (Teil 2.4 Einfache Steuerung folgt nach dem Spieltest, `docs/plan/TEIL-2.4.md`). Die Werte der fünf Bauten stehen in `docs/BALANCE.md` (Abschnitt «Fünf Bauten») und in `docs/ROADMAP.md` (Abschnitt «Teil 2.3»). Nichts Neues an Hangar, Lager, Seltenheit, Güte, Rang oder Zerlegen; kein neuer Spielstand.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Handwechsel (R3):** Ein Hieb aus der anderen Hand als der vorige läuft mit 0,8-facher Schrittzeit (`HAND_SWAP.tempo`), nur in einer laufenden Kette. Gewählt statt mehr Schaden oder mehr Ladung, weil Tempo die Kette über beide Hände selbst belohnt (links, rechts, links fühlt sich schneller an) und keine zweite Zahl in Schaden und Ladung braucht. Ein kleiner Ring auf der Seite der neuen Hand und ein heller Luftzug zeigen den Wechsel. **Puffer je Hand:** Kommt ein Druck der anderen Hand, während ein Druck noch im Puffer wartet, folgt er als nächster Hieb (rechts, links schnell in einem Hieb ergibt zwei Hiebe); ein Dash verwirft ihn.
- **Ladung für jedes Paar (R4):** Normale Schüsse aus der Fernkampf-Haltung laden beim ersten Treffer eines Schusses wenig (`CHARGE_R4.shotPerSec` = 6 je Sekunde Feuer, also 6 / Tempo je Schuss; Schüsse aus der Schulter nie). Ein **voll aufgezogener** schwerer Hieb (0,8 s gehalten) bei GELADEN entlädt (geladener schwerer Hieb): Kosten 50, Schaden 2,5-fach, Haltung 1,6-fach, Signal ENTLADEN beim ersten, LEER, wenn ohne Fernkampfwaffe weniger als ein Hieb bleibt. Volles Aufziehen gewählt, weil ein beiläufiger schwerer Hieb sonst beim Halten beider Tasten entlud und reiner Nahkampf im Bau von heute fast den Zyklus erreichte (gemessen: 3 % statt 15 %). Ohne Fernkampfwaffe dauert GELADEN, bis weniger als ein Hieb in der Leiste ist.
- **`DUAL_FIRE.rate` 0,5 statt 0,6:** Mit 0,6 war beide Tasten halten mit zwei Fernkampfwaffen schneller als der Zyklus (eine Waffe nach Lage), mit 0,5 nicht mehr. Zwei gehaltene Fernkampfwaffen sind damit zwei Wirkungen mit zusammen dem Tempo einer Waffe.
- **Faust Treffer 9,5 statt 8:** Faust und Faust lag 18 % unter zwei Klingen (`kitPower`) und brauchte 612 s; jetzt knapp unter zwei Klingen (Test). Die Faust-Fähigkeiten nehmen den Treffer mit; ihre eigenen Werte bleiben.
- **Ein Gegner mit zwei Nahkampfwaffen:** der Schlitzer in Ferrox mit einer Klinge in jeder Hand (Variante 4, eine Ausrüstung, keine neue Art; Gewicht 4 gegen 10 der einen Klinge, `DUAL_WEAR`). Er schlägt einen Wirbel aus vier Hieben (`ENEMY_ATK.blade2`); der Abriss des Waffenarms nimmt beide Klingen, beide fallen (Leitsatz). Die linke Klinge ist ins Körperbild gebacken, die rechte bleibt ein eigenes Bild wie bisher; nur eine Variante, damit der Bildspeicher der Gegner im Rahmen bleibt.
- **Bot und Simulation:** Der Bot denkt in Rollen (Nahkampfkette, Feuer) und legt sie auf die Hand-Tasten (`toHands`, Umkehrung von `routeHands`): zwei Nahkampfwaffen wechseln bei jedem Hieb die Hand, zwei Fernkampfwaffen feuern nach Abstand (Schrotarm nah), ohne Nahkampfhand liegt der Abriss auf Interagieren. Ein Bau ohne Fernkampfwaffe entlädt mit geladenen schweren Hieben. In der Simulation behält der Bot seinen Bau (eine Waffe nur als Verbesserung derselben Familie in derselben Hand). «Zweimal dieselbe Waffe» ist zweimal Klinge. `kitPower` rechnet je Hand (zwei Nahkampfhände mit Handwechsel, zwei Fernkampfwaffen zugleich, wenn das mehr bringt), die Waffenzeilen der Vergleichskarte zeigen die Waffe der gewählten Hand.
- **Fehler im Bot behoben:** ohne Nahkampfhand feuerte er aus der Nähe nicht mehr (er wartete auf einen Abriss), und ein Abriss auf Interagieren hätte einen Fund angelegt.

Ergebnis (Durchschnitt, `npm run sim`): Faktor der fünf Bauten 1,43 (Ziel höchstens 1,4: offener Punkt für Paket 6 in `docs/ROADMAP.md`); beide Tasten halten ist in keinem der fünf Bauten schneller als der Zyklus. Im Bau von heute sind zwei bisher verfehlte Ziele erfüllt (Ladeschüsse und Fernkampf-Fähigkeiten 26 %, Nahkampf gegen Fernkampf Faktor 1,3).

Begründung: Auftrag Teil 2.3 (Zielbild R1 bis R4, Abschnitt 6), offene Punkte aus Teil 2.2 (Entwurf Abschnitt 9 und 10).

## E-080 Teil 2.4: einfache Steuerung mit vier Knöpfen, Zielen von Hand, Abriss-Wahl, Wegweiser, Autopilot (21.12.2026)

Teil 2.4 ist gebaut (Auftrag `docs/plan/TEIL-2.4.md`, Grund: Spieltest des Besitzers am 21.12.2026: «Schiessen ist immer Auto-Target, das mag ich nicht», «Hoch oder tief schlagen versteht nicht mal ich als Entwickler», «Muss alles intuitiver sein»). Der Düsenflug (E-078) bleibt: Ausweichen tippen weicht aus, halten fliegt. Neu im Spielstand sind nur Einstellungen (Version 6, `migrateSettings` getestet).

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Vier Knöpfe am Handy:** Hieb, Feuer, Ausweichen und **ein** Fähigkeiten-Knopf. Auf ihm liegt die Fähigkeit, die du im Pausenmenü wählst («Fähigkeit am Knopf», gemerkt als Einstellung `touchAbility`, Standard Platz 1). Die anderen drei Fähigkeiten liegen bis zum Rad (Paket 3, `docs/plan/RINGMENU.md`) in dieser Wahl. Interagieren, Ult und Pause bleiben Knöpfe, die nur bei Bedarf erscheinen; sie zählen nicht zu den vier. Tastatur und Gamepad behalten alle vier Fähigkeiten-Tasten.
- **Keine Wischgeste mehr:** Wischen auf Hieb (hoch, tief) und auf Feuer (nächstes Ziel) sind weg. Der Aufwärtshieb kommt aus der Kette (Hieb halten, während Schritt 3 bis 5 läuft), der Stampfer aus der Luft (halten oder nach dem letzten Lufthieb). Die eigenen Tasten für Aufwärtshieb und Stampfer an der Tastatur bleiben, denn sie sind Tasten und keine Gesten.
- **Feuer zielt von Hand:** Tippen oder Halten schiesst in Blickrichtung (Laufrichtung, im Stand die letzte Richtung). Ziehen auf dem Feuer-Knopf wirkt wie ein zweiter Stick, und das Zeichen im Knopf folgt dem Finger. Ohne Zeiger (Touch, Gamepad) zieht eine kleine Zielhilfe höchstens 0,175 rad, also etwa 10 Grad (`AIM_ASSIST.small`). Die Maus zielt wie bisher mit dem Zeiger, das Gamepad mit dem rechten Stick. Auch eine getippte Fähigkeit wirkt in Blickrichtung.
- **Auto-Hilfsziel als Einstellung:** Das alte Verhalten (Einrasten auf ein Ziel, weisse Klammern, getippte Fähigkeit auf das Ziel) liegt hinter der neuen Einstellung «Auto-Hilfsziel». Sie ist standardmässig aus und ist für die Barrierefreiheit gedacht. Der Regler «Zielhilfe» bleibt und wirkt weiter auf den Nahkampf und den Abriss. **Auto-Feuer** bleibt aus. Ohne Auto-Hilfsziel schiesst es, wenn ein Gegner im kleinen Kegel vor dir steht.
- **Bot und Simulation behalten ihre Werte:** Die Welt startet mit dem alten breiten Hilfsziel und ohne Abriss-Wahl (`World.autoTarget = true`, `tearPick = false`). Nur die Szene schaltet für einen Menschen um (`RunScene.controls`). So bleiben die Zahlen von `npm run sim` und `docs/BALANCE.md` vergleichbar (gemessen: unverändert).
- **Abriss-Wahl bei jedem Finisher mit mindestens zwei getragenen Teilen:** Das gilt für normale Gegner und für Elite. Bosse behalten ihren Schwachpunkt. Gegner, die nichts tragen (Rammer, Reparatur-Drohne) oder nur ein Teil (Kamikaze), reissen wie bisher. Die Welt läuft in Zeitlupe (0,15), die Gegner stehen ohnehin still. 2 bis 3 grosse Karten zeigen Bild, Name und Seltenheit der Teile. Du wählst so:
  - am Handy: Karte antippen;
  - mit Stick oder Pfeiltasten: Markierung links und rechts, dann Hieb, Feuer oder Interagieren drücken;
  - direkt: die Tasten der Fähigkeiten 1 bis 3 (Q, E, R oder Y, B, LB).
  Ohne Wahl reisst nach 2 s Echtzeit das erste Teil der Liste ab (Waffe zuerst, `TEAR_PICK`). Genau das gewählte Teil geht ab, sein Gegenstand fällt, und sonst fällt nichts. Die zweite Waffe fällt nur mit dem Waffenarm. Ein abgerissener Rücken gibt wie bisher die Düsenart.
- **Wegweiser:** Drei blaue Pfeile am Boden vor Null (der erste 30 px vor der Figur, damit sie ihn nicht verdeckt) zeigen den kürzesten Weg zur nächsten offenen Ausgangstür, sobald der Raum frei ist. Sie folgen dem Weg um Hindernisse und verschwinden eine Kachel vor der Tür. Blau (`GUIDE_COL`) und nicht Cyan, weil Cyan der Spielerfigur gehört. Den Weg rechnet das BFS-Flow-Field in `src/core/nav.ts`, aus dem Bot herausgelöst; der Bot läuft unverändert darüber, und 3b.4 kann es wiederverwenden. Die Einstellung «Wegweiser» ist standardmässig an.
- **Autopilot:** Ein Schalter im Pausenmenü und in den Einstellungen schaltet den bestehenden Bot ein und aus. Er ist standardmässig aus und wird als Einstellung gemerkt. Solange er aus dem Menü läuft, steht oben in der Mitte deutlich «Autopilot». `?bot` (Tests, Trailer) zeigt das Schild nicht.
- **Offener Punkt (Bild):** Die Körperbilder der Gegner sind nach der Zahl der Abrisse gebacken (0, 1, 2) und nicht je Teil. Reisst du einer Elite zuerst den Kopf ab, zeigt ihr Körper danach den fehlenden Waffenarm. Das fliegende Teil, die Teil-Leiste über dem Gegner und die Beute stimmen. Behoben wird das mit dem nächsten Bilder-Durchgang (Masken je Teil), eingetragen in `docs/ROADMAP.md`.

Damit gilt der Satz zum Twin-Stick im Auftrag (`docs/AUFTRAG.md`: Zielhilfe auf Touch, Wahl durch Wischen) nicht mehr; Grund ist der Spieltest.

Fremdentest: Der Plan für 2 bis 3 Personen zu je 10 Minuten steht in `docs/plan/FREMDENTEST.md`.

Begründung: Auftrag Teil 2.4, Spieltest des Besitzers am 21.12.2026.

## E-081 Teil 3.1a: Umbau-Entwurf Paket 3 und feste Einheiten statt Seltenheit (21.12.2026)

Auftrag: Teil 3.1 nach `docs/ZIELBILD-2027.md`, Abschnitt 6, über den Orchestrator (Sätze des Besitzers: «Mach mir mein Spiel fertig», «Triff Annahmen»). Schritt 1 ist der Umbau-Entwurf `docs/plan/UMBAU-PAKET-3.md` (ersetzt den Namen `paket3-design.md` der Vorlage), Schritt 2 der kleinste spielbare Schritt daraus: **3.1a Feste Einheiten**. Teil 3.1 hat damit zwei Sitzungen (3.1a, 3.1b), wie das Zielbild erlaubt.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **22 feste Einheiten** (`src/data/units.ts`), gebaut aus den vorhandenen Grundformen und den zwei Herstellern: zwei Start-Waffen (Prototyp-Klinge, Prototyp-Puls), acht getragene Waffen (je Familie zwei: Klinge, Hammer, Pulsgewehr, Schrotarm in Ferrox und Nivex), die Schredderfaust als Signatur, der Notreaktor als Kern und zehn Körperteile. Jede hat einen Namen (Deutsch und Englisch), zwei feste Fähigkeiten (Waffen), einen festen Effekt und eine Herkunft. Die Liste steht im Entwurf, Abschnitt 2, und im Wiki (Seite Ausrüstung). Der Start-Reaktor heisst «Notreaktor», weil «Mk» den Ausbaustufen von Version 1.0 gehört.
- **Der Effekt ist in 3.1a ein fester Wert** auf einer der vorhandenen Eigenschaften (zum Beispiel «+9 % Haltungsschaden»). Effekte, die etwas tun (aus den Bausteinen der heutigen Legenden), kommen in 3.1b. Gewählt, weil die Rechnung dafür schon getestet ist und 3.1a so ohne neue Kampfregel auskommt.
- **Die Naht:** Eine Einheit wird über `unitSeed()` (`src/core/units.ts`) zu einem Gegenstand der alten Form, mit fester innerer Stärke (Start 1, getragen 3, Signatur 5; das ist die alte GS) und fester Güte. Bau, Kampfwerte, Vergleichskarte, Bot und Simulation rechnen unverändert. Der Spieler sieht davon nichts: keine Seltenheit, keine GS, keine Güte, keine Eigenschaften, keine Legenden mehr, nur Name, Art und Hersteller, Effekt, Fähigkeiten und die Pfeile im Vergleich. Der alte Würfel (`rollItem` mit Seltenheit, Legenden und Pity) bleibt hinter dem Schalter `setLegacyRoll` bis nach dem Fest; nur noch drei Tests rufen ihn, 3.1b löscht ihn.
- **Beute:** Ein Abriss und ein besiegter Träger geben genau die Einheit, die der Gegner trägt (`wornUnit`); Kisten, Boss-Beute und Raum-Belohnungen ziehen eine Einheit aus der Tragetabelle der Zone (ohne Start-Waffen und Signatur). Die Signatur fällt wie bisher beim Abriss am Boss. Die Türanzeige «Legendär» der Kiste im ersten Einsatz heisst jetzt «Gegenstand»; der Kistenraum heisst auf Deutsch «Vorrat» statt «Lager».
- **Sammlung statt Lager:** Je Einheit höchstens zwei Stück bei Waffen (eine je Hand) und eins bei allem anderen. Was darüber hinausgeht, wird am Ende des Einsatzes von selbst Schrott (4 je Stück, Signatur 30); Ausgerüstetes bleibt immer. Die Knöpfe «Zerlegen» (Hangar und Vergleichskarte im Feld) und «Alle normalen zerlegen» sind weg (R7). Im Hangar steht oben «Sammlung n/22» und der Schrott.
- **Spielstand Version 4** (`migrate()`, Test in `tests/unit/save.test.ts`): Jeder Fund wird zur nächsten festen Einheit seiner Art (gleiche Grundform und gleicher Hersteller; Klinge Ferrox und Pulsgewehr Nivex mit GS 1 werden zur Prototyp-Einheit). Die Uid bleibt, die Bauten zeigen auf dieselben Funde. Was keine Einheit hat (Sekundärteile, Unbekanntes), wird Schrott; danach gilt die Grenze der Sammlung. Rang, Sternkerne, Kern-Plätze der Bauten, Archiv und Pity werden geleert, Leerkerne, Splitter und Kernstaub gehen 1:1 in Schrott. Ab Version 4 liest jeder Ladevorgang die Werte einer Einheit frisch aus der Tabelle.
- **Bot:** Er holt eine Signatur im Kampf aus dem ganzen Raum (vorher nur aus der Nähe). Grund: Mit den neuen Funden lief der Kampf anders, und in einem der zwei Abnahme-Läufe blieb die Schredderfaust liegen, weil sie weit weg landete.
- **Tests umgeschrieben, nicht gelöscht:** «erste Legende in 15 Minuten» ist jetzt «nur feste Einheiten, mindestens sechs verschiedene im ersten Einsatz»; Kisten, Elite und Boss geben Einheiten; die Grenze der Sammlung statt des Überlaufs von 300 Plätzen; der Umzug 3 -> 4.
- **Offene Wünsche und der Mangel aus E-080** stehen mit ihrem Teil im Entwurf (Abschnitte 5 und 6): Schild (Feld Schutz), Ausbrechen (Feld Manöver) und Androiden hacken (Feld Programme) nach Tor 4, weil der Besitzer sie selbst dort geparkt hat und Paket 3 keine neuen Plätze baut; das Hacken ist der Kandidat, Soll 9 gleich gross zu ersetzen. Die Körperbilder je Teil baut 3.1b.
- **Ringmenü:** ersetzt Rad (Soll 3) und Gürtel (Soll 10); der Fähigkeiten-Knopf aus Teil 2.4 wird am Handy zum Rad-Knopf, es bleibt bei vier Bedienflächen. Daten in 3.2, im Kampf in einem neuen Teil 3.4.

Begründung: Zielbild R13 («Der Spieler sieht ab dann nur noch feste Einheiten»), R7 (keine Verwaltung), Leitsatz. Der kleinste spielbare Schritt ändert, was der Spieler sieht und findet, und lässt die erprobte Rechnung stehen; so bleibt die Simulation vergleichbar.

## E-082 Teil 3.1b: alter Würfel gelöscht, Effekte mit Wirkung, Härte nach Tiefe, Spielstand 5 (21.12.2026)

Auftrag: Teil 3.1b nach `docs/plan/UMBAU-PAKET-3.md` über den Orchestrator (Sätze des Besitzers: «Mach mir mein Spiel fertig», «Triff Annahmen»). Die Gegnerbilder je Teil (Entwurf, Abschnitt 6) baut Chat 2.13 parallel; sie sind nicht Teil dieser Sitzung (Roadmap: 3.1c). Alle Annahmen sind Empfehlungen der Bau-Sitzung (E-070).

Annahmen:
- **Der alte Würfel ist weg:** Seltenheit, Gegenstandsstufe, Güte, Eigenschaften, Legenden (`src/data/legends.ts`, `props.ts`, `drops.ts`), Pity der Legenden, Rang, Sternkerne, Archiv, Abdruck, Sperren, Lager-Überlauf und Zerlegen (auch «Zerlegen» im Feld) sind aus Code, Daten, Texten und Tests gelöscht. Ein Gegenstand ist nur noch `uid` und `unit` (dazu Kopien von Grundform, Platz, Hersteller und Fähigkeiten); alle Werte liest der Bau aus `src/data/units.ts`. Die innere Stärke einer Einheit ist ein Faktor (`UNIT_POWER`: Start 1, getragen 1,157, Signatur 1,338, die Werte der alten GS 3 und 5), der Zahlen-Effekt ein fester Wert (`bonus`). Nur der Bild-Vertrag von `src/art` behält `rarity` als Glanz (`signature` oder `normal`); `src/art` bleibt unberührt.
- **Effekte mit Wirkung (acht getragene Waffen):** gebaut aus den Bausteinen der früheren Legenden (`UNIT_FX`): Rostschneide jeder fünfte Treffer eine Wuchtwelle, Glasklinge Volltreffer springen als Blitz, Pressbolzen schwerer Hieb mit Druckwelle, Stossbär Taumelnde bekommen Schock, Funkenpuls jeder achte Schuss springt, Nietpuls 12 % Korrosion, Streukanone Getötete platzen, Splitterarm Perfekt-Ausweichen schiesst eine Splittersalve. Die Start-Waffen haben nur den Zahlen-Effekt (der erste Fund einer Familie bringt die Wirkung). Zwei gleiche Einheiten in beiden Händen zählen einmal. Text aus `describeMod`, im Feld und im Hangar unter dem Effekt.
- **Härte nach Tiefe:** `lootGs` heisst `roomHard` (Zone + Tiefe + Bedrohung), dieselbe Zahl, nie als Stufe angezeigt; sie steuert Lebenspunkte der Gegner und Credits.
- **Elite-Abriss:** Der Blitz hat die Elite-Farbe (das warme Orange von Schild und Tür, `TEAR_GLOW.elite`) statt des alten Blaus «Selten»; ein normaler Teil blitzt chromweiss, die Signatur gold. Inszeniert wird nur noch die Signatur (die Stufe «Legendär» mit ihrem Text ist weg).
- **«wird Schrott»:** Ein Fund über der Grenze der Sammlung trägt im Feld (kleine Karte) und in der Vergleichskarte den Hinweis.
- **Bot und Simulation:** `withHands` legt Einheiten an; die fünf Bauten der Simulation spielen jede Familie, wie man sie findet (getragene Einheiten, zwei gleiche Waffen in beiden Herstellern). Einsatzzeiten zählen nur gewonnene Einsätze (ein Tod beendete den Einsatz früh und sah wie «schneller» aus; so schien «beide Tasten» bei der Faust schneller). Läufe je Zelle 16 statt 8 (Zufall halbiert, 5,5 min statt 2,5 min).
- **Spielstand Version 5** (Test in `tests/unit/save.test.ts`): Funde werden auf `uid` und `unit` gekürzt, tote Felder (Rang, Sternkerne, Archiv, Pity, Leerkerne, Splitter, Kernstaub, höchste Stufe, Kern-Plätze der Bauten, Merker der ersten Legende) werden bei jedem Laden entfernt, die Fehlversuche der Signatur ziehen aus `pity['sig:<boss>']` nach `sigMiss` um. Ringmenü und Meisterschaft rücken auf Version 6 und 7.
- **Balance (Simulation, Stufe Durchschnitt):** Die Effekte machten Gegner schneller tot. Neu: normale Gegner TTK 2,6 (vorher 2,2), zähe 5,2 (4), Elite 52 (27) mit Haltung 560 (220; erste Elite unverändert etwa 120), Abriss-Schaden der Elite 10 % (20 %), Ladeschuss Pulsgewehr Faktor 8 bei 7 Ladung je Schuss und Haltung 10 (5,5, 8, 20), Schrotarm 3,4 und 6 (2,4, 10), geladener schwerer Hieb Faktor 3,6 und Haltung 4 (2,5, 1,6: das Entladen lohnt sich gegen das blosse Halten durch Haltung), Faust Haltung 1,3 und Fähigkeiten etwa +8 %, Ladung aus Schüssen 7 je Sekunde (6), Handwechsel 0,65-fache Schrittzeit (0,8), Wellen grösser (Kampf 11 bis 13, Elite 6 bis 7, erster Raum 4 bis 5, leichter Raum 7 bis 8). Der Stand-Test der Elite misst jetzt die Klassen-Zeit (eine stehende Elite mit blosser Klingenkette dauert länger als der echte Kampf mit Fähigkeiten, Ladung und Abriss; das Ziel 15 bis 25 s gilt für den echten Kampf).
- **Simulation vorher und nachher:** vorher 5 Ziele verfehlt (Elite 10,9 s, Raumzeit 43 s, Ladeschüsse 24 %, gemischt gegen Nahkampf 14 %, beide Tasten bei zweimal Klinge). Nachher getroffen: Elite 18,4 s, Raumzeit 49 s, Boss 99 s, beide Tasten bei Faust. Offen (knapp, stark vom Zufall abhängig): Ladeschüsse 25 % (gerundet, knapp darunter), gemischt gegen Nahkampf 12 %, Abrisse im ersten Einsatz 7,8, Signatur in 15 von 16 Läufen, fünf Bauten Faktor 1,5 und beide Tasten bei zweimal Klinge. Der Bau «zweimal Klinge» ist langsamer als die anderen (ohne Fernkampf, Energie gegen Panzer); das braucht eine Entscheidung zur Klinge (Teil 3.3 Meisterschaft oder ein eigener Klingen-Effekt), nicht weitere Zahlen.

Begründung: Zielbild R13 und Entwurf Abschnitt 8 («toter Würfel-Code weg, Härte nach Tiefe, Effekte mit Wirkung»), Leitsatz (ein Fund, der etwas tut, freut mehr als eine Zahl). Der Spielstand bricht nicht: jeder alte Fund wird zur Einheit seiner Art, Ausgerüstetes bleibt.

## E-083 Gegner wie Null gebacken, gemeinsamer Massstab (21.12.2026)

Wunsch des Besitzers vom 21.12.2026: «Mein Held ist proportional viel grösser als die Gegner, Gegner brauchen gleiche Technik.» Auftrag über den Orchestrator (Chat 0.1). Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):

- **Ursache der Grösse ist ein Fehler, nicht der Massstab.** Gemessen (`npm run measure:figures`, deckender Körper im Stand, ohne Waffe) waren Null und ein normaler Gegner schon vorher fast gleich hoch: bei 844x390 Null 57.6 px, Schlitzer 57 bis 65 px. Doppelt so gross wurde Null durch zwei Fehler:
  - `saveSet` (`src/art/persist.ts`) speicherte die Auflösung `res` nicht. Ein Satz aus IndexedDB (ab dem zweiten Besuch und nach jedem Ausrüstungswechsel) wurde mit 1 statt 1/2 gezeichnet, Null also doppelt so gross. Jetzt wird `res` gespeichert, und alte Zeilen ohne `res` werden neu gebacken (`rowOk`).
  - Die Nachbilder beim Ausweichen und in der Zeitlupe nahmen den Massstab nicht mit und standen doppelt so gross hinter Null. Das ist die cyanfarbene Riesen-Silhouette im Spieltest-Bild `media/feedback/2026-12-21-silhouette-alt.png`.
- **Gemeinsamer Massstab in `src/data/figures.ts`:** Grundlage ist die Höhe von Null = 1. Normale Gegner haben 1, Elite das 1.18fache (vorher fest 1.25), die Schildwache als schwerer Typ 1.12, die Kamikaze-Puppe 0.96. Drohnen und Boss bleiben (1). `ELITE.scale` in `balance.ts` entfällt, `setupEnemy` setzt `figureScale(art, elite)`.
- **Dieselbe Technik wie Null:** Menschenähnliche Gegner (normal und Elite) werden zur Laufzeit gebacken wie Null: Teile je Hersteller (Ferrox, Nivex) aus demselben Register, dasselbe Skelett, Fassung D2 mit Auflösung 2 und 16 Richtungen (vorher Cast-Atlas mit Auflösung 1.5 und 8 Richtungen). Gebacken wird im Worker des Backens (`src/art/foebake.ts`, `src/art/bake.worker.ts`), verwaltet in `src/render/foeatlas.ts`.
- **Je Kombination zwischengespeichert:** Ein Satz gehört zu Art, Variante und abgerissenen Teilen. `live` enthält Stand bis Taumel, `end` enthält Tod und Wrack, und die Waffenbilder liegen im selben Satz. Jeder Satz liegt im Speicher (Budget `FOE_BAKE.mib` = 48 MiB, verdrängt wird der am längsten nicht gezeichnete) und in IndexedDB. Vorab gebacken wird sparsam: der Tod, sobald ein Gegner unter die Hälfte fällt, und die Abriss-Bilder, sobald er taumelt (nur dann ist ein Finisher möglich).
- **Jedes getragene Teil ist ein echtes Teil im Bild:** Bit 1 << k von `Enemy.partMask` ist Teil k der Riss-Reihenfolge. Reisst du es ab, fehlt genau dieses Teil, sonst keins. Ein abgerissener Kopf lässt den Waffenarm samt Waffe stehen. Damit ist der offene Punkt aus E-080 behoben (Test `tests/unit/foebake.test.ts`, Browser-Test `tests/e2e/figures.spec.ts`, Bilder `media/shots/gegner-technik/`).
- **Kein Loch im Bild:** Bis der Satz eines Gegners da ist (gemessen: wenige Zehntelsekunden), zeichnet ihn der Cast-Atlas wie bisher. Er bleibt unverändert als Rückfall, auch ohne Worker (dann wird mit 3 ms je Bild auf dem Hauptthread gebacken).
- **Budget des Hauptthreads:** Jede Seite geht in einem eigenen Bild auf die Grafikkarte, höchstens eine alle 3 Bilder. Die Seiten sind 512 x 256 gross und kommen als ImageBitmap aus dem Worker. Grosse Seiten (bis 1024 x 1024) kosteten je Upload 2 bis 6 ms, mit 4facher Drossel 20 bis 95 ms. Messwerte vorher und nachher stehen in `docs/ROADMAP.md` (Abschnitt E-083).
- **Bleibt vorerst:** Drohnen, Boss und die fliegenden abgerissenen Teile kommen weiter aus dem Cast-Atlas des Builds; sie stehen im selben Massstab. Der Cast-Atlas behält seine Präfix-Masken als Rückfall. Ihn zu verkleinern spart Grafikspeicher und ist ein eigener Schritt.

Begründung: Wunsch des Besitzers vom 21.12.2026, offener Punkt aus E-080, Zielbild «Was ein Gegner trägt, kannst du haben».

## E-084 Teil 3.2: die Werkbank, ein Blatt für alles, Fähigkeiten wählen, das Rad als Daten, Spielstand 6 (21.12.2026)

Auftrag: Teil 3.2 nach `docs/plan/UMBAU-PAKET-3.md` und Zielbild R6, R9, R14 über den Orchestrator (Sätze des Besitzers: «Mach mir mein Spiel fertig», «Triff Annahmen», «mein Spiel muss Triple AAA indie game sein!»). E-083 ist für Chat 2.13 reserviert.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Der Hangar heisst Werkbank**, in Anzeige, Wiki und Code (`bench`). Die Namen in `src/art` bleiben, weil Chat 2.13 dort baut.
- **Aufbau:** Null gross in der Mitte, je vier Plätze links und rechts (die rechte Hand links, weil die Figur dich anschaut und die rechte Hand auf der linken Maustaste liegt), darunter die Reihe der eigenen Einheiten, daneben das Blatt. «Einsatz starten» hat weiter den Fokus: ein Druck, und du spielst. Nach einem Einsatz öffnet die Werkbank auf dem besten Fund, und das Blatt zeigt sofort, was er ändern würde. Ein zweiter Druck auf die gewählte Karte legt sie an, wie der Knopf auf dem Blatt.
- **Die Puppe steht still** (Gesicht und rechte Hand vorn) und dreht sich, wenn du ziehst oder den rechten Stick bewegst. Vorher drehte sie sich von selbst in Rucken von fast drei Sekunden. Q, E, LB und RB wechseln jetzt die Reiter (R14) statt die Figur zu drehen.
- **Schärfere Bilder ohne Änderung an `src/art`:** Puppe und Einheiten backt ein eigener Worker (`src/ui/pics`) mit acht statt vier Bildpunkten je Weltpunkt. Jede Einheit hat ein grosses Bild aus denselben Rezepten, die Null trägt; der Kern hat ein eigenes Modell. Ohne Worker läuft dasselbe auf dem Hauptthread.
- **Ein Blatt für alles (R6):** Bild, Name, Art und Hersteller, Kraft in Prozent, Effekt, Fähigkeiten, Werte mit Vergleich, immer in dieser Reihenfolge. Es rechnet mit dem echten Anlegen (`unitSheet` in `src/core/bench.ts`): Wandert eine Waffe aus der anderen Hand, zählt die Faust, die dort bleibt. Die leere Hand hat dasselbe Blatt. Die Vergleichskarte im Feld behält ihren Aufbau mit zwei Seiten, bekommt aber die neuen Sätze.
- **Fähigkeiten wählen (R5):** Eine Waffe bringt die zwei Fähigkeiten ihrer Einheit mit. Liegt sie in der Hand, tauschst du jede davon gegen eine andere der Familie, die eine **gefundene** Einheit trägt (Leitsatz: was ein Gegner trägt, kannst du haben). Einmal gefunden bleibt sie frei, auch wenn das Stück Schrott wird. Gesperrtes ist sichtbar und sagt, wer es trägt. Die Faust kennt ihre vier von Anfang an, je Hand eine eigene Wahl; die Signatur behält ihre zwei festen. Was schon auf einem anderen Knopf liegt, tauscht den Platz. Die Wahl gehört der Waffe (`abPick`), nicht dem Platz. Teil 3.3 darf dieselben Fähigkeiten zusätzlich über die Meisterschaft freischalten.
- **Das Rad als Daten:** acht Felder in fester Richtung (`src/data/ring.ts`), je acht Plätze. Belegbar sind beide Hände (Einheiten und die Faust) und «Programme» (die vier Fähigkeiten-Knöpfe, sie folgen den Waffen). Die anderen fünf stehen als Umriss mit einem Satz, was dort hinkommt. Standard: was die Hand hält, dann die Faust, dann die übrigen Waffen. Der erste Fund einer Waffe nimmt einen freien Platz in beiden Händen; ist das Feld voll, entscheidest du. Ein Eintrag ist die Einheit, nicht das einzelne Stück. Am Reiter steht ehrlich, dass sich das Rad im Kampf erst mit einem der nächsten Updates öffnet (Teil 3.4). Die Anzeige ist neu geschrieben; aus `BanioX/aschenmond` ist nichts übernommen, die Logik zum Halten und Ziehen kommt mit 3.4.
- **Spielstand Version 6** (`migrate()`, Test in `tests/unit/bench.test.ts`): neu sind `abPick` (leer: es gelten die Fähigkeiten der Einheit) und `ring` (Standard aus dem Stand). Kaputte Einträge fallen einzeln weg, der Rest bleibt.
- **Menü-Steuerung für alle Bildschirme (`src/ui/nav.ts`):** Rechts und links überspringen jetzt, was nur leicht versetzt darüber oder darunter liegt, wenn in der Richtung etwas anderes liegt; eine Gruppe kann sagen, wohin hoch führt.
- **Weggelassen:** der Filter nach Familie (R7), weil die Reihe heute höchstens elf Waffen hat, und die Reiter Kodex, Tagebuch und Karte (Soll oder spätere Teile), weil leere Reiter nur stören.
- **Fehler nebenbei behoben:** Weniger Abklingzeit, Streuung, Rückstoss und Schild-Verzögerung galten im Vergleich als schlechter.

Die zwei Versuche aus R9 (Videos in `media/shots/teil-3-2/`, neu erzeugt mit `node scripts/r9.mjs`):
- **Abriss in drei Stärken** (`abriss-drei-staerken.mp4`, Handy quer): normaler Gegner, Elite, Signatur nacheinander aus dem echten Spiel. Befund der Bau-Sitzung beim Ansehen: Die drei lassen sich ohne Ton unterscheiden. Normal ist ein kurzer weisser Schnapper ohne Halt, bei der Elite kommen Blitz, Nahaufnahme, warmer Rand und ein grosses fliegendes Teil dazu, die Signatur glüht rot und endet in einer Lichtsäule. Darum ändert dieser Teil nichts am Abriss. Klein aufgefallen: das Wort «ABGERISSEN» ist bei der Signatur dunkelrot auf dunklem Boden und schlecht zu lesen (offen).
- **Das Blatt eines Funds, drei Sekunden** (`blatt-3-sekunden.mp4`): Der erste Durchgang fiel durch. Der Effekt stand als «Bei Nahkampftreffer (jedes 5. Mal): Explosion: 90 % Wucht-Schaden im Radius 30 px» da, zusammen 16 Wörter bis zur Entscheidung. Jetzt hat jede Einheit mit Wirkung einen geschriebenen Satz mit höchstens neun Wörtern («Jeder fünfte Hieb schlägt eine Wuchtwelle.»), zusammen 10 Wörter; bei etwa vier gelesenen Wörtern je Sekunde passt das in drei Sekunden. Die genauen Zahlen stehen weiter im Wiki. Das ist gezählt, nicht mit Menschen geprüft: Der Fremdentest soll es bestätigen.

Begründung: Zielbild R14 («die Puppe gross in der Mitte»), R6 (ein Aufbau für jede Einheit), R7 (keine Verwaltung), Leitsatz. Die Kampfwerte und die Vorgaben des Bots sind unverändert, darum bleibt `docs/BALANCE.md`, wie es ist.

## E-085 Teil 3.3: Meisterschaft bis Stufe 5, zwei Klingen, keine halben Zeilen an der Werkbank, Spielstand 7 (21.12.2026)

**Zwischenstand:** Der Abgleich läuft noch. Die Zahlen unten und `docs/BALANCE.md` stammen aus einem früheren Lauf und passen nicht genau zu `balance.ts`; im letzten vollen Lauf waren drei Ziele verfehlt (Elite 13,7 s, Ladeschüsse 24 %, gemischt 8 % schneller als Nahkampf).

Auftrag: Teil 3.3 nach `docs/plan/UMBAU-PAKET-3.md` und Zielbild R5 über den Orchestrator (Sätze des Besitzers: «Mach mir mein Spiel fertig», «Triff Annahmen, mache dich vollständig selbständig»). Dazu die offene Annahme aus E-082 (zwei Klingen zu langsam) und drei abgeschnittene Stellen aus den Bildern von 3.2.

Annahmen (nach E-070 als Empfehlung der Bau-Sitzung; der Besitzer kann jede ändern):
- **Benutzen heisst Schaden:** Jeder Punkt, den Hiebe, Schüsse, Fähigkeiten und Finisher einer Familie einem Gegner nehmen, ist ein Punkt für die Familie. Überschuss, Attrappen und Zusatz-Effekte zählen nicht. So lohnt es sich nie, schwach zu schlagen, und alle Familien steigen gleich schnell. Ein Einsatz bringt rund 16000 Punkte zusammen; die Stufen liegen bei 2500, 8000, 22000 und 45000. Wer eine Familie in beiden Händen trägt, steigt etwa doppelt so schnell.
- **Was es gibt (`src/data/mastery.ts`, eine Zeile je Familie):** Stufe 2 und 4 je eine Fähigkeit der Familie ohne Fund, Stufe 3 die Gabelung, Stufe 5 ein anderes Ende (Nahkampf: der fünfte Hieb; Fernkampf: der Ladeschuss, der die Ladung leert, trifft dreifach und durchschlägt). Je Stufe ein kleiner Wert, höchstens 24 %. Die Faust kennt ihre vier Fähigkeiten schon, darum bekommt sie auf Stufe 2 und 4 zwei Griffe. Die Schredderfaust zählt zur Faust.
- **Die Gabelung** ändert, was ein Angriff tut, nicht nur eine Zahl. Ohne Wahl gilt A, damit Stufe 3 sofort im Kampf wirkt; an der Werkbank stellst du jederzeit kostenlos um. Ein Zweig zählt nur Treffer seiner Familie (`cond.fam`), auch mit zwei verschiedenen Waffen.
- **Stufenaufstieg im Kampf:** Ringe, Funken, «STUFE AUF» über Null, eine Zeile mit Familie, Stufe und Neuem und ein eigener Klang (`levelUp`). Der Bau gilt ab dem nächsten Schritt. Das Ergebnis zeigt jede benutzte Familie.
- **An der Werkbank** steht die Stufe als Streifen unter dem Kopf des Blatts, immer im Bild. Ist die Gabelung offen und nie gewählt, führt ein Knopf im Streifen direkt hin. Der Baum steht im Blatt zwischen Fähigkeiten und Werten (R6), kein eigener Reiter.
- **Keine halben Zeilen (`src/ui/fit.ts`):** Das Blatt endet an der letzten ganzen Zeile und zeigt mit Pfeilen, dass es weitergeht. Die Reihe zeigt nur ganze Karten (3 am Handy quer, 2 hoch, 4 oder 5 am Desktop) und rastet ein. «andere Hand» heisst jetzt «links» oder «rechts», das ist kürzer und genauer. Am Handy hoch bekommt das Blatt mehr Höhe.
- **Spielstand Version 7** (`migrate()`, Test in `tests/unit/mastery.test.ts`): `mastery[familie] = { xp, fork? }`. Die Stufe steht nie im Spielstand, sie folgt aus `xp`. Alte Stände beginnen bei null: aus den alten Zahlen geht nicht hervor, welche Waffe benutzt wurde.

**Zwei Klingen: die Ursache lag vor allem im Bot.** Gemessen (Schritte je Einsatz) spielte der Bot fast nie eine Kette: Er würfelte den schweren Hieb in jedem Tick des ersten Hiebs neu statt einmal je Kette, und er liess geladene schwere Hiebe zu früh los (67 schwere Hiebe je Einsatz, davon 14 geladen). Jetzt entscheidet er einmal je Kette und zieht den geladenen Hieb zu Ende. Handwechsel je Einsatz: 47 vorher, 150 jetzt. Das trifft jeden Bau ohne Fernkampfwaffe.

| Einsatzzeit (Simulation, Stufe Durchschnitt) | vorher (E-082) | jetzt ohne Meisterschaft | jetzt |
|---|---|---|---|
| zweimal Klinge | 470 s | 419 s | 398 s |
| Klinge und Pulsgewehr (schnellster) | 312 s | 315 s | 295 s |
| Faust und Faust | 482 s | 447 s | 408 s |
| langsamster gegen schnellsten | 1,54 | 1,42 | 1,38 |

- **Kein eigener Effekt für zwei Klingen.** Die Meisterschaft (Kette 3 % schneller je Stufe, Überschnitt mit kinetischem Schaden gegen Panzer) reicht zusammen mit dem Bot, der den Bau spielt, wie er gedacht ist. Ein Sonderfall nur für dieses Paar wäre eine Regel mehr, die man erklären muss.
- **Werte nachgezogen, weil der Bot besser spielt:** Elite TTK 66 (52) und Haltung 880 (560), Boss TTK 212 (185), Ladeschuss Pulsgewehr Faktor 8,8 (8), Fächersalve 0,68 (0,6), Stasismine 2,2 (2), Faust Haltung 1,5 (1,3) und ihre vier Fähigkeiten 3 bis 5 % stärker. Eine gefundene Klinge bleibt stärker als die leere Hand (Test).
- **Ziele:** vorher sechs verfehlt, jetzt eines: gemischt ist nur 8 % schneller als reiner Nahkampf (Ziel 15 %, vorher 12 %). Der geladene schwere Hieb ist, richtig gespielt, sehr stark (E-082 hatte ihn erhöht, als der Bot ihn meist verschenkte). Ihn zu senken macht die Bauten ohne Fernkampfwaffe wieder zu langsam; das ist eine Entscheidung für den Abgleich in Paket 4, nicht für diesen Teil.
- **Simulation parallel:** jede Zelle läuft in einem eigenen Prozess (gleiche Seeds, gleiches Ergebnis), etwa 2,5 statt 5,5 Minuten auf 4 Kernen.

Begründung: Zielbild R5 (Bäume gehören den Waffen), R6 (ein Blatt), R7 (keine Verwaltung).
