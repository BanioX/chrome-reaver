# Zielbild 2027: Nachtrag zum Auftrag

Stand: Korrekturrunde 1 vom 21.12.2026 nach der Prüfung der Pläne; Entscheide in `docs/DECISIONS.md` (E-060 bis E-068).

Diese Datei hält fest, was der Besitzer am 20.12.2026 als Zielbild genannt hat, was daraus entschieden wurde und in welchen Paketen und Teilen es gebaut wird. Sie ergänzt `docs/AUFTRAG.md`. Wo sie dem Auftrag widerspricht, gilt diese Datei (Abschnitt 4). Die Regeln aus `CLAUDE.md` gelten weiter, mit einer Ausnahme: Standbilder und Vorlagen dürfen aus Bild-KIs kommen, je Bild mit Eintrag in `docs/RIGHTS.md` (R8). Die Credits, die `CLAUDE.md` der Werkstatt gibt, gehen an den Händler (R13); Stärke kommt weiter nur aus Funden. Die neuen Begriffe stehen in Abschnitt 12. Geschrieben in Planungs-Sitzungen, die kein Stück Spiel geändert haben. Gebaut wird in eigenen Sitzungen, ein Teil je Sitzung (Abschnitt 6 und 9).

## 1. Was der Besitzer will

Sinngemäss in seinen Worten (20.12.2026):

- «Jeder macht seinen Wunschbuild.» «Jeder spielt, wie er will.»
- Nur mit Fäusten kämpfen und sie im Hangar ausbauen. Zwei Hämmer, zwei Schwerter, ein Hammer und ein Schwert. Eine Pistole und ein Gewehr, zwei Gatlings.
- «Genug Loot. Genug Upgrades. Viel Variabilität. Viel Spass.»
- Viele sichtbare Varianten. Held und Gegner sehen heute aus «wie Blobs».
- Ein reiches Inventar, eigene Bäume, Skills und Fähigkeiten, «an die Waffen gebunden am besten und nicht an den Charakter».
- Offen war für ihn: Story-Spiel, Mehrspieler oder Wellen-Spiel.
- Ziel: eine Demo am Steam Next Fest im Juni 2027.

## 2. Was es wird

- **Form: ein Story-Spiel von etwa 5 Stunden** in einer zusammenhängenden, bleibenden Welt, mit vielen Nebenaufträgen und viel Beute (Besitzer, 20.12.2026: «Denke das gross, mach ein 5-h-Spiel daraus! Plane es als Story-Spiel mit viel Nebenmissionen und Loot»). Das ersetzt den Beutezug in Einsätzen aus Auftrag §7. Regeln R12 und R13.
- **Geschichte durch Orte statt Filme** (geändert am 20.12.2026 auf Wunsch des Besitzers: «Solche Spielmechanik mit cooler Story!»): drei Akte in fünf Zonen mit Figuren und einer Wendung, erzählt über Funk, Abläufe, Fundstücke und das Nest. Keine langen Filme. Ganz in `docs/GESCHICHTE.md`.
- **Kein Mehrspieler in Version 1.0** (Abschnitt 8 nennt den späteren Weg).
- **Kein eigener Wellen-Modus in Version 1.0.** Arenen haben schon Wellen; gekämpft wird aktiv mit zwei Händen.
- **Zweiter Leitsatz neben dem ersten: Zwei Hände. Nimm, was du willst.**
- **Anspruch: ein hochwertiges Indie-Spiel** (Besitzer, 21.12.2026: «mein Spiel muss Triple AAA indie game sein!»). Wenig Inhalt, aber jeder Teil poliert: keine Bildfehler (Regelbuch, Testen, Regel 11), Held und Gegner in derselben Technik und im selben Massstab, jeder Treffer mit Bild, Ton und Gefühl. Lieber ein Teil weniger als ein Teil unfertig.
- **Grundsatz für alle Inhalte: Vielfalt soll sich multiplizieren, nicht addieren.** In Version 1.0 ergeben 7 Waffenfamilien 28 Paare, ohne dass ein Paar eigenen Inhalt braucht.

## 3. Die Regeln des Zielbilds

### R1 Zwei Hände

Die Plätze `melee` und `ranged` werden zu zwei Hand-Plätzen (linke Hand, rechte Hand). Jede Waffe passt in jede Hand: zwei Nahkampfwaffen, zwei Fernkampfwaffen oder gemischt. Alle Waffen sind einhändig, auch der Hammer (heute Haltungsklasse `2h`).

- Jede Hand hat ihre Taste (heute `attack` und `fire`). Jede Hand-Taste zeigt das Bild ihrer Waffe.
- Die Bedienung je Waffenart bleibt: Nahkampf tippen und halten (E-005, E-012), Fernkampf halten.
- Die vier Fähigkeits-Tasten bleiben: zwei je Hand.
- Rang, Güte und Gegenstandsstufe fallen weg (R13). Bis Teil 3.1 rechnet der Code noch damit; Paket 2 baut nichts Neues darauf.
- Spielstand: Umzug in `migrate()` (die alte Nahkampfwaffe in die eine Hand, die alte Fernkampfwaffe in die andere), `SAVE_VERSION` hoch, Test.

### R2 Die leere Hand ist eine Faust

Ist eine Hand leer, schlägt sie als Faust (Familie `fist`; die Haltungsklasse `fist` gibt es schon). Die Faust ist eine Waffenfamilie wie jede andere und trägt ihre Fähigkeiten selbst, nicht das Arm-Teil. Ihre Stärke nimmt sie aus den festen Werten der Arm-Einheit (R13); ohne Arm-Teil schlägt die Faust des Rahmens. Bis Teil 3.1 liest die Faust den fertigen Schadenswert des Arm-Teils von heute; Paket 2 baut nichts Neues auf Stufe, Güte oder Rang. «Fäuste im Hangar ausbauen» heisst also: bessere Arme tragen (in Version 1.0 auch Mk-Stufen) und den Baum der Familie Faust füllen. Ein Bau ganz ohne Waffen ist ein vollwertiger Bau. Die Schredderfaust bleibt eine Signatur-Waffe der Familie Faust.

### R3 Eine Kette für beide Hände

Es gibt eine Kette mit fünf Schritten. Jeder Druck setzt sie fort, mit der Waffe der gedrückten Hand: Schritt n der Familie dieser Hand (`<familie>.atk<n>`). Links, rechts, links ergibt so von selbst gemischte Kombos, ohne eine Tabelle je Paar. Ein Handwechsel in der Kette wird belohnt (ein Wert in `balance.ts`, zum Beispiel ein schnellerer nächster Hieb). Ein Schuss setzt die Kette wie heute fort. Zwei Fernkampfwaffen feuern unabhängig voneinander.

### R4 Ladung gilt für jedes Paar

Eine Leiste wie heute, mit den Signalen GELADEN, ENTLADEN und LEER (E-048). Neu ist nur, wer lädt und wer entlädt:

- **Leichte Treffer laden:** Nahkampf wie heute, normale Schüsse wenig (neu, damit ein Bau mit zwei Fernkampfwaffen laden kann). Perfekt-Ausweichen lädt wie heute.
- **Starke Angriffe entladen:** bei Fernkampf die starken Runden (wie heute), bei Nahkampf und Faust ein geladener schwerer Hieb (neu).
- Mit einer Nahkampf- und einer Fernkampfwaffe spielt sich das Spiel wie heute; der geladene schwere Hieb kommt als Möglichkeit dazu.
- Beide Tasten halten darf in keinem Bau die beste Spielweise sein (die Lehre aus E-048).

Die Zahlen legt die Simulation fest, nicht diese Datei.

### R5 Fähigkeiten und Baum gehören der Waffenfamilie

Jede Waffenfamilie hat eine Meisterschaft, die durch Benutzen steigt, und einen kleinen Baum. Der Charakter hat keinen Baum.

- Je Familie 4 Fähigkeiten (Demo: 3 bis 4; wie viele in Paket 2, legt der Entwurf von Teil 2.1 fest). Je Waffe in der Hand sind 2 aktiv, gewählt an der Werkbank aus den freigeschalteten. Zwei Hämmer können vier verschiedene Hammer-Fähigkeiten tragen.
- Je Familie 3 Gabelungen (Demo: eine): An jeder wählt man A oder B, jederzeit kostenlos umstellbar. Eine Gabelung ändert, wie sich ein Angriff verhält, nicht nur eine Zahl.
- Meisterschaft Stufe 1 bis 10 (Demo: bis 5) schaltet frei: Fähigkeit 3 und 4, die Gabelungen, ein anderes Ketten-Ende, kleine gedeckelte Werte.
- Ein Fund würfelt nichts. Er ist eine feste Einheit mit Werten und einem eigenen Effekt (R13). Signatur-Waffen behalten ihre zwei festen Boss-Fähigkeiten.
- Die Meisterschaft gehört der Familie im Spielstand, nie dem einzelnen Fund: Ein besserer Hammer kostet keinen Fortschritt (Auftrag §2, Regel 3).
- Baum und Stufen sind Daten in `src/data`. Eine Familie hinzufügen heisst eine Tabelle füllen.

### R6 Ein Blatt für alles

Ein Blatt («Waffenblatt») zeigt jede Einheit nach demselben Muster: Bild, Name, Werte, Effekt (in Version 1.0 dazu die Mk-Stufe); bei Waffen dazu die zwei aktiven Fähigkeiten und der Baum der Familie. Keine eigenen Menüs je Waffe oder je Typ: Unterschiede stehen in den Daten, nicht im Aufbau. Das Blatt steht an der Werkbank neben der Puppe (R14).

### R7 Reich an Dingen, arm an Verwaltung

Reich heisst: viele verschiedene Dinge, die man finden, tragen und sehen kann. Es heisst nicht: viel aufräumen.

- Die Sammlung ist eine Reihe je Platz mit Vergleich (R13, R14), mit Filter nach Familie. Sperren und Zerlegen von Hand entfallen: was über die Grenze aus R13 hinausgeht, wird von selbst Schrott.
- Der Kodex (R14, R17) zeigt alle Familien, Einheiten und Signaturen, Fehlendes als Umriss mit Fundort. Er ist Sammlung und Liste der Jagdziele zugleich.
- Ein Lager mit Plätzen gibt es nicht; das Lager mit 300 Plätzen aus Auftrag §6 ist gestrichen (R13).

### R8 Figuren, die man lesen kann

Heute sind die Figuren klein, grau und verrauscht auf dunklem Boden (`media/shots/combat-desktop.png`, `media/shots/hangar-desktop.png`): Kopf, Arme und Waffe sind nicht zu erkennen. `docs/ART_SPEC.md` verlangt selbst: «Davor stehen die Figuren hell und gut lesbar.»

- **Die Technik bleibt:** Teile auf einem Skelett, gebacken in den Laufzeit-Atlas (E-008). Nur so zeigt jede Kombination aus Teilen und zwei Händen sofort ihr eigenes Bild. Die Pose der zweiten Hand wird beim Backen gespiegelt, nie als umgeklapptes Bild (das Licht ist eingebacken). «Runde Teile» heisst runde Rezepte im selben Bäcker; ein neuer Zeichner nur als eigenes Paket, wenn die Bildprobe zeigt, dass es ohne nicht reicht.
- **Ziel-Aussehen** (Tor 2): runde, kompakte Figuren mit dickem dunklem Umriss und weichem Licht, `docs/plan/ziel-aussehen.png`. Die Bildprobe (Teil 1.1) beschreibt allein `docs/plan/ZIEL-AUSSEHEN.md`; dort steht auch, was die Prüfung im Code gefunden hat.
- **Geändert wird, was man sieht:** Grösse im Bild, Proportionen (Kopf, Hände, Füsse und Waffen grösser), ruhige Farbflächen statt Rauschen, ein dunkler Umriss (entsteht immer beim Backen), klarer Kontrast am Umriss gegen den Boden, Waffen gross und in eigener Farbe, die Puppe im Hangar in hoher Auflösung gebacken statt hochgezogen.
- **Farben:** Das Material kommt vom Teil, die Zugehörigkeit vom Licht. Gegner in dunklem Eisen oder weisser Keramik mit Ofen-Orange als Akzent (Augen, Visier, Kern, Waffe); Cyan gehört Null allein.
- **Lesbarkeits-Prüfung** (für Null und jeden Gegner): Als einfarbiger Schatten zeigt die Figur in den acht Hauptrichtungen Kopf, beide Arme und beide Waffen als getrennte Formen. Ein Test misst den Kontrast am Umriss jeder Figur gegen den Boden. Auf einem Handy-Bild in Spielgrösse erkennt eine Person, die das Spiel nicht kennt, welche Waffe in welcher Hand liegt und welche Gegnerart vor ihr steht. Null ist neben einem weissen Gegner auf einen Blick zu erkennen.
- **Speicher:** Die Bildprobe misst den Speicher je Fassung; die Meldung an den Besitzer nennt den Preis für die Demo (sieben Gegnerarten) und für Version 1.0 (etwa 20).
- **Standbilder und Vorlagen dürfen aus Bild-KIs kommen** (Regel des Besitzers vom 20.12.2026): Titelbild, Bilder für den Laden, später Boss-Bilder. Jedes solche Bild steht mit Werkzeug, Datum und Prompt in `docs/RIGHTS.md`, auch eine Vorlage, die nicht ins Spiel kommt. Alles, was sich aus Teilen bewegt, bleibt Code. Sichtbare Varianten kommen aus Teilen, Herstellern und Lackierungen (Auftrag §5), nicht aus Einzelbildern.

### R9 Beute, die freut (entschieden am 20.12.2026, bereinigt nach R13)

Grundlage: eine Recherche zu guten Beute-Spielen (liegt nicht im Repo) und die Wünsche des Besitzers vom selben Tag (Rot, Glanz, Schrott, Verwandlung, Bewegung, Felder). Der Besitzer hat Claude die Entscheidung überlassen («Du empfiehlst und arbeitest in Loops», 20.12.2026); sein «trotzdem» geht vor.

- **Glanz statt Rot:** Seltenheit gibt es nicht mehr (R13). Der Glanz bleibt für Signaturen und besondere Einheiten: Trägt ein Gegner eine Signatur, leuchtet sie an ihm, bevor man sie abreisst; das ist der Leitsatz in einem Bild. Signaturen sprühen im Spiel mehr Funken und klingen voller.
- **Schrott** geht in Lackierungen und Teile anmalen; in Version 1.0 auch in die Mk-Stufen an der Werkbank (R13). Mehr Wege kommen erst, wenn diese benutzt werden.
- **Die Verwandlung (Exo-Rahmen) lädt sich über Ladung auf**, nicht über eine lange Abklingzeit: wer gut spielt, verwandelt sich öfter. Kurz, mit eigenen Fähigkeiten, Stärke aus den getragenen Teilen. Muss erst freigeschaltet werden. Eine Form in Version 1.0, nicht in der Demo.
- **Bewegung über Teile:** Ausweichen und Perfekt-Ausweichen bleiben für alle. Sprung, Tarnung und Abprallen kommen als Fähigkeiten von Teilen (Beine, Rücken), nicht als neue Tasten. Demo: ein Teil mit Sprung oder Tarnung ist Kann.
- **Felder:** das erste Paar ist Ölspur und Feuer (Gegner rutschen, Feuer entzündet das Öl). Version 1.0, nicht die Demo.
- **Kein freier Tausch.** Stattdessen zeigt man seinen Bau (Bild des Baus zum Teilen). Teile weitergeben nur zu zweit am selben Gerät, nach Version 1.0 (Abschnitt 8).
- **Zuerst zwei billige Versuche** am Anfang von Teil 3.1: den Abriss in drei Stärken als Handy-Video; das Blatt eines Funds drei Sekunden zeigen und prüfen, ob man es liest.

### R10 Springen, Haken, Kung-Fu (entschieden am 20.12.2026)

Wünsche des Besitzers vom 20.12.2026: über Laser am Boden springen, mit einem Haken an Wänden hochziehen, Seile zwischen Flächen werfen und darüber laufen, Ölspur legen, Kung-Fu-Schläge wie in alten Prügelspielen. Entschieden von Claude (Auftrag des Besitzers: «Du empfiehlst und arbeitest in Loops»); sein «trotzdem» geht vor.

- **Ausweichen ist ein kleiner Sprung.** Wer ausweicht, springt über Laser und Fallen am Boden. So gibt es das Springen ohne neue Taste (Abschnitt 8). Demo: eine Laser-Linie, die an- und ausgeht, mit dem Ausweich-Sprung (Soll 8).
- **Der Greifhaken ist eine Fähigkeit eines Rücken-Teils.** Er zieht dich zu einem Gegner oder zu einem Ankerpunkt an der Wand, auch über eine Lücke im Boden. Version 1.0, nicht die Demo, wie die Ölspur (R9).
- **Kung-Fu gehört der Faust.** Die Faust-Familie bekommt das Prügelspiel-Gefühl: schnelle Kette mit Tritt am Ende, Aufwärtshaken (Hochschleudern), Sprungtritt und Wirbeltritt als Fähigkeiten im Baum der Faust (R5). Demo: Soll 9.
- **Klettern und Seile** (Besitzer, 20.12.2026: «trotzdem Klettern und Seile schon in die Demo»; Claude hatte sie wegen des Aufwands nach Version 1.0 verschoben). In der Demo stehen eine Kletterstelle und ein Seil im Muss, als eigenes Teil 4.5 mit eigener Woche; die zweite Kletterstelle und das zweite Seil sind Soll 2, mehr davon ist Soll 11.
  - **Räume aus mehreren Flächen wie im frühen Space Explorer X** (Repo `BanioX/A1X`, `src/terrain.ts` und `src/gen.ts`, Stand 50afc01; Wunsch des Besitzers vom 20.12.2026): Jeder Abschnitt ist eine Höhenkarte aus Zeilen (`0` bis `2` Ebene, `#` Mauer, `~` Abgrund). Daraus entstehen Plateaus, Senken, Galerien und Abgründe. Nachbar-Ebenen verbindet eine Treppe oder Rampe, man läuft hinauf. Demo: zwei Ebenen (Muss), die dritte im Soll 11.
  - **Kletterstellen** sind markiert (Leiter, Rohr, Kante mit Griffen) und verbinden Flächen, zwischen denen keine Treppe liegt. Wer dort ausweicht, zieht sich hoch oder springt hinunter. Keine neue Taste.
  - **Seile** spannen sich zwischen zwei Ankern über einen Abgrund oder eine Gefahr (Schmelze, Laser). Am ersten Anker wirft man das Seil mit derselben Aktion, dann läuft man darüber. Auf dem Seil kann man schiessen, nicht ausweichen.
  - **Abgründe sind eine Waffe:** Ein taumelnder Gegner, den ein schwerer Schlag trifft, stürzt hinein (wie der Rammstoss in A1X). Sein Teil fällt dann nicht, so lohnt der Abriss weiter.
  - Höhe hat einen Grund: Fernkampf von oben, eine Abkürzung, ein Fund, den man nur oben erreicht. Nahkämpfer nehmen die Treppe, Fernkämpfer schiessen hinauf.
  - **Wegweiser wie in A1X** (Muss): Nach dem Säubern zeigen Pfeile am Boden den Weg weiter, ein Puls läuft voraus. Ist einige Sekunden kein Gegner zu sehen, zeigen Pfeile in Ofen-Orange zum nächsten. Der Weg folgt den Treppen, Kletterstellen und Seilen.
  - Die Logik (Höhenkarte, Wegfelder, Sichtlinie) wird aus A1X nach `src/core` übernommen und angepasst, die Darstellung neu in Phaser gebaut. Herkunft in `docs/DECISIONS.md`.
  - **Zuerst ein Versuch** (Teil 3b.1; ein kleiner Messversuch in einem eigenen Ordner, der vor dem Zusammenführen wieder entfernt wird, wie der Atlas-Versuch zwischen den Commits 50a9245 und eb68e95): drei Abschnitte mit zwei Ebenen und Treppe, gemessen am Handy-Modell. Prüfen: Liest man am Handy, wer oben und wer unten steht? Finden die Gegner ihren Weg? Hält die Bildzeit? Wie viele Tage kostet ein Abschnitt? Ergebnis: Entscheid Ebenen oder flach. Geht der Versuch nicht auf, erfährt der Besitzer das in drei Sätzen, mit Vorschlag (flache Karte mit Abgrund-Kacheln; er entscheidet).

### R11 Die Zone ist eine Karte, kein Gang (entschieden am 20.12.2026)

Wunsch des Besitzers vom 20.12.2026: «Ich will nicht immer von Raum zu Raum laufen», «mehrere Räume, die verzweigt sind», mit Truhen, Rückwegen und gescripteten Momenten wie in den Iso-Rollenspielen der späten 90er. Entschieden von Claude; sein «trotzdem» geht vor. Es gilt die bleibende Welt aus R12; wo R11 anders klingt, geht R12 vor.

- **Jede Zone ist eine zusammenhängende, von Hand gebaute Karte** aus Abschnitten (Hallen, Gänge, Plateaus aus R10), offen verbunden, mit Abzweigen, Sackgassen und Schleifen. Man läuft frei hin und zurück. Der Einsatz-Graph im Code bleibt als Gerüst: Knoten sind Abschnitte, Kanten sind Wege statt Türen.
- **Kampf in Arenen:** Nur wo ein Kampf beginnt, schliessen sich kurz Schotten (Wellen wie bisher). Danach ist der Abschnitt offen und bleibt leer, bis man durchs Nest gegangen ist. Nicht jeder Abschnitt ist eine Arena: dazwischen liegen ruhige Wege, kleine Gruppen und Fallen.
- **Kisten:** verschlossene Kisten und Spinde in Sackgassen und auf Plateaus, manche nur über Kletterstelle oder Seil erreichbar. Sie geben Funde, Schrott oder Credits. Die Türen mit sichtbarer Belohnung aus Auftrag §7 werden zu Abzweigen mit sichtbarer Belohnung (man sieht die Kiste oder das Licht eines Teils von weitem).
- **Rückwege und Abkürzungen:** Schotten, Seile und Aufzüge, die man nur von der anderen Seite öffnet. Wer einen Abzweig zu Ende geht, öffnet sich den kurzen Weg zurück. Eine Zugangskarte einer Elite öffnet einen Seitenflügel; in Version 1.0 öffnen Zugangskarten auch Türen in anderen Zonen, und eine Tafel im Kodex zeigt, wo sie gefunden und wo sie gebraucht werden.
- **Gescriptete Momente als Daten:** Auslöser (Fläche betreten, Gegner besiegt, Kiste geöffnet, Zeit) starten einen kleinen Ablauf: Funkspruch von KILN, Förderband springt an, Decke bricht ein und öffnet einen Weg, eine Elite bricht durch die Wand, Licht geht aus. Ein Ablauf ist eine Liste von Schritten in `src/data`, kein eigener Code je Moment. Demo: vier Abläufe (Muss), fünf bis acht (Soll 11).
- **Man weiss immer, wohin** (Besitzer, 20.12.2026: «Es braucht entweder Missionen oder Hinweise, wo man weiss, wo durch, manchmal auch versteckt, oder erst Boss clearen, dann weiter»). Drei Ebenen:
  - **Auftrag:** Es gibt immer einen Auftrag mit einem Ziel, oben im Bild und auf der Karte (Beispiel: «Befreie Funke aus der Presse», dann «Finde den Weg am Mahlwerk vorbei»). Ein Auftrag hat ein bis drei Schritte; ist einer erledigt, erscheint der nächste. Die Aufträge kommen aus der Geschichte (`docs/GESCHICHTE.md`): die Sammlerin gibt sie im Nest, Funke führt unterwegs.
  - **Hinweise:** Wer länger keinen Fortschritt macht, bekommt einen Funkspruch mit der Richtung («Da hinten zischt Dampf, da kommt man durch»), danach den Wegweiser aus R10. Die Kartenansicht deckt auf, wo man war.
  - **Versteckt:** Nebenwege, Kisten und Befreite sind oft versteckt (Teil öffnet Weg, brüchige Wand, Anker hinter einer Kante). Versteckt ist nur, was nicht nötig ist: der Hauptweg zum Ziel ist nie versteckt.
- **Boss-Tore:** Der Weg in den nächsten Teil der Karte öffnet sich erst, wenn der Wächter oder der Boss davor besiegt ist. Danach bleibt das Tor offen. So hat jede Karte eine Reihenfolge, ohne ein Gang zu sein.
- **Wiederholung (seit R12):** Die Karte bleibt gleich, damit man sie lernt und Abkürzungen kennt. Kisten, Tore, Abkürzungen und Befreite bleiben erledigt. Normale Gegner und Arenen füllen sich neu, wenn man durchs Nest gegangen ist; dabei wechseln die Elite-Orte. Wechselnde Seitenflügel und wechselnder Kisteninhalt entfallen. Eine erzeugte Karte kommt nicht in die Demo.
- **Teile öffnen Wege** (die stärkste Verbindung zum Leitsatz: was ein Gegner trägt, kannst du haben). Was man abreisst, öffnet später Stellen, an denen man vorher vorbei musste: ein Kopf mit Scanner zeigt versteckte Kisten, der Greifhaken eines Rücken-Teils erreicht Anker, ein schwerer Hammer bricht brüchige Wände, Beine mit Sprung erreichen hohe Kanten. Davon lebt das Zurückkommen: man sieht eine Stelle zuerst und kann sie erst später nutzen. Eine verschlossene Stelle zeigt, was sie braucht (Umriss des Teils oder der Zugangskarte). Demo: zwei Stellen (versteckte Kiste, brüchige Wand) als Kann; Version 1.0 je Zone vier.
- **Aufzüge:** in jeder Zone zwei bis drei Aufzüge zum Nest. Sie sind Speicherpunkt und Schnellreise; wer zerstört wird, steht am letzten Aufzug und verliert nichts (R12). An jedem Aufzug steht eine Werkbank. Demo: ein Aufzug mit Werkbank (Muss), ein zweiter im Soll 11.
- **Grösse:** eine Karte ist ein Netz mit einem Hauptweg und Abzweigen, kein Labyrinth; Ausgänge einer Fläche höchstens vier. Vorbild für die Dichte sind die Zonen der späten Iso-Rollenspiele (25 bis 35 Orte je Zone, davon ein Teil Sackgassen mit Belohnung). Die Schrotthalde hat in der Demo 8 Abschnitte (Muss), bis 12 im Soll 11, und in Version 1.0 etwa 12 bis 15; die anderen Zonen je etwa 25.

### R12 Ein Story-Spiel von 5 Stunden (entschieden am 20.12.2026)

- **Die Welt ist zusammenhängend.** In der Mitte liegt das Nest (der bisherige Hangar, Versteck der Sammlerin). Von dort führen Aufzüge in fünf Zonen, jede eine von Hand gebaute Karte nach R11: die Schrotthalde mit etwa 12 bis 15 Abschnitten, die anderen mit je etwa 25. Zonen hängen auch untereinander zusammen; Aufzüge sind Speicherpunkte und Schnellreise.
- **Was einmal getan ist, bleibt getan:** besiegte Bosse und Wächter, geöffnete Kisten, Abkürzungen, Tore, befreite Einheiten. Normale Gegner und Arenen füllen sich neu, wenn man durchs Nest gegangen ist; so gibt es immer etwas zu kämpfen und abzureissen. Wer zerstört wird, steht am letzten Aufzug und verliert nichts.
- **Hauptgeschichte etwa 3 Stunden, Nebenaufträge etwa 2 Stunden** (1 Stunde 45 in den Zonen, der Rest im Nest). Ganz in `docs/GESCHICHTE.md` und `docs/plan/STORYSPIEL-5H.md`.
- **Nebenaufträge** kommen von Befreiten und der Sammlerin: jemanden befreien, jemanden zum Aufzug geleiten (Geleit, R15), ein Teil für jemanden holen, einen benannten Jäger (Kopfgeld) stellen, einen versteckten Ort finden, ein Rätsel mit Schaltern oder Dampf lösen. Jeder Nebenauftrag zahlt mit etwas Festem, das man sonst nicht bekommt (R13). Eine Belohnung kann auch ein Weg sein: Der Befreite öffnet zum Dank eine verschlossene Tür oder zeigt einen versteckten Eingang (Besitzer, 21.12.2026: «Türen müssen auch als Belohnung freigeschaltet werden»). Ziel: 20 bis 25 Nebenaufträge; Demo: drei (Soll 6).
- **Der Auftrag des Moments** steht immer oben (R11), das Tagebuch (R14) listet Haupt- und Nebenaufträge.
- **Nach dem Ende:** die Welt bleibt offen zum Aufräumen (fehlende Kisten, Nebenaufträge). Ein zweiter Durchgang mit härteren Gegnern («Bedrohung») kommt nach Version 1.0.

### R13 Feste Einheiten statt Seltenheit (entschieden am 20.12.2026)

Der Besitzer hat es freigestellt: «Wenn es besser ist, kannst du die Legendär-Klassen wegnehmen und einfach Einheiten und Inventar selber haben.» Claude entscheidet: **ja, für ein Story-Spiel ist das besser.** Gewürfelte Seltenheit und Eigenschaften machen tausend ähnliche Funde; ein Story-Spiel lebt von wenigen, die man nie vergisst. Der Leitsatz bleibt und wird sogar klarer: Was ein Gegner trägt, ist genau das, was du bekommst.

- **Jeder Gegenstand ist eine feste Einheit:** eigener Name, eigenes Aussehen, feste Werte und ein eigener Effekt. Die Stärke steht in diesen Werten; die Zahlen legt der Entwurf von Teil 3.1 fest.
- **Woher sie kommen:** Jede Gegnerart trägt feste Teile und Waffen; wer sie abreisst, hat genau dieses Teil. Jeder Boss und Wächter lässt seine mächtige Waffe oder sein Teil fallen (Signatur, wie bisher). Kisten an besonderen Orten und Nebenaufträge geben Einheiten, die kein Gegner trägt.
- **Der Händler** im Nest verkauft nie Einheiten und keine Mk-Stufen. Er tauscht Credits gegen Lackierungen, Hinweise auf Verstecke und das Auffüllen von Gadget-Ladungen und nimmt Doppelte gegen Schrott.
- **Inventar:** Waffen darf man zweimal besitzen (eine je Hand), das dritte Stück wird Schrott. Körperteile und Gadgets gibt es einmal. Das Inventar ist die eigene Sammlung (nach Platz und Familie geordnet, Fehlendes als Umriss mit Hinweis). Kein Lager voller Kram.
- **Ausbauen (Version 1.0, nicht in der Demo):** Jede Einheit lässt sich an der Werkbank zweimal verbessern (Mk I bis Mk III), mit Schrott und Fundstücken, nie mit Credits: Mk macht stärker. Mk III macht eine Einheit der ersten Zone nicht so stark wie eine der letzten, aber brauchbar.
- **Bleibt:** zwei Hände (R1 bis R4), Fähigkeiten und Baum der Waffenfamilie (R5), Ladung, Abriss, Feldtausch.
- **Fällt weg** (Auftrag §6 und §9; die eine Liste, auf die alle anderen Stellen verweisen): Seltenheit (Normal bis Uralt), Gegenstandsstufe, Güte, Eigenschaften, Legendäre Eigenschaften und Wirkstufe, Abdruck und Archiv der Legenden, Rang und Rang-Übertrag, Sätze, Sternkerne und Gleichtakt, Leerkern, Legenden-Splitter, Kernstaub, Umschmieden, Protokolle, das Lager mit Plätzen, die Werkstatt als Ort (Ausbauen gehört zur Werkbank). Die vier Sekundärplätze (Nervenchip, Herzpumpe, Synapse, Kühlkreis) entfallen für die Demo; der Umzug des Spielstands macht sie zu Schrott.
- **Stilllegen:** Teil 3.1 legt das alte Beute-System still. Der Spieler sieht ab dann nur noch feste Einheiten. Alter Code darf bis nach dem Fest bleiben, wenn er hinter einer Naht liegt und kein Test ihn mehr braucht; wie viele Dateien das betrifft, zählt der Entwurf von Teil 3.1. Die Begriffe in `CLAUDE.md` führt die bauende Sitzung nach Abschnitt 12 nach.
- **Zahl:** Version 1.0 etwa 120 Einheiten (etwa 45 Waffen in 7 Familien, etwa 53 Körperteile, 10 Signaturen, 15 besondere aus Kisten und Nebenaufträgen). Demo etwa 20 (Muss), 21 bis 30 im Soll 11.

### R14 Menüführung: Werkbank, Rad und Karte, kein Raster (entschieden am 20.12.2026)

Der Besitzer bat zu prüfen: klassisches Inventar, Hangar oder Rad (20.12.2026). Claude entscheidet: **jedes für seine Aufgabe, ein Raster-Inventar für keine.**

- **Kein klassisches Raster-Inventar.** Mit festen Einheiten (R13) hätte ein Raster nur Nachteile: Sortieren statt Spielen (R7), und es zeigt nicht, worum es geht, den eigenen Körper.
- **Die Werkbank** (der bisherige Hangar, später im Nest): die Puppe von Null gross in der Mitte, rundherum die Plätze Kopf, Torso, Arme, Beine, Rücken, Kern, linke Hand, rechte Hand, mit dem Gürtel (R16) neun. Platz wählen, darunter erscheint die Reihe der eigenen Einheiten für diesen Platz, daneben das Blatt (R6) mit Vergleich. Am selben Ort: Fähigkeiten der Waffe wählen, Schnellwahl für das Rad festlegen, in Version 1.0 Ausbauen auf Mk II und III. Reiter oben: Bau, Kodex (Einheiten, Gegner, DNA-Paare, Befreite), Tagebuch (Aufträge, Schlüssel-Tasche), Karte. Die Werkbank gibt es im Nest und an jedem Aufzug, nicht mitten im Kampf; bis Teil 4.2 steht sie im Hangar.
- **Das Rad im Kampf** (Soll 3) für den schnellen Wechsel der Waffen, mit eigenem Wechsel-Griff: Halten öffnet es in Zeitlupe, eines je Hand, mit bis zu acht Waffen der Schnellwahl und der leeren Faust. Gamepad: Select halten (Pause liegt dann allein auf Start; heute pausiert auch Select, `pause: [9, 8]` in `src/input/keys.ts`, das ändert der Teil, der das Rad baut), der linke Stick wählt für die linke Hand, der rechte für die rechte, loslassen legt in die Hand. Maus und Tastatur: Tab halten, die Maus zeigt, die linke oder rechte Maustaste legt in die Hand. Touch: ein kleiner Wechsel-Knopf über den beiden Hand-Knöpfen, halten und ziehen. Q, E, LB und RB bleiben Fähigkeiten. Bis das Rad steht, wechselt man Waffen an der Werkbank (Nest, Aufzug) und per Feldtausch. Körperteile wechselt man nie über das Rad; im Kampf nur über einen Fund (Feldtausch, Vergleichskarte wie heute).
- **Pause-Menü:** Karte, Tagebuch, Kodex, Einstellungen. Kein Bau-Menü.
- **Herkunft:** Das Rad übernimmt Logik und Bedienung des Ringmenüs aus dem eigenen Repo `BanioX/aschenmond` (`src/ui/ring.ts`: ziehen und loslassen, Maus, Mausrad, Stick, Seiten, Einrasten mit Ton und Vibration), mit neuem Aussehen im Stil der Fabrik (Metall, Cyan für den Spieler). Ist der Stand nicht erreichbar, wird nach dieser Beschreibung neu geschrieben. Eintrag in `docs/DECISIONS.md`.
- Alles mit Touch, Maus, Tastatur und Gamepad (`src/ui/nav.ts`), am Handy quer mit Daumen erreichbar. Im Muss kommt am Handy keine neue Bedienfläche dazu.

### R15 Begleiter und Schergen (entschieden am 20.12.2026)

Frage des Besitzers vom 20.12.2026: Begleiter, Party-Mitglieder, NPCs, die folgen oder etwas tun, und Schergen eines Bosses, die zu zweit eine Kombo-Attacke machen.

- **Keine Party und kein kämpfender Begleiter ausser Funke**, nicht in Version 1.0. Jeder Kämpfer bräuchte zwei Hände, Teile, Bäume und eine KI, die über Ebenen, Kletterstellen und Seile mitkommt; das verdoppelt Arbeit und Balance. Geparkt bis zum Spiel zu zweit am selben Gerät (Abschnitt 8): dann ist der zweite Spieler der Begleiter.
- **Ein Begleiter: ja, Funke.** Nach seiner Befreiung (Akt 1) folgt die kleine Schweiss-Einheit Null als Begleiter, nicht als zweiter Kämpfer. Er fliegt mit, auch über Abgründe, leuchtet in dunklen Abschnitten, schweisst verschweisste Türen auf (eine Art Stelle nach R11, die kein Teil öffnet), sammelt Schrott in der Nähe ein, zeigt auf Hinweise, wenn man feststeckt (statt nur Funk), und stört im Kampf einen Gegner kurz mit Funken (Abklingzeit, wenig Schaden). Er kann nicht zerstört werden; getroffen fällt er kurz aus und kommt wieder. Demo: Licht und Hinweis (Muss), Schweissen (Soll 11). Über Nebenaufträge lernt Funke neue Tricks dazu (Ziel: vier). Nach seinem Geständnis am Ende von Akt 2 fehlt er die ganze Fertigung und kehrt an der letzten Tür im Ring zurück (`docs/GESCHICHTE.md`): in der Fertigung fehlt er spürbar.
- **Befreite, die folgen: ja, als Art von Nebenauftrag** («Geleit», Kann): eine befreite Einheit folgt Null zum nächsten Aufzug, Gegner greifen sie an. Kurz, höchstens drei Abschnitte.
- **Befreite, die etwas tun: ja, im Nest.** Jede Befreite hat dort einen Platz und eine Aufgabe (Händler nach R13, Werkbank, Lackierer, Kartenzeichner), sichtbar bei der Arbeit. Demo: fünf Befreite und der Zähler «Befreit» (Soll 6).
- **Schergen mit Kombo-Attacke: ja, unbedingt.** Wächter kommen als Paar. Die zwei greifen einzeln an und machen zusammen eine Kombo, die man an einem gemeinsamen Signal erkennt (beide leuchten im selben Takt, ein eigener Ton). Beispiele: der eine zieht Null mit einem Kabel heran, der andere schlägt zu; der eine legt eine Ölspur, der andere zündet sie; der eine hebt einen Schild, der andere schiesst darüber. **Reisst man einem der beiden das Kombo-Teil ab, fällt die Kombo weg** (Leitsatz). Stirbt einer, wird der andere wütend (schneller, neue Einzel-Attacke).
  - Demo (Soll 1): der Wächter der Schrotthalde ist ein Paar (Pressenwart und sein Zwilling) mit einer Kombo, die ein Abriss bricht.
  - Version 1.0: jeder Wächter ein Paar, und zwei Bosse rufen ihre Schergen im Kampf dazu.
  - Jede Kombo mit Vorwarnung (Auftrag §8), höchstens drei Lichtblitze je Sekunde.

### R16 Gadgets und Kettenreaktionen (entschieden am 20.12.2026)

Wunsch des Besitzers vom 20.12.2026: technische Gadgets (Verdoppler, Elektro-Blendgranate, EMP), Säure, Feuer, verrückte Kombos. In der Demo ist das alles Soll 10.

Schon im Spiel: sieben Schadensarten, sieben Zustände (Brand, Schock, Frost, Korrosion, Erschütterung, Hack, Blutung) und sechs Kombos aus zwei Zuständen (`src/data/combos.ts`: Zerspringen, Kurzschluss, Verpuffung, Thermoschock, Kriechstrom, Systemabsturz). Säure ist dort Korrosion, Feuer ist Brand. Darauf wird gebaut, nichts daneben.

- **Ein neuer Platz: der Gürtel** mit bis zu drei Gadgets und einem eigenen Knopf. Tippen wirft das aktive Gadget, Halten öffnet ein kleines Rad (R14) zum Wechseln. Die Werkbank hat damit neun Plätze. Der Gürtel-Knopf wäre am Handy die zehnte Bedienfläche (Abschnitt 8).
- **Gadgets verbrauchen nichts,** man kauft keine Vorräte. Jedes hat Ladungen, die sich mit der Zeit füllen, und **jeder Abriss füllt eine Ladung sofort** (Leitsatz: wer abreisst, bekommt Spielzeug). **Gadgets sind feste Einheiten (R13)** und kommen wie alles andere: Gegner werfen sie, und wer einem Werfer die Gürteltasche abreisst, hat sein Gadget.
- **Die ersten Gadgets** (Arbeitsnamen):

| Gadget | Was es tut | Zustand, Kombo | Demo (Soll 10) |
|---|---|---|---|
| Verdoppler | ein Hologramm von Null, das 4 s lang die letzte Kette wiederholt; Gegner greifen es an | zieht Feuer, wird mit Fähigkeiten stärker (Baum) | ja |
| EMP-Blitz | Ring aus Strom: Schilde fallen, Maschinen stehen kurz still | Schock, Hack; mit Erschütterung: Systemabsturz | ja |
| Säurekanister | Pfütze, die Panzer frisst | Korrosion; mit Schock: Kurzschluss | ja |
| Brandsatz | Feuerfläche | Brand; entzündet Öl | ja |
| Ölkanister | Ölspur, Gegner rutschen | mit Brand: Ölbrand (R9) | 1.0 |
| Kühlgranate | Frost in einem Kreis | Frost; mit Erschütterung: Zerspringen | 1.0 |
| Magnetmine | zieht Gegner und Teile zusammen | macht Flächen-Kombos leichter | 1.0 |
| Wurfdrohne | kleine Drohne, schiesst 6 s | Beschwörung | 1.0 |

- **Kettenreaktionen** (das «Combo Wombo»): Eine Kombo kann die nächste auslösen, auch über die Umgebung. Neue Kombos mit der Welt: Ölbrand (Öl und Feuer), Starkstrom im Kühlbecken (Wasser und Schock: der ganze Becken-Bereich unter Strom), Säure auf Wucht (ein Panzer mit Korrosion bricht beim schweren Schlag ganz), EMP auf den Verdoppler (er platzt als zweiter EMP), explodierende Tanks und Dampfventile. Eine Anzeige zählt mit («KETTENREAKTION x3») und gibt Ladung. Grenze: höchstens 4 Glieder je Kette und höchstens 3 Lichtblitze je Sekunde (Bewegung reduzieren: keine Blitze); die Bildzeit am Handy-Modell wird mit Ketten gemessen. Demo: zwei mit der Umgebung. Die Blendgranate macht keinen weissen Vollbild-Blitz (Lichtblitz-Regel); ihr Elektro-Blitz wirkt als Ring und lässt Gegner taumeln.

### R17 Verwandlung, Spezialangriffe, Heilen, Kodex, Technik (entschieden am 20.12.2026)

Fragen des Besitzers vom 20.12.2026: Verwandlungen, Spezialangriffe wie in den alten Iso-Rollenspielen, Nahrung, Leben und Mana, Schlüssel und Missionsgegenstände, ein Kodex zum Sammeln, Internet, Shell-Befehle, CPU und GPU, Android, Mensch und Cyborg, eine böse Fabrik-KI, ein Anzug wie ein fliegender Panzer. Fremde Namen kommen nicht ins Spiel, nur die Stimmung.

- **Verwandlung: der Exo-Rahmen** (Auftrag «Ult: Exo-Rahmen»; Ladung statt langer Abklingzeit nach R9). Ein Panzer baut sich in Sekunden um Null: grösser, schwerer, eigene Angriffe, kurz Schweben mit Düsen. Freigeschaltet in der Geschichte: Null reisst dem Glutvogt (Akt 2) den Reaktor heraus und baut ihn als Kern ein. Version 1.0 hat eine Form; die zweite holt man sich vom Endboss für den zweiten Durchgang nach Version 1.0. Nicht in der Demo; die Demo zeigt ihn am Ende im Bild der Serienfertigung als Ausblick.
- **Spezialangriffe:** Jede Waffenfamilie hat einen Spezialangriff, freigeschaltet über ihre Meisterschaft (R5). Er kostet die volle Ladeleiste und ist der grosse Moment der Familie (Faust: ein Wirbel aus Tritten; Hammer: Schlag, der den Boden aufreisst; Pulsgewehr: Durchschuss durch alle in einer Linie). Demo: drei Familien (Soll 9). Die Taste legt die bauende Sitzung im Entwurf fest; keine neue Bedienfläche am Handy.
- **Leben und «Mana»:** Null isst nicht. Leben sind Schild, Panzer und Struktur (wie heute), «Mana» ist die Ladung, dazu die Ladungen der Gadgets (R16). **Heilen:** ein Reparaturspray mit drei Ladungen (Soll 9), aufgefüllt an jedem Aufzug; mit dem Gürtel ist es ein fester vierter Eintrag in dessen Rad und belegt keinen Gadget-Platz. Wo es liegt, solange es den Gürtel noch nicht gibt, legt der Entwurf fest. Dazu Reparaturen, die Gegner fallen lassen (wie heute). Keine Vorräte zum Kaufen.
- **Schlüssel und Missionsgegenstände: ja** (R11): Zugangskarten, Ventile, Passwörter. Sie liegen in einer eigenen Tasche im Tagebuch, nicht bei den Einheiten. Eine Tür zeigt, was ihr fehlt. Was nicht mehr gebraucht wird, verschwindet von selbst.
- **Kodex zum Sammeln: ja** (Soll 5, Reiter der Werkbank und im Pause-Menü, R14). Jede Gegnerart hat einen Eintrag, der sich in drei Stufen füllt: gesehen, besiegt, jedes Teil einmal abgerissen. Er zeigt Schwachstellen, welche Teile sie trägt und wo sie lebt. Dazu im Kodex: Einheiten (Sammlung, R13), DNA-Paare (R18), Befreite. In Version 1.0 gibt ein voller Eintrag jeder Einheit dieser Gegnerart kostenlos Mk II. Demo: 8 Einträge, ohne Belohnung in Mk.
- **Technik als Spielzeug** (in der Demo alles Kann, vor Tor 4 nicht begonnen): **Terminals mit Konsole:** An Terminals wählt man Befehle aus einer Liste (auch mit Touch und Gamepad), etwa «ls» zeigt versteckte Türen, «kill» schaltet ein Geschütz ab, «sudo» braucht ein Passwort aus einem Fundstück. Eine Art Rätsel für Nebenaufträge und Wege. Erfundene Ausgaben, kein echtes System. **Funkmasten des Netzes:** Wer einen Masten hackt, deckt die Karte der Zone auf und hört Funk mit. **Hacken von Gegnern** gibt es schon (Zustand Hack): ein gehackter Gegner kämpft kurz für Null. **CPU und GPU als Teile:** neu als Fähigkeit eines Teils am Platz Kern: **Übertakten** (alles schneller für einige Sekunden, danach Hitze und kurz langsamer).
- **Android, Cyborg, Mensch:** Gegner und Rahmen sind Androiden oder Cyborgs (Auftrag, Rahmen-Tabelle). **Menschen gibt es im Tiegel nicht mehr.** Die Fundstücke erzählen, wer den Befehl «Nichts verlässt den Tiegel unfertig» geschrieben hat. Die Sammlerin ist ein Cyborg, die letzte der alten Arbeiterinnen. Cyborgs stilisiert, ohne Ekel (Auftrag). **Die böse Fabrik-KI und der fliegende Panzer:** KILN und der Exo-Rahmen sind genau das, mit eigenen Namen und eigenem Aussehen. Keine Namen, Bilder oder Sätze aus Filmen.

### R18 Das Spielziel: ein Strang, Mensch und Maschine (entschieden am 20.12.2026)

Vorschlag des Besitzers vom 20.12.2026: die Möbius-Schleife von ONESTRAND, DNA, Mensch und Maschine, ein Teilchenbeschleuniger als Spielziel. Das Zeichen seines Hauses (Repo `BanioX/onestrand`) ist eine Möbius-Schleife aus einer Doppelhelix: Silber für den Menschen, Blau für die Maschine, ein durchgehender Strang; im Intro rasen zwei Lichter gegeneinander um das Band und schliessen es (`src/brand/collider.js` in `BanioX/A1X`). Claude entscheidet: **das wird das Herz der Geschichte**, ohne ein neues System daneben. Ganz in `docs/GESCHICHTE.md`.

- **Der Ring:** Ganz oben im Tiegel liegt ein Teilchenbeschleuniger in Form eines Möbius-Bands, gebaut von den letzten Menschen. Er sollte Mensch und Maschine zu einem Strang verbinden. Das ist der wahre Sinn von KILNs Befehl: *unfertig* ist alles, was nur ein Strang ist.
- **Die letzte Zone ist das Band** und heisst «der Ring»; «KILN-Kern» heisst nur der Endboss. Eine Karte als Schleife mit halber Drehung: Wer einmal herumläuft, steht auf der anderen Seite: Boden und Licht wechseln von Silber zu Blau, die Wege sind gespiegelt. Erst nach zwei Runden ist man zurück. Technisch eine Schleife aus Abschnitten, in der Abschnitt i und i + n derselbe Ort auf zwei Seiten sind, mit zwei Farbwelten. Der Endkampf liegt an der Naht.
- **DNA zum Sammeln:** Die Fundstücke werden Paare: eine **Probe** (Silber, ein Mensch erzählt) und ein **Code** (Blau, die Maschine erzählt) zum selben Ereignis. Ein Paar ergibt eine Sprosse der Leiter; der Kodex zeigt die Doppelhelix, wie sie sich füllt. Version 1.0: 15 Paare. Wer alle hat, sieht das ganze Ende (die Schleife schliesst sich ganz) und bekommt die letzte Einheit des Spiels. Demo: 3 Paare (Soll 7).
- **Mensch × Maschine im Spiel selbst:** Teile mit silbernem Strang (Cyborg, Wucht, Haltung) und blauem Strang (Android, Energie, Elektro) gibt es schon als Arten (Auftrag, Rahmen); ein Bau, der beide trägt, bekommt nichts extra. Das bleibt Geschichte und Aussehen, keine neue Rechnung. **Farben:** Silber und das Blau der Marke nur für den Ring, die Stränge und die DNA-Paare; das Cyan des Spielers bleibt seins (R8), das Blau der Marke ist dunkler und ruhiger.
- **Anfang und Ende sind dasselbe Bild:** Das Spiel beginnt mit dem Zeichen des Hauses (Intro aus `BanioX/A1X` `src/brand/`, Paket 5) und endet im Ring mit genau dieser Bewegung: zwei Lichter, Silber und Blau, rasen gegeneinander und schliessen den Strang. Der Name des Hauses steht nur im Intro und im Abspann, nie im Spiel selbst. Die Verwendung des Zeichens im Spiel braucht kein weiteres Ja: der Besitzer hat sie selbst vorgeschlagen. **Teilchen als Waffe:** Die Signatur des Endbosses ist eine Teilchenlanze (Durchschuss, lädt sich an der Naht).

## 4. Was sich am Auftrag ändert

| Stelle im Auftrag | Bisher | Neu | Grund |
|---|---|---|---|
| §2 Regeln 1, 2 und 5 | kein Endzustand, immer ein Jagdziel über steigende Zahlen; Credits für die Werkstatt | ein Spiel mit Ende; Jagdziele sind Sammlung, Kodex, DNA-Paare und in Version 1.0 Mk III; Einheiten sind gefunden, nie gekauft; Credits gehen an den Händler, nie an Stärke (R12, R13) | Story-Spiel |
| §4 Grundregel | Nahkampf lädt, Fernkampf entlädt | Leichte Treffer laden, starke Angriffe entladen (R4) | Gilt für jedes Paar; gemischt bleibt es wie bisher |
| §4 Fähigkeiten, §5 Plätze 1 und 2 | eine Nahkampf- und eine Fernkampfwaffe | zwei Hände, jede Waffe in jede Hand (R1) | Wunschbau |
| §5, §6 Hammer | Zweihänder | einhändig | zwei Hämmer |
| §6 Waffen | ein Fund würfelt 2 Fähigkeiten | Fähigkeiten wählt man aus dem Baum der Familie (R5) | Wahl statt Los, Fortschritt bleibt |
| §9 Waffenmeisterschaft | Endspiel (Phase 5) | Kern, ab der Demo (R5) | Bäume gehören den Waffen |
| §9 Kalibrierungsnetz | endloses Netz am Charakter | entfällt für Version 1.0 | ersetzt durch R5 |
| §0, §3 Grafik | alles aus Code | bewegte Figuren aus Code, Standbilder und Vorlagen auch aus Bild-KIs (R8) | Regel des Besitzers |
| §7 Kernschleife, Ein Einsatz | Räume nacheinander, nach jedem Raum 2 bis 3 Türen | eine zusammenhängende Karte je Zone mit Abzweigen, Kisten, Abkürzungen und Abläufen (R11) | Wunsch des Besitzers: Erkunden statt Gang |
| §6, §9 Beute und Endspiel | Seltenheit, gewürfelte Eigenschaften, Legenden, Rang, Sätze, Sternkerne, Protokolle, Lager mit 300 Plätzen | feste Einheiten, Sammlung statt Lager, in Version 1.0 Mk I bis III (R13) | Story-Spiel: wenige Funde, die man nicht vergisst |
| §1, §7 Form | leichte Geschichte, Beutezug in Einsätzen, danach endlos | Story-Spiel von 5 Stunden in einer bleibenden Welt mit Nebenaufträgen (R12) | Wunsch des Besitzers |
| §13 Phasen 3 bis 8 | voller Umfang | Pakete und Teile aus Abschnitt 6, Umfang aus Abschnitt 5 | ein erstes Spiel muss klein bleiben |

## 5. Umfang

Die Demo ist Akt 1 in der Schrotthalde, 30 bis 45 Minuten. Ihr Inhalt steht allein im Demo-Schnitt unten.

**Version 1.0:** etwa 5 Stunden (3 Stunden Geschichte, 2 Stunden Nebenaufträge); 5 Zonen als Karten nach R11 (Schrotthalde etwa 12 bis 15 Abschnitte, die anderen je etwa 25) und das Nest; 20 bis 25 Nebenaufträge; 7 Waffenfamilien (Faust, Klinge, Hammer, Pistole, Pulsgewehr, Schrotarm, Mehrlauf als Gatling) mit je 4 Fähigkeiten; Meisterschaft bis Stufe 10 mit 3 Gabelungen; etwa 120 Einheiten (R13); etwa 20 Gegnerarten; 5 Bosse und 5 Wächter (Wächter als Paare; der Endboss ist zweiteilig); 20 Befreite und 15 DNA-Paare (R18); 8 Gadgets und 6 Kettenreaktionen mit der Umgebung (R16); 1 Exo-Form (eine zweite kommt mit dem zweiten Durchgang nach Version 1.0); 7 Spezialangriffe (R17); 10 Lackierungen.

Die Namen der neuen Familien (Pistole, Mehrlauf) sind Arbeitsnamen.

### Demo-Schnitt: Muss, Soll, Kann (Korrekturrunde 1, 21.12.2026, E-064)

Jedes Stück der Demo hat genau eine Stufe, und nur hier. Die Listen «Fertig, wenn» in Abschnitt 6 nennen nur das Muss; Soll und Kann sind nirgends sonst Bedingung. Gebaut wird zuerst das Muss, dann das Soll in fester Reihenfolge, je Stück ein Teil. Was am Stichtag (Zeitfenster in Abschnitt 6) nicht steht, rutscht in die Reserve, eine Stufe tiefer oder in Version 1.0, und der Besitzer erfährt es in drei Sätzen. Neues kommt nur nach der Regel in Abschnitt 9 dazu.

| Stufe | Inhalt |
|---|---|
| **Muss** | Runde, lesbare Figuren für Null, die Gegner und Mahlwerk nach der Wahl aus der Bildprobe (R8). Sieben Gegnerarten: die sechs von heute und eine neue in Teil 4.3. Zwei Hände mit fünf Familien: Faust, Klinge, Hammer, Pulsgewehr, Schrotarm; ein Gegner mit zwei Nahkampfwaffen (R1 bis R4). Etwa 20 feste Einheiten statt gewürfelter Beute; Werkbank mit Puppe; Waffenwechsel an der Werkbank und per Feldtausch (R13, R14). Meisterschaft je Familie bis Stufe 5 mit einer Gabelung (R5). Die Schrotthalde als Karte: 8 Abschnitte, zwei Ebenen, Kisten, zwei Abkürzungen, ein Aufzug mit Werkbank, ein Auftrag mit Schritten, Hinweis nach Stillstand, Wegweiser, Kartenansicht, Boss-Tor, vier Abläufe (R11). Eine Kletterstelle und ein Seil (R10, Teil 4.5; das «trotzdem» des Besitzers). Anfang auf dem Band, Funke als Begleiter mit Licht und Hinweis, das Nest, Mahlwerk, Schluss-Karte, Funksprüche für Akt 1 (Geschichte). Abriss so gut wie heute oder besser. |
| **Soll**, in dieser Reihenfolge | 1. Wächter als Paar mit einer Kombo, die ein Abriss bricht (R15). 2. Eine zweite Kletterstelle und ein zweites Seil (R10). 3. Rad im Kampf mit eigenem Wechsel-Griff (R14). 4. Pistole und Mehrlauf mit Kette, zwei Fähigkeiten und Baum, dazu die achte Gegnerart (R1). 5. Kodex mit 8 Einträgen (R17). 6. Drei Nebenaufträge, fünf Befreite im Nest und der Zähler «Befreit» (R12). 7. Drei DNA-Paare mit der Doppelhelix im Kodex (R18). 8. Laser-Falle und Ausweich-Sprung (R10). 9. Drei Spezialangriffe, Reparaturspray, Kung-Fu der Faust (R17, R10). 10. Gürtel mit vier Gadgets und zwei Kettenreaktionen (R16). 11. Mehr Umfang: Abschnitte 9 bis 12, dritte Ebene, Einheiten 21 bis 30, Abläufe 5 bis 8, zweiter Aufzug, weitere Kletterstellen und Seile, Funke schweisst, Tagebuch im Pause-Menü. |
| **Kann**, vor Tor 4 nicht beginnen | Terminal mit Konsole, Funkmast, Übertakten (R17); Geleit (R15); Teile, die Wege öffnen, zwei Stellen (R11); ein Teil mit Sprung oder Tarnung (R9). |
| **Nicht in der Demo** | Mk I bis Mk III (Version 1.0, R13); zweiter Durchgang (nach Version 1.0, R12); Turm-Karte (entfällt, ersetzt durch die Weltkarte mit «Du bist hier» im Reiter Karte). |

**Zurückgestellte Wünsche des Besitzers**, offen benannt: Pistole und Mehrlauf (Soll 4), Rad im Kampf (Soll 3), mehr als eine Kletterstelle und ein Seil (Soll 2 und 11). Grund: Der Kalender bis zum 25.04.2027 hatte keine Reserve, und der Umfang war am 20.12.2026 stark gewachsen. Klettern und Seile selbst sind nicht zurückgestellt: Der Besitzer hat sie am 20.12.2026 mit «trotzdem» für die Demo verlangt, darum stehen eine Kletterstelle und ein Seil im Muss (Teil 4.5).

## 6. Pakete und Teile

Gebaut wird **ein Teil je Sitzung**; in Klammern Teile, die zwei Sitzungen brauchen dürfen. Jedes Teil hat ein Ziel, ein «Fertig, wenn» aus dem Muss und endet mit etwas, das der Besitzer spielen oder ansehen kann. Die Übergabe für ein Teil schreibt der Plan-Chat erst, wenn das Teil davor abgenommen ist; fertig ist nur `docs/plan/UEBERGABE-TEIL-1.1.md`. Die Übergaben `docs/plan/UEBERGABE-PAKET-1.md` bis `-4.md` (mit `-3B.md`) sind Vorlagen dafür. Vor dem Bauen schreibt die Sitzung einen kurzen Entwurf nach `docs/plan/` (wie `phase2-design.md`), trägt Entscheidungen in `docs/DECISIONS.md` ein und führt `docs/ROADMAP.md` nach. Am Ende stehen Bilder für den Besitzer (Desktop und Handy quer), nie nur Text; ab Paket 2 auch ein Bild oder kurzes Video der Desktop-Fassung mit Gamepad.

### Paket 0: Der Besitzer spielt

- **Ziel:** Die Spass-Prüfung aus Auftrag §13 findet statt. Sie ist das Tor vor jedem grösseren Umbau. Stand: auf `main` seit 21.12.2026; Tor 1 als Annahme bestanden (E-069).
- **Fertig, wenn:** der Besitzer das Spiel auf seinem Handy gespielt hat (Vorschau auf Cloudflare nur, wenn er es in der Sitzung ausdrücklich sagt); der Hinweis-Kasten die Nahaufnahme des Abrisses nicht mehr verdeckt; die Bilder pro Sekunde auf dem echten Handy gemessen sind; seine drei Antworten in `docs/DECISIONS.md` stehen.
- **Tabu:** neue Inhalte.

### Paket 1: Aussehen (R8)

- **Ziel:** runde, lesbare Figuren für Null, die Gegner und Mahlwerk im Aussehen, das der Besitzer in der Bildprobe wählt. Hängt ab von Paket 0.
- **1.1 Bildprobe und Wahl (Tor 3):** nur nach `docs/plan/ZIEL-AUSSEHEN.md` und `docs/plan/UEBERGABE-TEIL-1.1.md`; ein Skript, kein Umbau im Spiel, kein Ausrollen. Fertig, wenn der Bogen mit den Messwerten je Fassung steht und der Besitzer gewählt hat.
- **1.2 Null im gewählten Aussehen** (braucht die Wahl aus 1.1): Fertig, wenn alle Körperteile und Waffen von Null im neuen Aussehen gebacken werden, die Puppe im Hangar in hoher Auflösung steht und Backzeit, Atlas-Seiten und 16,7 ms je Bild am Handy-Modell halten.
- **1.3 Sechs Gegner und Mahlwerk:** Fertig, wenn sie im neuen Aussehen stehen, die Lesbarkeits-Prüfung aus R8 bestanden ist (Schatten-Bogen erzeugt, Kontrast am Umriss als Test), Galerie und Wiki-Bilder neu sind und `docs/ART_SPEC.md` neu geschrieben ist.
- **Tabu:** Kampf-Regeln und Werte.

### Paket 2: Zwei Hände (R1 bis R4)

- **Ziel:** jede Waffe in jeder Hand, die leere Hand als Faust, eine Kette über beide Hände.
- **2.1 Kern** (kann nach 1.1 laufen): Versuch und Entwurf (was kosten gespiegelte Bildsätze und eine Pose mit zwei Fernkampfwaffen an Backzeit und Atlas-Seiten; wie viele Fähigkeiten jede Familie trägt). Fertig, wenn der Spielstand zwei Hand-Plätze hat (Umzug mit Test), jede Waffe in jeder Hand kämpft und die leere Hand als Faust mit eigenen Fähigkeiten schlägt.
- **2.2 Bild und Bedienung** (braucht 1.2): Fertig, wenn jede Waffe sichtbar in jeder Hand liegt (gespiegelte Bildsätze, beim Backen gespiegelt), der Hammer einhändig ist, zwei Fernwaffen gehen und Hand-Tasten, Touch, Hangar und Feldtausch beide Hände kennen.
- **2.3 Kette und Abgleich:** Fertig, wenn die Kette über beide Hände läuft und die Ladung R4 folgt; ein Gegner einer der sechs Arten zwei Nahkampfwaffen trägt; der Bot fünf Bauten spielt (Faust und Faust, Klinge und Hammer, Klinge und Pulsgewehr, Pulsgewehr und Schrotarm, zweimal dieselbe Waffe) und die Werte in `docs/BALANCE.md` stehen, Ziel Faktor 1,4 (eine Abweichung wird offener Punkt für Paket 6 und hält Paket 2 nicht auf); beide Tasten halten in keinem Bau schneller ist als der Zyklus; Simulation, Wiki, `DESIGN.md` und Begriffe nachgeführt sind.
- **Tabu:** neue Waffenfamilien ausser der Faust (Pistole und Mehrlauf sind Soll 4); neue Gegnerarten; nichts Neues auf Rang, Güte oder Stufe.

### Paket 3: Feste Einheiten, Werkbank und Meisterschaft (R5 bis R7, R13)

- **Ziel:** Funde mit Namen und Effekt statt Seltenheit, die Werkbank, die Meisterschaft der fünf Familien. Hängt ab von 2.3.
- **3.1 Feste Einheiten** (zwei Sitzungen): Entwurf mit der Liste der Einheiten (dem Besitzer zeigen) und den zwei Versuchen aus R9. Fertig, wenn der Spieler nur noch feste Einheiten sieht (altes Beute-System stillgelegt nach R13), der Spielstand umzieht (alte Funde werden zur nächsten festen Einheit ihrer Art oder zu Schrott, die Sekundärplätze zu Schrott; Test) und Simulation, Wiki, `DESIGN.md` und Begriffe nachgeführt sind.
- **3.2 Werkbank** (braucht 1.2): Fertig, wenn die Werkbank mit Puppe, Plätzen und Blatt mit Vergleich die Hangar-Liste ersetzt, Fähigkeiten dort gewählt werden und alles mit Touch, Maus, Tastatur und Gamepad geht. Ohne Mk.
- **3.3 Meisterschaft:** Fertig, wenn Meisterschaft und Baum bis Stufe 5 mit einer Gabelung als Daten für Faust, Klinge, Hammer, Pulsgewehr und Schrotarm stehen und ein Stufenaufstieg im Kampf zu sehen und zu hören ist.
- **Tabu:** neue Zonen und Gegner; Mk I bis III; Rad, Gürtel und Kodex (Soll).

### Paket 5a: Laden-Seite

- **Ziel:** alles, was die Seite «Demnächst» braucht, bereit für das Ja des Besitzers. Ein Teil, neben Paket 3.
- **Fertig, wenn:** die Namensprüfung aus Auftrag §0 steht, Titelbild und Laden-Bilder über `BanioX/art-pipeline` bestellt und in `docs/RIGHTS.md` eingetragen sind, der Kurztext auf Deutsch und Englisch steht und der Besitzer seine Schritte als Liste zum Abhaken hat.
- **Tabu:** Konto, Name und jede Veröffentlichung; das entscheidet der Besitzer.

### Paket 3b: Die Zone als Karte (R10, R11)

- **Ziel:** das System der Karte, gezeigt an einer Probe-Karte aus 3 bis 4 Abschnitten, die jeden Baustein einmal zeigt. Die Schrotthalde selbst baut Paket 4. Hängt ab von 2.1.
- **3b.1 Versuch** (R10): Fertig, wenn drei Abschnitte mit zwei Ebenen und Treppe am Handy-Modell gemessen sind und entschieden ist: Ebenen oder flach.
- **3b.2 Karte** (zwei Sitzungen): Fertig, wenn Abschnitte als Daten stehen, Arenen gehen, die Karte speichert, was getan ist (R12), Gegner ihren Weg über Ebenen finden und der Bot die Probe-Karte durchläuft.
- **3b.3 Bausteine** (braucht 3.2): Fertig, wenn Kisten, Abkürzungen, ein Aufzug mit Werkbank und ein Boss-Tor gehen.
- **3b.4 Führung** (zwei Sitzungen): Fertig, wenn ein Auftrag mit Schritten, der Hinweis nach Stillstand, der Wegweiser, die Kartenansicht und Abläufe als Daten gehen.
- **3b.5 Funke:** Fertig, wenn Funke als Platzhalter-Figur folgt, mit Licht und Hinweis. Für alle Teile: 16,7 ms je Bild am Handy-Modell; die Logik aus A1X mit Herkunft in `docs/DECISIONS.md`.
- **Tabu:** neue Gegner, Waffen, Bosse; der Inhalt der Schrotthalde (Paket 4).

### Paket 4: Inhalt der Demo (Akt 1)

- **Ziel:** die Demo im Muss, von Anfang bis Schluss-Karte. Hängt ab von 3b.4 und 3b.5.
- **4.1 Entwurf und Karte:** Karte, Gegner, Einheiten und Funksprüche als Liste an den Besitzer. Fertig, wenn die Schrotthalde mit 8 Abschnitten mit Platzhaltern begehbar ist.
- **4.2 Anfang und Nest** (zwei Sitzungen): Fertig, wenn der Anfang auf dem Band, die Befreiung von Funke, der Weg ins Nest, das Nest als Abschnitt mit Werkbank und die Aufträge gehen.
- **4.3 Gegner und Einheiten** (braucht 3.1 und 1.3): Fertig, wenn die Einheiten der Zone (etwa 20), die siebte Gegnerart und die Gegner in der Karte stehen.
- **4.4 Mahlwerk und Ende:** Fertig, wenn Mahlwerk in der Karte steht, das Ende, die Schluss-Karte und die Funksprüche für Akt 1 da sind und ein neuer Spieler nach 60 Sekunden im Kampf ist und nach 5 Minuten ein abgerissenes Teil angebaut hat (Auftrag §14).
- **4.5 Kletterstelle und Seil** (R10; das «trotzdem» des Besitzers): Fertig, wenn in der Schrotthalde eine markierte Kletterstelle zwei Flächen ohne Treppe verbindet und ein Seil über einen Abgrund führt, der Wegweiser beiden folgt, der Bot die Demo damit zu Ende spielt und 16,7 ms je Bild am Handy-Modell halten. Wie Gegner damit umgehen, legt der Entwurf des Teils fest. Hier ist das Muss erreicht.
- Für Schluss-Karte und Sprecher sind Platzhalter aus Code erlaubt; die Bilder kommen über `BanioX/art-pipeline`.
- **Tabu:** Soll und Kann, bevor das Muss steht.

### Reserve, Paket 5 und 6, Version 1.0

- **Reserve**, erst wenn das Muss erreicht ist: zuerst Verzug aufholen, dann Soll 1 bis 11 in der Reihenfolge des Demo-Schnitts, je Stück ein Teil.
- **Paket 5 Auftritt und Desktop** (Mai, nach Tor 4): das Intro mit dem Zeichen des Hauses vor dem Titel (aus `BanioX/A1X` `src/brand/`, R18), fünf Bilder aus dem Spiel, Trailer von 30 bis 60 Sekunden (das Skript fehlt noch; Vorlage `scripts/trailer/` in `BanioX/Chipstorm`), Pakete für Windows und Linux, Gamepad vom Titel bis zum Boss. Namensprüfung, Titelbild und Laden-Bilder liegen aus Paket 5a vor. Braucht den Besitzer: Konto beim Laden, Name, jede Veröffentlichung.
- **Paket 6 Schliff** (Mai, nach Tor 4): Fertig, wenn die Stolpersteine aus dem Fremdtest behoben sind, soweit das vor Tor 4 nicht schon geschah; die Leistung auf echten Geräten gemessen ist; das Tutorial in drei Hinweisen steht; die offenen Balance-Punkte aus `docs/ROADMAP.md` und aus Paket 2 geklärt sind.
- **Version 1.0, Paket 7 bis 10:** je eine Zone (Hochofen, Gusswerk, Fertigung, der Ring; Arbeitsnamen aus `docs/GESCHICHTE.md`) mit Karte, Gegnern, Boss, Wächter, Einheiten, Nebenaufträgen und dem Stück Geschichte. **Paket 11:** Ende, Abspann, Schliff des ganzen Spiels, Fremdtest über alle 5 Stunden, Laden-Seite für den Verkauf.
- Die Angaben «eine Zone je Monat, eine bis zwei Sitzungen je Paket» und das Ziel «Version 1.0 Ende 2027» sind ungeprüfte Schätzungen. Nach der Demo wird Version 1.0 mit den gemessenen Zahlen aus den Paketen 1 bis 4 neu geplant (Abschnitt 11).

### Zeitfenster

| Wochen | Was | Stopp-Regel |
|---|---|---|
| 21.12. bis 27.12.2026 | Baupause aufgehoben (E-070): Teil 1.1 ab 21.12. Der Besitzer spielt Paket 0 (Tor 1). Korrektur der Pläne. Bilder der Figuren (Auftrag 0007). | |
| 28.12. bis 17.01.2027 (3 Wochen) | Teile 1.1 (Tor 3), 1.2, 1.3 | Steht 1.3 am 17.01. nicht: nur Null und drei Gegner im neuen Aussehen, der Rest in die Reserve |
| 18.01. bis 31.01. (2) | Teile 2.1 bis 2.3 | Am 31.01. Ist gegen Plan vergleichen; bei mehr als einer Woche Verzug sofort die zweite Ebene streichen (flache Karte mit Abgrund-Kacheln) |
| 01.02. bis 14.02. (2) | Teile 3.1 bis 3.3; daneben Paket 5a | Was fehlt, in die Reserve |
| 15.02. bis 07.03. (3) | Teile 3b.1 bis 3b.5 | Scheitert der Versuch 3b.1: flache Karte, Entscheid des Besitzers |
| 08.03. bis 21.03. (2) | Teile 4.1 bis 4.4; einmal ein Windows-Paket bauen und an einem PC starten | Was fehlt, in die Reserve |
| 22.03. bis 28.03. (1) | Teil 4.5: eine Kletterstelle und ein Seil; danach ist das Muss erreicht | Fällt die zweite Ebene: das Seil bleibt, über die Kletterstelle entscheidet der Besitzer |
| 29.03. bis 11.04. (2) | Reserve: zuerst Verzug aufholen, dann Soll in fester Reihenfolge | Inhalts-Stopp am 11.04. |
| 12.04. bis 18.04. (1) | Fremdtest der ganzen Demo, 3 bis 5 Personen, PC und Handy | |
| 19.04. bis 25.04. (1) | Die drei grössten Stolpersteine beheben, Tor 4, Anmelden | Angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten |
| 25.04.2027 | Anmeldeschluss Steam Next Fest (ungeprüft übernommen; in der ersten Januarwoche neu lesen) | |
| Mai | Pakete 5 und 6; Demo und Seite zur Prüfung einreichen (Fristen neu prüfen) | |
| 14. bis 21.06.2027 | Steam Next Fest | |
| danach | Version 1.0 neu planen mit den gemessenen Zahlen aus den Paketen 1 bis 4 | |

Summe Muss: 19 Teile und Paket 5a, 20 bis 24 Sitzungen. Annahme: etwa zwei Bau-Sitzungen je Woche. Gelingt nur eine je Woche, fällt als Nächstes die zweite Ebene, danach die Meisterschaft auf drei Familien. In der ersten Januarwoche werden die Regeln des Fests neu gelesen (Anmeldeschluss, Frist für die Demo, Prüfzeiten) und mit Quelle hier eingetragen.

**Was der Besitzer wann tut** (Vorschläge an ihn; Konto, Name und jede Veröffentlichung entscheidet er):

| Bis | Was |
|---|---|
| 27.12.2026 | Paket 0 am Handy spielen, drei Antworten (Tor 1) |
| Anfang Januar | Bildprobe ansehen und wählen (Tor 3); die Regeln des Fests werden neu gelesen |
| 31.01.2027 | Namensprüfung ansehen, Entscheid zum Konto beim Laden (kostet Geld) |
| 28.02.2027 | Konto und Seite «Demnächst», nur mit seinem Ja |
| März | einmal das Windows-Paket am eigenen PC starten |
| 12.04. bis 18.04.2027 | 3 bis 5 Personen für den Fremdtest |
| 25.04.2027 | Tor 4: anmelden oder die nächste Ausgabe |

## 7. Tore: hier entscheidet der Besitzer

1. **Spass-Prüfung** nach Paket 0, bis 27.12.2026: Macht der Wechsel aus Nah- und Fernkampf Freude, fühlt sich der Abriss gut an, will man den Boss nochmal?
2. **Ziel-Aussehen:** gewählt, Bestätigung des abgelegten Bilds offen. Der Besitzer wählte am 20.12.2026 runde, kompakte Figuren mit dickem dunklem Umriss und weichem Licht («Runder deutlich schöner und besser»). Seine Worte galten dem Versuch C2 der Figur `reaver-look` in `BanioX/art-pipeline`; abgelegt als `docs/plan/ziel-aussehen.png` ist Versuch C1 der Figur `reaver-look-c2` (Waffen in der Hand), eine Empfehlung von Claude. Einzelheiten in `docs/plan/ZIEL-AUSSEHEN.md`. Für die Figuren der Geschichte gilt nur der Bildauftrag `orders/0007-reaver-cast.md` in `BanioX/art-pipeline` (bis zur Übernahme dort auf dem Zweig `claude/aussehen-0002`); 0005 und 0006 sind zurückgezogen.
3. **Bildprobe:** Teil 1.1, Anfang Januar 2027 (`docs/plan/UEBERGABE-TEIL-1.1.md`). Der Besitzer wählt eine Fassung.
4. **Anmelden zum Fest** in der Woche vom 19.04. bis 25.04.2027, nach dem Fremdtest vom 12.04. bis 18.04.2027 (3 bis 5 Personen, die der Besitzer findet, an PC und Handy). Ein Spiel darf nur einmal teilnehmen. Angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten. Sonst die nächste Ausgabe.
5. **Geld, Name, Veröffentlichen:** immer der Besitzer.

## 8. Gestrichen und geparkt, mit Grund

Neue Ideen kommen hierher, mit einem Satz Grund (Abschnitt 9).

**Gestrichen** (kommt nicht wieder, ausser ein neuer Entscheid holt es zurück): alles aus der Liste «Fällt weg» in R13 (Seltenheit, Legenden, Rang, Sätze, Sternkerne und Gleichtakt, Protokolle, das Lager mit 300 Plätzen und der Rest dort); die Turm-Karte, ersetzt durch die Weltkarte mit «Du bist hier» im Reiter Karte.

**Geparkt** (vielleicht später):

- **Mehrspieler über das Netz:** braucht eigenen Netzcode und Server; zu teuer und zu riskant vor dem ersten fertigen Spiel.
- **Zu zweit am selben Gerät:** nach Version 1.0. Der Kern rechnet schon mit festem Tick und Seed, zwei Eingaben in einer Welt sind der kleinere Schritt. Über die Fernspiel-Funktion von Steam ginge das auch über das Netz, ohne eigenen Server.
- **Lange Filme und mehrere Enden:** nicht in Version 1.0; die Geschichte läuft über Funk, Abläufe und Fundstücke (R12, `docs/GESCHICHTE.md`).
- **Wellen-Modus (Endlos-Halle):** nach Version 1.0, nutzt alles Vorhandene.
- **Aus dem Auftrag:** Kalibrierungsnetz, Wochen-Operation, Einsatzbefehle, Boss-Jagd.
- **Die vier Sekundärplätze in Version 1.0:** ob sie wiederkommen, ist offen (R13).
- **Zweihändige Riesenwaffen**, die beide Hände belegen; **eigene Menüs je Waffe** (R6).
- **Party mit mehreren Kämpfern:** zu viel Arbeit und Balance; der zweite Kämpfer kommt mit dem Spiel zu zweit (R15).
- **Freier Tausch von Beute:** wird zum Handel um Werte statt zum Finden; stattdessen den Bau zeigen (R9).
- **Mehrere Verwandlungs-Formen, weitere Feld-Paare, freies Klettern an jeder Wand, mehr als drei Ebenen:** nach Version 1.0; erst eine Form und Öl mit Feuer (R9), Kletterstellen und Seile (R10).
- **Freie Sprung-Taste:** Höhe gibt es über Hochschleudern, Luftkombo, Aufschlag und Sprung-Fähigkeiten. Am Handy sind heute acht Bedienflächen belegt; der Wechsel-Knopf des Rads (Soll 3) wäre die neunte, der Gürtel-Knopf (Soll 10) die zehnte.

## 9. Für die Sitzung, die baut

- Diese Datei liegt seit dem 20.12.2026 auf `main` und ist in `CLAUDE.md` und `docs/ROADMAP.md` verlinkt.
- **Ein Teil je Sitzung** (Abschnitt 6). Pakete in der Reihenfolge 0, 1, 2, 3, 5a, 3b, 4, 5, 6. Die erste Übergabe ist `docs/plan/UEBERGABE-TEIL-1.1.md`. Was in keinem Teil und nicht im Demo-Schnitt steht, wird nicht gebaut.
- **Stopp für neue Ideen:** Bis Tor 4 kommt nichts Neues in die Demo; das gilt für die Sitzung, die baut, und für die Planung. Neue Ideen gehen nach Abschnitt 8 mit einem Satz Grund. Einzige Ausnahme: Eine Idee ersetzt ein gleich grosses oder grösseres Stück derselben Stufe.
- Vor dem Bauen der Entwurf mit Prüfung in `docs/plan/`. Nach dem Bauen die Prüfungen aus `CLAUDE.md`, die Simulation, das Wiki und Bilder.
- **Code aus anderen Repos:** Die Übergabe nennt das Repo, die Funktionen mit Namen, was neu geschrieben wird und was gilt, wenn der Stand nicht erreichbar ist (dann nach Beschreibung neu schreiben statt kopieren). Die Herkunft kommt nach `docs/DECISIONS.md`.
- Geht ein Teil am Code nicht auf: nicht stillschweigend abweichen. Grund und Vorschlag kommen nach `docs/DECISIONS.md`, und der Besitzer erfährt es in drei Sätzen.

## 10. Geschichte sichtbar machen (entschieden am 20.12.2026)

Der Besitzer wünscht sich ein Spielziel: «vom Underdog zum Helden» (20.12.2026). Es gilt `docs/GESCHICHTE.md`: drei Akte in fünf Zonen, Funke als einziger Begleiter (R15), der Ring als letzte Zone (R18). In der Demo davon: der spielbare Anfang auf dem Band, Funke, das Nest, Mahlwerk, die Schluss-Karte und die Funksprüche für Akt 1 (Muss); die fünf Befreiten und der Zähler «Befreit» (Soll 6). Die Turm-Karte entfällt (Abschnitt 8).

## 11. Zeitrisiko: Karte, Klettern und Seile

Die Zone als Karte mit Ebenen, Klettern, Seilen, Kisten und Abläufen (R10, R11) kostete nach erster Schätzung von Claude vier bis fünf Wochen; die Höhenkarte und die Wegfelder aus A1X sparen davon einen Teil. Darum hat sie ein eigenes Paket 3b mit drei Wochen, und im Muss stehen nur zwei Ebenen. Eine Kletterstelle und ein Seil stehen als Teil 4.5 mit einer eigenen Woche im Muss, weil der Besitzer sie mit «trotzdem» verlangt hat; die Reserve hat danach zwei Wochen. Gekürzt wird nach den Stopp-Regeln im Zeitfenster (Abschnitt 6): zuerst die Soll-Stücke von hinten, im Muss als Erstes die zweite Ebene (flache Karte mit Abgrund-Kacheln), danach die Meisterschaft auf drei Familien. Fällt die zweite Ebene, bleibt das Seil über einem Abgrund im Muss; ob die Kletterstelle dann auf ein einzelnes Podest führt oder entfällt, entscheidet der Besitzer. Karte, Kisten, Abkürzungen und Wegweiser bleiben immer. Das Fest wird dafür nicht verschoben, und die Kürzung erfährt der Besitzer sofort.

**Zeitrisiko des 5-Stunden-Spiels** (seit 20.12.2026): Der Engpass ist Inhalt, nicht Technik: fünf Karten, zwanzig Gegnerarten, 120 Einheiten, 25 Nebenaufträge. Darum sind alle Inhalte Daten nach einem Muster (Karte aus Zeilen, Abläufe als Schrittlisten, Einheiten als Tabellen), und Bild-KIs liefern Vorlagen über `BanioX/art-pipeline`. Wird die Zeit knapp, gilt beim Kürzen: zuerst Nebenaufträge auf 15, dann Abschnitte je Zone auf 20, dann zwei Zonen zu einer. Die Hauptgeschichte bleibt ganz. Die Zeiten für Version 1.0 sind ungeprüfte Schätzungen; nach der Demo wird mit den gemessenen Zahlen aus den Paketen 1 bis 4 neu geplant.

## 12. Begriffe

Fest für Anzeige, Wiki und Doku. Die Sitzung, die ein Stück baut, überträgt seine Zeilen in die Tabelle in `CLAUDE.md` und streicht dort, was nach R13 wegfällt.

| Deutsch | Englisch | Im Code |
|---|---|---|
| Einheit, Mk | Unit, Mk | `unit`, `mk` |
| Werkbank, Nest, Rad, Gürtel, Gadget | Workbench, Nest, Wheel, Belt, Gadget | `bench`, `nest`, `wheel`, `belt`, `gadget` |
| Abschnitt, Kiste, Abkürzung, Ablauf, Aufzug | Section, Crate, Shortcut, Sequence, Lift | `section`, `crate`, `shortcut`, `sequence`, `lift` |
| Zugangskarte | Access Card | `keycard` |
| Auftrag, Nebenauftrag, Tagebuch | Objective, Side Job, Journal | `objective`, `sidejob`, `journal` |
| Befreite | Freed Units | `freed` |
| Probe, Code (die zwei Hälften eines DNA-Paars) | Sample, Code | `sample`, `code` |

«Karte» heisst nur die Landkarte (Kartenansicht, Reiter Karte); was eine Tür öffnet, ist eine Zugangskarte. Schlüssel heissen «Passwort», nicht «Code»; «Code» ist nur die blaue Hälfte eines DNA-Paars. Ausbauen gehört zur Werkbank; «Werkstatt» entfällt als Ort.
