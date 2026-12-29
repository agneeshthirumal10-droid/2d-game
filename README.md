# HARBOUR CRANE (G0775)

A polished 2D HTML5 Canvas & JavaScript vehicle simulation game featuring realistic pendulum cargo physics, stability monitoring, moving harbour hazards, two playable levels, a full menu system, synthesized Web Audio SFX, and persistent progression via `localStorage`.

**Version:** `2.0.0` (Final Release)

## Features

- **Detailed Harbour Environment**: Animated blue-hour water, drifting clouds, gliding gulls, distant & moored cargo vessels, terminal warehouse, control tower, shipping container stacks, safety barriers, signage, crane rails, and warm industrial floodlighting.
- **Articulated Crane Vehicle**: Detailed mobile harbour crane with telescopic boom, hydraulic lift cylinder, rotating pulley sheave, glowing operator cabin, rotating heavy-tread tires, exhaust puffs, and brake-light glow.
- **Responsive Controls & Physics**:
  - Acceleration, rolling deceleration, active opposite-direction braking, and `SHIFT` precision mode.
  - Fixed-substep (`120 Hz`) damped pendulum physics engine reacting to crane motion, cargo weight, cable length, and coastal wind gusts.
- **Stability Monitoring**: Real-time `0–100%` stability meter (`STABLE` green / `MODERATE` yellow / `DANGER` red), warning messages, careful transport bonus (`+10 pts`), and critical failure drop.
- **Two Playable Levels**:
  - **Level 1 — Harbour Crane Training**: 7-step interactive tutorial, 2 containers, 2 delivery zones, highlighted targets, no moving hazards.
  - **Level 2 — Harbour Crane Challenge** (unlocked after completing Level 1): 3 containers, 3 delivery zones, 2 patrolling forklifts, moving overhead gantry beam, restricted dock zone, oscillating coastal wind gusts, `02:00` countdown timer, and `3` lives.
- **Complete Menu & HUD**: Main menu, level selection, instructions/tutorial, sound ON/OFF toggle, pause menu, clickable `PAUSE`/`RESET` buttons, live objective, score, timer, lives, and victory/game-over screens.
- **Web Audio & Visual Effects**: Synthesized engine hum, hook servo, attach/release clanks, collision impact, delivery chime, background ocean ambience, collision sparks, and delivery bursts.

## Controls

| Key | Action |
| :--- | :--- |
| `A` / `Left Arrow` | Drive crane left |
| `D` / `Right Arrow` | Drive crane right |
| `W` / `Up Arrow` | Raise lifting hook |
| `S` / `Down Arrow` | Lower lifting hook |
| `SPACE` | Attach aligned cargo / Release & deliver inside delivery zone |
| `SHIFT` | Precision low-speed movement & hoisting |
| `ESC` | Pause / Resume |
| `R` | Restart current level |
| `1` / `2` | Switch to Level 1 / Level 2 (when unlocked) |

## Scoring Breakdown

- **Cargo Pickup**: `+50` pts (once per container)
- **Successful Delivery**: `+200` pts (once per container)
- **Perfect Stability Bonus**: `+100` pts (`stability ≥ 90%` & `|swing| ≤ 5°`)
- **Fast Delivery Bonus**: `+50` pts (delivered within `18s` of pickup)
- **Steady Transport Bonus**: `+10` pts (every `2.5s` while smooth & stable)
- **Collision / Hazard Penalty**: `-50` pts (moving forklifts also `-1` life)
- **Critical Instability Drop**: `-75` pts (cargo failure)

Best scores and Level 2 unlock status persist automatically in `localStorage`.

## How to Run

Because the project uses native ES modules (`<script type="module">`), serve it over a local HTTP server rather than opening `index.html` via `file://`:

### Option 1: VS Code Live Server
1. Open this folder in Visual Studio Code.
2. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python HTTP Server
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in a desktop browser.

### Option 3: Node.js (`npx serve`)
```bash
npx serve .
```

## Project Structure

```text
harbour crane/
├── index.html                      # App shell and canvas mount
├── style.css                       # Responsive 16:9 desktop viewport layout
├── README.md                       # Complete documentation
├── assets/                         # Asset placeholder folders (audio/data/images)
└── src/
    ├── main.js                     # Entry point bootstrapping Game
    ├── core/
    │   ├── config.js               # Logical resolution, timing caps, palette
    │   ├── game.js                 # rAF loop, clamped dt, resize handling
    │   └── sceneManager.js         # Scene registration & transitions
    ├── entities/
    │   ├── entity.js               # Base Entity class
    │   ├── craneVehicle.js         # Mobile crane, boom, hook, wheels, physics
    │   ├── cargoContainer.js       # Shipping container entity (bounds, labels, status)
    │   ├── cargoZone.js            # Pickup & delivery pad entity
    │   └── forklift.js             # Moving industrial forklift obstacle
    ├── environment/
    │   ├── textures.js             # Cached procedural concrete & hazard patterns
    │   ├── harbourShips.js         # Distant & moored cargo vessels
    │   ├── harbourBuildings.js     # Warehouse, control tower & substation
    │   ├── harbourProps.js         # Containers, barriers, signs, bollards & lights
    │   └── harbourEnvironment.js   # Animated coastal harbour scene composer
    ├── scenes/
    │   ├── baseScene.js            # Base scene interface
    │   └── bootScene.js            # Main playable scene (Levels 1 & 2)
    ├── systems/
    │   ├── inputSystem.js          # Keyboard/pointer input + scroll prevention
    │   ├── renderSystem.js         # DPR-scaled 16:9 canvas renderer
    │   ├── cargoManager.js         # Pickup, delivery, stacking, scoring & alerts
    │   ├── cargoPhysics.js         # 120Hz damped pendulum physics engine
    │   ├── cargoStability.js       # Real-time stability meter, bonuses & failure
    │   ├── collisionSystem.js      # AABB & circular collision detection
    │   ├── trainingTutorial.js     # Level 1 7-step interactive tutorial
    │   ├── windSystem.js           # Oscillating coastal wind gusts
    │   ├── hazardSystem.js         # Forklifts, moving beam, wind streaks & zones
    │   ├── progressionManager.js   # localStorage best scores & level unlocks
    │   ├── audioSystem.js          # Synthesized Web Audio SFX & ambience
    │   └── effectsSystem.js        # Collision sparks & delivery burst particles
    ├── ui/
    │   ├── hud.js                  # Telemetry, stability meter, status & buttons
    │   └── menuSystem.js           # Main menu, level select, pause & end screens
    └── utils/
        ├── logger.js               # Prefixed console logger
        └── math.js                 # Shared clamp, lerp & trig helpers
```

## QA & Verification Summary

- Verified all **32 ES module files** and relative import paths resolve with **0 errors**.
- Fixed duplicate-award flag resets on `CargoContainer` (`pickupAwarded`, `deliveryAwarded`, `attachedAtTime`).
- Fixed `stabilityState` reset and `_wasPointerDown` initialization in `BootScene`.
- Desktop canvas scales cleanly across browser sizes with DPR clamping (`≤ 2×`) and no scrollbars.
