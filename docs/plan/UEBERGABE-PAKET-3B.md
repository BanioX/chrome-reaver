# Übergabe: Paket 3b «Die Zone als Karte»

Stand 20.12.2026, Plan-Chat. Auftrag für die Sitzung «Reaver Bau P3b». Erst starten, wenn Paket 3 übernommen ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (R10, R11, R12, Demo-Schnitt, Abschnitt 11),
docs/GESCHICHTE.md, docs/plan/STORYSPIEL-5H.md, docs/ROADMAP.md, docs/DECISIONS.md
und diese Übergabe: docs/plan/UEBERGABE-PAKET-3B.md.
Baue genau Paket 3b: zuerst den Versuch, dann der Entwurf, dann «Muss», dann «Soll».
Am Ende Bilder und ein kurzes Video eines Wegs durch die Karte (Desktop und Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Aus dem Gang von Raum zu Raum wird eine zusammenhängende Karte zum Erkunden, mit Ebenen, Kisten, Abkürzungen, Aufzügen, Aufträgen, Hinweisen und Boss-Tor. Das System, nicht schon der ganze Inhalt der Schrotthalde (der kommt in Paket 4).

## Schritte

1. **Übernehmen aus A1X:** `src/terrain.ts` (Höhenkarte aus Zeilen, Wegfelder, Sichtlinie) und der Wegweiser aus `src/render2.ts` von `BanioX/A1X` Stand 50afc01, als reine Logik nach `src/core`, Darstellung neu in Phaser. Herkunft in `docs/DECISIONS.md`.
2. **Versuch:** drei verbundene Abschnitte mit drei Ebenen, Treppe, Kletterstelle, Seil über Abgrund, Kiste, Abkürzung, Ablauf. Prüfen: Lesbarkeit oben und unten am Handy, Wegsuche der Gegner, Bildzeit, Aufwand je Abschnitt. Geht er nicht auf: drei Sätze an den Besitzer mit Vorschlag.
3. **Entwurf** `docs/plan/paket3b-design.md`: Datenformat einer Karte, eines Ablaufs (Auslöser und Schritte), eines Auftrags, Speichern (was bleibt getan), Kamera.
4. **Muss:** Karte aus Abschnitten, Arenen mit Schotten, Kisten, Abkürzungen, Aufzug mit Werkbank, Auftrag mit Schritten, Hinweis nach Stillstand, Wegweiser, Boss-Tor, Kartenansicht, Tagebuch; Abläufe als Daten; Funke folgt (Licht, Hinweis); der Bot spielt eine Karte zu Ende.
5. **Soll:** Kletterstellen, Seile, Abgrund als Waffe, Schweissen durch Funke.
6. **Kann:** Stellen, die ein Teil öffnet.

## Fertig, wenn

Die Liste unter «Paket 3b» im Zielbild für «Muss» erfüllt ist, 16,7 ms je Bild am Handy-Modell halten, Prüfungen grün, Spielstand-Umzug mit Test.

## Tabu

Neue Gegner, Waffen, Bosse; Texte der Geschichte über Platzhalter hinaus (Paket 4).
