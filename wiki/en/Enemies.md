<!-- Automatisch erzeugt aus den Spieldaten (npm run wiki). Nicht von Hand bearbeiten. -->
# Enemies

All enemies of the factory hall. Elites carry an extra trait and take more punishment.

## Enemies

| Enemy | KI | Health | Speed | Armor | Attacks | Credits | Description |
|---|---|---|---|---|---|---|---|
| Swarm Drone | swarm | 12 | 88 | 0% | melee | 1 | Small flying drone that comes in groups. |
| Slasher | melee | 34 | 50 | 0% | melee | 2 | Melee droid with blade arms. |
| Gunner | ranged | 30 | 42 | 0% | shot | 3 | Keeps its distance and fires bursts. |
| Sniper | sniper | 26 | 34 | 0% | laser | 4 | Aims long, hits hard. The laser gives it away. |
| Bomber | bomber | 18 | 96 | 0% | explode | 2 | Rushes in and blows itself up. Dodge in time. |
| Shield Guard | shield | 70 | 38 | 0% | melee | 5 | Blocks from the front. Attack from behind or with heavy strikes. |
| Walker | mech | 260 | 30 | 35% | burst, slam | 18 | Heavy biped with armor and a stomp attack. |
| Relay | relay | 60 | 0 | 0% | – | 6 | Fixed pillar that feeds shields. |
| Training Target | dummy | 999999 | 0 | 0% | – | 0 | Stands still and takes a lot. |

### Swarm Drone

<img src="../img/e_drone.png" alt="Swarm Drone" width="84" height="84">

Small flying drone that comes in groups.

### Slasher

<img src="../img/e_slasher.png" alt="Slasher" width="81" height="135">

Melee droid with blade arms.

### Gunner

<img src="../img/e_gunner.png" alt="Gunner" width="112" height="164">

Keeps its distance and fires bursts.

### Sniper

<img src="../img/e_sniper.png" alt="Sniper" width="92" height="112">

Aims long, hits hard. The laser gives it away.

### Bomber

<img src="../img/e_bomber.png" alt="Bomber" width="84" height="100">

Rushes in and blows itself up. Dodge in time.

### Shield Guard

<img src="../img/e_shieldguard.png" alt="Shield Guard" width="112" height="164">

Blocks from the front. Attack from behind or with heavy strikes.

### Walker

<img src="../img/e_mech.png" alt="Walker" width="126" height="165">

Heavy biped with armor and a stomp attack.

### Relay

<img src="../img/e_pylon.png" alt="Relay" width="57" height="162">

Fixed pillar that feeds shields.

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
| 1 | 4 × Slasher, 6 × Swarm Drone | 0% |
| 2 | 4 × Slasher, 3 × Gunner, 2 × Bomber | 0% |
| 3 | 10 × Swarm Drone, 2 × Shield Guard, 2 × Sniper | 10% |
| 4 | 1 × Walker, 1 × Relay, 5 × Slasher, 3 × Gunner | 15% |
| Boss | 1 × Gate Warden | – |

