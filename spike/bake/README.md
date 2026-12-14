# Machbarkeits-Studie: Laufzeit-Atlas

Versuchs-Code aus Phase 2, nicht Teil des Spiels und nicht im Build. Er zeigt, dass ein Körper aus Teilen zur Laufzeit
gebacken werden kann: schneller Stapel-Renderer (`src/art/raster.ts`, bildgleich zum alten, rund 64-mal schneller),
Teile-Register mit Andockpunkten (`src/art/parts/`), getrennte untere und obere Hälfte (`split.ts`), Bäcker in Scheiben
(`baker.ts`), Atlas-Packer (`pack.ts`).

Die Dateien importieren `./voxel` und `./palette`: Gemeint sind die gleichnamigen Dateien in `src/art` des Spiels.
Sobald der Code nach `src/art` übertragen ist, wird dieser Ordner gelöscht.
