# Umbau-Entwurf Paket 3: feste Einheiten, Werkbank, Ringmenü (21.12.2026)

Auftrag: Teil 3.1 nach `docs/ZIELBILD-2027.md`, Abschnitt 6 (über den Orchestrator, Satz des Besitzers «Mach mir mein Spiel fertig», «Triff Annahmen»). Dieser Entwurf ersetzt den Namen `docs/plan/paket3-design.md` aus der Vorlage `UEBERGABE-PAKET-3.md`. Entscheid: E-081 in `docs/DECISIONS.md`. Alle Annahmen hier sind Empfehlungen der Bau-Sitzung (E-070); der Besitzer kann jede ändern.

## 1. Was bleibt, was neu gedacht wird

**Bleibt (der Kern):** Kampf, zwei Hände (R1 bis R4), Abriss mit Abriss-Wahl, Teile am Körper (Laufzeit-Atlas), Feldtausch mit Vergleichskarte, Düsenflug, Ladung, Fähigkeiten der Waffenfamilie.

**Neu gedacht, so einfach wie möglich (R13, R14):**

| Heute | Nach dem Umbau | Teil |
|---|---|---|
| Gewürfelter Fund: Seltenheit, GS, Güte, 1 bis 4 Eigenschaften, Legende | **Feste Einheit:** Name, Bild (Grundform und Hersteller), feste Werte, ein fester Effekt, zwei feste Fähigkeiten (Waffen) | 3.1a |
| Lager mit 300 Plätzen, Zerlegen von Hand, «Alle normalen zerlegen», Sperren | **Sammlung:** je Einheit höchstens 2 Stück (Waffen, eine je Hand) oder 1 Stück (alles andere). Was darüber hinausgeht, wird am Ende des Einsatzes von selbst Schrott. Kein Knopf zum Zerlegen. | 3.1a |
| Rang je Platz, Rang-Übertrag, Sternkerne, Gleichtakt, Archiv, Abdruck, Umschmieden | entfällt (R13, Liste «Fällt weg»); im Spielstand bleiben die Felder als tote Daten hinter der Naht, der Umzug setzt sie auf null | 3.1a |
| Leerkern, Legenden-Splitter, Kernstaub | entfallen; der Umzug tauscht sie 1:1 in Schrott | 3.1a |
| Sekundärplätze (Nervenchip, Herzpumpe, Synapse, Kühlkreis) | entfallen für die Demo; der Umzug macht alles darin zu Schrott | 3.1a |
| Hangar-Liste mit Plätzen links, Funden rechts | **Werkbank:** Puppe gross in der Mitte, rundherum 8 Plätze (Kopf, Torso, Arme, Beine, Rücken, Kern, linke Hand, rechte Hand), darunter die Reihe der eigenen Einheiten des Platzes, daneben das Blatt (R6) mit Vergleich; Fähigkeiten wählen | 3.2 |
| Härte der Gegner hängt an der GS des Raums | Härte hängt an der Tiefe im Einsatz (später am Abschnitt der Karte); dieselbe Zahl, aber kein Wort «Stufe» mehr | 3.1b |
| Rad (Soll 3) und Gürtel (Soll 10), getrennt | **Ein Ringmenü** nach `docs/plan/RINGMENU.md`: 8 Felder aussen, je bis 8 innen | 3.2 (Daten), 3.4 (im Kampf) |

### Die Einheit im Code (Naht)

Eine Einheit ist eine Zeile in `src/data/units.ts`: `id`, Grundform (`base`), Hersteller, Platz, zwei feste Fähigkeiten (Waffen), ein Effekt (heute ein fester Wert auf einer der vorhandenen Eigenschaften, gelesen als Satz wie «+12 % Nahkampfschaden»), Herkunft (Start, getragen von, Kiste, Boss) und eine **innere Stärke-Zahl** (`power`). Ein Fund trägt `unit: <id>`.

Die Naht: Aus der Einheit macht `unitSeed()` einen Gegenstand in der alten Form (Seltenheit Normal oder Signatur, GS = `power`, Güte fest, Eigenschaft fest). Kampfwerte, Bau, Vergleichskarte, Bot und Simulation rechnen dadurch unverändert weiter. Die Anzeige zeigt aber nur noch Name, Hersteller, Werte, Effekt und Fähigkeiten, nie GS, Güte, Seltenheit oder Eigenschaften. Der Spielstand liest jeden Fund beim Laden aus der Tabelle neu: Ändert sich eine Zahl in `units.ts`, ändert sie sich in jedem Spielstand. Der alte Würfel-Code (`rollItem` mit Seltenheit, Legenden, Pity) bleibt bis nach dem Fest im Repo, wird aber vom Spiel nicht mehr aufgerufen; Teil 3.1b löscht, was kein Test mehr braucht.

Betroffene Dateien (gezählt mit `grep -lw`, Stand `36f814f`): `rarity` in 45 Dateien unter `src` und 22 Tests, `gs` 23 und 13, `quality` 25 und 18, `rank` 22 und 5, `legend` 26 und 9. Teil 3.1a ändert davon nur die Stellen, die der Spieler sieht (Anzeige, Beute, Spielstand, Hangar), und lässt die Rechnung hinter der Naht.

## 2. Die Liste der Einheiten (Demo-Stand, dem Besitzer zeigen)

22 Einheiten, gebaut aus den vorhandenen Grundformen und den zwei Herstellern. Je Familie mindestens zwei Waffen (Faust: die leere Hand und die Schredderfaust). Teil 4.3 baut bis etwa 20 neue für die Karte, Soll 11 bis 30.

| Einheit (DE / EN) | Platz, Familie | Fähigkeiten | Effekt | Woher | Stärke |
|---|---|---|---|---|---|
| Prototyp-Klinge / Prototype Blade | Waffe, Klinge (Ferrox) | Wirbelschnitt, Sturmstich | +Haltungsschaden | Start | 1 |
| Rostschneide / Rust Edge | Waffe, Klinge (Ferrox) | Wirbelschnitt, Sprunghieb | +Haltungsschaden | Schlitzer, Schildwache (Ferrox) | 3 |
| Glasklinge / Glass Edge | Waffe, Klinge (Nivex) | Sprunghieb, Klingenwelle | +Volltreffer-Chance | Schlitzer, Schildwache (Nivex) | 3 |
| Pressbolzen / Press Bolt | Waffe, Hammer (Ferrox) | Beben, Sprungschmetterer | +Haltungsschaden | Schlitzer (Ferrox) | 3 |
| Stossbär / Shock Ram | Waffe, Hammer (Nivex) | Hammerwirbel, Schockfeld | +Fähigkeitsschaden | Schlitzer (Nivex) | 3 |
| Prototyp-Puls / Prototype Pulse | Waffe, Pulsgewehr (Nivex) | Fächersalve, Stasismine | +Fernkampfschaden | Start | 1 |
| Funkenpuls / Spark Pulse | Waffe, Pulsgewehr (Nivex) | Fächersalve, Überlaststrahl | +Volltreffer-Schaden | Schütze (Nivex) | 3 |
| Nietpuls / Rivet Pulse | Waffe, Pulsgewehr (Ferrox) | Wachdrohne, Stasismine | +Fernkampfschaden | Schütze (Ferrox) | 3 |
| Streukanone / Scatter Cannon | Waffe, Schrotarm (Ferrox) | Wuchtschuss, Rückstosssprung | +Fernkampfschaden | Schütze (Ferrox) | 3 |
| Splitterarm / Splinter Arm | Waffe, Schrotarm (Nivex) | Splittermine, Glutatem | +Fähigkeitsschaden | Schütze (Nivex) | 3 |
| Schredderfaust / Shredder Fist | Waffe, Faust (Signatur) | Mahlstrom, Schrottschuss | Mahlwerk-Erbe (wie heute) | Mahlwerk | 5 |
| Notreaktor / Emergency Reactor | Kern | – | +Ladungsgewinn | Start, Kiste | 1 |
| Nietkopf / Rivet Head | Kopf (Ferrox) | – | +Panzer | Gegner in Ferrox | 3 |
| Kesselbrust / Boiler Chest | Torso (Ferrox) | – | +Struktur | Gegner in Ferrox | 3 |
| Pressarme / Press Arms | Arme (Ferrox) | – | +Nahkampfschaden | Gegner in Ferrox | 3 |
| Stampfbeine / Stomp Legs | Beine (Ferrox) | – | +Widerstand Kinetisch | Gegner in Ferrox | 3 |
| Schlotrücken / Stack Back | Rücken (Ferrox), Düse Kinetisch | – | +Fähigkeitsschaden | Gegner in Ferrox | 3 |
| Glasvisier / Glass Visor | Kopf (Nivex) | – | +Volltreffer-Chance | Gegner in Nivex | 3 |
| Schalenbrust / Shell Chest | Torso (Nivex) | – | +Schild | Gegner in Nivex | 3 |
| Spulenarme / Coil Arms | Arme (Nivex) | – | +Angriffstempo | Gegner in Nivex | 3 |
| Gleitbeine / Glide Legs | Beine (Nivex) | – | +Tempo | Gegner in Nivex | 3 |
| Funkenrücken / Spark Back | Rücken (Nivex), Düse Elektro | – | +Schildladung | Gegner in Nivex | 3 |

Die Zahlen stehen nur in `src/data/units.ts`. «Stärke» ist die innere Zahl der Naht (heute: GS), nie in der Anzeige. Körperteile tragen: Schlitzer Torso und Kopf, Schütze Rücken und Kopf, Schildwache Arme und Kopf, Kamikaze Beine, jeweils im Hersteller der Variante. Ein abgerissenes Teil ist genau die Einheit, die der Gegner trägt (Leitsatz); Gegner ohne die Einheit eines Platzes geben nichts für diesen Platz. Kisten und Boss geben eine Einheit aus der Tragetabelle der Zone (ohne Start-Einheiten und Signatur).

Was 3.1a bewusst noch nicht hat: ein Effekt, der etwas tut statt eine Zahl zu ändern (Beispiel: «Rostschneide: jeder fünfte Hieb wirft um»). Dafür stehen die Wirkungen der heutigen Legenden (`src/data/legends.ts`, Bausteine in `src/core/mods.ts`) bereit; 3.1b hängt je Waffe einen solchen Effekt an, ohne das Wort Legende.

## 3. Spielstand

- **Version 4 (Teil 3.1a):** Jeder Fund wird zur nächsten festen Einheit seiner Art: gleiche Grundform und gleicher Hersteller; bei Klinge (Ferrox) und Pulsgewehr (Nivex) wird ein Fund mit GS 1 zur Prototyp-Einheit, alle anderen zur getragenen. Die Uid bleibt, die Bauten zeigen auf dieselben Funde. Was keine Einheit hat (Sekundärteile, unbekannte Grundformen), wird Schrott. Danach gilt die Grenze: was über 2 (Waffen) oder 1 (sonst) Stück hinausgeht, wird Schrott, Ausgerüstetes zuerst behalten. Rang, Sternkerne, Archiv und Pity werden geleert; Leerkerne, Splitter und Kernstaub gehen 1:1 in Schrott. Test in `tests/unit/save.test.ts`.
- **Version 5 (Teil 3.1b, E-082):** der alte Würfel verlässt den Spielstand: ein Fund ist nur noch `uid` und `unit`, Rang, Sternkerne, Archiv, Pity, Leerkerne, Splitter, Kernstaub, höchste Stufe und die Kern-Plätze der Bauten sind gelöscht, die Fehlversuche der Signatur heissen `sigMiss`.
- **Version 6 (Teil 3.2, E-084):** Schnellwahl des Ringmenüs (`ring`: acht Felder mit je acht Plätzen), Standard aus den ausgerüsteten Händen, der Faust, der Sammlung und den Fähigkeiten; dazu die gewählten Fähigkeiten (`abPick`).
- **Version 7 (Teil 3.3, E-085):** Meisterschaft je Familie (`mastery[familie] = { xp, fork? }`; die Stufe folgt aus `xp`).
- Regel für alle drei: neues Feld mit Standardwert in `fresh()`, Umzug in `migrate()`, `SAVE_VERSION` hoch, Test.

## 4. Das Ringmenü (nach `docs/plan/RINGMENU.md`)

Entschieden (Annahme): Das Ringmenü ersetzt Rad (Soll 3) und Gürtel (Soll 10). Ein Knopf «Rad» (Gamepad: Select halten; Tastatur: Tab halten; Touch: der Fähigkeiten-Knopf aus Teil 2.4 wird zum Rad-Knopf, tippen benutzt die gewählte Fähigkeit, halten öffnet den Ring). Damit bleibt es am Handy bei **vier Bedienflächen** (Hieb, Feuer, Ausweichen, Rad), und die Zählung aus Abschnitt 8 des Zielbilds (neunte und zehnte Fläche) entfällt.

- **Äussere acht Felder, fester Platz:** oben Rechte Hand, oben rechts Linke Hand, rechts Schutz, unten rechts Manöver, unten Programme, unten links Treibstoff, links Ampullen, oben links Gadgets.
- **In der Demo belegt:** die beiden Hände (Waffen der Sammlung und die Faust) und, als neuntes Ding im Feld Programme, die vier Fähigkeiten der zwei Waffen (heute die Wahl im Pausenmenü). Alle anderen Felder stehen grau mit Umriss.
- **Herkunft:** Logik nach `BanioX/aschenmond` `src/ui/ring.ts` (oder nach Beschreibung neu), Eintrag in `docs/DECISIONS.md` beim Bau.
- **Teile:** 3.2 legt die Schnellwahl als Daten fest und zeigt den Ring an der Werkbank (Einträge wählen); **3.4 Ringmenü im Kampf** (neu, nach 3.3, vor Paket 3b): Halten öffnet in Zeitlupe, acht Richtungen, Einrasten mit Ton und Vibration, alle vier Eingabearten, Bild am Handy quer. 3.4 ersetzt Soll 3 und Soll 10 im Demo-Schnitt; dadurch kommt nichts Neues dazu (Regel «gleich gross oder grösser ersetzt»).

## 5. Die offenen Wünsche des Besitzers

| Wunsch | Wohin | Warum dort |
|---|---|---|
| «Schild equippen» | Feld **Schutz** im Ringmenü. Als Umriss ab 3.2; die erste Schild-Einheit (Energieschild, eigene Taste: Ausweichen halten am Boden bleibt Düsenflug, darum Schild auf Interagieren halten) **nach Tor 4**, Version 1.0 | Der Besitzer selbst hat ihn auf den Parkplatz bis Tor 4 gelegt (`RINGMENU.md`, Nachtrag). Ein Schild ist ein neuer Platz, und Paket 3 baut keine neuen Plätze (Tabu). Schild-Gegner gibt es schon (Schildwache): ihr Schildarm wird die erste Quelle (Leitsatz). |
| «ausbrechen» | Feld **Manöver**, nach Tor 4 | Heute packt kein Gegner zu; Ausbrechen braucht zuerst einen Griff (neue Gegnerfähigkeit, Paket 4 oder später). Bis dahin ist das Ausweichen mit Perfekt-Ausweichen der Ausbruch aus einer Umzingelung. |
| «Androiden hacken» | Feld **Programme**, nach Tor 4; Kandidat, um Soll 9 (Spezialangriffe) gleich gross zu ersetzen, falls der Besitzer es früher will | Der Zustand Hack ist schon im Spiel (`status.ts`: ein gehackter Gegner kämpft kurz für Null). Ein Programm, das ihn bei voller Ladung sicher auslöst, ist klein; es fehlt nur das Feld im Ring (3.4). |

## 6. Der bekannte Mangel aus E-080 (Körperbilder je Teil)

Die Gegner sind nach der **Zahl** der Abrisse gebacken (0, 1, 2), nicht je Teil. Mit festen Einheiten wird das schlimmer sichtbar, weil die Abriss-Wahl genau ein Teil nennt. Plan: **Teil 3.1b** (die zweite Sitzung von 3.1) backt je Gegnervariante die Masken je getragenem Teil (Bitmaske der abgerissenen Teile statt Zähler; bei höchstens drei Teilen sind das 8 statt 3 Bilder je Variante). Vorher misst 3.1b den Atlas (Seiten, MiB, Backzeit) wie in Teil 1.1; wird es zu teuer, backt es nur die Masken für Waffenarm und Kopf und zeichnet den Rest als Loch mit Funken.

## 7. Die zwei Versuche aus R9

Der Abriss in drei Stärken als Handy-Video und das Blatt eines Funds drei Sekunden zeigen: gehören zur Werkbank und laufen am Anfang von Teil 3.2 mit dem neuen Blatt. In 3.1a gibt es noch kein neues Blatt, nur die bisherigen Karten mit den Angaben der Einheit. Ergebnis (Teil 3.2): E-084.

## 8. Teile und Reihenfolge

1. **3.1a Feste Einheiten (diese Sitzung, kleinster spielbarer Schritt):** `src/data/units.ts` mit den 22 Einheiten, Beute gibt nur noch Einheiten, Anzeige ohne Seltenheit, GS, Güte und Eigenschaften (Signatur bleibt als Glanz), Sammlung mit Grenze statt Zerlegen, Spielstand Version 4 mit Umzug und Test, Texte Deutsch und Englisch, Begriffe in `CLAUDE.md`, Simulation, Wiki, `DESIGN.md`.
2. **3.1b Aufräumen (erledigt, E-082):** toter Würfel-Code weg, Härte nach Tiefe statt GS, Effekte mit Wirkung für die acht getragenen Waffen. Die Gegnerbilder je Teil (Abschnitt 6) baut Chat 2.13 parallel als eigenes Teil.
3. **3.2 Werkbank (erledigt, E-084):** Puppe, 8 Plätze, Reihe, Blatt mit Vergleich, Fähigkeiten wählen, Ring an der Werkbank (Daten, Spielstand 6); die zwei Versuche aus R9.
4. **3.3 Meisterschaft (erledigt, E-085)** bis Stufe 5 mit einer Gabelung (Spielstand 7).
5. **3.4 Ringmenü im Kampf** (ersetzt Soll 3 und Soll 10).

## 9. Prüfung (Gegenlesen dieses Entwurfs)

- **Leitsatz:** Was der Gegner trägt, ist genau die Einheit, die man bekommt; die Abriss-Wahl zeigt jetzt den Namen der Einheit. Erfüllt.
- **Spielstand:** Umzug ohne Verlust der ausgerüsteten Funde, Doppelte werden Schrott statt zu verschwinden. Erfüllt mit Test.
- **Verbote:** keine Käufe, Stärke nur aus Funden (Einheiten werden gefunden, nie gekauft), keine Begriffe des Vorbilds. «Mk» bleibt Version 1.0; der Start-Reaktor heisst darum «Notreaktor», nicht «Reaktor Mk1».
- **Risiko:** Die Simulation verliert die seltenen Funde mit drei Eigenschaften; die Einsatzzeit kann steigen. Gemessen in E-081.
- **Was fehlt:** ein Blatt nach R6 (3.2) und Effekte mit Wirkung (3.1b). Bis dahin ist der Unterschied zweier Einheiten derselben Familie: Fähigkeiten, Effekt, Hersteller-Werte und Aussehen.
