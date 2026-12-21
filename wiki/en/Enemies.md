<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->
# Enemies

All enemies of the factory hall. Elites carry an extra trait and take more punishment.

## Enemies

| Enemy | KI | Class | Shield / Armor / Structure | Speed | Attacks | Parts | Description |
|---|---|---|---|---|---|---|---|
| Slasher | melee | normal | 0% / 30% / 70% | 60 | blade, hammer | weapon_r, torso, head | KILN melee unit. Wears a blade (quick double slash), a hammer (slow overhead smash with a big area) or two blades (a flurry of four slashes). Every slash can be parried just before it lands. Tear off the weapon arm and both blades are yours. |
| Gunner | ranged | normal | 25% / 10% / 70% | 48 | pulse, scatter | weapon_l, back, head | Keeps its distance and strafes. A laser line announces the pulse burst; the scatter arm fires a wide cone. |
| Breaker Drone | ram | normal | 0% / 40% / 60% | 72 | ram | – | Rams in a straight line, announced by a warning line. If it hits a wall, it is stunned for a moment. |
| Shield Guard | guard | tough | 0% / 40% / 50% | 40 | blade | weapon_r, shield_arm, head | Blocks from the front and turns slowly. Attack from behind, stagger it with posture damage or reflect shots into the shield. |
| Kamikaze Puppet | kamikaze | normal | 0% / 0% / 45% | 100 | blast | charge | Runs in, beeps faster and faster and explodes. Destroyed early, its charge only hurts its own side. |
| Repair Drone | repair | normal | 40% / 0% / 50% | 62 | – | – | Repairs allies with a visible beam and keeps its distance. Take it out first. |

### Slasher

<img src="../img/e_slasher.png" alt="Slasher" width="112" height="170">

KILN melee unit. Wears a blade (quick double slash), a hammer (slow overhead smash with a big area) or two blades (a flurry of four slashes). Every slash can be parried just before it lands. Tear off the weapon arm and both blades are yours.

### Gunner

<img src="../img/e_gunner.png" alt="Gunner" width="128" height="152">

Keeps its distance and strafes. A laser line announces the pulse burst; the scatter arm fires a wide cone.

### Breaker Drone

<img src="../img/e_ram_drone.png" alt="Breaker Drone" width="120" height="108">

Rams in a straight line, announced by a warning line. If it hits a wall, it is stunned for a moment.

### Shield Guard

<img src="../img/e_shield_guard.png" alt="Shield Guard" width="128" height="172">

Blocks from the front and turns slowly. Attack from behind, stagger it with posture damage or reflect shots into the shield.

### Kamikaze Puppet

<img src="../img/e_kamikaze.png" alt="Kamikaze Puppet" width="88" height="148">

Runs in, beeps faster and faster and explodes. Destroyed early, its charge only hurts its own side.

### Repair Drone

<img src="../img/e_repair_drone.png" alt="Repair Drone" width="141" height="144">

Repairs allies with a visible beam and keeps its distance. Take it out first.

### Training Target



Stands still and takes a lot.

## Elite properties

| Elite property | Effect |
|---|---|
| Shielded | Extra shield that recharges quickly. |
| Exploding | Explodes on death after a short warning inside the marked radius. |
| Accelerated | Winds up faster and moves faster. |

## Bosses

| Boss | Shield / Armor / Structure | Phases from | Attacks per phase | Weak points | Signature |
|---|---|---|---|---|---|
| Mahlwerk | 6% / 14% / 80% | 100% / 66% / 33% | P1: Claw sweep, Scrap lob, Belt surge, Maelstrom; P2: Intake, Scrap drones, Wall charge, Scrap lob, Claw sweep, Maelstrom; P3: Shrapnel fan, Belt rush, Headbutt, Scrap lob, Fist slam | Claw, Hopper, Shredder Fist | Shredder Fist |

| Attack | Telegraph | Damage | Needs |
|---|---|---|---|
| Claw sweep | 0.95 s | 20 | Claw |
| Scrap lob | 1.15 s | 15 | – |
| Belt surge | 1 s | – | – |
| Maelstrom | 1.1 s | Whirl | – |
| Intake | 1 s | 7 / 0.3 s | Hopper |
| Scrap drones | 0.9 s | – | Hopper |
| Wall charge | 1.05 s | 26 | – |
| Shrapnel fan | 0.75 s | 8 | – |
| Belt rush | 1 s | – | – |
| Headbutt | 0.8 s | 24 | – |
| Fist slam | 1 s | 26 | Shredder Fist |

| Weak point | Posture | more per stagger |
|---|---|---|
| Claw | 150 | 30% |
| Hopper | 190 | 30% |
| Shredder Fist | 170 | 30% |

Phases at 100, 66 and 33 % structure, none is skipped. Stagger 4 s. Phase 1: Hopper open. The belts turn. Phase 2: Emergency mode. The fist is exposed.

### Mahlwerk

<img src="../img/b_mahlwerk.png" alt="Mahlwerk" width="296" height="280">

A KILN recycler on two treads with a grinder mouth in front. It waits in the Shredder Hall, where conveyor belts drag everything to the grinder at the back wall. Claw (left shoulder) and hopper (back) are free weak points: hits there fill their posture; when one breaks, it staggers and that part can be torn off. At one third you tear off its Shredder Fist, the signature, and finish it with it.

