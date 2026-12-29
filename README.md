# HARBOUR CRANE (G0775)

A 2D HTML5 Canvas and JavaScript vehicle simulation game.  
This repository currently contains the **project foundation** (modular architecture, responsive desktop canvas, `requestAnimationFrame` loop, and clamped delta-time handling) without full gameplay yet.

## Project Structure

```text
harbour crane/
├── index.html              # App shell and canvas mount point
├── style.css               # Desktop viewport layout and styling
├── README.md               # Setup instructions and architecture overview
├── assets/                 # Game media and data assets
│   ├── audio/              # Sound effects and ambience (future)
│   ├── data/               # Level/container/config JSON data (future)
│   └── images/             # Sprites and textures (future)
└── src/
    ├── main.js             # JavaScript entry point (bootstraps Game)
    ├── core/
    │   ├── config.js       # Logical resolution, timing caps, color palette
    │   ├── game.js         # Canvas init, rAF loop, delta-time, lifecycle
    │   └── sceneManager.js # Scene registration and transitions
    ├── scenes/
    │   ├── baseScene.js    # Base scene lifecycle interface
    │   └── bootScene.js    # Initial foundation verification scene
    ├── entities/
    │   ├── entity.js         # Base Entity class for vehicles, cranes, cargo
    │   ├── craneVehicle.js   # Reusable harbour crane vehicle (boom, cabin, rotating wheels, hook)
    │   ├── cargoContainer.js # Reusable shipping container entity (weight, bounds, labels, status)
    │   ├── cargoZone.js      # Reusable pickup & delivery target pad entity
    │   └── forklift.js       # Moving industrial forklift obstacle for Level 2
    ├── environment/
    │   ├── textures.js     # Offscreen procedural concrete & hazard patterns
    │   ├── harbourShips.js # Background & moored cargo vessels with smoke
    │   ├── harbourBuildings.js # Warehouse, control tower & substation
    │   ├── harbourProps.js # Containers, barriers, signs, bollards & lighting
    │   └── harbourEnvironment.js # Animated coastal harbour scene composer
    ├── systems/
    │   ├── cargoManager.js   # Manages multiple containers, pickup points & delivery zones
    │   ├── cargoPhysics.js   # Fixed-substep damped pendulum physics engine for cargo swing
    │   ├── cargoStability.js # Continuous cargo stability monitor, warnings, bonuses & failure
    │   ├── collisionSystem.js # AABB & circle collision checks, warnings & penalties
    │   ├── trainingTutorial.js # Level 1 7-step interactive training tutorial
    │   ├── windSystem.js     # Oscillating coastal wind gusts for Level 2
    │   ├── hazardSystem.js   # Forklifts, moving gantry beam, wind streaks & restricted zone
    │   ├── inputSystem.js    # Keyboard and pointer input manager
    │   └── renderSystem.js # Desktop 16:9 fit, DPR scaling, frame clearing
    ├── ui/
    │   └── hud.js          # Minimal telemetry HUD (loop status, FPS, dt)
    └── utils/
        ├── logger.js       # Prefixed console logger
        └── math.js         # Shared math helpers (clamp, lerp, trig)
```

## Getting Started

Because the project uses native ES modules (`<script type="module">`), serve it over HTTP rather than opening `index.html` directly via `file://`.

### Option 1: VS Code Live Server
1. Open this folder in Visual Studio Code.
2. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python HTTP Server
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in a desktop browser.

### Option 3: Node.js (`npx serve`)
```bash
npx serve .
```
Then open the printed local URL in a desktop browser.

## Current Foundation Features

- **Responsive Desktop Canvas**: Fixed `1280×720` logical 16:9 resolution scaled smoothly to fit desktop browser windows with `devicePixelRatio` sharpening (capped at `2×`).
- **Game Loop & Delta-Time**: Dedicated `requestAnimationFrame` loop in `src/core/game.js` with clamped delta-time (`MAX_DELTA_TIME = 0.05s`) to prevent simulation spikes after tab switches.
- **Modular ES-Module Architecture**: Separated folders for `scenes`, `entities`, `systems`, `ui`, `assets`, and `utils`.
- **Telemetry HUD**: Displays live loop heartbeat, FPS, delta-time in milliseconds, and logical resolution.

- **Crane & Hook Controls (Phases 4–10)**:
  - `A` / `Left Arrow` — Move left (smooth acceleration, coast deceleration, active braking on reverse)
  - `D` / `Right Arrow` — Move right
  - `W` / `Up Arrow` — Raise lifting hook (retract cable smoothly)
  - `S` / `Down Arrow` — Lower lifting hook (extend cable smoothly)
  - `SPACE` — Attach aligned cargo (`+50` pts) / release & deliver inside `DELIVERY TARGET B` (`+200` pts, `+100` perfect stability bonus)
  - `SHIFT` — Precision mode (reduced drive and hoist speeds)
  - `R` — Restart crane, cargo, stability, score, and motion state
  - `ESC` — Pause / resume simulation

## Next Steps (Planned)

- Harbour crane and vehicle entities with physics and articulation
- Cargo containers, ships, and dock loading zones
- Gameplay HUD, audio, and mission/level progression
