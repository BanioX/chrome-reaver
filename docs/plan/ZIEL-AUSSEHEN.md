# Ziel-Aussehen und Bildprobe

Stand: Korrekturrunde 1 vom 21.12.2026 nach der Prüfung der Pläne; Entscheide E-063 und E-068 in `docs/DECISIONS.md`. Diese Datei ist die einzige Beschreibung der Bildprobe (Teil 1.1). Zielbild (R8, Paket 1) und Übergaben verweisen hierher; wie gebaut und gemessen wird, steht in `docs/plan/UEBERGABE-TEIL-1.1.md`. Wo `docs/ART_SPEC.md` widerspricht, gilt diese Datei, bis ART_SPEC in Teil 1.3 neu geschrieben ist.

## Das Ziel (Tor 2)

Vorlage ist **`docs/plan/ziel-aussehen.png`**: Versuch C1 der Figur `reaver-look-c2` in `BanioX/art-pipeline` (Auftrag `orders/0004-reaver-look-c2.md`), dasselbe Aussehen wie Versuch C2 der Figur `reaver-look`, nur sitzen die Waffen sauber in der Hand. Die Worte des Besitzers, «Runder deutlich schöner und besser», «C2 ist super schön», galten dem Versuch C2 der Figur `reaver-look`. Das abgelegte Bild C1 ist eine Empfehlung von Claude und steht so im Protokoll von `reaver-look-c2` (auf `main` von `BanioX/art-pipeline`). Stand von Tor 2: gewählt, Bestätigung des abgelegten Bilds offen. Das Bild ist nur Vorlage und kommt nicht ins Spiel; seine Herkunft steht in `docs/RIGHTS.md` (E-067).

Es zeigt dieselbe Szene wie heute (gleiche Figuren, gleiche Plätze):

- Runde, kompakte Kämpfer: grosser Kopf, kräftige kurze Glieder, grosse Hände und Füsse, grosse Waffe.
- Dicker dunkler Umriss, glatte Flächen, ein weicher Glanzpunkt je Material, keine sichtbaren Pixel.
- **Farben:** Das Material kommt vom Teil, die Zugehörigkeit vom Licht. Gegner sind dunkles Eisen oder weisse Keramik mit Ofen-Orange als Akzent (Augen, Visier, Kern, Waffe). Cyan gehört Null allein. Trägt Null Teile aus Eisen, ist er dunkel wie der Gegner, von dem sie stammen; Null erkennt man am Cyan, nicht an der Farbe des Körpers. Der Test misst den Kontrast am Umriss jeder Figur gegen den Boden (Teil 1.3), und die Lesbarkeits-Prüfung verlangt: «Null ist neben einem weissen Gegner auf einen Blick zu erkennen.»
- Jede Waffe sitzt sauber in der Hand (Faust um den Griff, Klinge gerade aus der Faust, Schild am Arm).
- Heute (Besitzer): «zu pixelig, nicht rund genug, nicht schön genug», «wie Blobs».

## Die Bildprobe (Teil 1.1, endet mit Tor 3)

Der Besitzer fragte, ob sich dieser Look allein mit Code bauen lässt. Die Einschätzung ist ungemessen: zum Teil. Die Probe beantwortet das mit Bildern und Zahlen, bevor etwas im Spiel umgebaut wird.

- **Bauen:** ein Skript, kein Umbau im Spiel, alles Neue als Zusatz-Option. Die heutige Ausgabe bleibt bildgleich.
- **Figuren:** Null in drei Bauten (Start gemischt, ganz Eisen, ganz Keramik) und ein Gegner, der Schlitzer, in Eisen und in Keramik.
- **Fassungen** nebeneinander, mit Buchstaben:
  - A heute;
  - B Teile zweifach vergrössert und geglättet, weiches Licht, dicke Tusche;
  - C dasselbe dreifach;
  - D wie C mit neuen Proportionen und runden Rezepten für Kopf, Hände und Waffe;
  - daneben der Ausschnitt aus `docs/plan/ziel-aussehen.png`.
- **Posen:** Stand mit geteiltem Körper (untere und obere Hälfte wie im Spiel), ein Hieb, Klinge und Pistole in der Faust, eine Figur in acht Richtungen als Schatten. Das Randlicht einmal an und einmal aus.
- **Grösse:** Grösse in der Welt und Trefferflächen bleiben. Feiner wird nur das Bild; die neuen Proportionen verschieben sich innerhalb der heutigen Höhe.
- **Gemessen je Fassung:** Speicher, Backzeit für einen Teiletausch, Backzeit für einen ganzen Bau, Backzeit beim Bauen (`npm run art`), Atlas-Seiten, Bildzeit am Handy-Modell.
- **Gezeigt:** je ein Bild 844x390 und 1280x720 im echten Massstab des Spiels.
- **Meldung an den Besitzer:** sechs Zeilen, eine Empfehlung, eine Frage («B, C oder D?»), ehrlich, was zum Zielbild fehlt (zum Beispiel Plattenlinien und Glanzpunkte). Er wählt; ausgerollt wird erst in den Teilen 1.2 und 1.3.

**Ergebnis (21.12.2026):** gebaut, Bogen `media/art/probe_844x390.png` und `media/art/probe_1280x720.png`, Zahlen in `docs/ROADMAP.md`. Zusätzlich gezeigt: D2 (D bei zweifacher Auflösung). Tor 3 als Annahme: D2, Randlicht aus (E-071); die Wahl des Besitzers geht vor.

## Was «runde Teile» heisst

- **Gleicher Bäcker:** Teile bleiben eigene Rezepte mit demselben Vertrag (Voxel-Gitter, Drehpunkt, Andockpunkte, Ebene). Zusammengesetzt wird beim Backen, gezeichnet wird ein Bild je Ebene wie heute. «Runde Teile» heisst runde Rezepte im selben Bäcker. Ein neuer Zeichner kommt nur als eigenes Paket, wenn die Probe zeigt, dass es ohne nicht reicht.
- **Die Auflösung ist der Hebel und der Preis.** Mit einem Skript am Prüf-Rechner gemessen, nicht am Handy: zweifach rund 5,8-mal Backzeit und 3,4-mal Fläche, dreifach rund 16-mal und 7,3-mal. Teil 1.1 misst neu.
- **Teiletausch:** Ein neues Teil backt im Kampf ganze Bildsätze neu; mit feinerer Auflösung wartet der Spieler länger, bis er es sieht. Darum wird die Backzeit für einen Teiletausch je Fassung gemessen.
- **Feste Grenzen:** Die Seitenzahl der Gegnerbilder und der Test auf bildgleiche Ausgabe stehen fest im Code und brechen bei grösseren Bildern. Darum ist in der Probe alles Neue nur Option; was davon fällt, entscheidet sich mit der Wahl (Teile 1.2 und 1.3).
- **Umriss:** entsteht immer beim Backen, nie zur Laufzeit. Für Null, der aus zwei Hälften besteht, wird die Hüftnaht beim Backen ausgelassen.
- **Faust:** wird als Teil des Waffenbilds gebacken; die Hand der Figur endet am Handgelenk. Waffen bleiben eigene Bilder (E-008).
- **Spiegeln:** Gespiegelt wird beim Backen, nicht beim Zeichnen; das Licht ist ins Bild gebacken.
- **Randlicht:** E-043 schloss Umrisse als fremden Stil aus; das ist durch E-068 ersetzt. Ob das Randlicht neben dem Umriss bleibt, zeigt die Probe.
- **Richtungen** wie heute (Null 16, menschenähnliche Gegner 8). Weniger Richtungen ist ein Spar-Hebel, den die Meldung nennen darf.

## Nach der Wahl

Teil 1.2 baut Null im gewählten Aussehen, Teil 1.3 die sechs Gegner und Mahlwerk, Schatten-Bogen, Kontrast-Test, Galerie und Wiki-Bilder (Vorlage: `docs/plan/UEBERGABE-PAKET-1.md`). Die Wahl steht dann in `docs/DECISIONS.md` und geht `docs/ART_SPEC.md` vor.
