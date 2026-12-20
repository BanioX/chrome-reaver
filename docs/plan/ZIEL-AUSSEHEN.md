# Ziel-Aussehen (Entscheid des Besitzers, 20.12.2026)

Ergänzung zur Übergabe `docs/plan/UEBERGABE-PAKET-1.md`, Schritt 1 (Vorlage klären). Geschrieben im Aussehen-Chat.

Der Besitzer hat unter mehreren Bild-KI-Bildern (Repo `BanioX/art-pipeline`, Figuren `reaver-look` und `reaver-look-c2`) ein Ziel gewählt: **`docs/plan/ziel-aussehen.png`**. Seine Worte: «Runder deutlich schöner und besser», «C2 ist super schön». Das Bild ist nur Vorlage und kommt nicht ins Spiel. Die Wahl steht im Protokoll auf dem Zweig `claude/aussehen-0002` von `BanioX/art-pipeline` (noch nicht auf dessen `main`).

Es zeigt dieselbe Szene wie heute (gleiche Figuren, gleiche Plätze):

- Runde, kompakte Kämpfer: grosser Kopf, kräftige kurze Glieder, grosse Hände und Füsse, grosse Waffe.
- Dicker dunkler Umriss, glatte Flächen, ein weicher Glanzpunkt je Material, keine sichtbaren Pixel.
- Jede Art ist an der Farbe erkennbar: Null chromweiss mit Cyan (nur er), Gegner Eisen dunkel oder Keramik weiss, beide mit Ofen-Orange.
- Jede Waffe sitzt sauber in der Hand (Faust um den Griff, Klinge gerade aus der Faust, Schild am Arm).
- Heute (Besitzer): «zu pixelig, nicht rund genug, nicht schön genug», «wie Blobs».

## Zusatz für die Bildprobe (Schritt 2 der Übergabe)

Der Besitzer fragte, ob sich dieser Look allein mit Code bauen lässt. Die Einschätzung des Aussehen-Chats (ungemessen): zum Teil. Darum in der Bildprobe zwei Wege für Null und eine Gegnerart, nichts anderes:

1. **Heutige Technik verfeinern:** feinere Voxel beim Backen, weiches Licht aus der Normale, Umriss-Durchgang um die Figur.
2. **Runde Teile:** Kugeln, Kapseln und abgerundete Blöcke statt Würfeln, weiches Licht, dicker dunkler Umriss, in 8 Richtungen gebacken. Jedes Teil bleibt ein eigenes Teil (Abreissen und Tragen).

Der Bogen zeigt vier Fassungen nebeneinander: heute, Weg 1, Weg 2 und das Zielbild. Dazu Zahlen je Weg (Backzeit, Atlas-Seiten, Hauptthread-ms je Bild im Stresstest bei Drossel 4x; Budget 16,7 ms p95). Dem Besitzer ehrlich sagen, wie nah Weg 2 ans Ziel kommt und was fehlt (Plattenlinien, Glanzpunkte). Er wählt.
