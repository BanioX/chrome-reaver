# Übergabe: Paket 1 «Lesbare Figuren»

Stand 20.12.2026, geschrieben im Plan-Chat. Dieser Text ist der Auftrag für die Sitzung «Reaver Bau P1». Der Besitzer gibt ihn so weiter, wie er ist. Erst starten, wenn Paket 0 übernommen ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md (vor allem R8), docs/ART_SPEC.md,
docs/ROADMAP.md, docs/DECISIONS.md und diese Übergabe: docs/plan/UEBERGABE-PAKET-1.md.
Baue genau Paket 1 aus dem Zielbild, Schritte 1 bis 5 unten.
Keine Kampf-Regeln, keine Werte. Am Ende Bilder (Desktop und Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Held und Gegner sehen nicht mehr aus «wie Blobs» (Besitzer, 20.12.2026). Auf einem Handy-Bild in Spielgrösse erkennt man, welche Waffe in welcher Hand liegt und welche Gegnerart vor einem steht. Die Technik bleibt: Teile auf einem Skelett, gebacken in den Laufzeit-Atlas (E-008).

## Schritte

1. **Vorlage klären:** Hat der Besitzer im Repo `BanioX/art-pipeline` ein Ziel-Aussehen gewählt (Figur `reaver-look`, `log.json` mit `pick`), ist dieses Bild die Vorlage für Farben, Umriss und Proportionen. Sonst gilt R8 allein. Nicht auf die Wahl warten. **Die Wahl liegt vor:** `docs/plan/ziel-aussehen.png`, Einzelheiten und ein Zusatz für die Bildprobe in `docs/plan/ZIEL-AUSSEHEN.md` (zuerst lesen).
2. **Bildprobe (Tor 3):** ein Bogen mit derselben Szene in drei Fassungen nebeneinander: heute; neue Darstellung; neue Darstellung mit neuen Proportionen (Kopf, Hände, Füsse und Waffen grösser). Null in drei Bauten, drei Gegnerarten, in Spielgrösse am Handy (844x390) und am Desktop. Erzeugt von einem Skript, nicht von Hand. Den Bogen dem Besitzer zeigen, er wählt eine Fassung. Seine Wahl mit Datum in `docs/DECISIONS.md`.
3. **Umsetzen:** die gewählte Fassung für alle Teile, Waffen, die sechs Gegner und den Boss: ruhige Farbflächen statt Rauschen, dunkler Umriss, Figuren deutlich heller als der Boden, Gegner mit grossen Flächen in Ofen-Orange, Waffen gross und in eigener Farbe, Cyan bleibt dem Spieler (E-051). Die Puppe im Hangar in hoher Auflösung backen statt hochziehen.
4. **Lesbarkeits-Prüfung als Test:** ein Schatten-Bogen (jede Figur einfarbig in den acht Hauptrichtungen, Kopf, Arme und Waffen als getrennte Formen) wird erzeugt; die Helligkeit der Figuren gegen den Boden ist ein Unit-Test mit Grenzwert.
5. **Leistung und Galerie:** Backzeit und Zahl der Atlas-Seiten vorher und nachher messen; 16,7 ms je Bild am Handy-Modell halten (`npm run bench:frame`). Galerie neu (`npm run shots`, `q=high`), alle zwölf Bilder selbst ansehen.

## Fertig, wenn

- [ ] Der Besitzer hat auf dem Bogen eine Fassung gewählt, eingetragen in `docs/DECISIONS.md`
- [ ] Alle Figuren in der gewählten Fassung, Schatten-Bogen erzeugt, Helligkeits-Test grün
- [ ] Backzeit, Atlas-Seiten und Bildzeit gemessen und in `docs/ROADMAP.md`, Budget gehalten
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`
- [ ] Galerie neu, Wiki und `docs/DESIGN.md` nachgeführt, falls Spieldaten berührt

## Tabu

- Kampf-Regeln, Werte, Balance (Paket 2 und 3).
- Zwei Hände, gespiegelte Posen (Paket 2). Die neue Darstellung soll sie aber nicht verbauen: Waffen bleiben eigene Bilder je Hand.
- Fertige Einzelbilder aus Bild-KIs für bewegte Figuren. Bild-KIs nur als Vorlage (R8).
- Neue Gegner, Teile oder Lackierungen.

## Meldung an den Besitzer am Ende

Sechs Zeilen auf Deutsch mit «du», ohne Fachwörter: was man jetzt erkennt (mit Vorher-nachher-Bild), welche Fassung er gewählt hat, ob das Spiel gleich schnell blieb (mit Zahl), was er auf dem iPhone prüfen soll, der nächste Schritt (Paket 2, zwei Hände).
