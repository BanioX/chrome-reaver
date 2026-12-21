# Viereck um Null (E-077, Nachtrag)

Spieltest des Besitzers 21.12.2026, iPhone Safari quer: ein Viereck mit harten Kanten läuft mit Null mit (`media/feedback/2026-12-21-viereck-um-null.jpg`).

Aufnahmen: 844x390 Touch, doppelte Pixeldichte, SwiftShader, Vorratsraum `?play&room=cache&safe&seed=7`, Null bei (140, 200), je Stufe `q=high`, `q=medium`, `q=low`.

| Datei | Inhalt |
|---|---|
| `vorher-<stufe>.png`, `nachher-<stufe>.png` | ganzes Bild, Spiel läuft |
| `…-zoom.png` | Ausschnitt um Null, doppelt vergrössert, Kontrast gestreckt |
| `…-lichtanteil.png` | was Nulls Licht beiträgt: Bild mit minus Bild ohne seinen Lichtstempel (Figur, Schatten, Ring ausgeblendet, Spielschleife angehalten), 6-fach verstärkt. Grau = keine Änderung, hell = heller, dunkel = dunkler. Bildpunkte, die sich zwischen zwei gleichen Bildern ändern (pulsierender Ring, Wegweiser), sind grau. |

Gemessen (Lichtanteil, Helligkeitsstufen von 255): vorher auf `high` und `medium` bis −14 in einem scharfen Quadrat, auf `low` (ohne Scheinkarte) 0. Nachher auf allen Stufen nirgends dunkler, nur ein runder, weicher Schein.

Ursache und Fix: `docs/DECISIONS.md`, E-077, Nachtrag. Test: `tests/e2e/polish.spec.ts`, «um Null kein Viereck».
