# Aktionsanzeigen: Erkenntnis des Besitzers (21.12.2026)

**Status: Die Regel des Besitzers gilt. Die Vorschläge zur Umsetzung sind noch nicht entschieden und nichts davon ist gebaut.**

## Erkenntnis

Den bisherigen Spielen des Besitzers hat die Liebe zur Aktionstaste und zu den Icon-Details gefehlt. Darum sahen sie für ihn nach Massenware aus. Vorbild für das Gefühl ist ein Action-RPG von 1999: Jede Anzeige (reden, ansehen, nehmen, Truhe, Tür offen oder verschlossen, Kampf) war ein kleines eigenes Objekt, und sie erschien nur, wenn es dort gerade etwas zu holen gab.

## Regel des Besitzers (21.12.2026, gilt für alle seine Spiele)

**Charakter-Porträts, Items sowie Aktions- und Interaktionsmenüs bekommen diese Liebe zum Detail.** Sie sind eine eigene Gestaltungsaufgabe und keine Platzhalter. Übernommen wird das Prinzip, keine Vorlage wird nachgezeichnet.

Beobachtung von Claude an Porträt-Entwürfen des Besitzers (keine Regel): Bild-KIs glätten gern zu austauschbarem Realismus. Die Figur bleibt eher erhalten, wenn ihre Übertreibung (Blick, Nase, Umriss, Farbe) im Auftrag ausdrücklich bleiben soll.

## Regeln, die daraus folgen (Vorschlag)

1. **Die Anzeige ist eine Information, keine To-do-Liste.** Sie erscheint nur, wenn jetzt etwas geht, und verschwindet, wenn nichts mehr zu holen ist.
2. **Jede Handlung hat ihr eigenes Zeichen** (nehmen, öffnen, reden, abreissen, nicht möglich).
3. **Zustände unterscheiden sich durch Umriss und Farbe**, nie nur durch Farbe.
4. **Klein lesbar:** wenige grosse Formen, dicker dunkler Umriss. Test bei 32 Pixeln auf hellem und dunklem Grund. Nieten, Schrauben und dünne Kabel gehen dort verloren.
5. **Das Zeichen reagiert:** kurzes Aufspringen beim Erscheinen, eigener leiser Ton je Handlung, sichtbares Eindrücken beim Auslösen.
6. **Ein Zeichen für alle Eingaben:** auf dem Touch-Knopf, neben der Taste bei Tastatur und Gamepad, als Zeiger bei der Maus (wo es einen gibt).

## Was für dieses Repo gilt

- Was sich bewegt, entsteht aus Code. Bilder aus Bild-KIs sind nur Vorlagen und gehören dann mit Werkzeug, Datum und Prompt nach `docs/RIGHTS.md`.
- Eigener Look, nichts aus dem Vorbild nachzeichnen.
- Farbrollen aus `docs/ART_SPEC.md` einhalten (Cyan gehört Null, Orange dem Feindlichen).

## Stand heute im Code

Für das Interagieren gibt es ein allgemeines Zeichen `interact` (9 x 9 Raster in `src/ui/glyphs.ts`); der Touch-Knopf zeigt es in `src/ui/run/hud.ts`.

## Möglicher erster Schritt

Drei Zeichen (nehmen, öffnen, abreissen) mit Reaktion (Regel 5) als Probe bauen und mit dem heutigen Zeichen vergleichen: Unterscheidet man sie auf dem Handy sofort?
