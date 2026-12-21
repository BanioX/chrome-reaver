# Entwurf Paket 2: Zwei Hände

> Stand 21.12.2026, Teil 2.1 (Kern). Regeln: Zielbild R1 bis R5. Gilt für die Teile 2.1 bis 2.3; was erst 2.2 oder 2.3 baut, steht als Plan da und wird dort gemessen und nachgeführt.

## 1. Ziel

Jede Waffe in jeder Hand, die leere Hand ist eine Faust, eine Kette über beide Hände, Ladung nach R4. Fünf Familien: Faust (neu), Klinge, Hammer, Pulsgewehr, Schrotarm; die Schredderfaust bleibt Signatur. Keine neuen Gegnerarten, keine weiteren Familien, nichts Neues auf Stufe, Güte oder Rang.

## 2. Versuch: gespiegelte Bildsätze und eine Pose mit zwei Fernkampfwaffen

Ein Messversuch in `exp/hands/` (vor dem Zusammenführen entfernt, wie der Atlas-Versuch `50a9245` bis `eb68e95`). Node auf diesem Rechner (Cloud-Container, 4 Kerne), Null in Fassung D2, bester von zwei warmen Läufen. Faktor Node zu Chromium mit Drossel 4x aus Teil 1.2: rund 4,9.

| Satz | Bilder | Seiten | MiB RGBA | Backzeit Node | geschätzt Drossel 4x |
|---|---|---|---|---|---|
| `melee:1h` (Stand und Lauf) | 192 | 1 | 2,9 | 0,12 bis 0,15 s | 0,7 s |
| `melee:1h+` (Aktionen) | 512 | 3 | 9,0 | 0,32 bis 0,35 s | 1,6 s |
| `melee:2h` / `melee:2h+` (Hammer) | 192 / 624 | 1 / 3 | 3,4 / 11,3 | 0,15 / 0,49 bis 0,56 s | 0,7 / 2,6 s |
| `ranged:gun1h` / `+` | 192 / 64 | 1 / 1 | 2,8 / 1,2 | 0,12 / 0,04 bis 0,06 s | 0,6 / 0,3 s |
| `ranged:armgun` / `+` | 192 / 64 | 1 / 1 | 3,5 / 1,3 | 0,15 bis 0,19 / 0,06 bis 0,09 s | 0,8 / 0,4 s |
| Pose mit zwei Fernkampfwaffen (rechter Arm zielt mit), Stand und Lauf / Aktionen | 192 / 64 | 1 / 1 | 2,8 / 1,1 | 0,11 / 0,04 s | 0,5 / 0,2 s |

Spiegeln beim Backen: nach dem Posieren werden die Voxel an der Mittelebene der Figur gespiegelt (nur die belegten Säulen), dann wie immer gerastert; das Licht kommt so weiter aus derselben Richtung, der Glanzpunkt springt nicht. Ein Hieb (5 Posen, 16 Richtungen) rastert normal in 103 ms, gespiegelt in 108 ms; das Spiegeln selbst kostet 1,4 ms je Pose (22 ms für 80 Mal, im Versuch je Richtung wiederholt). Ein gespiegelter Satz kostet also so viel wie der Satz selbst; das Spiegeln ist rund 1 % davon. Das Bild `exp/hands/hieb-links-rechts.png` zeigte einen Hieb rechts und gespiegelt nebeneinander.

Was das heisst (Zahlen für Null, Spar-Hebel «Stand und Lauf zuerst» aus E-072):

- **Teuerster Fall:** zweimal der Hammer (oder Hammer links). Dazu kommen `melee:2h` gespiegelt, rund +0,7 s bis zum ersten Bild bei Drossel 4x, +2,6 s für die Aktionen, +14,7 MiB. Null zur Laufzeit stiege von 66 auf rund 81 MiB beim Wechsel.
- **Zwei Klingen:** +0,7 s bis zum ersten Bild, +11,9 MiB.
- **Zwei Fernkampfwaffen:** ein eigener Satz `ranged:dual` statt zweier gespiegelter Sätze, +0,5 s, +3,9 MiB. Der Bau ohne Nahkampf braucht dafür keinen Nahkampf-Satz in der Hand (die Faust zeigt der Ganzkörper).
- **Atlas-Seiten:** ein gespiegelter Satz braucht so viele Seiten wie sein Vorbild (1 für Stand und Lauf, 3 für die Aktionen); höchstens 4 Seiten mehr je Bau.

Entscheid für Teil 2.2: gespiegelt wird nur, was der Bau braucht (eigene Satz-Kennung für die linke Hand, zum Beispiel `melee:1h@L`), Stand und Lauf zuerst wie in E-072. Ein Bau mit einer Nahkampf- und einer Fernkampfwaffe in ihren Stammhänden kostet nichts mehr als heute.

## 3. Datenmodell und Spielstand (gebaut in 2.1)

- `SlotId` bleibt die Art eines Gegenstands (`melee`, `ranged`, `head` …): Eigenschaften, Legenden und Rang hängen weiter daran.
- Ausgerüstet wird in Plätze (`EquipSlot`, `src/core/types/ids.ts`): zwei Hand-Plätze `handR` (rechte Hand, Taste `attack`) und `handL` (linke Hand, Taste `fire`), dazu Kopf, Torso, Arme, Beine, Rücken, Kern und die vier Sekundärplätze. Eine Waffe passt in jede Hand, ein Gegenstand sitzt je Bau in höchstens einem Platz. Eine Waffe darf man zweimal besitzen (zwei Gegenstände).
- `equip(save, uid, slot?)`: ohne Platz in den Stammplatz der Art (Nahkampf rechts, Fernkampf links), mit Platz in die gewählte Hand; die andere Hand wird dabei frei, wenn derselbe Gegenstand dort lag.
- **Spielstand Version 3:** `migrate()` legt die alte Nahkampfwaffe (`equip.melee`) in die rechte, die alte Fernkampfwaffe (`equip.ranged`) in die linke Hand (R1). Was in Version 2 im falschen Platz stand, fällt weg wie bisher. Test: `tests/unit/save.test.ts` (Umzug, beide Hände mit derselben Art, Rundreise).

## 4. Kit und Kampf (gebaut in 2.1)

- `Kit.hands = [rechts, links]`, je Hand genau eine Nahkampfwaffe oder eine Fernkampfwaffe; eine leere Hand ist die Faust. `Kit.melee` und `Kit.gun` bleiben als erste Nahkampf- und erste Fernkampfhand für Wertung, Bot und Simulation (bis 2.3).
- **Tasten je Hand** (`src/core/combat/hands.ts`): die Geräte liefern weiter `attack` und `fire`; die Welt übersetzt sie nach den Waffen in den Händen. Nahkampf rechts und Fernkampf links bleibt bildpunktgleich wie heute (die Übersetzung reicht durch). Zwei Nahkampfwaffen: beide Tasten schlagen. Zwei Fernkampfwaffen: beide Tasten feuern. Getauscht: die Tasten tauschen die Rolle. Die Bedienung je Waffenart bleibt: Nahkampf tippen und halten (schwerer Hieb, Hochschleudern), Fernkampf halten.
- **Kette über beide Hände** (Grundlage für R3): der nächste Hieb kommt aus der Hand der zuletzt gedrückten Taste und setzt die Kette fort, als Schritt n der Familie dieser Hand. Ein laufender Hieb trifft mit seiner Waffe zu Ende; der Wechsel greift beim nächsten Hieb. Die Belohnung für den Handwechsel kommt mit 2.3.
- **Zwei Fernkampfwaffen in 2.1:** es feuert die Waffe der zuletzt gedrückten Taste, jede mit ihrer eigenen Abklingzeit. Unabhängiges Feuern beider Waffen zugleich baut 2.2 (dafür braucht es zwei Mündungen im Bild).
- **Fähigkeiten:** Tasten 1 und 2 gehören der rechten Hand, 3 und 4 der linken (R1). Jede Fähigkeit rechnet mit der Waffe ihrer Hand (`CompiledAbility.hand`).

## 5. Die Faust (gebaut in 2.1)

- Familie `fist` (`FIST_BASE` in `src/data/weapons.ts`): kein Fund und nie im Lager; `buildKit` setzt sie in jede leere Hand. Ein Bau ganz ohne Waffen kämpft mit zwei Fäusten.
- **Werte:** Treffer 8, Kette 1,4 s (Klinge 10 und 1,6 s), Haltung x1,2, Wucht (`WEAPON_BASE.fist`). Kurze Hiebe mit etwas mehr Wucht als die Klinge (`MOVE_SETS.fist`). Damit liegt die Faust knapp unter der Klinge (`kitPower`, Test).
- **Stärke aus den Armen (R2):** Treffer und Fähigkeiten der Faust nehmen den Faktor des Arm-Teils (Stufe, Güte, Rang wie jede Waffe heute, `itemFactor`); ohne Arm-Teil schlägt die Faust des Rahmens (`FIST_FRAME`: Stufe 1, Güte 50). Nichts Neues auf Stufe, Güte oder Rang: die Faust liest nur den fertigen Faktor.
- **Vier Fähigkeiten**, alle Wucht, aus bestehenden Ausführern: Raketenstoss (Stoss), Bodenschlag (Fläche, Erschütterung), Schockballen (Geschoss, geht durch), Faustwirbel (Wirbel). Rechte Faust die ersten zwei, linke Faust die nächsten zwei; eine einzelne Faust trägt die ersten zwei. Bild und Klang: Farben und Tonhöhe in `src/render/abilityfx.ts`, die Formen der vorhandenen Arten.
- **Schredderfaust:** bleibt Signatur mit ihren zwei festen Boss-Fähigkeiten und eigenen Werten; dass sie zur Familie Faust zählt, wird mit der Meisterschaft je Familie in Paket 3 wichtig und dort eingetragen.

## 6. Fähigkeiten je Familie in Paket 2

**Jede der fünf Familien trägt in Paket 2 vier Fähigkeiten** (Rahmen der Demo: 3 bis 4). Klinge, Hammer, Pulsgewehr und Schrotarm haben schon vier, die Faust bekommt vier. Grund: zwei gleiche Waffen sollen vier verschiedene Fähigkeiten tragen können (R5, «zwei Hämmer, vier Hammer-Fähigkeiten»); mit drei hätte der Bau «Faust und Faust» eine doppelte oder leere Taste. Bis die Werkbank die Wahl trägt (Paket 3), gilt: ein Fund bringt seine zwei Fähigkeiten mit; trägt die zweite Hand eine Fähigkeit, die die erste schon hat, nimmt sie die nächste freie der Familie. Der Baum und die Freischaltung von Fähigkeit 3 und 4 über die Meisterschaft kommen in Teil 3.3.

## 7. Plan für Teil 2.2 und 2.3

- **2.2 Bild und Bedienung:** gespiegelte Sätze wie in Abschnitt 2, Hammer einhändig (Haltungsklasse `1h` mit eigenem Gewicht statt `2h`; dann fällt `melee:2h` als eigener Satz weg und der teuerste Fall wird billiger), Satz `ranged:dual`, zwei Mündungen und unabhängiges Feuern, Hand-Tasten zeigen das Bild ihrer Waffe, Touch ohne neue Bedienfläche, Hangar und Feldtausch mit Wahl der Hand. Die Figur zeigt bis dahin die erste Nahkampfwaffe in der rechten und die erste Fernkampfwaffe in der linken Hand; eine leere Hand ist im Bild noch leer.
- **2.3 Kette und Abgleich:** Belohnung für den Handwechsel (ein Wert in `balance.ts`), Ladung nach R4 (normale Schüsse laden wenig, geladener schwerer Hieb entlädt), ein Gegner einer bestehenden Art mit zwei Nahkampfwaffen, Bot mit fünf Bauten, Werte in `docs/BALANCE.md`.

## 8. Spielen und prüfen

- `?play&hands=blade,blade`, `?play&hands=fist,fist`, `?play&hands=pulse,scatter`: ein frischer Stand mit diesen Waffen (rechte Hand zuerst, `fist` = leer), der nie gespeichert wird.
- Tests: `tests/unit/hands.test.ts` (Kit, Kampf je Bau, Umzug in `save.test.ts`), Browser-Test in `tests/e2e/hands.spec.ts`.

## 9. Zweite Sicht (Kampfgefühl, Technik, Ausbaufähigkeit)

Geprüft am 21.12.2026 von einer zweiten Sitzung, die nur Entwurf und Code las (15 Befunde). Was daraus wurde:

**In 2.1 behoben**
- Auto-Feuer am Handy drückte die Taste der linken Hand auch, wenn sie Faust oder Klinge trug (jeder Hieb wurde schwer). Jetzt nur die Taste einer Hand mit Fernkampfwaffe (`src/game/touchaim.ts`).
- Halten galt für beide Nahkampftasten zusammen (rechts halten und links tippen gab sofort den schweren Hieb). Halten und Loslassen zählen jetzt nur für die Hand des letzten Drucks, ein Handwechsel setzt das Halten zurück (Test).
- Zwei Fernkampfwaffen hatten keinen Abriss: der Abriss-Finisher geht jetzt auch ohne Nahkampfwaffe (Leitsatz; Test).
- Ein Fund ersetzte immer die Stammhand: er geht jetzt in die Hand mit derselben Art, sonst in eine leere Hand, sonst in die Stammhand (`targetSlot`, auch für die Vergleichskarte; Test).
- Feldtausch setzt die Abklingzeit der ruhenden Fernkampfwaffe zurück; der Umzug prüft alte Schlüssel mit `Object.hasOwn`.

**Für 2.2 (Bild und Bedienung)**
- Zwei Fernkampfwaffen brauchen den Zustand je Waffe (`fireCd`, Streuung, Rückstoss, Mündung) in einem Feld `guns[2]`; die Zwischenform `gunCdRest` fällt dann weg. Bis dahin erbt die zweite Waffe beim Wechsel Streuung und Rückstoss.
- HUD und Touch zeigen für die Taste `attack` fest das Nahkampf-Zeichen; bei `?hands=pulse,scatter` ist das falsch.
- Bei zwei Nahkampfwaffen sollen die Aktionen beider Hände vor dem ersten Raum gebacken sein, sonst zeigt der erste linke Hieb den Ersatzkörper.

**Für 2.3 (Kette und Abgleich)**
- Der Puffer kennt nur einen Druck: zwei schnelle Drücke rechts und links in einem Hieb ergeben einen Hieb der zuletzt gedrückten Hand. Für die Belohnung des Handwechsels einen Puffer je Hand führen.
- Die Belohnung darf nicht in `meleePress` auf `pendHand !== mHand` prüfen (der Wechsel geschieht schon in `useHand`): ein Merker in `useHand` setzen.
- `kitPower`, Bot und Simulation lesen `Kit.melee` und `Kit.gun` (eine Hand je Art); für die fünf Bauten über `Kit.hands` rechnen und den Bot Rollen in Hand-Tasten übersetzen lassen (die Umkehrung von `routeHands`).
- Zwei Fernkampfwaffen laden heute nur über Perfekt-Ausweichen und Regeneration: R4 (normale Schüsse laden wenig) ist für sie Pflicht.
- Fähigkeitswerte der Faust gegen die anderen Familien erst nach der Simulation der fünf Bauten festlegen (Faustwirbel und Schockballen wirken günstig).

## 10. Teil 2.2 gebaut (21.12.2026)

Entscheide und Annahmen in `docs/DECISIONS.md` (E-076), Messungen in `docs/ROADMAP.md` (Abschnitt «Teil 2.2»).

- **Bild:** zwei Hände im Aussehen (`handR`, `handL`), je Hand ein Haltungssatz (`stanceOf`), gespiegelt beim Backen (`@L`, `@R`, `mirrorPosed`), `ranged:dual` für zwei Fernkampfwaffen, Hammer einhändig mit den Sätzen der Klinge, die leere Hand als runde Faust des Arm-Teils. Puppe im Hangar zeigt beide Hände.
- **Kampf:** Zustand je Fernkampfwaffe (`gunCd`, `gunBloom`), `fireMask`, beide zugleich mit `DUAL_FIRE`; die Zwischenform `gunCdRest` ist weg. Der Bau von heute bleibt bildpunktgleich (Simulation gleich).
- **Bedienung:** Hand-Zeichen in HUD und Touch (behebt das falsche Zeichen bei `?hands=pulse,scatter`), Ladungsring am Knopf der Fernkampfhand, Zielhilfe auch für eine Fernkampfwaffe rechts; Hangar mit zwei Hand-Zeilen, «Rechte Hand», «Linke Hand», «Hand leeren»; Feldtausch-Karte mit beiden Händen. Der Hangar stösst das Backen an (Befund der zweiten Sicht: beide Hände vor dem ersten Raum).
- **Abnahme-Browser-Test** (`tests/e2e/flow.spec.ts`, Bosssieg): die Figur des Bots nimmt dort keinen Schaden mehr (wie `?safe`), Spielzeit in kleineren Schritten; ein verlorener Kampf kam nie bei «gewonnen» an.

**Offen für 2.3:** `kitPower`, Bot, Simulation und die Waffenzeilen der Vergleichskarte lesen weiter `Kit.melee` und `Kit.gun` (je Art die erste Hand); `DUAL_FIRE.rate` mit den fünf Bauten prüfen; der Abriss bei zwei Fernkampfwaffen liegt auf der Taste Interagieren.

## 11. Teil 2.3 gebaut (21.12.2026)

Entscheide und Annahmen in `docs/DECISIONS.md` (E-078), Werte in `docs/BALANCE.md` (Abschnitt «Fünf Bauten») und `docs/ROADMAP.md` (Abschnitt «Teil 2.3»).

- **Kette (R3):** `useHand` setzt den Merker `swapped`, wenn die Kette die Hand wechselt; `stepTempo` gibt dem nächsten Hieb `HAND_SWAP.tempo` (0,8) und das Signal `handSwap`. Puffer je Hand: `nextHand` in `routeHands`, verbraucht von `takeNext`, wenn der nächste Hieb bereit ist (Befunde der zweiten Sicht aus Abschnitt 9 erledigt).
- **Ladung (R4):** `Player.shotGain` je Schuss, verbucht beim ersten Treffer (`CS_SHOT`); `chargeHeavy` beim Loslassen eines voll aufgezogenen schweren Hiebs; `unitCost` hält GELADEN ohne Fernkampfwaffe bis unter einen Hieb. Werte in `CHARGE_R4`.
- **Gegner:** `DUAL_WEAR` (Schlitzer in Ferrox mit zwei Klingen), Zweitwaffe als Eintrag nach den `wears` (`offhandOf`), fällt mit dem Waffenarm (`offhandDrop`); Bild: `EnemyVariantArt.dual` backt die linke Klinge in den Körper.
- **Bot und Simulation:** `Bot.toHands` und `playAs`, `MissionBot.keepBuild`, `campaign(..., hands)`, `BOT_BUILDS`; die Simulation schreibt die Tabelle der fünf Bauten und zwei Ziele (Faktor, beide Tasten).
- **Offen für Paket 6:** Faktor 1,43 (Pulsgewehr und Schrotarm am langsamsten); beide Tasten im Bau von heute nur 2 % langsamer als der Zyklus.
