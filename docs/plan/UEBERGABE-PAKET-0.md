# Übergabe: Paket 0 «Der Besitzer spielt»

Stand 20.12.2026, geschrieben in einer Planungs-Sitzung. Dieser Text ist der Auftrag für die nächste Sitzung, die am Spiel baut. Der Besitzer gibt ihn so weiter, wie er ist.

## Prompt für die Sitzung (zum Kopieren)

```
Arbeite in BanioX/chrome-reaver, Start von main.
Lies zuerst CLAUDE.md, docs/ZIELBILD-2027.md, docs/ROADMAP.md, docs/DECISIONS.md
und diese Übergabe: docs/plan/UEBERGABE-PAKET-0.md.
Baue genau Paket 0 aus dem Zielbild, in der Reihenfolge der Schritte 1 bis 5 unten.
Kein neuer Inhalt. Am Ende Bilder (Desktop und Handy quer) und eine Meldung in sechs Zeilen.
```

## Ziel

Der Besitzer spielt Chrome Reaver zum ersten Mal auf seinem iPhone 14 Pro Max und beantwortet die drei Fragen der Spass-Prüfung. Das ist das Tor vor jedem grösseren Umbau (Zielbild, Abschnitt 7, Tor 1).

## Schritte

1. **Leistungsrunde** (offen in `docs/ROADMAP.md`, Phase 2):
   - Pools je Gegner erst bei Bedarf anlegen.
   - Bitmap-Schrift für die Schadenszahlen.
   - Gegner günstiger zeichnen.
   - Ziel: der Stresstest (120 Gegner, 600 Geschosse) bleibt bei CPU-Drossel 4x im Budget von 16,7 ms je Bild (p95). Ausgangswert: p50 23,0 / p95 43,3 ms (Stand 473a39a).
   - Messen mit `npm run build && npm run bench:frame`. Zahlen nur gemessen nennen, mit Grösse, Qualität, Renderer und Drossel.
   - Keine Aufteilung der Logik auf einen eigenen Prozess (Worker) in diesem Paket. Das kommt erst, wenn eine Messung zeigt, dass die Logik und nicht das Zeichnen das Budget sprengt; dann mit Entwurf in `docs/plan/` und Eintrag in `docs/DECISIONS.md`.
2. **Hinweis-Kasten:** Hinweise während der Nahaufnahme des Abrisses ausblenden, damit sie das Wort ABGERISSEN nicht verdecken (`media/shots/tearoff-phone.png`). Mit Browser-Test.
3. **Spiel-Link:** Den Besitzer in der Sitzung fragen: «Darf ich das Spiel auf Cloudflare als Worker `chrome-reaver` veröffentlichen, damit du es auf dem iPhone spielen kannst?» Erst nach seinem ausdrücklichen Ja: Cache-Version in `public/sw.js` hochzählen, `npm run deploy`, den Link nennen. Der Link ist nicht öffentlich beworben; in `index.html` muss `noindex` stehen, sonst ergänzen.
4. **Messung am echten Handy:** Der Besitzer öffnet den Link auf dem iPhone, startet `?stress` und liest die F3-Anzeige ab (oder schickt ein Bildschirmfoto). Die Zahlen kommen in `docs/ROADMAP.md`.
5. **Spass-Prüfung:** Dem Besitzer die drei Fragen stellen und seine Antworten wörtlich mit Datum in `docs/DECISIONS.md` eintragen:
   - Macht der Wechsel aus Nah- und Fernkampf Freude?
   - Fühlt sich der Abriss gut an?
   - Willst du den Boss nochmal?

## Fertig, wenn

- [ ] Stresstest bei CPU-Drossel 4x mit p95 unter 16,7 ms gemessen (oder der Rest offen benannt, mit Grund)
- [ ] Hinweise verdecken die Nahaufnahme nicht mehr (Test grün)
- [ ] `npm run typecheck && npm test && npm run build` grün, Browser-Tests grün, auch mit `E2E_CPU=4`
- [ ] Spiel-Link nur mit Ja des Besitzers, und dann an ihn geschickt
- [ ] Zahlen vom iPhone und die drei Antworten eingetragen
- [ ] `docs/ROADMAP.md` nachgeführt, Galerie neu, wenn sich etwas Sichtbares geändert hat

## Tabu

- Neue Waffen, Gegner, Räume, Fähigkeiten, Systeme (das sind Pakete 2 bis 4).
- Umbau auf zwei Hände (Paket 2) oder neue Figuren-Optik (Paket 1).
- Andere Sprache als TypeScript (Rust, Rattle oder Ähnliches): am 20.12.2026 bewusst geparkt.
- Veröffentlichen ohne ausdrückliches Ja des Besitzers in dieser Sitzung.

## Offen beim Besitzer (nicht in dieser Sitzung lösen)

- Ziel-Aussehen (Tor 2): gewählt, Bestätigung des abgelegten Bilds offen (`docs/plan/ZIEL-AUSSEHEN.md`).
- Geschichte: am 20.12.2026 entschieden (`docs/GESCHICHTE.md`; Zielbild, Abschnitt 10), gebaut wird sie in Paket 4, nicht hier.

## Meldung an den Besitzer am Ende

Sechs Zeilen auf Deutsch mit «du», ohne Fachwörter: was schneller wurde (mit Zahl), was behoben ist, der Link (falls erlaubt), was er auf dem iPhone tun soll, die drei Fragen, der nächste Schritt (Paket 1, lesbare Figuren).
