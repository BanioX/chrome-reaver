# Übergabe: Paket 1 «Lesbare, runde Figuren», Schritt 1 Bildprobe

Stand 20.12.2026, geschrieben im Aussehen-Chat. Dieser Text ist der Auftrag für eine Bau-Sitzung. Der Besitzer gibt ihn so weiter, wie er ist. Er gehört hinter Paket 0 (Spass-Prüfung); fängt der Besitzer früher an, ist das sein Entscheid.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (Paket 1), docs/ART_SPEC.md, docs/DECISIONS.md
und diese Übergabe: docs/plan/UEBERGABE-PAKET-1.md. Das Zielbild liegt als docs/plan/ziel-aussehen.png.
Baue genau Schritt 1 (Bildprobe) unten. Keine neuen Inhalte, keine Kampf-Regeln.
Am Ende der Bogen als Bild (Desktop und Handy quer) und eine Meldung in sechs Zeilen.
```

Liegt die Datei nicht auf `main`: Zweig `claude/hopeful-wright-7v9414` holen (`git fetch origin claude/hopeful-wright-7v9414`) und dort `docs/plan/` lesen.

## Das Ziel-Aussehen (Entscheid des Besitzers, 20.12.2026)

Der Besitzer hat unter mehreren Bildern ein Ziel gewählt: `docs/plan/ziel-aussehen.png` (gemalt von einer Bild-KI, nur Vorlage, kommt nicht ins Spiel). Seine Worte: «Runder deutlich schöner und besser», «C2 ist super schön». Es ist dieselbe Szene wie heute, mit denselben Figuren an denselben Plätzen:

- Runde, kompakte Kämpfer: grosser Kopf, kräftige kurze Glieder, grosse Hände und Füsse, grosse Waffe.
- Dicker dunkler Umriss um jede Figur, glatte Flächen, ein weicher Glanzpunkt je Material, keine sichtbaren Pixel.
- Jede Art ist an der Farbe erkennbar: Null chromweiss mit Cyan (nur er), Gegner Eisen dunkel oder Keramik weiss, beide mit Ofen-Orange. Der Raum bleibt dunkel.
- Jede Waffe sitzt sauber in der Hand: die Faust schliesst sich um den Griff, die Klinge geht gerade aus der Faust weiter, der Schild sitzt am Arm. (Das war der Wunsch nach der ersten Runde.)
- Heute dagegen (der Besitzer): «zu pixelig, nicht rund genug, nicht schön genug», die Figuren wirken wie Blobs.

Die Bild-KI kann die Figuren nicht für das Spiel liefern, weil sie sich bewegen und ihre Teile wechseln. Das Spiel muss diesen Look aus Teilen selbst bauen.

## Schritt 1: Bildprobe (Zielbild Abschnitt 6, Paket 1)

Der Besitzer fragte: «Kann man diese runden Figuren allein mit Code bauen?» Antwort des Planers: zum Teil; ob es reicht, zeigt nur ein Versuch. Der Versuch ist dieser Schritt.

1. Zwei Wege bauen, nur für **Null (mit Klinge) und eine Gegnerart** (Vorschlag: Keramik-Kämpfer oder Eisen-Kämpfer), nichts anderes:
   - **Weg 1, heutige Technik verfeinern:** feinere Voxel beim Backen, weiches Licht aus der Normale, Umriss-Durchgang um die ganze Figur.
   - **Weg 2, runde Teile:** Kugeln, Kapseln und abgerundete Blöcke statt Würfeln, dazu weiches Licht und dicker dunkler Umriss, zu Bildern aus 8 Richtungen gebacken (wie die vorhandene Backstrecke). Jedes Teil bleibt ein eigenes Teil, damit «Abreissen und Tragen» weiter geht.
2. Einen Bogen erzeugen: dieselbe Szene nebeneinander in vier Fassungen: heute, Weg 1, Weg 2 und das Zielbild `docs/plan/ziel-aussehen.png`, in Spielgrösse am Handy (quer) und am Desktop. Qualität `high` für Bilder, die der Besitzer ansieht.
3. Messen und aufschreiben, für Weg 1 und Weg 2: Backzeit, Atlas-Seiten und Speicher je Figur, und die Hauptthread-Zeit je Bild im Stresstest bei CPU-Drossel 4x (`npm run bench:frame`), jeweils mit Grösse, Qualität, Renderer und Drossel. Das Budget bleibt 16,7 ms je Bild (p95). Das Zielbild sagt: «plastisch braucht höhere Auflösung beim Backen, am Handy teurer»; das ist hier zu belegen oder zu widerlegen.
4. Dem Besitzer den Bogen zeigen, ehrlich sagen, wie nah Weg 2 an das Zielbild kommt und was fehlt (Plattenlinien, Glanzpunkte), und ihn wählen lassen. Seine Wahl wörtlich mit Datum in `docs/DECISIONS.md` eintragen.

## Fertig, wenn

- [ ] Bogen mit den vier Fassungen liegt vor (Handy quer, Desktop), vom Bau-Chat selbst angesehen
- [ ] Zahlen für beide Wege stehen in `docs/DECISIONS.md` oder `docs/ROADMAP.md`, mit Grösse, Qualität, Renderer, Drossel
- [ ] Entscheid des Besitzers eingetragen (oder offen benannt)
- [ ] `npm run typecheck && npm test && npm run build` grün; Browser-Tests grün; kein Ergebnis aus dem Versuch im normalen Spiel, solange er nicht gewählt hat (Schalter oder eigener Ordner wie `spike/bake/`)
- [ ] Kein scharfes S (immer ss), Texte über `t('…')`, falls etwas sichtbar wird

## Tabu

- Alle anderen Figuren, Waffen, Gegner und der Boss umbauen: erst Schritt 2 nach der Wahl.
- Kampf-Regeln, Werte, neue Inhalte.
- Das KI-Bild (`ziel-aussehen.png`) als Bild ins Spiel einbauen.
- Veröffentlichen ohne ausdrückliches Ja des Besitzers.

## Meldung an den Besitzer am Ende

Sechs Zeilen auf Deutsch mit «du», ohne Fachwörter: was gebaut ist, der Bogen (Bild), wie nah Weg 2 am Ziel ist, was es am Handy kostet (mit Zahl), was dir noch fehlt, was du wählen sollst.
