<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->
# Gegner

Alle Gegner der Fabrikhalle. Eliten tragen zusätzlich eine Eigenschaft und halten mehr aus.

## Gegner

| Gegner | KI | Klasse | Schild / Panzer / Struktur | Tempo | Angriffe | Teile | Beschreibung |
|---|---|---|---|---|---|---|---|
| Schlitzer | melee | normal | 0 % / 30 % / 70 % | 60 | blade, hammer | weapon_r, torso, head | Nahkampf-Einheit von KILN. Trägt Klinge (schneller Doppelhieb), Hammer (langsamer Schlag von oben mit grosser Fläche) oder zwei Klingen (Wirbel aus vier Hieben). Alle Hiebe lassen sich kurz vor dem Treffer parieren. Wer den Waffenarm abreisst, bekommt beide Klingen. |
| Schütze | ranged | normal | 25 % / 10 % / 70 % | 48 | pulse, scatter | weapon_l, back, head | Hält Abstand und weicht seitlich aus. Ein Laserstrahl kündigt die Pulssalve an, der Schrotarm feuert einen breiten Kegel. |
| Brecher-Drohne | ram | normal | 0 % / 40 % / 60 % | 72 | ram | – | Rammt in gerader Linie, angekündigt durch eine Warnlinie. Prallt sie gegen eine Wand, ist sie kurz betäubt. |
| Schildwache | guard | tough | 0 % / 40 % / 50 % | 40 | blade | weapon_r, shield_arm, head | Blockt von vorn und dreht sich langsam. Von hinten angreifen, mit Haltungsschaden zum Taumeln bringen oder Schüsse in den Schild zurückwerfen. |
| Kamikaze-Puppe | kamikaze | normal | 0 % / 0 % / 45 % | 100 | blast | charge | Rennt heran, piept immer schneller und explodiert. Früh zerstört, trifft ihre Ladung nur die eigenen Leute. |
| Reparatur-Drohne | repair | normal | 40 % / 0 % / 50 % | 62 | – | – | Repariert Verbündete mit einem sichtbaren Strahl und hält Abstand. Zuerst ausschalten. |

### Schlitzer

<img src="../img/e_slasher.png" alt="Schlitzer" width="112" height="170">

Nahkampf-Einheit von KILN. Trägt Klinge (schneller Doppelhieb), Hammer (langsamer Schlag von oben mit grosser Fläche) oder zwei Klingen (Wirbel aus vier Hieben). Alle Hiebe lassen sich kurz vor dem Treffer parieren. Wer den Waffenarm abreisst, bekommt beide Klingen.

### Schütze

<img src="../img/e_gunner.png" alt="Schütze" width="128" height="152">

Hält Abstand und weicht seitlich aus. Ein Laserstrahl kündigt die Pulssalve an, der Schrotarm feuert einen breiten Kegel.

### Brecher-Drohne

<img src="../img/e_ram_drone.png" alt="Brecher-Drohne" width="120" height="108">

Rammt in gerader Linie, angekündigt durch eine Warnlinie. Prallt sie gegen eine Wand, ist sie kurz betäubt.

### Schildwache

<img src="../img/e_shield_guard.png" alt="Schildwache" width="128" height="172">

Blockt von vorn und dreht sich langsam. Von hinten angreifen, mit Haltungsschaden zum Taumeln bringen oder Schüsse in den Schild zurückwerfen.

### Kamikaze-Puppe

<img src="../img/e_kamikaze.png" alt="Kamikaze-Puppe" width="88" height="148">

Rennt heran, piept immer schneller und explodiert. Früh zerstört, trifft ihre Ladung nur die eigenen Leute.

### Reparatur-Drohne

<img src="../img/e_repair_drone.png" alt="Reparatur-Drohne" width="141" height="144">

Repariert Verbündete mit einem sichtbaren Strahl und hält Abstand. Zuerst ausschalten.

### Übungsziel



Steht still und hält viel aus.

## Elite-Eigenschaften

| Elite-Eigenschaft | Wirkung |
|---|---|
| Geschirmt | Zusätzlicher Schild, der sich schnell wieder auflädt. |
| Explosiv | Explodiert beim Tod nach kurzer Warnung im markierten Umkreis. |
| Beschleunigt | Holt schneller aus und bewegt sich schneller. |

## Bosse

| Boss | Schild / Panzer / Struktur | Phasen ab | Angriffe je Phase | Schwachpunkte | Signatur |
|---|---|---|---|---|---|
| Mahlwerk | 6 % / 14 % / 80 % | 100 % / 66 % / 33 % | P1: Klauenhieb, Schrottwurf, Bandstoss, Mahlstrom; P2: Ansaugen, Schrottdrohnen, Wandramme, Schrottwurf, Klauenhieb, Mahlstrom; P3: Splitterfächer, Bandsturm, Kopfstoss, Schrottwurf, Faustschlag | Klaue, Trichter, Schredderfaust | Schredderfaust |

| Angriff | Warnzeit | Schaden | Braucht |
|---|---|---|---|
| Klauenhieb | 0.95 s | 20 | Klaue |
| Schrottwurf | 1.15 s | 15 | – |
| Bandstoss | 1 s | – | – |
| Mahlstrom | 1.1 s | Wirbel | – |
| Ansaugen | 1 s | 7 / 0.3 s | Trichter |
| Schrottdrohnen | 0.9 s | – | Trichter |
| Wandramme | 1.05 s | 26 | – |
| Splitterfächer | 0.75 s | 8 | – |
| Bandsturm | 1 s | – | – |
| Kopfstoss | 0.8 s | 24 | – |
| Faustschlag | 1 s | 26 | Schredderfaust |

| Schwachpunkt | Haltung | mehr je Taumel |
|---|---|---|
| Klaue | 150 | 30 % |
| Trichter | 190 | 30 % |
| Schredderfaust | 170 | 30 % |

Phasen bei 100, 66 und 33 % Struktur, keine wird übersprungen. Taumel 4 s. Phase 1: Trichter offen. Die Bänder drehen. Phase 2: Notbetrieb. Die Faust liegt frei.

### Mahlwerk

<img src="../img/b_mahlwerk.png" alt="Mahlwerk" width="296" height="280">

Recycler von KILN auf zwei Ketten, mit Mahlmaul vorn. Steht in der Schredderhalle, wo Förderbänder alles zum Mahlschlund an der Rückwand ziehen. Klaue (linke Schulter) und Trichter (hinten) sind freie Schwachpunkte: Treffer dort füllen ihre Haltung, voll taumelt er und das Teil lässt sich abreissen. Bei einem Drittel reisst du ihm die Schredderfaust ab, die Signatur, und erledigst ihn damit.

