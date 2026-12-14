# Auftrag: CHROME REAVER – Cyborg-Looter mit Nah- und Fernkampf und Raum-Kämpfen

Das ist der ursprüngliche Auftrag, unverändert. Er ist die Messlatte für jede Entscheidung. Wo das Spiel davon abweicht, steht der Grund in `docs/DECISIONS.md`.

Chrome Reaver ist der geistige Nachfolger des alten A1X (Räume freikämpfen, Ausrüstung bauen), jetzt mit **Androiden und Cyborgs aus austauschbaren Teilen**. Dazu kommt ein Kampf, der **Nahkampf und Fernkampf** verbindet, und eine Beute-Spirale mit **roten Legenden-Teilen**. Übernommen werden Mechaniken, keine Namen.

**Leitsatz: Was ein Gegner trägt, kannst du haben.** Jeder besiegte Android kann seine Waffen und Körperteile fallen lassen. Bosse lassen ihre Signatur-Waffe oder ihren Signatur-Arm fallen. Du baust sie sofort im Lauf an und später im Hangar fest ein. Am eigenen Körper siehst du jedes Teil.

**Das oberste Ziel ist Spass.** Jede Entscheidung misst sich an drei Fragen: Fühlt sich der Treffer wuchtig an? Will ich noch einen Raum spielen? Habe ich gerade etwas bekommen, das mich freut?

## Vorlagen

- **`BanioX/project-byte-ninja` (Code-Grundlage):** Der Code ist der Startpunkt und wird angepasst. Er gehört demselben Besitzer, Übernehmen ist erlaubt.
  - Grafik: `src/art/voxel.ts`, `humanoid.ts` (Voxel-Menschen mit Gelenken und Posen), `palette.ts`, `scripts/build-art.ts`
  - Kampf: `src/core/skills.ts` (Hiebkette, schwerer Hieb, Hochschleudern, Luftkombo, Stampfer, Dash mit Perfekt-Ausweichen, Konter, Finisher), `damage.ts`, `status.ts`, `ai.ts`, `boss.ts` (Phasen, Schilde, Relais, Schwachstellen), `waves.ts`, `levelgen.ts`, `rng.ts`, `save.ts`, `bot.ts`
  - Eingabe: `src/input/*` (Tastatur, Maus, Gamepad, frei belegbares Touch)
  - Oberfläche: `src/ui/nav.ts`, Einstellungen, Barrierefreiheit
  - Ton: `src/audio/*`
  - Darstellung: `src/render/*` (Licht, Partikel, Bildeffekte)
  - Skripte: `sim.ts`, `design-doc.ts`, `doclib.ts`, `wiki.ts`, `gh-wiki.mjs`, `shots.mjs`, `trailer/`, `brand.ts`, `cf-embed.mjs`, dazu die CI
  - **Nicht übernehmen:** Byte, ECHO, Neon-Kowloon, Katanas als Namen, die Geschichte, die Schleich-Einsätze. Steel und Chrome bekommen eine eigene Welt.
- **`BanioX/siliziumnacht` (Zielbild für Lieferumfang):** README mit Inhaltstabelle, Wiki DE/EN, generierte `docs/DESIGN.md`, `docs/BALANCE.md` aus der Simulation, Spielanleitung mit Screenshots, Tests, Deploy.
- **`BanioX/A1X` (Lehre):** In der Geschichte vor der Generalrevision stehen Mechs, Waffen 1 bis 10, Verwandlung, Wächter und Begleiter.

---

## 0. Name, Repo, Rahmen

- **Name:** „Chrome Reaver“ (Deutsch und Englisch gleich). Kürzel im Code: `reaver` (Spielstand `reaver-slot-N`, `window.reaver`, Cache des Service Workers `reaver-vN`).
- **Namensprüfung:** Ist der Name belegt, gilt der erste freie aus: „Synthborn“, „Steel Reaver“, „Scrapborn“, „Chrome Harvest“. Keine Namen, die an bestehende Marken erinnern (Cyberpunk, Deus Ex, Nier, Detroit, Warframe, Armored Core, MechWarrior, Diablo und Ähnliche).
- **Repo:** privates Repo `BanioX/chrome-reaver`.
- **Diablo Immortal als Vorbild:** Gemeint ist die Tiefe der Ausrüstung (Legenden mit Fähigkeits-Effekten, Effekt auf ein anderes Teil übertragen, Rang-Aufwertung, die beim Tausch erhalten bleibt, Sternen-Kerne mit Gesamtbonus, Sätze, endloses Talentnetz).
  - **Verboten sind seine Begriffe:** Essenz, Legendärer Edelstein, Resonanz, Paragon, Ältestenriss, Wappen, Helliquarium. Ebenso seine Bilder und sein Geldmodell.
- **Monetarisierung:** Version 1 hat keine Käufe und keine Werbung. Später gelten die Regeln von A1X: nichts Kaufbares macht stärker, keine bezahlten Zufallsboxen, nichts, was Drops beschleunigt.
- **Rechtliches:** Grafik, Musik und Geräusche entstehen aus Code. Keine fremden Assets, Namen, Figuren oder typischen Looks. Kein Nemesis-System (geschützt).

## 1. Welt in drei Sätzen

Die Fabrik-KI **KILN** recycelt jeden Androiden, der nicht mehr gehorcht. Du bist **Null**, ein ausgemusterter Prototyp (Name änderbar), der aus dem Schmelzofen gekrochen ist. Du baust dich aus den Teilen deiner Jäger neu auf, Raum für Raum und Boss für Boss, bis zum Kern der Fabrik.

Die Geschichte ist leicht: Funksprüche vor und nach Bossen, 3 Akte, ein Ende, danach endlos.

## 2. Lehre aus A1X (warum das alte Spiel monoton wurde)

A1X hatte feste Waffen mit Stufe 1 bis 10, alles war kaufbar. Wer alles ausgebaut hatte, hatte kein Ziel mehr. Daraus folgen die Regeln:

1. **Kein Endzustand.** Gegenstandsstufe, Rang, Bedrohung und Talentnetz steigen ohne Ende, auf einer flacher werdenden Kurve.
2. **Beute statt Ladenkauf.** Stärke kommt aus Funden. Credits gibt es für die Werkstatt, nicht für Stärke.
3. **Investition geht nie verloren.** Rang-Aufwertungen bleiben beim Platz, legendäre Effekte lassen sich übertragen. Ein besserer Fund ist immer Freude, nie Verlust.
4. **Neue Regeln statt nur grösserer Zahlen.** Jede höhere Bedrohung bringt neue Gegner-Eigenschaften, Raum-Regeln und Beute-Klassen.
5. **Immer ein Jagdziel.** Die perfekte rote Legende, ein fehlender Kern-Stern, ein Satz, eine Signatur, die nächste Bedrohung.
6. **Builds statt einer besten Ausrüstung.** Fähigkeiten kommen aus den Waffen, Legenden verändern Fähigkeiten, Sätze und Kerne verstärken eine Richtung. Zwei Spieler mit demselben Rahmen spielen verschieden.

## 3. Technik (wie Byte-Ninja)

- Phaser 4, TypeScript strict, Vite, PWA (offline), Electron, Capacitor, Vitest, Playwright, GitHub Actions mit Wiki-Abgleich.
- **Aufbau:**
  - `src/core`: Logik ohne Phaser und DOM, mit festem Tick und Seed-Zufall
  - `src/data`: Inhalte als Tabellen
  - `src/game`: Szenen
  - `src/render`, `src/art`, `src/audio`, `src/ui`, `src/input`, `src/i18n`
  - `scripts`, `tests/unit`, `tests/e2e`
- **Grafik:** 3/4-Draufsicht mit Sprite Stacking aus Voxel-Rezepten, 16 Richtungen, Licht und Leuchtteile.
  - Der Körper besteht aus **Teilen mit Gelenken**: Kopf, Torso, Arme, Beine, Rücken.
  - Jedes Teil hat ein eigenes Voxel-Modell je Hersteller und Seltenheit. Die Waffen hängen sichtbar an Hand oder Arm.
  - Die Spielerfigur wird beim Ausrüsten in einen **Laufzeit-Atlas gebacken**, mit Cache je Kombination. Gegner kommen aus festen, vorgebackenen Varianten. So bleibt die Vielfalt ohne Kosten im Kampf.
- **Ziel:** 60 FPS auf einem Mittelklasse-Handy mit 120 Gegnern, 600 Geschossen und Partikeln. Für Geschosse, Hülsen, Trümmer und Zahlen nutzt du Objekt-Pools.
- **Querformat** im Kampf, der Hangar geht in beiden Ausrichtungen.
- Jedes Menü ist mit Touch, Maus, Tastatur und Gamepad bedienbar.

## 4. Kampf: Nahkampf und Fernkampf im Wechselspiel

### Grundregel

**Nahkampf lädt, Fernkampf entlädt.**

- Jeder Nahkampftreffer füllt **Ladung**. Fernkampf-Fähigkeiten und starke Schüsse verbrauchen sie.
- Der normale Fernkampfschuss braucht keine Ladung, ist aber schwächer als der Nahkampf.
- Daraus entsteht ein Rhythmus: hinein, Kombo, Ausweichen, aus Distanz entladen, wieder hinein.

### Nahkampf (aus Byte-Ninja)

- 5er-Hiebkette, schwerer Hieb (halten), Hochschleudern, Luftkombo, Stampfer.
- **Dash mit Perfekt-Ausweichen:** kurze Zeitlupe und eine volle Ladung.
- **Konter:** Ein Hieb im richtigen Moment **schlägt Geschosse zurück**. Nahkampf ist so die Antwort auf Fernkampf-Gegner.
- **Taumel:** Gegner haben eine Haltung. Ist sie gebrochen, kommt der Finisher.

### Abriss-Finisher (das Herzstück)

- Gegen einen taumelnden Gegner reisst der Finisher ihm einen Arm oder ein Teil ab, mit kurzer Nahaufnahme, Funkenregen und Ton.
- **Das abgerissene Teil fällt immer** als Fund: die Waffe des Gegners oder sein Körperteil.
- Elite und Wächter haben eine sichtbare Teil-Leiste. Jeder Finisher reisst ein Teil ab, bis zu 3 pro Elite.
- So wird Nahkampf direkt zu Beute.

### Fernkampf

- Twin-Stick: Rechter Stick oder Maus zielt. Auf Touch übernimmt eine Zielhilfe auf das nächste Ziel in Blickrichtung, mit manueller Wahl durch Wischen.
- Fernkampf hat Streuung und Rückstoss, getrennt nach Waffenfamilie.
- Nah- und Fernkampf haben **eigene Tasten**. Ein Schuss unterbricht die Kombo nicht, er setzt sie fort (Kombo-Zähler läuft weiter, eine gemischte Kombo gibt einen Stil-Bonus).

### Fähigkeiten kommen aus der Ausrüstung

- Die Nahkampfwaffe bringt 2 Fähigkeiten, die Fernkampfwaffe bringt 2, der Kern bringt die Ult. Das sind 5 Tasten: Nahkampf, Fernkampf, Dash, 4 Fähigkeiten, Ult.
- Jede Fähigkeit hat **Merkmale** als Daten: Sprung, Wirbel, Stoss, Strahl, Geschoss, Fläche, Feld, Beschwörung, Falle, Bewegung, und dazu ihre Schadensart.
- Legendäre Effekte und Sätze greifen auf diese Merkmale. Beispiel: „Deine Wirbel-Fähigkeiten ziehen Gegner an und enden in einer Explosion.“ So passt jede Legende zu vielen Waffen, und neue Waffen brauchen keine neuen Legenden.

### Ult: Exo-Rahmen

Die Ult des Kerns (die Mech-Mechanik aus A1X) baut für 12 Sekunden einen Mech-Panzer um dich. Du bist grösser und schwerer, hast eigene Angriffe und nimmst 50 % weniger Schaden. Jeder Kern hat eine eigene Exo-Form (Belagerung, Klingensturm, Drohnenträger …).

### Schadensarten und Zustände

- **Abwehr-Schichten:**
  - Schild: schwach gegen Energie und Elektro
  - Panzer: schwach gegen Kinetisch, Explosiv und Wucht
  - Struktur: schwach gegen Thermisch und Korrosiv
- **Zustände:** Brand, Schock, Frost, Korrosion, Erschütterung, Hack (der Gegner kämpft kurz für dich), Blutung (Kühlmittel-Leck).
- **6 Kombinationen** als Daten, z. B. Frost und Wucht ergeben Zerspringen, Schock und Korrosion ergeben Kurzschluss.

## 5. Der Körper: Rahmen, Teile, Variabilität

### Rahmen (6, Grundbauplan)

Der Rahmen legt Grundwerte, Bewegung, Dash-Art und eine Passive fest. Einen Rahmen bekommst du am Anfang. Die anderen schaltest du durch Boss-Siege und Erfolge frei, nie mit Credits.

| Rahmen | Art | Gefühl | Dash | Passive |
|---|---|---|---|---|
| Schemen | Android | schnell, leicht | Phasenschritt | Perfekt-Ausweichen lädt doppelt |
| Brecher | Cyborg | schwer, wuchtig | Rammstoss | Haltung der Gegner bricht 30 % schneller |
| Visier | Android | präzise | Rückwärtssprung | Fernkampf auf Taumelnde +40 % |
| Glut | Cyborg | aggressiv | Flammenspur | Brand stapelt doppelt |
| Weber | Android | Kontrolle | Kabelzug (Enterhaken) | Beschwörungen erben 30 % deiner Werte |
| Bastion | Cyborg | zäh | Schildstoss | Konter-Fenster doppelt so lang |

- **Android:** schneller, Energie-Schaden, kein Heilen durch Treffer, dafür Selbstreparatur.
- **Cyborg:** zäher, Wucht und Lebensraub, langsamere Regeneration.
- Die Art bestimmt sichtbar die Haut: Chrom und Linien bei Androiden, Fleisch, Narben und Nähte bei Cyborgs, stilisiert und ohne Gewalt-Ekel.

### Primärteile (8 Plätze, Legenden möglich)

1. Nahkampfwaffe (Hand oder Arm): bringt 2 Fähigkeiten
2. Fernkampfwaffe (Arm, Schulter oder Hand): bringt 2 Fähigkeiten
3. Kopf (Optik): kritische Treffer, Zielhilfe, Sicht
4. Torso (Panzerung): Struktur, Widerstände
5. Arme (Servos): Angriffstempo, Haltungsschaden
6. Beine: Tempo, Dash
7. Rücken (Düsen, Drohnenbucht, Kabelspule): Bewegung oder Beschwörung
8. Kern (Reaktor): Ladung, Ult und Exo-Form

### Sekundärteile (4 Plätze, Sätze)

Nervenchip, Herzpumpe, Synapse, Kühlkreis. Sie bringen Werte, Satz-Boni und **Sockel für Sternkerne**.

### Variabilität

- Jedes Teil passt in jeden Rahmen. Ein Schemen kann den Arm des Brecher-Bosses tragen.
- Teile mischen sich sichtbar: ein Hybrid-Körper aus 5 Herstellern sieht genau so aus.
- **Lackierungen und Muster** sind kosmetisch und kommen aus Erfolgen und dem Kodex.

## 6. Beute: das Herz des Spiels

### Grundsatz

Gegner und Spieler nutzen dieselben Teile-Daten. Was du an einem Gegner siehst (Waffe, Arm, Kopf), kann fallen. Mit dem Abriss-Finisher fällt es sicher.

### Waffen

- **Nahkampf (12 Grundtypen):** Klinge, Doppelklinge, Hammer, Faust (Hydraulik), Sichel, Lanze, Kettensäge, Peitschenkabel, Schildklinge, Bohrarm, Krallen, Plasmaschwert.
- **Fernkampf (12 Grundtypen):** Handlaser, Pulsgewehr, Schrotarm, Railgewehr, Raketenschulter, Granatwerfer, Flammenarm, Teslabogen, Nadelwerfer, Strahlkanone, Drohnenwerfer, Minenleger.
- Jeder Grundtyp hat 4 bis 6 mögliche Fähigkeiten, und ein Fund würfelt 2 davon. **Auch zwei gleiche Waffen spielen sich verschieden.**

### Seltenheit

Jede Seltenheit hat eine feste Farbe, einen eigenen Klang und eine eigene Lichtsäule.

| Seltenheit | Farbe | Eigenschaften | Besonderes |
|---|---|---|---|
| Normal | weiss | 1 | |
| Verstärkt | blau | 2 | |
| Selten | gelb | 3 | |
| **Legendär** | **rot** | 3 | eine **legendäre Eigenschaft**, die eine Fähigkeit oder ein Merkmal verändert (siehe unten) |
| **Signatur** | **rot mit goldener Krone** | 2 | nur von Bossen: feste Boss-Fähigkeit, eigenes Modell, eigener Fund-Moment |
| Satzteil | grün | | nur Sekundärteile, Satz-Bonus bei 2, 4 und 6 Teilen (6 durch Sockel-Kerne erweitert) |
| Uralt (ab Bedrohung 15) | rot mit violettem Kern | 4 | legendäre Eigenschaft mit höchster Wirkstufe |

### Rote Legenden (eigene Umsetzung)

- **Rund 60 legendäre Eigenschaften**, je auf Platz und Merkmal gebunden. Beispiele:
  - Kopf: „Kritische Treffer markieren, Markierte nehmen 15 % mehr Schaden von Fernkampf.“
  - Nahkampfwaffe: „Der 5. Hieb der Kette entlädt einen Strahl in Blickrichtung.“
  - Beine: „Dash hinterlässt eine Mine.“
  - Rücken: „Beschwörungen explodieren beim Ablauf.“
- **Wirkstufe 1 bis 5** je Legende, gewürfelt beim Fund. Uralt ist immer 5.
- **Abdruck** (Übertragung des Effekts):
  - Eine rote Legende wird in der Werkstatt zerlegt. Ihr Effekt wird dabei **dauerhaft im Archiv gespeichert**, mit der höchsten je gefundenen Wirkstufe.
  - Jedes Teil desselben Platzes kann den Effekt aus dem Archiv übernehmen. Das kostet einen **Leerkern** (aus dem Zerlegen) und Credits.
  - So kommt jede gute Legende auf ein Teil mit besseren Werten, und **jeder rote Fund füllt das Archiv**. Kein roter Fund ist wertlos.
- **Rang-Aufwertung:**
  - Jedes Primärteil hat einen Rang von 0 bis 50. Jeder Rang gibt +2 % der Grundwerte, alle 10 Ränge ein Bonus-Wert.
  - Kosten: Schrott, Credits und ab Rang 20 Legenden-Splitter.
  - **Rang-Übertrag:** Rüstest du ein neues Teil im selben Platz aus, wird der Rang sofort, kostenlos und vollständig übertragen. Die Aufwertung gehört dem Platz, nicht dem Teil.
  - Ab Bedrohung 10 steigt das Höchstmass in 10er-Schritten weiter.

### Sternkerne (Sockel-Kerne)

- **24 Sternkerne** mit eigenem Effekt, Sterne 1 bis 5 (bestimmen Höchstrang und Grundwirkung), Rang 1 bis 10. Beispiele:
  - „Jeder 10. Treffer schlägt einen Blitz ein.“
  - „Unter 30 % Struktur: 3 s Schild.“
  - „Abriss-Finisher heilen 10 %.“
- **3 aktive Kern-Plätze** im Kern-Rahmen mit vollem Effekt.
- Weitere Sternkerne in den Sockeln der Sekundärteile geben nur Werte.
- **Gleichtakt:** Die Summe aller Sterne und Ränge ergibt einen Bonus auf Grundwerte. Das ist ein langes, stetiges Ziel.
- **Herkunft:** Sternkerne fallen selten in Einsätzen und aus Boss-Jagden. Höhere Sterne gibt es bei höherer Bedrohung.
- **Aufwerten:** mit doppelten Kernen oder Kernstaub (aus dem Zerlegen).
- **Kein Kauf mit Geld, nie.**

### Weitere Werte eines Fundes

- **Gegenstandsstufe (GS):** folgt Tiefe und Bedrohung, ohne Obergrenze, skaliert die Grundwerte.
- **Güte 0 bis 100 %:** Die Werte werden innerhalb einer Spanne gewürfelt. Die perfekte Signatur ist ein Ziel für 100 und mehr Stunden.
- **Hersteller (6 erfundene):** eigene Optik (Formen, Farben, Leuchtlinien) und je ein Satz für die Sekundärteile.
- **Eigenschaften (rund 50):** Tabelle mit Gewichtung und Spannen je GS.

### Drops und Pity

- **Normale Gegner:** Credits, Schrott und Funde. Sie lassen bevorzugt das fallen, was sie tragen.
- **Abriss-Finisher:** Das abgerissene Teil fällt immer.
- **Elite:** sicher 1 Teil, mindestens Selten, plus Teil-Leiste mit Abriss.
- **Wächter:** sicher 1 rote Legende beim ersten Sieg, danach 30 %. Dazu ihr Signatur-Körperteil mit einer Chance.
- **Bosse:**
  - Beim ersten Sieg ist die Signatur sicher. Danach 25 %, und nach 4 Siegen ohne Signatur kommt sie sicher.
  - Je Sieg dazu 1 rote Legende und 2 seltene Funde.
- **Legenden-Pity:** Nach 20 Selten-Funden ohne Rot ist der nächste rot. Die Zählung siehst du im Kodex.
- **Inszenierung:**
  - Rot: kurze Zeitlupe, rote Lichtsäule, eigener Klang, Text „LEGENDE“.
  - Signatur: dazu Kamerafahrt, Schriftzug „SIGNATUR GEBORGEN“ und die Waffe dreht sich in der Säule.
  - Dieser Moment muss sich wie ein Gewinn anfühlen.

### Hangar und Inventar

- In der Mitte steht die Figur als Ankleidepuppe, dreht sich und zeigt alle Teile. Rundherum liegen 8 Primär- und 4 Sekundärplätze, die Kern-Plätze und der Gleichtakt-Wert.
- **Lager mit 300 Plätzen:** Filter (Platz, Seltenheit, Merkmal, Hersteller), Sortierung, Vergleich mit grünen und roten Pfeilen, „Bestes ausrüsten“, Sperren-Stern, Auto-Zerlegen nach Seltenheit, Massen-Zerlegen.
- Das **Archiv der Legenden** zeigt alle Effekte, gefundene und fehlende (als Umriss), mit Fundort.
- **5 Bauten** (Loadouts) lassen sich speichern, auch mit Kernen.
- **Trainingsraum** (aus Byte-Ninja) mit Zielattrappen, Schadens- und DPS-Anzeige.

### Werkstatt

- **Zerlegen:** ergibt Schrott, Leerkerne, Legenden-Splitter und Kernstaub. Rote Teile füllen das Archiv.
- **Umschmieden:** 1 Eigenschaft wird neu gewürfelt. Die Kosten steigen pro Teil.
- **Abdruck:** einen Effekt aus dem Archiv auf ein Teil prägen.
- **Rang aufwerten** und **Sternkerne aufwerten**.
- **Nachrüsten:** hebt die GS eines Lieblingsteils auf die aktuelle Höchststufe.

## 7. Spielablauf

### Kernschleife

Hangar → Einsatz wählen → Räume freikämpfen → nach jedem Raum 2 bis 3 Türen mit sichtbarer Belohnung → Wächter → Boss → zurück in den Hangar → einbauen, Werkstatt → nächster Einsatz.

### Ein Raum

- Eine Arena mit zerstörbarer Deckung (Kisten, Tanks, die explodieren, Fliessbänder, Pressen als Falle). Wracks bleiben liegen.
- Die Türen schliessen sich. 2 bis 4 Wellen, angekündigt durch Abwurfkapseln oder Fliessbänder.
- Ein Raum dauert 45 bis 90 Sekunden. Danach gehen die Türen auf, die Beute fliegt zum Spieler (Magnet), Teile bleiben mit Lichtsäule liegen.

### Raum-Arten (Symbol an der Tür)

- Kampf
- Elite (mit Teil-Leiste)
- Beutelager
- Feldwerkstatt (reparieren oder einen Fund sofort umschmieden)
- Händler-Drohne (Credits gegen ausgewählte Funde)
- Ereignis (Risiko gegen Lohn)
- Kopfgeld (benannter Android mit vollem Loadout)
- Wächter
- Boss

### Ein Einsatz

- Eine Zone mit 10 bis 12 Räumen als verzweigter Graph, einem Wächter in der Mitte und einem Boss am Ende. Ein Einsatz dauert 12 bis 18 Minuten.

### Im Lauf

- **Feldtausch:** Jeden Fund rüstest du sofort aus, über die Vergleichskarte und ein Tippen auf „Ausrüsten“. Der Rang wird sofort übertragen. **So spielt man die gerade erbeutete Boss-Waffe noch im selben Lauf.**
- **Protokolle:** Nach jedem Raum wählst du 1 aus 3 Protokollen, Vorteile nur für diesen Lauf (40 Stück, mit Synergien zu Merkmalen, z. B. „Konter laden 2 Ladung“).
- **Nichts geht verloren:** Auch bei Zerstörung bleiben alle Funde und Credits. Verloren gehen nur die Protokolle. Die Reparatur ist kostenlos.

## 8. Gegner, Wächter, Bosse

### 24 Gegnerarten

Androiden, Cyborgs, Drohnen und kleine Mechs mit lesbarem Verhalten und angekündigten Angriffen.

- Nahkampf: Schlitzer, Brecher-Drohne, Krallenläufer, Schildwache, Kamikaze-Puppe
- Fernkampf: Schütze, Scharfschütze, Raketenträger, Flammer, Teslaspule
- Unterstützung: Reparatur-Drohne, Schild-Drohne, Kommandant (stärkt Nahe), Wiederbeleber (setzt Wracks zusammen), Störsender
- Spezial: Tarnläufer, Magnetkran, Fliessband-Werfer, Spinnenmine, Bohrer aus dem Boden, Kopierer (teilt sich), Träger (entlässt Drohnen)
- Schwer: Fabrik-Mech, Pressen-Golem
- **Viele tragen echte Beute-Waffen und -Teile** aus der Tabelle ihrer Zone und Stufe, sichtbar am Modell.

### Elite-Eigenschaften (12)

Abgeschirmt, Glühend (Feuerspur), Teleport, Spiegelnd (wirft Geschosse zurück, nur Nahkampf bricht ihn), Wütend, Magnetisch, Splitternd, Heilend, Getarnt, Explodierend, Klonend, Beschleunigt. Ab höherer Bedrohung kombinieren sie sich.

### Wächter (6, je Zone einer)

Mini-Bosse mit 2 Phasen und Teil-Leiste. Jeder hat ein Signatur-Körperteil (z. B. die Sprungbeine der Spinnenwächterin oder die Kabelspule des Webers).

### Bosse (12, je Zone 2)

Jeder Boss hat 3 Phasen, Schwachstellen und abreissbare Teile. Ein Finisher an einer Schwachstelle reisst ein Teil ab und schwächt den Boss sichtbar. Dazu kommt eine Arena-Regel und eine Signatur, die der Boss selbst benutzt. Die Namen sind eigene Erfindungen, auf Deutsch und Englisch.

| Zone | Boss | Signatur (Spieler-Version) |
|---|---|---|
| Schrotthalde | Mahlwerk (Recycler-Mech) | Schredderfaust: Nahkampf, saugt an und zermahlt |
| Schrotthalde | Sandviper (Kettenschlange) | Sandstrahl-Lanze: durchschlagender Strahl, der blendet |
| Hochofen | Glutvogt (Cyborg-Schmied) | Schmelzhammer: Hiebe hinterlassen Lavapfützen |
| Hochofen | Ambossträger | Pressenarm: Stampfer mit Schockwelle |
| Kühlwerk | Eisgräfin (Android-Duellantin) | Frostklinge: Konter friert ein, Gefrorene zerspringen |
| Kühlwerk | Lawine (Raketen-Mech) | Schwarmschulter: 12 Mini-Raketen, die Ziele suchen |
| Spulenfeld | Spulenmutter | Kettenblitz-Arm: springt auf 6 Ziele |
| Spulenfeld | Donnerkäfer | Donnerschlag: geladenes Railgewehr durch alles |
| Montagehalle | Puppenmeister (steuert Kopien) | Fadenspule: übernimmt Gegner kurz (Hack) |
| Montagehalle | Spiegelritter | Prismenklinge mit Reflektorschild |
| KILN-Kern | Zwillinge Alpha und Omega | Zwillingskerne: Nah- und Fernwaffe laden sich gegenseitig |
| KILN-Kern | KILN | Kern der Fabrik: Omega-Ult (eigene Exo-Form). KILN wechselt in den Phasen die Signaturen früherer Bosse |

## 9. Leistungskurve und Endspiel (ohne Deckel)

### Zahlenrahmen (alles in `src/data/balance.ts`)

- **Grundwerte:** `basis × 1,06^GS`. Die Lebenspunkte der Gegner wachsen mit `1,065^GS` und dazu mit der Bedrohung.
- **Vorsprung des Spielers:** Er kommt aus Rang, Legenden und Wirkstufen, Sätzen, Sternkernen und Gleichtakt, Meisterschaft und Talentnetz. Ein durchdachter Build ist 40 bis 80 % stärker als ein zufälliger Build derselben GS.
- **Zielzeiten bei passender GS:**
  - normaler Gegner 1 bis 3 Sekunden
  - Elite 15 bis 25 Sekunden
  - Wächter 45 bis 70 Sekunden
  - Boss 90 bis 150 Sekunden
- **Gefühl:** Jedes echte Upgrade bringt +5 bis 15 %. Alle 20 bis 40 Sekunden passiert etwas Belohnendes. Die erste rote Legende kommt in der ersten Viertelstunde, die erste Signatur im ersten Bosskampf.

### Bedrohung 1 bis ∞

- Bedrohung 1 ist die Kampagne bis KILN, etwa 6 bis 10 Stunden.
- Danach hebt jede Stufe GS und Beute-Qualität und fügt **eine Regel aus einem Pool** hinzu, z. B. „Alle Gegner tragen Schilde“, „Wracks stehen einmal wieder auf“, „Elite zu zweit“.
- Ab Bedrohung 5 gibt es neue Gegner-Varianten, ab 10 einen höheren Rang-Deckel und 5-Sterne-Kerne, ab 15 Uralt-Funde.

### Langzeitziele

- **Einsatzbefehle:** Karten von Wächtern und Bossen, 1 bis 3 am Terminal einlegen. Sie machen den Einsatz härter und die Beute besser.
- **Boss-Jagd:** Mit einem Peilsender kämpfst du direkt gegen einen bestimmten Boss. So farmt man gezielt Signaturen und Sternkerne.
- **Kopfgelder:** Benannte Androiden mit Persönlichkeit und festem Loadout. Besiegt, lassen sie alles fallen.
- **Kodex:** alle Teile, Legenden, Signaturen, Sätze, Sternkerne und Gegner. Fehlendes steht als Umriss mit Fundort da. Meilensteine geben Titel, Lackierungen und kleine gedeckelte Boni.
- **Waffenmeisterschaft je Grundtyp:** schaltet **neue Fähigkeiten und Kombo-Enden** frei, nicht nur Prozente.
- **Kalibrierungsnetz (endlos):** Jede Stufe nach der Höchststufe gibt einen Punkt. Rund 80 Knoten in 4 Bereichen (Nahkampf, Fernkampf, Zähigkeit, Beute), danach wiederholbare Knoten mit sinkendem Ertrag.
- **Wochen-Operation:** Fester Seed je Kalenderwoche, Bestenliste nur auf dem Gerät, ein garantierter roter Fund.
- **Erfolge (60):** schalten Rahmen, Lackierungen, Protokolle und Ereignisse frei.
- **Ziel-Anzeige im Hangar:** Hier stehen immer die 3 nächsten Ziele, z. B. „Noch 2 Siege bis zur Signatur-Pity beim Glutvogt“, „Archiv: 41 von 60 Legenden“, „1 Teil fehlt zum Satz Ferrox-4“.

## 10. Spass-Handwerk (Pflicht)

- **Wucht:**
  - Bei schweren Treffern stoppt das Bild 30 bis 60 ms (Hit-Stop).
  - Das Bild wackelt nach Gewicht, abschaltbar.
  - Dazu Funken je Abwehr-Schicht (Schild blau, Panzer orange, Struktur weiss), fliegende Teile und Kühlmittel, bleibende Wracks und eine Stil-Wertung für gemischte Kombos.
- **Abriss-Moment:** kurze Nahaufnahme, Metallreissen, das Teil wirbelt mit Lichtsäule davon.
- **Klang:**
  - Servos, Schritte je Rahmen, eigene Klänge je Waffenfamilie.
  - Beute-Klang je Seltenheit, eigener Stich für Rot und Signatur.
  - Musik mit Ebenen, die mit der Kampfintensität zunehmen, und ein Boss-Thema je Zone.
- **Lesbarkeit:** Gegner-Geschosse sind klar von den eigenen unterscheidbar. Angriffe sind immer angekündigt. Ein Modus für Farbsehschwäche ist eingebaut, und Rot ist zusätzlich mit Form markiert (Krone, Rauten-Rahmen).
- **Fairness:** Treffer haben keine reine Zufallsspitze. Der Spieler stirbt immer erkennbar an etwas.
- **Fluss:** Vom Hangar in den Kampf brauchst du höchstens 2 Tipps. Nach dem Tod gibt es „Nochmal“ direkt. Ein Lauf wird beim Schliessen gespeichert und läuft danach weiter.
- **Epilepsie-sicher:** höchstens 3 Blitze pro Sekunde, und „Bewegung reduzieren“ wird beachtet.

## 11. Spielstand

- 3 Spielstände, versioniert, mit `fresh()`, `migrate()`, `SAVE_VERSION` und Tests.
- Export und Import als Datei und über die Zwischenablage.
- Der Lauf-Zustand wird gesichert. Eigener Spielstand für Tests über `VITE_SAVE_KEY`.

## 12. Lieferumfang (wie Siliziumnacht und Byte-Ninja)

- **README.md:** Banner, Abzeichen, Trailer, Galerie, Inhaltstabelle mit Zahlen, Steuerungstabelle (Tastatur, Gamepad, Touch), Schnellstart, URL-Schalter, Aufbau, „Inhalte hinzufügen“, Prüfen, Veröffentlichen.
- **CLAUDE.md:** Regeln im Stil von Byte-Ninja und Siliziumnacht: Prüfungen vor jedem Commit, Wiki- und Docs-Pflicht, Balance-Pflicht, i18n, Spielstand, Entscheidungen, Antworten auf Deutsch mit „du“.
- **docs/:**
  - `DESIGN.md` (generiert), `BALANCE.md` (Simulation), `DECISIONS.md`, `ART_SPEC.md` (Hersteller-Formen, Seltenheitsfarben, Android/Cyborg-Bildsprache), `ROADMAP.md`
  - `Anleitung.md` und `Manual.md` mit Screenshots
- **wiki/ und wiki/en/:** generiert, mit Bildern aus dem Spiel, auch als GitHub-Wiki (`wiki:github`). Seiten:
  - Grundlagen, Kampf (Nah- und Fernkampf, Ladung, Konter, Abriss), Rahmen, Plätze und Werte, Nahkampfwaffen, Fernkampfwaffen, Fähigkeiten und Merkmale
  - Rote Legenden (alle 60 mit Wirkstufen), Abdruck und Archiv, Rang-Aufwertung, Sternkerne und Gleichtakt, Sätze und Hersteller, Seltenheit und Drops (alle Chancen und Pity), Werkstatt, Signaturen
  - Gegner, Elite-Eigenschaften, Wächter, Bosse (Phasen, Schwachstellen)
  - Zonen und Räume, Protokolle, Bedrohung und Regeln, Einsatzbefehle, Kodex, Meisterschaft, Kalibrierungsnetz, Erfolge
- **Tests:**
  - Unit: Schaden und Abwehr-Schichten, Ladung, Konter, Haltung und Abriss, Beute-Würfe (100 000 Würfe mit Seed), Pity, Rang-Übertrag, Abdruck, Sternkerne und Gleichtakt, Werkstatt-Kosten, Spielstand-Umzug, jeder Text in beiden Sprachen.
  - E2E: Titel → Hangar → Einsatz → Raum frei → Elite-Abriss → Teil im Feld ausrüsten → Boss → Signatur → im Hangar sichtbar am Körper. Dazu Stresstest mit FPS-Messung.
- **Simulation:** Ein Bot spielt mehrere Build-Profile (Nahkampf, Fernkampf, gemischt, Beschwörung) über viele Einsätze ohne Grafik. Ausgabe: Zeiten je Raum und Gegnerklasse, Tode, Funde pro Stunde je Seltenheit, Zeit bis zur ersten Legende und Signatur, Machtzuwachs pro Stunde über 100 simulierte Stunden, Anteil Nah- und Fernkampf am Schaden.
- **Debug:** F3, `?play`, `?bot`, `?stress`, `?seed=`, `window.reaver.fast(sek)`, Admin unter „Test“ (Zone, Raum oder Boss direkt, Funde erzeugen, Bedrohung setzen).
- **Plattformen:** PWA, Electron, Capacitor. Cloudflare-Worker `chrome-reaver` über `cf-embed.mjs`, Deploy erst nach Okay des Besitzers.
- **Zum Schluss:** Trailer und Galerie über `npm run trailer` und `npm run shots`.

## 13. Vorgehen in Phasen

Nach jeder Phase: `npm run typecheck && npm test && npm run build`, dann committen und pushen, danach eine kurze Meldung auf Deutsch mit Screenshots (Desktop und Handy quer).

1. **Gerüst aus Byte-Ninja:** neues Repo, Code-Basis übernommen und umbenannt, alles Fremde (Byte, ECHO, Kowloon, Schleichen) entfernt, Titel, leerer Hangar, CI grün.
2. **Kampf-Kern (Vertical Slice):** Rahmen Schemen, Teile-Körper mit Laufzeit-Atlas, 2 Nahkampf- und 2 Fernkampfwaffen mit Fähigkeiten, Ladung, Konter, Haltung, Abriss-Finisher, 1 Zone mit 6 Räumen und Türen-Wahl, 6 Gegner, 1 Boss mit Signatur und Inszenierung, Feldtausch.
   - **Spass-Prüfung:** Macht der Wechsel aus Nah- und Fernkampf Freude? Fühlt sich der Abriss gut an? Will man den Boss nochmal? Erst bei Ja geht es weiter.
   - 60 FPS im Stresstest.
3. **Beute-System komplett:** Seltenheiten, rote Legenden mit Wirkstufen, Archiv und Abdruck, Rang mit Übertrag, Sternkerne und Gleichtakt, Sätze, Pity, Lager, Werkstatt.
4. **Inhalt:** 6 Rahmen, 24 Waffen-Grundtypen mit Fähigkeiten, alle Körperteile von 6 Herstellern, 24 Gegner, 12 Elite-Eigenschaften, 6 Zonen, 6 Wächter, 12 Bosse, Raum-Arten, 40 Protokolle, Ereignisse, Kopfgelder, Exo-Formen, Funksprüche.
5. **Endspiel:** Bedrohung mit Regel-Pool, Einsatzbefehle, Boss-Jagd, Kodex, Meisterschaft, Kalibrierungsnetz, Wochen-Operation, Erfolge, Ziel-Anzeige.
6. **Balance:** Simulation, Kurve gegen Abschnitt 9, `docs/BALANCE.md`. Keine Waffe und kein Rahmen dominiert, Nah- und Fernkampf sind beide stark, bis 100 Stunden gibt es weder Deckel noch Wand.
7. **Glanz:** Klang, Musik, Effekte, Barrierefreiheit, Tutorial im ersten Einsatz in 3 kurzen Hinweisen, Trainingsraum.
8. **Doku und Auslieferung:** README, Wiki DE/EN mit Bildern, `DESIGN.md`, Anleitung und Manual, E2E, Electron und Capacitor. Zum Schluss ein Bericht mit Inhaltstabelle, Balance-Ergebnis und offenen Punkten.

## 14. Abnahme (fertig, wenn …)

- Ein neuer Spieler ist nach höchstens 60 Sekunden im Kampf und hat nach 5 Minuten einem Elite-Gegner den Arm abgerissen und angebaut.
- Jeder Boss lässt beim ersten Sieg seine Signatur fallen. Sie ist sofort benutzbar und danach im Hangar am Körper sichtbar.
- Rang-Übertrag und Abdruck sorgen dafür, dass ein besserer Fund nie Fortschritt kostet. Das ist mit Tests belegt.
- Die Simulation zeigt für 100 Stunden steigende Macht ohne Deckel. In jeder Phase gibt es mindestens 3 sichtbare nächste Ziele.
- 60 FPS im Stresstest auf Handy-Grösse, alle Tests grün, Wiki DE/EN und `DESIGN.md` stimmen mit den Daten überein.
- Kein fremder Name, kein fremdes Asset, kein Begriff aus Diablo Immortal, kein ß in deutschen Texten (immer „ss“).
