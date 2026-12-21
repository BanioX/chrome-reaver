<!-- Automatisch erzeugt aus den Spieldaten (npm run docs). Nicht von Hand bearbeiten. -->
# Chrome Reaver: Werte (Stand Phase 2)

Alle Zahlen stammen aus `src/data` und `src/core`. Die Abstimmung mit dem Bot steht in `docs/BALANCE.md`.

## Spielerfigur

| Wert | Grundwert |
|---|---|
| Struktur | 100 |
| Schild | 40 |
| Panzer | 30 |
| Tempo | 112 |
| Kritische Chance | 5 % |
| Kritischer Schaden | ×1,5 |
| Dashes in Folge | 2 |
| Dash-Abklingzeit (s) | 1,05 |
| Dash-Weite | 78 |
| Perfekt-Ausweichen: Zeitfenster (s) | 0,16 |
| Zeitlupe nach Perfekt-Ausweichen (s) | 0,6 |
| Finisher-Reichweite (px, nur im Taumel) | 40 |
| Kombo bleibt (s) | 2,6 |

## Stil-Ränge

| Stil-Rang | Ab Stilpunkten |
|---|---|
| D | 0 |
| C | 40 |
| B | 100 |
| A | 180 |
| S | 280 |
| SS | 400 |
| SSS | 560 |

## Steuerung

| Aktion | Tastatur und Maus | Gamepad (Knopf) |
|---|---|---|
| Hoch | W, ↑ | – |
| Runter | S, ↓ | – |
| Links | A, ← | – |
| Rechts | D, → | – |
| Angriff (halten: schwer) | Linke Maustaste, J | 2 |
| Feuern (halten) | Rechte Maustaste, K | 7 |
| Aufwärtsschlag | V, Mittlere Maustaste | 12 |
| Stampfer | B | 13 |
| Dash | ␣, ⇧ | 0 |
| Interagieren (halten: ganze Karte) | C | 6 |
| Fähigkeit 1 (Nahkampf) | Q | 3 |
| Fähigkeit 2 (Nahkampf) | E | 1 |
| Fähigkeit 3 (Fernkampf) | R | 4 |
| Fähigkeit 4 (Fernkampf) | F | 5 |
| Exo-Rahmen | X | – |
| Kamera links | , | 14 |
| Kamera rechts | . | 15 |
| Pause | Esc, P | 9, 8 |

## Nahkampfwaffen

| Nahkampfwaffe | Schaden | Kritisch | Kombo-Schläge | Beschreibung |
|---|---|---|---|---|
| Klinge | 15 | 5 % | 5 | Schlichte Energieklinge. Schnell, sauber, ohne Schnörkel. |

### Hiebe: blade

| Hieb | Dauer (s) | Schadensfaktor | Schaden | Reichweite | Winkel | Taumeln (s) |
|---|---|---|---|---|---|---|
| Kette 1 | 0,3 | ×0,68 | 10,2 | 30 | 140° | 0,24 |
| Kette 2 | 0,3 | ×0,72 | 10,8 | 30 | 140° | 0,24 |
| Kette 3 | 0,38 | ×0,95 | 14,3 | 33 | 110° | 0,24 |
| Kette 4 (Vorstoss) | 0,34 | ×0,9 | 13,5 | 40 | 50° | 0,24 |
| Kette 5 (Wirbel) | 0,52 | ×0,85 | 12,8 | 36 | 360° | 0,4 |
| Schwerer Hieb (halten) | 0,46 | ×3 | 45 | 42 | 190° | 0,7 |
| Aufwärtsschlag | 0,42 | ×1,2 | 18 | 32 | 140° | 1,1 |
| Luftschlag | 0,27 | ×1 | 15 | 32 | 170° | 0,5 |
| Stampfer | 0,42 | ×1,9 | 28,5 | 42 | 360° | 0,8 |

## Waffen

| Waffe | Platz | Werte | Fähigkeiten | Beschreibung |
|---|---|---|---|---|
| Klinge | Nahkampfwaffe | Kritische Trefferchance 3 %, Angriffstempo 5 % | Wirbelschnitt, Sturmstich, Sprunghieb, Klingenwelle | Schnelle Energieklinge. Fünf Hiebe in kaum mehr als einer Sekunde. |
| Hammer | Nahkampfwaffe | Haltungsschaden 10 %, Struktur 10 | Beben, Hammerwirbel, Sprungschmetterer, Schockfeld | Schwerer Zweihänder. Langsam, breite Bögen, bricht Haltung doppelt. |
| Schredderfaust | Nahkampfwaffe | Haltungsschaden 8 %, Panzer 10, Schrott-Fund 0,3 | Mahlstrom, Schrottschuss (fest, Signatur) | Der Mahlarm des Mahlwerks. Saugt an, zermahlt, spuckt Schrott. |
| Pulsgewehr | Fernkampfwaffe | Fernkampfschaden 3 % | Fächersalve, Überlaststrahl, Wachdrohne, Stasismine | Schnelle Energiesalven mit enger Streuung, die im Dauerfeuer wächst. |
| Schrotarm | Fernkampfwaffe | Haltungsschaden 5 %, Panzer 5 | Wuchtschuss, Rückstosssprung, Splittermine, Glutatem | Am Unterarm montiert. Breiter Kegel, harter Rückstoss. |
| Faust | Nahkampfwaffe | – | Raketenstoss, Bodenschlag, Schockballen, Faustwirbel | Die leere Hand. Schnelle, harte Schläge; ihre Stärke kommt aus den Armen. |

### Fähigkeiten

| Fähigkeit | Quelle | Merkmale | Abklingzeit (s) | Ladung | Beschreibung |
|---|---|---|---|---|---|
| Wirbelschnitt | Nahkampf | Wirbel | 8 | – | Dreht sich mit der Klinge und trifft alles ringsum mehrfach. |
| Sturmstich | Nahkampf | Stoss | 7 | – | Schiesst nach vorn und durchbohrt jede Reihe. |
| Sprunghieb | Nahkampf | Sprung, Fläche | 10 | – | Springt zum Ziel und schlägt mit einer Druckwelle auf. |
| Klingenwelle | Nahkampf | Geschoss | 6 | – | Schleudert eine Energiesichel, die durch Gegner fliegt. |
| Beben | Nahkampf | Fläche | 9 | – | Schlägt in den Boden: ein Kegel aus Wucht, der erschüttert. |
| Hammerwirbel | Nahkampf | Wirbel | 11 | – | Kreiselt mit dem Hammer und zieht Gegner heran. |
| Sprungschmetterer | Nahkampf | Sprung, Fläche | 12 | – | Springt auf das Ziel und erschüttert alles am Landeplatz. |
| Schockfeld | Nahkampf | Feld, Fläche | 13 | – | Rammt einen Pfahl in den Boden, der Gegner ringsum schockt. |
| Fächersalve | Fernkampf | Geschoss | 4 | 30 | Feuert einen Fächer aus sieben Geschossen. |
| Überlaststrahl | Fernkampf | Strahl | 6 | 45 | Ein Strahl, solange du hältst, bis zu einer Sekunde. |
| Wachdrohne | Fernkampf | Beschwörung | 8 | 50 | Setzt eine Drohne aus, die acht Sekunden lang mitschiesst. |
| Stasismine | Fernkampf | Falle | 6 | 35 | Legt eine Mine, die Gegner beim Auslösen einfriert. |
| Wuchtschuss | Fernkampf | Fläche | 5 | 40 | Ein schwerer Kegel, der Gegner weit zurückwirft. |
| Rückstosssprung | Fernkampf | Bewegung | 3 | 25 | Schiesst in den Boden und springt davon. Die Startstelle brennt. |
| Splittermine | Fernkampf | Falle | 7 | 35 | Eine Mine, die in einem Splitterkranz zerplatzt. |
| Glutatem | Fernkampf | Fläche | 8 | 60 | Speit einen Kegel aus Glut, der Gegner in Brand setzt. |
| Mahlstrom | Nahkampf | Wirbel, Fläche | 12 | – | Ein Sog aus Schrott: zieht Gegner heran und zermahlt sie. |
| Schrottschuss | Nahkampf | Geschoss | 7 | – | Spuckt eine Ladung Schrott. Kostet keine Ladung. |
| Raketenstoss | Nahkampf | Stoss | 7 | – | Schiesst mit der Faust voran durch die Reihe und wirft alles zurück. |
| Bodenschlag | Nahkampf | Fläche | 9 | – | Schlägt mit der Faust in den Boden. Die Welle erschüttert alles ringsum. |
| Schockballen | Nahkampf | Geschoss | 6 | – | Ein Schlag ins Leere schickt eine Druckwelle nach vorn, die durch Gegner geht. |
| Faustwirbel | Nahkampf | Wirbel | 10 | – | Ein Hagel aus Schlägen vor dir, solange er dauert. |

### Meisterschaft

Punkte je Familie (Schaden an Gegnern): Stufe 2: 2500, Stufe 3: 8000, Stufe 4: 22000, Stufe 5: 45000.

| Familie | Je Stufe | Stufe 2 | Stufe 3 | Stufe 4 | Stufe 5 |
|---|---|---|---|---|---|
| Faust | +6 % Schaden | **Eiserner Griff:** Ein Abriss mit der Faust füllt den Schild. | A **Druckfaust:** Jeder dritte Schlag stösst eine Druckwelle aus. B **Taktgeber:** Jeder vierte Schlag kühlt deine Fähigkeiten. | **Heranreissen:** Schwere Schläge ziehen Gegner heran. | **Haken:** Der fünfte Schlag hebt den Gegner hoch. |
| Klinge | Kette 3 % schneller | Fähigkeit Sprunghieb | A **Überschnitt:** Jeder dritte Hieb schneidet nach und springt über. B **Tiefer Schnitt:** Jeder vierte Hieb reisst eine Blutung auf. | Fähigkeit Klingenwelle | **Durchstoss:** Der fünfte Hieb stösst weit durch die Reihe. |
| Hammer | +4 % Haltungsschaden | Fähigkeit Hammerwirbel | A **Nachbeben:** Ein schwerer Hieb bebt kurz darauf nach. B **Sog:** Ein schwerer Hieb zieht Gegner heran. | Fähigkeit Schockfeld | **Einschlag:** Der fünfte Hieb erschüttert die Haltung ringsum. |
| Pulsgewehr | +3 % Schaden | Fähigkeit Wachdrohne | A **Abpraller:** Jeder zehnte Treffer springt auf Gegner daneben. B **Zielmarke:** Jeder sechste Treffer markiert: Nahkampf trifft härter. | Fähigkeit Überlaststrahl | **Letzte Kugel:** Der letzte Ladeschuss trifft dreifach und durchschlägt. |
| Schrotarm | +3 % Schaden | Fähigkeit Splittermine | A **Splitterbrand:** Jeder zehnte Splitter explodiert. B **Glutkern:** Splitter setzen Gegner manchmal in Brand. | Fähigkeit Glutatem | **Letzte Kugel:** Der letzte Ladeschuss trifft dreifach und durchschlägt. |

## Starter-Build (aus buildKit)

Rahmen shade, Nahkampfwaffe blade (Treffer 10), Fernkampfwaffe pulse (Treffer 2,7), Struktur 100, Schild 45, Panzer 30, Ladung 100.

| Platz | Fähigkeit | Schaden | Haltung | Abklingzeit (s) | Ladung |
|---|---|---|---|---|---|
| 1 | whirl_cut | 7 | 5 | 8 | 0 |
| 2 | storm_thrust | 24 | 16 | 7 | 0 |
| 3 | burst_volley | 8,5 | 4 | 4 | 30 |
| 4 | stasis_mine | 22 | 15 | 6 | 35 |

## Körperteile und Hersteller

| Hersteller | Beschreibung |
|---|---|
| Ferrox | Genietetes Industrieeisen, Rost und helle Schablonenschrift. Viel Panzer und Struktur. |
| Nivex | Glatte weiss-blaue Keramik mit feinen Lichtlinien. Starke Schilde, hohes Tempo. |

| Teil | Platz | Hersteller | Grundwerte | Beschreibung |
|---|---|---|---|---|
| Ferrox-Schädel | Kopf | Ferrox | Struktur 10, Panzer 10, Kritische Trefferchance 2 % | Genietete Eisenhaube mit schmalem Sehschlitz. |
| Ferrox-Kessel | Torso | Ferrox | Struktur 30, Panzer 25, Widerstand Kinetisch 6 % | Dicker Rumpfpanzer aus Industrieeisen. |
| Ferrox-Kolbenarme | Arme | Ferrox | Panzer 10, Haltungsschaden 10 %, Nahkampfschaden 4 % | Hydraulische Arme, die mit Gewicht zuschlagen. |
| Ferrox-Stampfer | Beine | Ferrox | Struktur 15, Panzer 10, Tempo 200 % | Schwere Beine, die festen Stand geben. |
| Ferrox-Tankrücken | Rücken | Ferrox | Panzer 12, Struktur 10, Dash-Abklingzeit 0 | Gepanzerter Rücken mit Druckspeicher. |
| Nivex-Optik | Kopf | Nivex | Schild 10, Kritische Trefferchance 4 %, Zielhilfe 0,1 | Keramikhaube mit Zielrechner und Lichtlinien. |
| Nivex-Schale | Torso | Nivex | Schild 25, Struktur 15, Schild-Erholung 4, Widerstand Energie 6 % | Leichte Schale mit starkem Schildgenerator. |
| Nivex-Servoarme | Arme | Nivex | Schild 6, Angriffstempo 6 %, Fernkampfschaden 4 % | Schnelle, präzise Servos. |
| Nivex-Läufer | Beine | Nivex | Schild 6, Tempo 10, Dash-Weite 8 | Leichte Beine für Tempo und weite Dashes. |
| Nivex-Düsen | Rücken | Nivex | Schild 15, Schild-Erholung 3, Dash-Abklingzeit -0,1 | Schubdüsen, die den Dash schneller aufladen. |
| Reaktor Mk1 | Kern | – | Ladungsgewinn 5 %, Schild 5 | Einfacher Ladungskern. Noch ohne Exo-Rahmen. |

## Feste Einheiten (Teil 3.1a, R13; Wirkung Teil 3.1b)

| Einheit | Art | Hersteller | Fähigkeiten | Effekt | Woher |
|---|---|---|---|---|---|
| Prototyp-Klinge | Klinge | Ferrox | Wirbelschnitt, Sturmstich | Haltungsschaden 9 % | Start |
| Prototyp-Puls | Pulsgewehr | Nivex | Fächersalve, Stasismine | Fernkampfschaden 7 % | Start |
| Rostschneide | Klinge | Ferrox | Wirbelschnitt, Sprunghieb | Haltungsschaden 9 %. Bei Nahkampftreffer (jedes 5. Mal): Explosion: 90 % Wucht-Schaden im Radius 30 px. | von Gegnern getragen |
| Glasklinge | Klinge | Nivex | Sprunghieb, Klingenwelle | Kritische Trefferchance 4 %. Bei kritischem Treffer (durch Nahkampf, höchstens alle 0.3 s): Blitz: 80 % Elektro-Schaden, springt 2-mal weiter. | von Gegnern getragen |
| Pressbolzen | Hammer | Ferrox | Beben, Sprungschmetterer | Haltungsschaden 9 %. Bei schwerem Treffer: Explosion: 140 % Wucht-Schaden im Radius 44 px. | von Gegnern getragen |
| Stossbär | Hammer | Nivex | Hammerwirbel, Schockfeld | Fähigkeitsschaden 8 %. Wenn ein Gegner taumelt: 100 % Chance auf Schock für 3 s. | von Gegnern getragen |
| Funkenpuls | Pulsgewehr | Nivex | Fächersalve, Überlaststrahl | Kritischer Schaden 19 %. Bei Fernkampftreffer (jedes 8. Mal): Blitz: 90 % Elektro-Schaden, springt 1-mal weiter. | von Gegnern getragen |
| Nietpuls | Pulsgewehr | Ferrox | Wachdrohne, Stasismine | Fernkampfschaden 7 %. Bei Fernkampftreffer (12 % Chance): 100 % Chance auf Korrosion für 4 s. | von Gegnern getragen |
| Streukanone | Schrotarm | Ferrox | Wuchtschuss, Rückstosssprung | Fernkampfschaden 7 %. Bei Abschuss (durch Fernkampf): Explosion: 120 % Explosiv-Schaden im Radius 40 px. | von Gegnern getragen |
| Splitterarm | Schrotarm | Nivex | Splittermine, Glutatem | Fähigkeitsschaden 8 %. Bei Perfekt-Ausweichen: 5 Geschosse mit je 70 % Kinetisch-Schaden. | von Gegnern getragen |
| Schredderfaust | Schredderfaust | Ferrox | Mahlstrom, Schrottschuss | Nahkampfschaden 7,5 %, Haltungsschaden 10 % | Boss |
| Notreaktor | Kern | Ferrox | – | Ladungsgewinn 8,5 % | Start |
| Nietkopf | Kopf | Ferrox | – | Panzer 9 | von Gegnern getragen |
| Kesselbrust | Torso | Ferrox | – | Struktur 14 | von Gegnern getragen |
| Pressarme | Arme | Ferrox | – | Nahkampfschaden 7 % | von Gegnern getragen |
| Stampfbeine | Beine | Ferrox | – | Widerstand Kinetisch 6,4 % | von Gegnern getragen |
| Schlotrücken | Rücken | Ferrox | – | Fähigkeitsschaden 8 % | von Gegnern getragen |
| Glasvisier | Kopf | Nivex | – | Kritische Trefferchance 3,8 % | von Gegnern getragen |
| Schalenbrust | Torso | Nivex | – | Schild 11 | von Gegnern getragen |
| Spulenarme | Arme | Nivex | – | Angriffstempo 5,4 % | von Gegnern getragen |
| Gleitbeine | Beine | Nivex | – | Tempo 7 | von Gegnern getragen |
| Funkenrücken | Rücken | Nivex | – | Schild-Erholung 4,3 | von Gegnern getragen |

Jeder Fund ist eine feste Einheit mit immer denselben Werten. Von jeder Waffe darfst du 2 Stück besitzen (eine je Hand), von allem anderen 1. Was darüber hinausgeht, wird nach dem Einsatz von selbst Schrott.

## Signaturen

| Signatur | Quelle | Fähigkeiten | Passiv |
|---|---|---|---|
| Schredderfaust | Mahlwerk | Mahlstrom, Schrottschuss | Fähigkeiten mit Wirbel: Abschüsse lassen doppelten Schrott fallen. |

## Gegner

| Gegner | KI | Klasse | Schild / Panzer / Struktur | Tempo | Angriffe | Teile | Beschreibung |
|---|---|---|---|---|---|---|---|
| Schlitzer | melee | normal | 0 % / 30 % / 70 % | 60 | blade, hammer | weapon_r, torso, head | Nahkampf-Einheit von KILN. Trägt Klinge (schneller Doppelhieb), Hammer (langsamer Schlag von oben mit grosser Fläche) oder zwei Klingen (Wirbel aus vier Hieben). Alle Hiebe lassen sich kurz vor dem Treffer parieren. Wer den Waffenarm abreisst, bekommt beide Klingen. |
| Schütze | ranged | normal | 25 % / 10 % / 70 % | 48 | pulse, scatter | weapon_l, back, head | Hält Abstand und weicht seitlich aus. Ein Laserstrahl kündigt die Pulssalve an, der Schrotarm feuert einen breiten Kegel. |
| Brecher-Drohne | ram | normal | 0 % / 40 % / 60 % | 72 | ram | – | Rammt in gerader Linie, angekündigt durch eine Warnlinie. Prallt sie gegen eine Wand, ist sie kurz betäubt. |
| Schildwache | guard | tough | 0 % / 40 % / 50 % | 40 | blade | weapon_r, shield_arm, head | Blockt von vorn und dreht sich langsam. Von hinten angreifen, mit Haltungsschaden zum Taumeln bringen oder Schüsse in den Schild zurückwerfen. |
| Kamikaze-Puppe | kamikaze | normal | 0 % / 0 % / 45 % | 100 | blast | charge | Rennt heran, piept immer schneller und explodiert. Früh zerstört, trifft ihre Ladung nur die eigenen Leute. |
| Reparatur-Drohne | repair | normal | 40 % / 0 % / 50 % | 62 | – | – | Repariert Verbündete mit einem sichtbaren Strahl und hält Abstand. Zuerst ausschalten. |

### Getragene Ausrüstung

| Gegner | trägt |
|---|---|
| slasher | melee: blade, hammer; torso: ferrox_torso, nivex_torso; head: ferrox_head, nivex_head |
| gunner | ranged: pulse, scatter; back: ferrox_back, nivex_back; head: ferrox_head, nivex_head |
| shield_guard | melee: blade; arms: ferrox_arms, nivex_arms; head: ferrox_head, nivex_head |
| kamikaze | legs: ferrox_legs, nivex_legs |

### Elite-Eigenschaften

| Elite-Eigenschaft | Wirkung |
|---|---|
| Geschirmt | Zusätzlicher Schild, der sich schnell wieder auflädt. |
| Explosiv | Explodiert beim Tod nach kurzer Warnung im markierten Umkreis. |
| Beschleunigt | Holt schneller aus und bewegt sich schneller. |

## Bosse

| Boss | Schild / Panzer / Struktur | Phasen ab | Angriffe je Phase | Schwachpunkte | Signatur |
|---|---|---|---|---|---|
| Mahlwerk | 6 % / 14 % / 80 % | 100 % / 66 % / 33 % | P1: Klauenhieb, Schrottwurf, Bandstoss, Mahlstrom; P2: Ansaugen, Schrottdrohnen, Wandramme, Schrottwurf, Klauenhieb, Mahlstrom; P3: Splitterfächer, Bandsturm, Kopfstoss, Schrottwurf, Faustschlag | Klaue, Trichter, Schredderfaust | Schredderfaust |

| Angriff | Warnzeit | Schaden | Braucht |
|---|---|---|---|
| Klauenhieb | 0.95 s | 20 | Klaue |
| Schrottwurf | 1.15 s | 15 | – |
| Bandstoss | 1 s | – | – |
| Mahlstrom | 1.1 s | Wirbel | – |
| Ansaugen | 1 s | 7 / 0.3 s | Trichter |
| Schrottdrohnen | 0.9 s | – | Trichter |
| Wandramme | 1.05 s | 26 | – |
| Splitterfächer | 0.75 s | 8 | – |
| Bandsturm | 1 s | – | – |
| Kopfstoss | 0.8 s | 24 | – |
| Faustschlag | 1 s | 26 | Schredderfaust |

| Schwachpunkt | Haltung | mehr je Taumel |
|---|---|---|
| Klaue | 150 | 30 % |
| Trichter | 190 | 30 % |
| Schredderfaust | 170 | 30 % |

Phasen bei 100, 66 und 33 % Struktur, keine wird übersprungen. Taumel 4 s. Phase 1: Trichter offen. Die Bänder drehen. Phase 2: Notbetrieb. Die Faust liegt frei.

## Beute (feste Einheiten, Teil 3.1b)

| Quelle | Funde | Welche Einheit |
|---|---|---|
| Gegner besiegt | 1 % (zäh 3 %) | meist was er trug |
| Abriss | 1 | genau das abgerissene Teil |
| Elite besiegt | 1 | ein Teil, das sie noch trug |
| Vorrats-Container | 3 | aus der Tragetabelle der Zone |
| Abriss am Boss | 1 | das Teil der Schwachstelle; an der Faust die Signatur |
| Boss besiegt | 1 | aus der Tragetabelle der Zone |

Ein Abriss lässt immer das abgerissene Teil fallen. Die Signatur des Bosses fällt beim ersten Sieg sicher, danach mit 25 % und spätestens nach 4 Fehlversuchen.

## Schwierigkeit

| Stufe | Gegner-Leben | Gegner-Schaden | Eigener Schaden |
|---|---|---|---|
| Leicht | ×0,6 | ×0,45 | ×1,25 |
| Normal | ×1 | ×1 | ×1 |
| Hart | ×1,35 | ×1,4 | ×0,95 |

## Räume

| Raum | Grösse (Kacheln) | Wellen | Kisten | Kühltanks | Bänder | Pressen | Gewicht |
|---|---|---|---|---|---|---|---|
| Kampf | 38–44 × 28–32 | 4 × 11–13 | 4–7 | 1–2 | 0–2 | 0–2 | 55 |
| Elite | 34–38 × 26–28 | 1 Elite + 3 × 6–7 | 3–5 | 1–2 | 0–1 | 1–2 | 30 |
| Vorrat | 24 × 20 | – | 2–4 | 0 | 0 | 0 | 15 |
| Boss | 44 × 34 | – | 0 | 0 | 0 | 0 | – |

Gegner in den Wellen (Gewicht): Schlitzer 30, Schütze 24, Brecher-Drohne 14, Schildwache 12, Kamikaze-Puppe 10, Reparatur-Drohne 6. Eliten: Schlitzer, Schütze, Schildwache.

## Erster Einsatz

| Schritt | Raum | Belohnung | Ablauf |
|---|---|---|---|
| 1 | Kampf | Gegenstand | Welle 1: 3 × Schlitzer, 1 × Schütze; Welle 2: 2 × Schlitzer, 2 × Schütze, 1 × Brecher-Drohne |
| 2 | Elite | Elite-Beute | Schütze, Geschirmt |
| 3 | Kampf | Gegenstand | – |
| 3 | Kampf | Credits | – |
| 4 | Vorrat | Gegenstand | – |
| 5 | Kampf | Gegenstand | – |
| 5 | Elite | Elite-Beute | – |
| 6 | Boss | Boss-Beute | – |

## Spielstand

- Version 7, 3 Plätze
