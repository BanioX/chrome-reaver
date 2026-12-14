<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->
# Enemies

All enemies of the factory hall. Elites carry an extra trait and take more punishment.

## Enemies

| Enemy | KI | Class | Shield / Armor / Structure | Speed | Attacks | Parts | Description |
|---|---|---|---|---|---|---|---|
| Slasher | melee | normal | 0% / 30% / 70% | 60 | blade, hammer | weapon_r, torso, head | KILN melee unit. Wears a blade (quick double slash) or a hammer (slow overhead smash with a big area). Both can be parried just before they land. |
| Gunner | ranged | normal | 25% / 10% / 70% | 48 | pulse, scatter | weapon_l, back, head | Keeps its distance and strafes. A laser line announces the pulse burst; the scatter arm fires a wide cone. |
| Breaker Drone | ram | normal | 0% / 40% / 60% | 72 | ram | – | Rams in a straight line, announced by a warning line. If it hits a wall, it is stunned for a moment. |
| Shield Guard | guard | tough | 0% / 40% / 50% | 40 | blade | weapon_r, shield_arm, head | Blocks from the front and turns slowly. Attack from behind, stagger it with posture damage or reflect shots into the shield. |
| Kamikaze Puppet | kamikaze | normal | 0% / 0% / 45% | 100 | blast | charge | Runs in, beeps faster and faster and explodes. Destroyed early, its charge only hurts its own side. |
| Repair Drone | repair | normal | 40% / 0% / 50% | 62 | – | – | Repairs allies with a visible beam and keeps its distance. Take it out first. |

### Slasher

<img src="../img/e_slasher.png" alt="Slasher" width="81" height="135">

KILN melee unit. Wears a blade (quick double slash) or a hammer (slow overhead smash with a big area). Both can be parried just before they land.

### Gunner

<img src="../img/e_gunner.png" alt="Gunner" width="112" height="164">

Keeps its distance and strafes. A laser line announces the pulse burst; the scatter arm fires a wide cone.

### Breaker Drone

<img src="../img/e_ram_drone.png" alt="Breaker Drone" width="84" height="84">

Rams in a straight line, announced by a warning line. If it hits a wall, it is stunned for a moment.

### Shield Guard

<img src="../img/e_shield_guard.png" alt="Shield Guard" width="112" height="164">

Blocks from the front and turns slowly. Attack from behind, stagger it with posture damage or reflect shots into the shield.

### Kamikaze Puppet

<img src="../img/e_kamikaze.png" alt="Kamikaze Puppet" width="84" height="100">

Runs in, beeps faster and faster and explodes. Destroyed early, its charge only hurts its own side.

### Repair Drone

<img src="../img/e_repair_drone.png" alt="Repair Drone" width="57" height="162">

Repairs allies with a visible beam and keeps its distance. Take it out first.

### Training Target

<img src="../img/e_dummy.png" alt="Training Target" width="100" height="136">

Stands still and takes a lot.

## Bosses

| Boss | Health | Armor | Phases | Attacks | Credits | Scrap |
|---|---|---|---|---|---|---|
| Gate Warden | 4200 | 35% | 3 | charge, aimed, summon, slam, mines, dashChain, beam, lanes, shieldUp, spiral, laserGrid, nova, rain, teleport, sweep, ring, grab | 300 | 40 |

### Gate Warden

<img src="../img/b_b_warden.png" alt="Gate Warden" width="224" height="264">

Placeholder boss of the test arena. Uses every attack kind of the boss engine.

## Test arena

| Arena | Size (tiles) | Cover | Pillars | Spawn points |
|---|---|---|---|---|
| test_hall | 40 × 32 | 9 | yes | 10 |

| Wave | Enemies | Elite chance |
|---|---|---|
| 1 | 3 × Slasher, 2 × Gunner | 0% |
| 2 | 3 × Slasher, 2 × Breaker Drone, 2 × Kamikaze Puppet | 0% |
| 3 | 3 × Gunner, 1 × Shield Guard, 1 × Repair Drone | 10% |
| 4 | 1 × Shield Guard, 4 × Slasher, 2 × Gunner, 2 × Kamikaze Puppet, 1 × Repair Drone | 15% |
| Boss | 1 × Gate Warden | – |

