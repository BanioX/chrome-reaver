# Zielbild 2027: Nachtrag zum Auftrag

Stand 20.12.2026. Diese Datei hält fest, was der Besitzer am 20.12.2026 als Zielbild genannt hat, was daraus entschieden wurde und in welchen Paketen es gebaut wird. Sie ergänzt `docs/AUFTRAG.md`. Wo sie dem Auftrag widerspricht, gilt diese Datei (Abschnitt 4). Die Regeln aus `CLAUDE.md` gelten unverändert.

Geschrieben in einer Planungs-Sitzung, die kein Stück Spiel geändert hat. Gebaut wird in eigenen Sitzungen, ein Paket je Sitzung (Abschnitt 9).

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

- **Form: ein Story-Spiel von etwa 5 Stunden** in einer zusammenhängenden Welt, mit vielen Nebenaufträgen und viel Beute (Besitzer, 20.12.2026: «Denke das gross, mach ein 5-h-Spiel daraus! Plane es als Story-Spiel mit viel Nebenmissionen und Loot»). Das ersetzt den Beutezug in Einsätzen aus Auftrag §7. Regeln R12 und R13.
- **Geschichte durch Orte statt Filme** (geändert am 20.12.2026 auf Wunsch des Besitzers: «Solche Spielmechanik mit cooler Story!»): drei Akte mit Figuren und einer Wendung, erzählt über Funk, Abläufe, Fundstücke und das Nest. Kein Story-Spiel mit langen Filmen. Ganz in `docs/GESCHICHTE.md`.
- **Kein Mehrspieler in Version 1.0** (Abschnitt 8 nennt den späteren Weg).
- **Kein eigener Wellen-Modus in Version 1.0.** Räume haben schon Wellen; gekämpft wird aktiv mit zwei Händen.
- **Zweiter Leitsatz neben dem ersten: Zwei Hände. Nimm, was du willst.**
- **Grundsatz für alle Inhalte: Vielfalt soll sich multiplizieren, nicht addieren.** 7 Waffenfamilien ergeben 28 Paare, ohne dass ein Paar eigenen Inhalt braucht.

## 3. Die Regeln des Zielbilds

### R1 Zwei Hände

Die Plätze `melee` und `ranged` werden zu zwei Hand-Plätzen (linke Hand, rechte Hand). Jede Waffe passt in jede Hand: zwei Nahkampfwaffen, zwei Fernkampfwaffen oder gemischt. Alle Waffen sind einhändig, auch der Hammer (heute Haltungsklasse `2h`).

- Jede Hand hat ihre Taste (heute `attack` und `fire`). Jede Hand-Taste zeigt das Bild ihrer Waffe.
- Die Bedienung je Waffenart bleibt: Nahkampf tippen und halten (E-005, E-012), Fernkampf halten.
- Die vier Fähigkeits-Tasten bleiben: zwei je Hand.
- Der Rang gehört weiter dem Platz, also der Hand.
- Spielstand: Umzug in `migrate()` (die alte Nahkampfwaffe in die eine Hand, die alte Fernkampfwaffe in die andere), `SAVE_VERSION` hoch, Test.

### R2 Die leere Hand ist eine Faust

Ist eine Hand leer, schlägt sie als Faust (Familie `fist`; die Haltungsklasse `fist` gibt es schon). Die Faust nimmt ihre Stärke aus dem Arm-Teil (Stufe, Güte und Rang des Platzes Arme); ohne Arm-Teil schlägt die Faust des Rahmens. «Fäuste im Hangar ausbauen» heisst also: Arme aufwerten und den Baum der Familie Faust füllen. Ein Bau ganz ohne Waffen ist ein vollwertiger Bau. Die Schredderfaust bleibt eine Signatur-Waffe der Familie Faust.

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

- Je Familie 4 Fähigkeiten. Je Waffe in der Hand sind 2 aktiv, gewählt im Hangar aus den freigeschalteten. Zwei Hämmer können vier verschiedene Hammer-Fähigkeiten tragen.
- Je Familie 3 Gabelungen: An jeder wählt man A oder B, jederzeit kostenlos umstellbar. Eine Gabelung ändert, wie sich ein Angriff verhält, nicht nur eine Zahl.
- Meisterschaft Stufe 1 bis 10 schaltet frei: Fähigkeit 3 und 4, die drei Gabelungen, ein anderes Ketten-Ende, kleine gedeckelte Werte.
- Ein Fund würfelt keine Fähigkeiten mehr. Er bringt Werte, Eigenschaften und die Legende. Signatur-Waffen behalten ihre zwei festen Boss-Fähigkeiten.
- Die Meisterschaft gehört der Familie im Spielstand, nie dem einzelnen Fund: Ein besserer Hammer kostet keinen Fortschritt (Auftrag §2, Regel 3).
- Baum und Stufen sind Daten in `src/data`. Eine Familie hinzufügen heisst eine Tabelle füllen.

### R6 Ein Blatt für alles

Ein Blatt («Waffenblatt») zeigt jeden Gegenstand nach demselben Muster: Bild, Name, Seltenheit, Werte, Legende; bei Waffen dazu die zwei aktiven Fähigkeiten und der Baum der Familie. Keine eigenen Menüs je Waffe oder je Typ: Unterschiede stehen in den Daten, nicht im Aufbau. Im Hangar stehen die beiden Hände oben.

### R7 Reich an Dingen, arm an Verwaltung

Reich heisst: viele verschiedene Dinge, die man finden, tragen und sehen kann. Es heisst nicht: viel aufräumen.

- Das Lager bleibt eine Liste je Platz mit Vergleich. Dazu kommen Filter nach Familie und Seltenheit, Sperren und automatisches Zerlegen nach Seltenheit.
- Eine Arsenal-Seite im Kodex zeigt alle Familien, Teile, Legenden und Signaturen, Fehlendes als Umriss mit Fundort. Sie ist Sammlung und Liste der Jagdziele zugleich.
- Das Lager mit 300 Plätzen aus Auftrag §6 kommt erst, wenn Spieler es brauchen.

### R8 Figuren, die man lesen kann

Heute sind die Figuren klein, grau und verrauscht auf dunklem Boden (`media/shots/combat-desktop.png`, `media/shots/hangar-desktop.png`): Kopf, Arme und Waffe sind nicht zu erkennen. `docs/ART_SPEC.md` verlangt selbst: «Davor stehen die Figuren hell und gut lesbar.»

- **Die Technik bleibt:** Teile auf einem Skelett, gebacken in den Laufzeit-Atlas (E-008). Nur so zeigt jede Kombination aus Teilen und zwei Händen sofort ihr eigenes Bild, und gespiegelte Posen für die zweite Hand kosten kein Zeichnen.
- **Geändert wird, was man sieht:** Grösse im Bild, Proportionen (Kopf, Hände, Füsse und Waffen grösser), ruhige Farbflächen statt Rauschen, ein dunkler Umriss, Figuren deutlich heller als der Boden, Gegner mit grossen Flächen in Ofen-Orange, Waffen gross und in eigener Farbe, die Puppe im Hangar in hoher Auflösung gebacken statt hochgezogen.
- **Lesbarkeits-Prüfung** (für Null und jeden Gegner): Als einfarbiger Schatten zeigt die Figur in den acht Hauptrichtungen Kopf, beide Arme und beide Waffen als getrennte Formen. Auf einem Handy-Bild in Spielgrösse erkennt eine Person, die das Spiel nicht kennt, welche Waffe in welcher Hand liegt und welche Gegnerart vor ihr steht.
- **Standbilder dürfen aus Bild-KIs kommen** (Regel des Besitzers vom 20.12.2026): Titelbild, Bilder für den Laden, später Boss-Bilder. Jedes solche Bild steht mit Werkzeug, Datum und Prompt in `docs/RIGHTS.md`. Alles, was sich aus Teilen bewegt, bleibt Code.
- Sichtbare Varianten kommen aus Teilen, Herstellern und Lackierungen (Auftrag §5), nicht aus Einzelbildern.

### R9 Beute, die freut (entschieden am 20.12.2026)

*Seit R13 (feste Einheiten) gelten die Punkte zu Rot und Glanz nicht mehr; der Glanz bleibt für Signaturen und besondere Einheiten.*

Grundlage: die Recherche «Was gute Loot-Spiele richtig machen» (Claude Doc vom 20.12.2026) und die Wünsche des Besitzers vom selben Tag (Rot, Glanz, Schrott, Verwandlung, Bewegung, Felder). Der Besitzer hat Claude die Entscheidung überlassen («Du empfiehlst und arbeitest in Loops», 20.12.2026); sein «trotzdem» geht vor.

- **Rot ist seltener und anders, nicht einfach stärker.** Ein legendärer Fund bringt eine Legende, die das Verhalten ändert. Die Grundwerte (Schaden, Tempo, Abklingzeit, Trefferquote) steigen mit der Gegenstandsstufe, nicht mit der Farbe. So wirft niemand die anderen Teile weg, sobald er viel Rot hat. Ziel in der Simulation: die erste Legende nicht vor Minute 8 (heute nach 227 s, `docs/BALANCE.md`).
- **Der Glanz ist schon am Gegner zu sehen.** Trägt ein Gegner ein legendäres Teil, leuchtet es an ihm, bevor man es abreisst: das ist der Leitsatz in einem Bild. Gefundene Legenden glänzen im Spiel, ihre Angriffe sprühen mehr Funken und klingen voller.
- **Schrott hat drei Wege:** Werkstatt (Umschmieden, Nachrüsten), Lackierungen und Teile anmalen, Teile einer Familie aufwerten bis zur Stufe der Zone. Mehr Wege kommen erst, wenn diese drei benutzt werden.
- **Die Verwandlung (Exo-Rahmen) lädt sich über Ladung auf**, nicht über eine lange Abklingzeit: wer gut spielt, verwandelt sich öfter. Kurz, mit eigenen Fähigkeiten, Stärke aus den getragenen Teilen. Muss erst freigeschaltet werden. Eine Form in Version 1.0, nicht in der Demo.
- **Bewegung über Teile:** Ausweichen und Perfekt-Ausweichen bleiben für alle. Sprung, Tarnung und Abprallen kommen als Fähigkeiten von Teilen (Beine, Rücken), nicht als neue Tasten.
- **Felder:** das erste Paar ist Ölspur und Feuer (Gegner rutschen, Feuer entzündet das Öl). Version 1.0, nicht die Demo.
- **Kein freier Tausch.** Stattdessen zeigt man seinen Bau (Bild des Baus zum Teilen). Teile weitergeben nur zu zweit am selben Gerät, nach Version 1.0 (Abschnitt 8).
- **Zuerst drei billige Versuche**, bevor etwas davon gebaut wird (Anfang von Paket 3): Legenden in der Simulation zählen; den Abriss in drei Stärken als Handy-Video; die Fundkarte drei Sekunden lang zeigen und prüfen, ob man sie liest.

### R10 Springen, Haken, Kung-Fu (entschieden am 20.12.2026)

Wünsche des Besitzers vom 20.12.2026: über Laser am Boden springen, mit einem Haken an Wänden hochziehen, Seile zwischen Flächen werfen und darüber laufen, Ölspur legen, Kung-Fu-Schläge wie in alten Prügelspielen. Entschieden von Claude (Auftrag des Besitzers: «Du empfiehlst und arbeitest in Loops»); sein «trotzdem» geht vor.

- **Ausweichen ist ein kleiner Sprung.** Wer ausweicht, springt über Laser und Fallen am Boden. So gibt es das Springen ohne neue Taste (am Handy sind acht Bedienflächen belegt). Demo: eine Bodenfalle (Laser-Linie, die an- und ausgeht) in den Räumen der Zone.
- **Der Greifhaken ist eine Fähigkeit eines Rücken-Teils.** Er zieht dich zu einem Gegner oder zu einem Ankerpunkt an der Wand, auch über eine Lücke im Boden. Version 1.0, nicht die Demo.
- **Kung-Fu gehört der Faust.** Die Faust-Familie bekommt das Prügelspiel-Gefühl: schnelle Kette mit Tritt am Ende, Aufwärtshaken (Hochschleudern), Sprungtritt und Wirbeltritt als Fähigkeiten im Baum der Faust (R5). Demo, mit der Faust aus Paket 2 und 3.
- **Ölspur:** wie R9, Version 1.0.
- **Klettern und Seile kommen in die Demo** (Besitzer, 20.12.2026: «trotzdem Klettern und Seile schon in die Demo»; Claude hatte sie wegen des Aufwands nach Version 1.0 verschoben). Damit der Juni hält, in der kleinsten Form:
  - **Räume aus mehreren Flächen wie im frühen Space Explorer X** (Repo `BanioX/A1X`, `src/terrain.ts` und `src/gen.ts`, Stand 50afc01; Wunsch des Besitzers vom 20.12.2026): Jeder Raum ist eine Höhenkarte aus Zeilen (`0` bis `2` Ebene, `#` Mauer, `~` Abgrund). Daraus entstehen Plateaus, Senken, Galerien und Abgründe. Nachbar-Ebenen verbindet eine Treppe oder Rampe, man läuft hinauf. In der Demo höchstens drei Ebenen (0, 1, 2).
  - **Kletterstellen** sind markiert (Leiter, Rohr, Kante mit Griffen) und verbinden Flächen, zwischen denen keine Treppe liegt. Wer dort ausweicht, zieht sich hoch oder springt hinunter. Keine neue Taste.
  - **Seile** spannen sich zwischen zwei Ankern über einen Abgrund oder eine Gefahr (Schmelze, Laser). Am ersten Anker wirft man das Seil mit derselben Aktion, dann läuft man darüber. Auf dem Seil kann man schiessen, nicht ausweichen.
  - **Abgründe sind eine Waffe:** Ein taumelnder Gegner, den ein schwerer Schlag trifft, stürzt hinein (wie der Rammstoss in A1X). Sein Teil fällt dann nicht, so lohnt der Abriss weiter.
  - Höhe hat einen Grund: Fernkampf von oben, eine Abkürzung, ein Fund, den man nur oben erreicht. Nahkämpfer nehmen die Treppe, Fernkämpfer schiessen hinauf.
  - **Wegweiser wie in A1X:** Nach dem Säubern zeigen Pfeile am Boden den Weg zur offenen Tür, ein Puls läuft voraus. Ist einige Sekunden kein Gegner zu sehen, zeigen Pfeile in Ofen-Orange zum nächsten. Der Weg folgt den Treppen, Kletterstellen und Seilen.
  - Die Logik (Höhenkarte, Wegfelder, Sichtlinie) wird aus A1X nach `src/core` übernommen und angepasst, die Darstellung neu in Phaser gebaut. Herkunft in `docs/DECISIONS.md`.
  - Demo: die Räume der Zone aus mehreren Flächen, zusammen mindestens 4 Kletterstellen und 2 Seile; Wegweiser in jedem Raum.
  - **Zuerst ein Versuch** (wie `spike/bake/`, am Anfang von Paket 3b): ein Raum aus drei Ebenen mit Treppe, zwei Kletterstellen, einem Seil über einem Abgrund und dem Wegweiser. Prüfen: Liest man am Handy, wer oben und wer unten steht? Finden die Gegner ihren Weg? Hält die Bildzeit? Wie viele Tage kostet ein Raum? Geht der Versuch nicht auf, erfährt der Besitzer das in drei Sätzen, mit Vorschlag.

### R11 Die Zone ist eine Karte, kein Gang (entschieden am 20.12.2026)

Wunsch des Besitzers vom 20.12.2026: «Ich will nicht immer von Raum zu Raum laufen», «mehrere Räume, die verzweigt sind», mit Truhen, Rückwegen und gescripteten Momenten wie in den Iso-Rollenspielen der späten 90er. Entschieden von Claude; sein «trotzdem» geht vor.

- **Ein Einsatz ist eine zusammenhängende, von Hand gebaute Karte** einer Zone: 8 bis 12 Abschnitte (Hallen, Gänge, Plateaus aus R10), offen verbunden, mit Abzweigen, Sackgassen und Schleifen. Man läuft frei hin und zurück. Der Einsatz-Graph im Code bleibt als Gerüst: Knoten sind Abschnitte, Kanten sind Wege statt Türen.
- **Kampf in Arenen:** Nur wo ein Kampf beginnt, schliessen sich kurz Schotten (Wellen wie bisher). Danach ist der Abschnitt offen und bleibt leer. Nicht jeder Abschnitt ist eine Arena: dazwischen liegen ruhige Wege, kleine Gruppen und Fallen.
- **Kisten:** verschlossene Kisten und Spinde in Sackgassen und auf Plateaus, manche nur über Kletterstelle oder Seil erreichbar. Sie geben Funde, Schrott oder Credits. Die Türen mit sichtbarer Belohnung aus Auftrag §7 werden zu Abzweigen mit sichtbarer Belohnung (man sieht die Kiste oder das Licht eines Teils von weitem).
- **Rückwege und Abkürzungen:** Schotten, Seile und Aufzüge, die man nur von der anderen Seite öffnet. Wer einen Abzweig zu Ende geht, öffnet sich den kurzen Weg zurück. Eine Zugangskarte einer Elite öffnet einen Seitenflügel.
- **Gescriptete Momente als Daten:** Auslöser (Fläche betreten, Gegner besiegt, Kiste geöffnet, Zeit) starten einen kleinen Ablauf: Funkspruch von KILN, Förderband springt an, Decke bricht ein und öffnet einen Weg, eine Elite bricht durch die Wand, Licht geht aus. Ein Ablauf ist eine Liste von Schritten in `src/data`, kein eigener Code je Moment. Demo: 6 bis 8 solche Momente.
- **Man weiss immer, wohin** (Besitzer, 20.12.2026: «Es braucht entweder Missionen oder Hinweise, wo man weiss, wo durch, manchmal auch versteckt, oder erst Boss clearen, dann weiter»). Drei Ebenen:
  - **Auftrag:** Jeder Einsatz hat einen Auftrag mit einem Ziel, oben im Bild und auf der Karte (Beispiel: «Befreie Funke aus der Presse», dann «Finde den Weg am Mahlwerk vorbei»). Ein Auftrag hat ein bis drei Schritte; ist einer erledigt, erscheint der nächste. Die Aufträge kommen aus der Geschichte (`docs/GESCHICHTE.md`): die Sammlerin gibt sie im Nest, Funke führt über Funk.
  - **Hinweise:** Wer länger keinen Fortschritt macht, bekommt einen Funkspruch mit der Richtung («Da hinten zischt Dampf, da kommt man durch»), danach den Wegweiser aus R10. Die Karte deckt auf, wo man war.
  - **Versteckt:** Nebenwege, Kisten und Befreite sind oft versteckt (Teil öffnet Weg, brüchige Wand, Anker hinter einer Kante). Versteckt ist nur, was nicht nötig ist: der Hauptweg zum Ziel ist nie versteckt.
- **Boss-Tore:** Der Weg in den nächsten Teil der Karte öffnet sich erst, wenn der Wächter oder der Boss davor besiegt ist. Danach bleibt das Tor offen, auch beim nächsten Einsatz. So hat jede Karte eine Reihenfolge, ohne ein Gang zu sein.
- **Wiederholung:** Die Karte bleibt gleich, damit man sie lernt und Abkürzungen kennt. Pro Einsatz wechseln Gegner, Elite-Orte, Inhalt der Kisten und einer von zwei Seitenflügeln. Eine erzeugte Karte kommt nicht in die Demo.
- **Teile öffnen Wege** (die stärkste Verbindung zum Leitsatz: was ein Gegner trägt, kannst du haben). Was man abreisst, öffnet später Stellen, an denen man vorher vorbei musste: ein Kopf mit Scanner zeigt versteckte Kisten, der Greifhaken eines Rücken-Teils erreicht Anker, ein schwerer Hammer bricht brüchige Wände, Beine mit Sprung erreichen hohe Kanten. Davon lebt das Zurückkommen: man sieht eine Stelle zuerst und kann sie erst Einsätze später nutzen. Eine verschlossene Stelle zeigt, was sie braucht (Umriss des Teils oder der Karte). Demo: zwei solche Stellen (versteckte Kiste, brüchige Wand); Version 1.0 je Zone vier.
- **Zugangskarten über Einsätze hinweg:** Eine Karte aus einem Einsatz öffnet eine Tür in einem anderen. Eine Tafel im Kodex zeigt, wo eine Karte gefunden und wo sie gebraucht wird. Version 1.0; die Demo hat nur die Karte einer Elite für den Seitenflügel.
- **Aufzüge:** in jeder Karte zwei bis drei Aufzüge zum Hangar. Wer einen Aufzug erreicht hat, kann den nächsten Einsatz dort beginnen oder ihn verlassen, ohne Funde zu verlieren.
- **Grösse:** eine Karte ist ein Netz mit einem Hauptweg und Abzweigen, kein Labyrinth; Ausgänge einer Fläche höchstens vier. Vorbild für die Dichte sind die Zonen der späten Iso-Rollenspiele (25 bis 35 Orte je Zone, davon ein Teil Sackgassen mit Belohnung); die Demo bleibt bei 8 bis 12 Abschnitten.
- **Begriffe** neu in `CLAUDE.md` (Tabelle) nachführen: Abschnitt, Arena, Kiste, Abkürzung, Ablauf, Aufzug, Zugangskarte.

### R12 Ein Story-Spiel von 5 Stunden (entschieden am 20.12.2026)

- **Die Welt ist zusammenhängend.** In der Mitte liegt das Nest (der bisherige Hangar, Versteck der Sammlerin). Von dort führen Aufzüge in fünf Zonen, jede eine von Hand gebaute Karte nach R11 mit etwa 25 Abschnitten. Zonen hängen auch untereinander zusammen; Aufzüge sind Speicherpunkte und Schnellreise.
- **Was einmal getan ist, bleibt getan:** besiegte Bosse und Wächter, geöffnete Kisten, Abkürzungen, Tore, befreite Einheiten. Normale Gegner kehren zurück, wenn man durchs Nest gegangen ist; so gibt es immer etwas zu kämpfen und abzureissen.
- **Hauptgeschichte etwa 3 Stunden, Nebenaufträge etwa 2 Stunden.** Ganz in `docs/GESCHICHTE.md` und `docs/plan/STORYSPIEL-5H.md`.
- **Nebenaufträge** kommen von Befreiten und der Sammlerin: jemanden befreien, ein Teil für jemanden holen, einen benannten Jäger (Kopfgeld) stellen, einen versteckten Ort finden, ein Rätsel mit Schaltern oder Dampf lösen. Jeder Nebenauftrag zahlt mit etwas Festem, das man sonst nicht bekommt (R13). Ziel: 20 bis 25 Nebenaufträge.
- **Der Auftrag des Moments** steht immer oben (R11), ein Tagebuch im Nest listet Haupt- und Nebenaufträge.
- **Nach dem Ende:** die Welt bleibt offen zum Aufräumen (fehlende Kisten, Nebenaufträge). Ein zweiter Durchgang mit härteren Gegnern («Bedrohung») kommt nach Version 1.0.

### R13 Feste Einheiten statt Seltenheit (entschieden am 20.12.2026)

Der Besitzer hat es freigestellt: «Wenn es besser ist, kannst du die Legendär-Klassen wegnehmen und einfach Einheiten und Inventar selber haben.» Claude entscheidet: **ja, für ein Story-Spiel ist das besser.** Gewürfelte Seltenheit und Eigenschaften machen tausend ähnliche Funde; ein Story-Spiel lebt von wenigen, die man nie vergisst. Der Leitsatz bleibt und wird sogar klarer: Was ein Gegner trägt, ist genau das, was du bekommst.

- **Jeder Gegenstand ist eine feste Einheit:** eigener Name, eigenes Aussehen, feste Werte und ein eigener Effekt. Keine Farben für Seltenheit, keine gewürfelten Eigenschaften, keine Gegenstandsstufe, keine Legenden zum Würfeln.
- **Woher sie kommen:**
  - Jede Gegnerart trägt feste Teile und Waffen; wer sie abreisst, hat genau dieses Teil.
  - Jeder Boss und Wächter lässt seine mächtige Waffe oder sein Teil fallen (Signatur, wie bisher).
  - Kisten an besonderen Orten und Nebenaufträge geben Einheiten, die kein Gegner trägt.
- **Inventar:** Man besitzt jede Einheit einmal, das Inventar ist die eigene Sammlung (nach Platz und Familie geordnet, Fehlendes als Umriss mit Hinweis). Doppelte werden zu Schrott. Kein Lager voller Kram.
- **Ausbauen:** Jede Einheit lässt sich in der Werkstatt zweimal verbessern (Mk I bis Mk III) mit Schrott und Credits, damit Lieblingsstücke mitwachsen. Mk III macht eine Einheit der ersten Zone nicht so stark wie eine der letzten, aber brauchbar.
- **Bleibt:** zwei Hände (R1 bis R4), Fähigkeiten und Baum der Waffenfamilie (R5), Ladung, Abriss, Feldtausch.
- **Fällt weg** (Auftrag §6 und §9): Seltenheit (Normal bis Uralt), Gegenstandsstufe, Güte, Eigenschaften, Legendäre Eigenschaften und Wirkstufe, Abdruck und Archiv der Legenden, Rang und Rang-Übertrag, Sätze, Sternkerne, Leerkern, Legenden-Splitter, Kernstaub, Umschmieden, Protokolle. R9 gilt nur noch, wo es nicht um Seltenheit geht (Schrott, Verwandlung, Bewegung, Felder, kein Tausch). Die Begriffe in `CLAUDE.md` führt die bauende Sitzung nach.
- **Zahl:** Version 1.0 etwa 120 Einheiten (etwa 45 Waffen in 7 Familien, etwa 55 Körperteile, 8 Signaturen, 15 besondere aus Kisten und Nebenaufträgen). Demo etwa 30.

### R14 Menüführung: Werkbank, Rad und Karte, kein Raster (entschieden am 20.12.2026)

Der Besitzer bat zu prüfen: klassisches Inventar, Hangar oder Rad (20.12.2026). Claude entscheidet: **jedes für seine Aufgabe, ein Raster-Inventar für keine.**

- **Kein klassisches Raster-Inventar.** Mit festen Einheiten, die man je einmal besitzt (R13), hätte ein Raster nur Nachteile: Sortieren statt Spielen (R7), und es zeigt nicht, worum es geht, den eigenen Körper.
- **Die Werkbank** (der bisherige Hangar, jetzt im Nest): die Puppe von Null gross in der Mitte, rundherum neun Plätze (Kopf, Torso, Arme, Beine, Rücken, Kern, linke Hand, rechte Hand, Gürtel nach R16). Platz wählen, darunter erscheint die Reihe der eigenen Einheiten für diesen Platz, daneben das Blatt (R6) mit Vergleich. Am selben Ort: Ausbauen auf Mk II und III, Fähigkeiten der Waffe wählen, Schnellwahl für das Rad festlegen. Reiter oben: Bau, Sammlung (Arsenal-Seite), Tagebuch (Aufträge), Karte. Die Werkbank gibt es im Nest und an jedem Aufzug, nicht mitten im Kampf.
- **Das Rad im Kampf** für den schnellen Wechsel der Waffen: Halten öffnet es in Zeitlupe, eines je Hand, mit bis zu acht Waffen der Schnellwahl und der leeren Faust. Gamepad: LB oder RB halten, Stick zeigt, loslassen wählt. Maus und Tastatur: Q oder E halten, Maus zeigt. Touch: lang auf den Waffen-Knopf der Hand drücken, ziehen, loslassen. Körperteile wechselt man nie über das Rad; im Kampf nur über einen Fund (Feldtausch, Vergleichskarte wie heute).
- **Pause-Menü:** Karte, Tagebuch, Einstellungen. Kein Bau-Menü.
- **Herkunft:** Das Rad übernimmt Logik und Bedienung des Ringmenüs aus dem eigenen Repo `BanioX/aschenmond` (`src/ui/ring.ts`: ziehen und loslassen, Maus, Mausrad, Stick, Seiten, Einrasten mit Ton und Vibration), mit neuem Aussehen im Stil der Fabrik (Metall, Cyan für den Spieler). Eintrag in `docs/DECISIONS.md`.
- Alles mit Touch, Maus, Tastatur und Gamepad (`src/ui/nav.ts`), am Handy quer mit Daumen erreichbar.

### R15 Begleiter und Schergen (entschieden am 20.12.2026)

Frage des Besitzers vom 20.12.2026: Begleiter, Party-Mitglieder, NPCs, die folgen oder etwas tun, und Schergen eines Bosses, die zu zweit eine Kombo-Attacke machen.

- **Party mit mehreren Kämpfern, zwischen denen man wechselt: nein**, nicht in Version 1.0. Jeder Kämpfer bräuchte zwei Hände, Teile, Bäume und eine KI, die über Ebenen, Kletterstellen und Seile mitkommt; das verdoppelt Arbeit und Balance. Geparkt bis zum Spiel zu zweit am selben Gerät (Abschnitt 8): dann ist der zweite Spieler der Begleiter.
- **Ein Begleiter: ja, Funke.** Nach seiner Befreiung (Akt 1) folgt die kleine Schweiss-Einheit Null als Helfer, nicht als zweiter Kämpfer. Er fliegt mit, auch über Abgründe, und:
  - leuchtet in dunklen Abschnitten;
  - schweisst verschweisste Türen auf (eine Art Stelle nach R11, die kein Teil öffnet);
  - sammelt Schrott in der Nähe ein;
  - zeigt auf Hinweise, wenn man feststeckt (statt nur Funk);
  - stört im Kampf einen Gegner kurz mit Funken (Abklingzeit, wenig Schaden);
  - kann nicht zerstört werden; getroffen fällt er kurz aus und kommt wieder.
  Über Nebenaufträge lernt Funke neue Tricks dazu (Ziel: vier). In Akt 2 verlässt er Null nach seinem Geständnis für einen Abschnitt und kehrt in Akt 3 zurück (`docs/GESCHICHTE.md`): dort fehlt er spürbar.
- **Befreite, die folgen: ja, als Art von Nebenauftrag** («Geleit»): eine befreite Einheit folgt Null zum nächsten Aufzug, Gegner greifen sie an. Kurz, höchstens drei Abschnitte.
- **Befreite, die etwas tun: ja, im Nest.** Jede Befreite hat dort einen Platz und eine Aufgabe (Händler, Werkstatt, Lackierer, Kartenzeichner), sichtbar bei der Arbeit.
- **Schergen mit Kombo-Attacke: ja, unbedingt.** Wächter kommen als Paar. Die zwei greifen einzeln an und machen zusammen eine Kombo, die man an einem gemeinsamen Signal erkennt (beide leuchten im selben Takt, ein eigener Ton). Beispiele: der eine zieht Null mit einem Kabel heran, der andere schlägt zu; der eine legt eine Ölspur, der andere zündet sie; der eine hebt einen Schild, der andere schiesst darüber. **Reisst man einem der beiden das Kombo-Teil ab, fällt die Kombo weg** (Leitsatz). Stirbt einer, wird der andere wütend (schneller, neue Einzel-Attacke).
  - Demo: der Wächter der Schrotthalde ist ein Paar (Pressenwart und sein Zwilling).
  - Version 1.0: jeder Wächter ein Paar, und zwei Bosse rufen ihre Schergen im Kampf dazu.
  - Jede Kombo mit Vorwarnung (Auftrag §8), höchstens drei Lichtblitze je Sekunde.

### R16 Gadgets und Kettenreaktionen (entschieden am 20.12.2026)

Wunsch des Besitzers vom 20.12.2026: technische Gadgets (Verdoppler, Elektro-Blendgranate, EMP), Säure, Feuer, verrückte Kombos.

Schon im Spiel: sieben Schadensarten, sieben Zustände (Brand, Schock, Frost, Korrosion, Erschütterung, Hack, Blutung) und sechs Kombos aus zwei Zuständen (`src/data/combos.ts`: Zerspringen, Kurzschluss, Verpuffung, Thermoschock, Kriechstrom, Systemabsturz). Säure ist dort Korrosion, Feuer ist Brand. Darauf wird gebaut, nichts daneben.

- **Ein neuer Platz: der Gürtel** mit bis zu drei Gadgets und einem eigenen Knopf. Tippen wirft das aktive Gadget, Halten öffnet ein kleines Rad (R14) zum Wechseln. Die Werkbank hat damit neun Plätze.
- **Gadgets verbrauchen nichts,** man kauft keine Vorräte. Jedes hat Ladungen, die sich mit der Zeit füllen, und **jeder Abriss füllt eine Ladung sofort** (Leitsatz: wer abreisst, bekommt Spielzeug).
- **Gadgets sind feste Einheiten (R13)** und kommen wie alles andere: Gegner werfen sie, und wer einem Werfer die Gürteltasche abreisst, hat sein Gadget.
- **Die ersten Gadgets** (Arbeitsnamen):

| Gadget | Was es tut | Zustand, Kombo | Demo |
|---|---|---|---|
| Verdoppler | ein Hologramm von Null, das 4 s lang die letzte Kette wiederholt; Gegner greifen es an | zieht Feuer, wird mit Fähigkeiten stärker (Baum) | ja |
| EMP-Blitz | Ring aus Strom: Schilde fallen, Maschinen stehen kurz still | Schock, Hack; mit Erschütterung: Systemabsturz | ja |
| Säurekanister | Pfütze, die Panzer frisst | Korrosion; mit Schock: Kurzschluss | ja |
| Brandsatz | Feuerfläche | Brand; entzündet Öl | ja |
| Ölkanister | Ölspur, Gegner rutschen | mit Brand: Ölbrand (R9) | 1.0 |
| Kühlgranate | Frost in einem Kreis | Frost; mit Erschütterung: Zerspringen | 1.0 |
| Magnetmine | zieht Gegner und Teile zusammen | macht Flächen-Kombos leichter | 1.0 |
| Wurfdrohne | kleiner Helfer, schiesst 6 s | Beschwörung | 1.0 |

- **Kettenreaktionen** (das «Combo Wombo»): Eine Kombo kann die nächste auslösen, auch über die Umgebung. Neue Kombos mit der Welt: Ölbrand (Öl und Feuer), Starkstrom im Kühlbecken (Wasser und Schock: der ganze Becken-Bereich unter Strom), Säure auf Wucht (ein Panzer mit Korrosion bricht beim schweren Schlag ganz), EMP auf den Verdoppler (er platzt als zweiter EMP), explodierende Tanks und Dampfventile. Eine Anzeige zählt mit («KETTENREAKTION x3») und gibt Ladung. Grenze: höchstens 4 Glieder je Kette und höchstens 3 Lichtblitze je Sekunde (Bewegung reduzieren: keine Blitze); die Bildzeit am Handy-Modell wird mit Ketten gemessen.
- **Blendgranate:** kein weisser Vollbild-Blitz (Lichtblitz-Regel); der Elektro-Blitz wirkt als Ring und lässt Gegner taumeln.

### R17 Verwandlung, Spezialangriffe, Heilen, Kodex, Technik (entschieden am 20.12.2026)

Fragen des Besitzers vom 20.12.2026: Verwandlungen, Spezialangriffe wie in den alten Iso-Rollenspielen, Nahrung, Leben und Mana, Schlüssel und Missionsgegenstände, ein Kodex zum Sammeln, Internet, Shell-Befehle, CPU und GPU, Android, Mensch und Cyborg, eine böse Fabrik-KI, ein Anzug wie ein fliegender Panzer. Fremde Namen kommen nicht ins Spiel, nur die Stimmung.

- **Verwandlung: der Exo-Rahmen** (Auftrag «Ult: Exo-Rahmen»; Ladung statt langer Abklingzeit nach R9). Ein Panzer baut sich in Sekunden um Null: grösser, schwerer, eigene Angriffe, kurz Schweben mit Düsen. Freigeschaltet in der Geschichte: Null reisst dem Glutvogt (Akt 2) den Reaktor heraus und baut ihn als Kern ein. Version 1.0 hat eine Form; die zweite holt man sich vom Endboss für den zweiten Durchgang. Nicht in der Demo; die Demo zeigt ihn am Ende im Bild der Serienfertigung als Ausblick.
- **Spezialangriffe:** Jede Waffenfamilie hat einen Spezialangriff, freigeschaltet über ihre Meisterschaft (R5). Er kostet die volle Ladeleiste und ist der grosse Moment der Familie (Faust: ein Wirbel aus Tritten; Hammer: Schlag, der den Boden aufreisst; Pulsgewehr: Durchschuss durch alle in einer Linie). Demo: drei Familien. Die Taste legt die bauende Sitzung im Entwurf fest; keine neue Bedienfläche am Handy.
- **Leben und «Mana»:** Null isst nicht. Leben sind Schild, Panzer und Struktur (wie heute), «Mana» ist die Ladung, dazu die Ladungen der Gadgets (R16). **Heilen:** ein Reparaturspray mit drei Ladungen im Gürtel (immer dabei, im kleinen Rad des Gürtels), aufgefüllt an jedem Aufzug; dazu Reparaturen, die Gegner fallen lassen (wie heute). Keine Vorräte zum Kaufen.
- **Schlüssel und Missionsgegenstände: ja** (R11): Zugangskarten, Ventile, Codes. Sie liegen in einer eigenen Tasche im Tagebuch, nicht bei den Einheiten. Eine Tür zeigt, was ihr fehlt. Was nicht mehr gebraucht wird, verschwindet von selbst.
- **Kodex zum Sammeln: ja.** Jede Gegnerart hat einen Eintrag, der sich in drei Stufen füllt: gesehen, besiegt, jedes Teil einmal abgerissen. Er zeigt Schwachstellen, welche Teile sie trägt und wo sie lebt. Ein voller Eintrag gibt jeder Einheit dieser Gegnerart kostenlos Mk II. Dazu im Kodex: Einheiten (Sammlung, R13), Fundstücke, Befreite. Demo: 8 Einträge.
- **Technik als Spielzeug:**
  - **Terminals mit Konsole:** An Terminals wählt man Befehle aus einer Liste (auch mit Touch und Gamepad), etwa «ls» zeigt versteckte Türen, «kill» schaltet ein Geschütz ab, «sudo» braucht ein Passwort aus einem Fundstück. Eine Art Rätsel für Nebenaufträge und Wege. Erfundene Ausgaben, kein echtes System.
  - **Funkmasten des Netzes:** Wer einen Masten hackt, deckt die Karte der Zone auf und hört Funk mit.
  - **Hacken von Gegnern** gibt es schon (Zustand Hack): ein gehackter Gegner kämpft kurz für Null.
  - **CPU und GPU als Teile:** Die Kern-Teile heissen schon Nervenchip, Herzpumpe, Synapse, Kühlkreis. Neu als Fähigkeit eines Kern-Teils: **Übertakten** (alles schneller für einige Sekunden, danach Hitze und kurz langsamer).
- **Android, Cyborg, Mensch:** Gegner und Rahmen sind Androiden oder Cyborgs (Auftrag, Rahmen-Tabelle). **Menschen gibt es im Tiegel nicht mehr.** Die Fundstücke erzählen, wer den Befehl «Nichts verlässt den Tiegel unfertig» geschrieben hat. Die Sammlerin ist ein Cyborg, die letzte der alten Arbeiterinnen. Cyborgs stilisiert, ohne Ekel (Auftrag).
- **Die böse Fabrik-KI und der fliegende Panzer:** KILN und der Exo-Rahmen sind genau das, mit eigenen Namen und eigenem Aussehen. Keine Namen, Bilder oder Sätze aus Filmen.

### R18 Das Spielziel: ein Strang, Mensch und Maschine (entschieden am 20.12.2026)

Vorschlag des Besitzers vom 20.12.2026: die Möbius-Schleife von ONESTRAND, DNA, Mensch und Maschine, ein Teilchenbeschleuniger als Spielziel. Das Zeichen seines Hauses (Repo `BanioX/onestrand`) ist eine Möbius-Schleife aus einer Doppelhelix: Silber für den Menschen, Blau für die Maschine, ein durchgehender Strang; im Intro rasen zwei Lichter gegeneinander um das Band und schliessen es (`src/brand/collider.js` in `BanioX/A1X`). Claude entscheidet: **das wird das Herz der Geschichte**, ohne ein neues System daneben. Ganz in `docs/GESCHICHTE.md`.

- **Der Ring:** Ganz oben im Tiegel liegt ein Teilchenbeschleuniger in Form eines Möbius-Bands, gebaut von den letzten Menschen. Er sollte Mensch und Maschine zu einem Strang verbinden. Das ist der wahre Sinn von KILNs Befehl: *unfertig* ist alles, was nur ein Strang ist.
- **Die letzte Zone ist das Band** (der KILN-Kern wird «der Ring»): eine Karte als Schleife mit halber Drehung. Wer einmal herumläuft, steht auf der anderen Seite: Boden und Licht wechseln von Silber zu Blau, die Wege sind gespiegelt. Erst nach zwei Runden ist man zurück. Technisch eine Schleife aus Abschnitten, in der Abschnitt i und i + n derselbe Ort auf zwei Seiten sind, mit zwei Farbwelten. Der Endkampf liegt an der Naht.
- **DNA zum Sammeln:** Die Fundstücke werden Paare: eine **Probe** (Silber, ein Mensch erzählt) und ein **Code** (Blau, die Maschine erzählt) zum selben Ereignis. Ein Paar ergibt eine Sprosse der Leiter; der Kodex zeigt die Doppelhelix, wie sie sich füllt. Version 1.0: 15 Paare. Wer alle hat, sieht das ganze Ende (die Schleife schliesst sich ganz) und bekommt die letzte Einheit des Spiels. Demo: 3 Paare.
- **Mensch × Maschine im Spiel selbst:** Teile mit silbernem Strang (Cyborg, Wucht, Haltung) und blauem Strang (Android, Energie, Elektro) gibt es schon als Arten (Auftrag, Rahmen); ein Bau, der beide trägt, bekommt nichts extra. Das bleibt Geschichte und Aussehen, keine neue Rechnung.
- **Farben:** Silber und das Blau der Marke nur für den Ring, die Stränge und die DNA-Paare; das Cyan des Spielers bleibt seins (R8), das Blau der Marke ist dunkler und ruhiger.
- **Anfang und Ende sind dasselbe Bild:** Das Spiel beginnt mit dem Zeichen des Hauses (Intro aus `BanioX/A1X` `src/brand/`, Paket 5) und endet im Ring mit genau dieser Bewegung: zwei Lichter, Silber und Blau, rasen gegeneinander und schliessen den Strang. Der Name des Hauses steht nur im Intro und im Abspann, nie im Spiel selbst. Die Verwendung des Zeichens im Spiel braucht kein weiteres Ja: der Besitzer hat sie selbst vorgeschlagen.
- **Teilchen als Waffe:** Die Signatur des Endbosses ist eine Teilchenlanze (Durchschuss, lädt sich an der Naht).

## 4. Was sich am Auftrag ändert

| Stelle im Auftrag | Bisher | Neu | Grund |
|---|---|---|---|
| §4 Grundregel | Nahkampf lädt, Fernkampf entlädt | Leichte Treffer laden, starke Angriffe entladen (R4) | Gilt für jedes Paar; gemischt bleibt es wie bisher |
| §4 Fähigkeiten, §5 Plätze 1 und 2 | eine Nahkampf- und eine Fernkampfwaffe | zwei Hände, jede Waffe in jede Hand (R1) | Wunschbau |
| §5, §6 Hammer | Zweihänder | einhändig | zwei Hämmer |
| §6 Waffen | ein Fund würfelt 2 Fähigkeiten | Fähigkeiten wählt man aus dem Baum der Familie (R5) | Wahl statt Los, Fortschritt bleibt |
| §9 Waffenmeisterschaft | Endspiel (Phase 5) | Kern, ab der Demo (R5) | Bäume gehören den Waffen |
| §9 Kalibrierungsnetz | endloses Netz am Charakter | entfällt für Version 1.0 | ersetzt durch R5 |
| §6 Lager | 300 Plätze | Liste mit Filtern und Arsenal-Seite (R7) | weniger Verwaltung |
| §0, §3 Grafik | alles aus Code | bewegte Figuren aus Code, Standbilder auch aus Bild-KIs (R8) | Regel des Besitzers |
| §7 Kernschleife, Ein Einsatz | Räume nacheinander, nach jedem Raum 2 bis 3 Türen | eine zusammenhängende Karte je Zone mit Abzweigen, Kisten, Abkürzungen und Abläufen (R11) | Wunsch des Besitzers: Erkunden statt Gang |
| §6, §9 Beute und Endspiel | Seltenheit, gewürfelte Eigenschaften, Legenden, Rang, Sätze, Sternkerne, Protokolle | feste Einheiten mit Mk I bis III, Sammlung statt Lager (R13) | Story-Spiel: wenige Funde, die man nicht vergisst |
| §1, §7 Form | leichte Geschichte, Beutezug in Einsätzen, danach endlos | Story-Spiel von 5 Stunden in einer zusammenhängenden Welt mit Nebenaufträgen (R12) | Wunsch des Besitzers |
| §13 Phasen 3 bis 8 | voller Umfang | Pakete aus Abschnitt 6, Umfang aus Abschnitt 5 | ein erstes Spiel muss klein bleiben |

## 5. Umfang

| | Demo (Juni 2027) | Version 1.0 |
|---|---|---|
| Spielzeit | 30 bis 45 Minuten: Akt 1, erste Zone | etwa 5 Stunden: 3 Stunden Geschichte, 2 Stunden Nebenaufträge |
| Zonen (Karten nach R11) | 1 (Schrotthalde), etwa 12 Abschnitte | 5, je etwa 25 Abschnitte, und das Nest |
| Nebenaufträge | 3 | 20 bis 25 |
| Waffenfamilien | 7: Faust, Klinge, Hammer, Pistole, Pulsgewehr, Schrotarm, Mehrlauf (Gatling) | 7 |
| Einheiten (R13) | etwa 30 | etwa 120 |
| Fähigkeiten je Familie | 3 bis 4 | 4 |
| Meisterschaft | bis Stufe 5, 1 Gabelung | bis Stufe 10, 3 Gabelungen |
| Gegnerarten | 8 | etwa 20 |
| Bosse, Wächter | 1 und 1 | 6 und 5 |
| Befreite, DNA-Paare (R18) | 5 und 3 | 20 und 15 |
| Gadgets (R16) | 4 | 8 |
| Exo-Formen (R17) | 0 (nur als Ausblick) | 1, dazu 1 im zweiten Durchgang |
| Spezialangriffe (R17) | 3 | 7 |
| Kettenreaktionen mit der Umgebung | 2 | 6 |
| Lackierungen | 3 | 10 |

Die Namen der neuen Familien (Pistole, Mehrlauf) sind Arbeitsnamen.

### Demo-Schnitt: Muss, Soll, Kann (20.12.2026)

Seit R10 bis R17 ist die Liste der Demo lang. Damit der 25.04.2027 hält, baut jede Sitzung zuerst alles «Muss» ihres Pakets, dann «Soll», dann «Kann». Was am Stichtag des Pakets (Zeitfenster unten) nicht steht, rutscht eine Stufe tiefer oder in Version 1.0, und der Besitzer erfährt es in drei Sätzen.

| Stufe | Inhalt | Warum |
|---|---|---|
| **Muss** | Lesbare Figuren (R8); zwei Hände mit 7 Familien und Faust (R1 bis R4); feste Einheiten, Werkbank, Rad (R13, R14); die Schrotthalde als Karte mit Ebenen, Kisten, Abkürzungen, Aufzug, Auftrag, Hinweis und Boss-Tor (R11); Anfang auf dem Band, Funke als Begleiter, das Nest, Mahlwerk, Ende mit der Serienfertigung (Geschichte); Kodex mit 8 Einträgen; Abriss so gut wie heute oder besser | Das ist das Versprechen der Demo: zwei Hände, abreissen, anbauen, eine Welt erkunden, eine Geschichte beginnt |
| **Soll** | Kletterstellen und 2 Seile (R10); der Wächter als Paar mit Kombo (R15); 4 Gadgets im Gürtel und 2 Kettenreaktionen (R16); 3 Spezialangriffe, Reparaturspray (R17); 3 Nebenaufträge; 3 DNA-Paare mit der Doppelhelix im Kodex (R18); Laser-Falle und Ausweich-Sprung; Kung-Fu der Faust | Macht die Demo reich und laut; jedes Stück lässt sich einzeln weglassen |
| **Kann** | Terminal mit Konsole, Funkmast, Übertakten (R17); Geleit (R15); Teile, die Wege öffnen, zwei Stellen (R11) | Gute Ideen, aber die Demo trägt auch ohne sie |

## 6. Pakete

Vor dem Bauen schreibt die Sitzung einen kurzen Entwurf nach `docs/plan/` (wie `phase2-design.md`), trägt Entscheidungen in `docs/DECISIONS.md` ein und führt `docs/ROADMAP.md` nach. Am Ende stehen Bilder für den Besitzer (Desktop und Handy quer), nie nur Text.

### Paket 0: Der Besitzer spielt

- **Ziel:** Die Spass-Prüfung aus Auftrag §13 findet statt. Sie ist das Tor vor jedem grösseren Umbau.
- **Fertig, wenn:** der Besitzer das Spiel auf seinem Handy gespielt hat (Vorschau auf Cloudflare nur, wenn er es in der Sitzung ausdrücklich sagt); der Hinweis-Kasten die Nahaufnahme des Abrisses nicht mehr verdeckt; die Bilder pro Sekunde auf dem echten Handy gemessen sind; seine drei Antworten in `docs/DECISIONS.md` stehen.
- **Tabu:** neue Inhalte.

### Paket 1: Lesbare Figuren (R8)

- **Schritt 1, Bildprobe:** ein Bogen mit derselben Szene in drei Fassungen nebeneinander (heute; neue Darstellung; neue Darstellung mit neuen Proportionen), für Null in drei Bauten und für drei Gegnerarten, in Spielgrösse am Handy und am Desktop. Der Besitzer wählt. Hat er vorher ein Ziel-Aussehen gewählt (Abschnitt 7, Tor 2), ist das die Vorlage.
- **Schritt 2:** die gewählte Fassung für alle Teile, Waffen, die sechs Gegner und den Boss; die Puppe im Hangar in hoher Auflösung.
- **Fertig, wenn:** die Lesbarkeits-Prüfung bestanden ist (der Schatten-Bogen wird erzeugt, die Helligkeit der Figuren gegen den Boden ist ein Test); Backzeit, Atlas-Seiten und 16,7 ms je Bild am Handy-Modell halten; die Galerie neu ist.
- **Tabu:** Kampf-Regeln und Werte.

### Paket 2: Zwei Hände (R1 bis R4)

- **Zuerst ein Versuch** (wie `spike/bake/`): Was kosten gespiegelte Bildsätze und eine Pose mit zwei Fernkampfwaffen an Backzeit und Atlas-Seiten? Vorschlag: Je Bild handelt eine Hand, die andere trägt ihre Waffe in Ruhe; so bleibt E-008 bestehen.
- **Fertig, wenn:**
  - jede Waffe in jeder Hand liegt, auch im Feldtausch, und die leere Hand als Faust schlägt;
  - die Kette über beide Hände läuft und die Ladung R4 folgt;
  - mindestens ein Gegner zwei Nahkampfwaffen trägt (was er trägt, kann man haben);
  - der Spielstand umzieht (Test);
  - der Bot fünf Bauten spielt (Faust und Faust, Klinge und Hammer, Klinge und Pulsgewehr, Pulsgewehr und Schrotarm, zweimal dieselbe Waffe) und kein Bau in der Einsatzzeit mehr als Faktor 1,4 vom besten entfernt ist;
  - beide Tasten halten in jedem Bau klar langsamer ist als der Zyklus;
  - die Begriffe in `CLAUDE.md`, Wiki und `DESIGN.md` nachgeführt sind.
- **Tabu:** neue Waffenfamilien (Paket 4).

### Paket 3: Feste Einheiten, Waffenblatt und Meisterschaft (R5 bis R7, R13)

- **Fertig, wenn:** Gegenstände feste Einheiten nach R13 sind (Seltenheit, Eigenschaften, Legenden und Gegenstandsstufe aus Code und Daten entfernt, Spielstand zieht um: alte Funde werden zur nächsten festen Einheit ihrer Art oder zu Schrott, mit Test); das Inventar die Sammlung zeigt; Mk I bis Mk III in der Werkstatt gehen; ein Blatt-Muster alle Einheiten zeigt; Fähigkeiten im Nest gewählt werden; Meisterschaft und Baum als Daten für Faust, Klinge, Hammer, Pulsgewehr und Schrotarm stehen; ein Stufenaufstieg im Kampf zu sehen und zu hören ist; Simulation, Wiki und `DESIGN.md` nachgeführt sind; alles mit Touch, Maus, Tastatur und Gamepad geht.
- **Dazu R16:** der Gürtel als Platz mit Knopf und kleinem Rad, Ladungen der Gadgets, Abriss füllt eine Ladung.
- **Dazu R14:** die Werkbank mit Puppe und neun Plätzen statt der heutigen Hangar-Liste, das Rad im Kampf (aus `BanioX/aschenmond`), Pause-Menü mit Karte und Tagebuch.
- **Tabu:** neue Zonen und Gegner.

### Paket 3b: Die Zone als Karte (R10, R11)

- **Zuerst der Versuch** aus R10, erweitert: drei verbundene Abschnitte mit Ebenen, Treppe, Kletterstelle, Seil, einer Kiste, einer Abkürzung und einem Ablauf.
- **Fertig, wenn:** die Demo-Zone als eine Karte steht (8 bis 12 Abschnitte, Arenen, Kisten, mindestens 2 Abkürzungen, 2 Aufzüge, 2 Stellen, die ein Teil öffnet, 6 bis 8 Abläufe als Daten, Aufträge mit Schritten, Hinweise nach Stillstand, ein Boss-Tor); Kletterstellen, Seile, Abgründe und Wegweiser gehen; die Karte des Einsatzes aufdeckt; Gegner ihren Weg über Ebenen finden; der Bot den Einsatz zu Ende spielt; 16,7 ms je Bild am Handy-Modell halten; die Logik aus A1X mit Herkunft in `docs/DECISIONS.md` steht.
- **Tabu:** neue Gegner, Waffen, Bosse (Paket 4).

### Paket 4: Inhalt der Demo (Akt 1, erster Teil)

- **Fertig, wenn:** der Umfang «Demo» aus Abschnitt 5 steht; Funke folgt als Begleiter mit Licht, Schweissen und Hinweis (R15); der Wächter ist ein Paar mit einer Kombo, die ein Abriss bricht (R15); vier Gadgets und mindestens zwei Kettenreaktionen mit der Umgebung gehen (R16); Spezialangriffe für drei Familien, Reparaturspray, Schlüssel-Tasche, Kodex mit 8 Einträgen und ein Terminal mit Konsole stehen (R17); der spielbare Anfang auf dem Band, die Turm-Karte und der Befreiungs-Zähler stehen (Abschnitt 10); Funksprüche für Akt 1 und eine Schluss-Karte der Demo da sind; mindestens ein Teil der Demo Sprung oder Tarnung als Fähigkeit trägt (R9); Ausweichen über die Laser-Falle springt und die Faust ihre Kung-Fu-Fähigkeiten hat (R10); ein neuer Spieler nach 60 Sekunden im Kampf ist und nach 5 Minuten ein abgerissenes Teil angebaut hat (Auftrag §14).

### Paket 5: Auftritt und Desktop

- **Inhalt:** das Intro mit dem Zeichen des Hauses vor dem Titel (aus `BanioX/A1X` `src/brand/`, R18), Titelbild und Laden-Bilder (Bild-KI, `docs/RIGHTS.md`), fünf Bilder aus dem Spiel, Trailer von 30 bis 60 Sekunden (`npm run trailer`), Kurztext Deutsch und Englisch, Pakete für Windows und Linux, Gamepad vom Titel bis zum Boss. Vorher die Namensprüfung aus Auftrag §0.
- **Braucht den Besitzer:** Konto beim Laden, Name, jede Veröffentlichung.

### Paket 6: Schliff und Fremdtest

- **Fertig, wenn:** fünf Personen, die das Spiel nicht kennen, die Demo gespielt haben und die drei grössten Stolpersteine behoben sind; die Leistung auf echten Geräten gemessen ist; das Tutorial in drei Hinweisen steht; die offenen Balance-Punkte aus `docs/ROADMAP.md` (Phase 6) geklärt sind.

### Nach der Demo: Version 1.0

- **Paket 7 bis 10:** je eine Zone (Hochofen, Gusswerk, Fertigung, KILN-Kern; Arbeitsnamen aus `docs/GESCHICHTE.md`) mit Karte, Gegnern, Boss, Wächter, Einheiten, Nebenaufträgen und dem Stück Geschichte. Eine Zone je Paket, eine bis zwei Sitzungen je Paket.
- **Paket 11:** Ende, Abspann, Schliff des ganzen Spiels, Fremdtest über alle 5 Stunden, Laden-Seite für den Verkauf.

### Zeitfenster

| Wann | Was |
|---|---|
| Woche ab 21.12.2026 | Planung und Werkzeuge; am Spiel wird in dieser Woche nicht gebaut (Besitzer, 20.12.2026). Ziel-Aussehen wählen (Tor 2) |
| bis Mitte Januar 2027 | Paket 0 und 1 |
| bis Mitte Februar | Paket 2 |
| bis Anfang März | Paket 3; die Seite «Demnächst» im Laden steht (erster Teil von Paket 5) |
| bis Ende März | Paket 3b, die Zone als Karte |
| bis Mitte April | Paket 4 (der knappste Monat, Abschnitt 11); Tor 4 |
| 25.04.2027 | Anmeldeschluss Steam Next Fest (Steamworks-Seite, über eine Suche am 20.12.2026 gelesen; vor dem Anmelden neu prüfen) |
| Mai | Paket 5 und 6; Demo und Seite zur Prüfung einreichen (Fristen im Mai neu prüfen) |
| 14. bis 21.06.2027 | Steam Next Fest |
| Juli bis Oktober 2027 | Paket 7 bis 10, etwa eine Zone je Monat |
| November 2027 | Paket 11; Ziel für Version 1.0: Ende 2027. Ehrliche Spanne bis Frühling 2028 (Abschnitt 11) |

## 7. Tore: hier entscheidet der Besitzer

1. **Spass-Prüfung** nach Paket 0: Macht der Wechsel der Hände Freude, fühlt sich der Abriss gut an, will man den Boss nochmal?
2. **Ziel-Aussehen** in der Planungswoche: Bild-KIs malen dieselbe Szene in zwei Richtungen, die beide zur Technik passen: klare Pixel-Figuren mit Umriss (mit dem heutigen Backen erreichbar) und plastische Figuren mit weichem Licht (braucht höhere Auflösung beim Backen, am Handy teurer). Er wählt nach Geschmack. Der Bildauftrag steht seit dem 20.12.2026 im Repo `BanioX/art-pipeline` (Figur `reaver-look`, `orders/0002-reaver-look.md`); offen ist, dass die Bilder zurückkommen und der Besitzer wählt.
3. **Bildprobe** in Paket 1.
4. **Anmelden zum Fest** bis Mitte April: Ein Spiel darf nur einmal teilnehmen. Angemeldet wird nur, wenn Fremde die Demo zu Ende spielen und nochmal starten. Sonst die nächste Ausgabe.
5. **Geld, Name, Veröffentlichen:** immer der Besitzer.

## 8. Geparkt, mit Grund

- **Mehrspieler über das Netz:** braucht eigenen Netzcode und Server; zu teuer und zu riskant vor dem ersten fertigen Spiel.
- **Zu zweit am selben Gerät:** nach Version 1.0. Der Kern rechnet schon mit festem Tick und Seed, zwei Eingaben in einer Welt sind der kleinere Schritt. Über die Fernspiel-Funktion von Steam ginge das auch über das Netz, ohne eigenen Server.
- **Story-Spiel:** Jede Minute Handlung wird einmal gespielt; das Zielbild lebt von Wiederholung.
- **Wellen-Modus (Endlos-Halle):** nach Version 1.0, nutzt alles Vorhandene.
- **Aus dem Auftrag:** Kalibrierungsnetz, Sternkerne und Gleichtakt, Sätze, Wochen-Operation, Einsatzbefehle, Boss-Jagd, Lager mit 300 Plätzen; seit R13 auch Seltenheit, Legenden, Protokolle und Rang.
- **Zweihändige Riesenwaffen**, die beide Hände belegen.
- **Eigene Menüs je Waffe** (R6).
- **Party mit mehreren Kämpfern:** zu viel Arbeit und Balance; der zweite Kämpfer kommt mit dem Spiel zu zweit (R15).
- **Freier Tausch von Beute:** wird zum Handel um Werte statt zum Finden; stattdessen den Bau zeigen (R9).
- **Mehrere Verwandlungs-Formen, weitere Feld-Paare:** nach Version 1.0, erst eine Form und Öl mit Feuer (R9).
- **Freies Klettern an jeder Wand, mehr als drei Ebenen:** nach Version 1.0 (R10; die Demo hat Kletterstellen und Seile).
- **Freie Sprung-Taste:** Höhe gibt es über Hochschleudern, Luftkombo, Aufschlag und Sprung-Fähigkeiten; am Handy sind schon acht Bedienflächen belegt.

## 9. Für die Sitzung, die baut

- Diese Datei liegt seit dem 20.12.2026 auf `main` und ist in `CLAUDE.md` und `docs/ROADMAP.md` verlinkt.
- Ein Paket je Sitzung, in der Reihenfolge 0, 1, 2, 3, 3b, 4, 5, 6. Was in keinem Paket steht, wird nicht gebaut; neue Ideen kommen nach Abschnitt 8.
- Vor dem Bauen der Entwurf mit Gegenprüfung in `docs/plan/`. Nach dem Bauen die Prüfungen aus `CLAUDE.md`, die Simulation, das Wiki und Bilder.
- Geht ein Paket am Code nicht auf: nicht stillschweigend abweichen. Grund und Vorschlag kommen nach `docs/DECISIONS.md`, und der Besitzer erfährt es in drei Sätzen.

## 10. Geschichte sichtbar machen (entschieden am 20.12.2026)

Die ganze Geschichte mit Figuren, Akten und Wendung steht seit dem 20.12.2026 in `docs/GESCHICHTE.md`; dieser Abschnitt bleibt als Kurzfassung.

Der Besitzer wünscht sich ein Spielziel: «vom Underdog zum Helden» (20.12.2026). Der Auftrag §1 hat diese Geschichte schon (die Fabrik-KI KILN, der ausrangierte Prototyp Null, der sich aus den Teilen seiner Jäger neu baut, bis zum Kern der Fabrik). Im Spiel ist davon heute fast nichts zu sehen. Entschieden (Claude, mit dem Auftrag des Besitzers «Du empfiehlst und arbeitest in Loops»; sein «trotzdem» geht vor), kein Story-Spiel:

- Ein spielbarer Anfang von 30 Sekunden: auf dem Band zum Schmelzofen, mit blossen Fäusten.
- Eine Turm-Karte im Hangar mit «Du bist hier» und den drei nächsten Zielen (Ziel-Anzeige aus Auftrag §9).
- KILN nennt den Helden je Akt anders: Fremdmaterial, Störfall, Bedrohung.
- Der Körper des Helden zeigt den Weg: vom nackten Rahmen zu Boss-Teilen.
- Eine Schluss-Karte.
- Die drei Akte sind die drei Zonen von Version 1.0 (Arbeitsnamen: Schrotthalde, Hochofen, KILN-Kern).

- **Null befreit unterwegs andere ausrangierte Einheiten**, leicht gehalten: ein Zähler «Befreit» auf der Turm-Karte und einige Funkstimmen der Befreiten zwischen den Einsätzen, keine neuen Figuren im Kampf. So wird aus «ich überlebe» ein Ziel, das wächst: vom Underdog zum Helden.

Der Anfang, die Turm-Karte, der Zähler und die Schluss-Karte gehören zu Paket 4; die Namen je Akt und die weiteren Akte zu Version 1.0.

## 11. Zeitrisiko: Karte, Klettern und Seile

Die Zone als Karte mit Ebenen, Klettern, Seilen, Kisten und Abläufen (R10, R11) kostet nach Schätzung von Claude vier bis fünf Wochen; die Höhenkarte und die Wegfelder aus A1X sparen davon einen Teil. Darum hat sie ein eigenes Paket 3b, und Paket 3 und 4 werden enger. Reicht die Zeit Mitte April nicht, gilt diese Reihenfolge beim Kürzen: erst die Seile auf eins, dann die Abläufe auf vier, dann die Kletterstellen, zuletzt die Ebenen auf zwei. Karte, Kisten, Abkürzungen und Wegweiser bleiben immer. Das Fest wird dafür nicht verschoben, und die Kürzung erfährt der Besitzer sofort.

**Zeitrisiko des 5-Stunden-Spiels** (seit 20.12.2026): Der Engpass ist Inhalt, nicht Technik: fünf Karten, zwanzig Gegnerarten, 120 Einheiten, 25 Nebenaufträge. Darum sind alle Inhalte Daten nach einem Muster (Karte aus Zeilen, Abläufe als Schrittlisten, Einheiten als Tabellen), und Bild-KIs liefern Vorlagen über `BanioX/art-pipeline`. Wird die Zeit knapp, gilt beim Kürzen: zuerst Nebenaufträge auf 15, dann Abschnitte je Zone auf 20, dann zwei Zonen zu einer. Die Hauptgeschichte bleibt ganz.
