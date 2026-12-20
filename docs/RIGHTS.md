# Rechte an Bildern aus Bild-KIs

Regel (Zielbild R8, E-067 in `docs/DECISIONS.md`, `CLAUDE.md`): Standbilder (Titelbild, Bilder für den Laden, später Boss-Bilder) und Vorlagen dürfen aus Bild-KIs kommen, wenn sie hier stehen. Alles, was sich aus Teilen bewegt, bleibt Code (Grafik, Musik und Geräusche entstehen aus Code).

Je Bild: Datei, Zweck, Werkzeug, Datum, Auftrag (Datei in `BanioX/art-pipeline`), Prompt (wörtlich, wenn er höchstens zehn Zeilen hat, sonst der Kern in zwei Sätzen mit Verweis auf die Auftragsdatei) und bei Vorlagen die Herkunft. Was in `BanioX/art-pipeline` nicht belegt ist, heisst «nicht belegt». Stand: 21.12.2026.

## Im Spiel und im Laden

Noch kein Eintrag.

## Vorlagen, nicht im Spiel

### `docs/plan/ziel-aussehen.png`

- **Zweck:** Vorlage für das Ziel-Aussehen (`docs/plan/ZIEL-AUSSEHEN.md`, E-063). Das Bild wird nicht ausgeliefert und kommt nicht ins Spiel.
- **Werkzeug:** Antigravity (Feld `tool` im Protokoll `figures/reaver-look-c2/log.json`). Das Bildmodell: nicht belegt (der Auftrag bat darum, es zu nennen; im Protokoll steht es nicht).
- **Datum:** 20.12.2026.
- **Quelle:** `BanioX/art-pipeline`, Figur `reaver-look-c2`, Versuch C1 (`inbox/c_o0004-1.png`, 1344 x 756). Die Prüfsumme sha256 `d702573d4108d614d2290567e984330b9e766d9a4bed1def1e03c67ecfac3e3c` ist in beiden Repos dieselbe.
- **Auftrag:** `orders/0004-reaver-look-c2.md`.
- **Vorlage des Auftrags:** `figures/reaver-look-c2/reference/c2.png` (nächster Eintrag).
- **Stand der Wahl:** Im Protokoll als Empfehlung von Claude geführt (dasselbe Aussehen wie C2, die Waffen sitzen in den Händen); die Bestätigung durch den Besitzer ist offen (E-063).
- **Prompt** (wörtlich, `orders/0004-reaver-look-c2.md`, Richtung C):

```
The attached picture is a painted target look for my top-down action game: a fight in a dark recycling factory seen from above at a slight angle. In the middle stands the hero, a chrome-white cyborg with a cyan energy blade and a cyan ring on the floor. Around him stand eight hostile machines and two dark pillars, a red floor grating and two heaps of scrap belong to the room. I like the look of the attached picture very much: round bold fighters, thick dark outline, clear colours. One problem: the weapons are not held cleanly. Swords, blades, guns and the shield do not sit properly in the hands; they float next to the hand, cross the body oddly or end in the air.
Paint this same picture again as a refined version. Keep exactly the look, the style, the colours, the proportions, the camera, the room and the place and facing of every figure and object of the attached picture. Do not add and do not remove any figure, and do not add a second weapon to any figure. The only change: every weapon is held cleanly. Each hand closes visibly around the grip of its weapon, the grip lies inside the fist, the blade or barrel continues straight out of the fist in the direction the arm points, and the shield is strapped to the arm or held by its handle. Two-handed guns are held by both hands. Make the hands slightly larger so that the grip is easy to see.
Look of the figures, direction C: bold, chunky fighters like the characters of a classic hand-drawn arcade brawler. Each figure has a large head, short strong limbs, big hands and feet and an oversized weapon, drawn in a clear fighting pose. Smooth, slightly rounded shapes with clean flat colour areas and one soft highlight per material, and a thick dark outline around every figure. Saturated, distinct colours so that every kind of figure is recognised from its colour alone; the room stays dark and calm. No noise, no visible square pixels on the figures.
Every figure must be easy to read at this small size: calm, clean colour areas instead of noise; every figure clearly brighter than the floor; head, both arms and every weapon are separate shapes that also read as a plain silhouette. Colours carry meaning: the hero is chrome white, and glowing cyan (#3fe0ff) belongs to him alone, for his visor line, his blade and his ring. Every hostile machine shows large areas of furnace orange (#ff6a1f), on dark riveted iron or on smooth white ceramic with pale blue-grey shading. The room stays dark and calm, so the figures stand out.
Format: one single picture, landscape 16:9, at least 1280 x 720 pixels, the scene fills the whole picture, no border.
No text, no letters, no numbers, no logos, no watermark, no interface, no frame. No health bars, no damage numbers, no buttons, no speech bubbles. Nothing copied from existing games, films or artists.
```

### `figures/reaver-look-c2/reference/c2.png` (in `BanioX/art-pipeline`, nicht in diesem Repo)

- **Zweck:** Vorlage für den Auftrag 0004 und Ziel-Aussehen, das der Besitzer gewählt hat; kommt nicht ins Spiel.
- **Werkzeug:** Antigravity (Feld `tool` im Protokoll `figures/reaver-look/log.json`). Das Bildmodell: nicht belegt.
- **Datum:** 20.12.2026.
- **Quelle:** `BanioX/art-pipeline`, Figur `reaver-look`, Versuch C2 (`inbox/c_o0003-2.png`, 1344 x 756), sha256 `6899160a56bac169757e663658d5a8c429685aaf942271dd841065c43c6087a7`.
- **Auftrag:** `orders/0003-reaver-look.md`, Richtung C.
- **Vorlage des Auftrags:** `figures/reaver-look/reference/scene.png`, ein Bildschirmfoto des eigenen Spiels (Stand `a6167cb`, `?play&seed=40&q=high&safe`, ohne Oberfläche). Das ist kein Bild einer Bild-KI.
- **Wahl:** Der Besitzer nannte es «C2 ist super schön» (`docs/plan/ZIEL-AUSSEHEN.md`); im Protokoll steht es als Empfehlung von Claude mit dem Vermerk, der Besitzer bestätige oder ändere.
- **Prompt** (wörtlich, `orders/0003-reaver-look.md`, Richtung C):

```
The attached picture is a screenshot of my own top-down action game. It shows a fight in a dark recycling factory, seen from above at a slight angle. In the middle stands the hero: a chrome-white cyborg with a cyan energy blade and a cyan ring on the floor around his feet. Around him stand eight hostile machines: top left a small flying repair drone with four arms; top middle a dark runner with a glowing red head; top right a heavy iron gunner; left a heavy iron fighter with a long glowing orange blade; far left a low armoured ram drone with orange arrows; bottom left a white ceramic fighter; bottom right a white ceramic guard with a large shield; right a white ceramic gunner with a rifle. Two dark pillars, a red floor grating and two small heaps of scrap belong to the room.
The problem today: the figures are small, grey and noisy on the dark floor. Head, arms and weapons are hard to tell apart.
Paint this same scene again as the target look of the game.
Keep the camera, the room, the dark floor and the place and facing of every figure and object exactly as in the attached picture, so that both pictures can be compared side by side. Do not add and do not remove any figure. Each figure may be up to a third larger than in the attached picture, with a larger head, larger hands and feet and a larger weapon. Redraw every figure completely from scratch with new, larger, more detailed shapes. Do not trace, filter, sharpen or recolour the attached picture: a result that looks almost the same as the attached picture is a failed result.
Look of the figures, direction C: bold, chunky fighters like the characters of a classic hand-drawn arcade brawler. Each figure has a large head, short strong limbs, big hands and feet and an oversized weapon, drawn in a clear fighting pose. Smooth, slightly rounded shapes with clean flat colour areas and one soft highlight per material, and a thick dark outline around every figure. Saturated, distinct colours so that every kind of figure is recognised from its colour alone; the room stays dark and calm. No noise, no visible square pixels on the figures.
Every figure must be easy to read at this small size: calm, clean colour areas instead of noise; every figure clearly brighter than the floor; head, both arms and every weapon are separate shapes that also read as a plain silhouette. Colours carry meaning: the hero is chrome white, and glowing cyan (#3fe0ff) belongs to him alone, for his visor line, his blade and his ring. Every hostile machine shows large areas of furnace orange (#ff6a1f), on dark riveted iron or on smooth white ceramic with pale blue-grey shading. The room stays dark and calm, so the figures stand out.
Format: one single picture, landscape 16:9, at least 1280 x 720 pixels, the scene fills the whole picture, no border.
No text, no letters, no numbers, no logos, no watermark, no interface, no frame. No health bars, no damage numbers, no buttons, no speech bubbles. Nothing copied from existing games, films or artists.
```
