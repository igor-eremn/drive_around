# drive_around — Project Documentation

A 3D city traffic simulation built to visualize pathfinding algorithms. Cars ("agents")
drive around a tile-based city; the simulation runs authoritatively on a Go backend and is
rendered in the browser with React + Three.js. The long-term feature plan lives in
[ROADMAP.md](ROADMAP.md).

## Repository layout

This is a superproject with two git **submodules** (see `.gitmodules`):

```
drive_around/
├── backend/    # Go — authoritative simulation + WebSocket server (submodule)
├── frontend/   # React + TypeScript + Vite + react-three-fiber (submodule)
├── ROADMAP.md
└── DOCUMENTATION.md
```

Clone with `git clone --recurse-submodules`, or run
`git submodule update --init` after a plain clone.

## Running

```bash
# backend — serves ws://localhost:8080/ws
cd backend && go run .

# frontend — http://localhost:5173
cd frontend && npm install && npm run dev
```

The frontend reads `VITE_BACKEND_WS_URL` (defaults to `ws://localhost:8080/ws`).

## Architecture

```
┌───────────────────────────── backend (Go) ─────────────────────────────┐
│  main.go                                                               │
│    ├─ comms.NewSimulation(TestGrid, InitialAgents)   simulation.go     │
│    ├─ comms.NewHub()  — client registry + broadcast  hub.go            │
│    ├─ ticker          — fixed-rate sim stepping      ticker.go         │
│    └─ /ws handler     — protocol + control messages  websocket.go      │
└────────────────────────────────┬────────────────────────────────────---┘
                                 │ JSON envelopes over WebSocket
┌────────────────────────────────▼──────────── frontend (React) ─────────┐
│  CommsProvider (src/comms/)  — socket, reconnect, control API          │
│    └─ useAppStore (zustand)  — grid + agents state                     │
│         ├─ MapTiles.tsx      — instanced tiles + road markings         │
│         ├─ AgentLayer.tsx    — car models + movement interpolation     │
│         └─ panels/           — status log + tick/pause/restart UI      │
└─────────────────────────────────────────────────────────────────────---┘
```

The backend is authoritative: it owns the grid and agent positions and steps the world at
a configurable tick rate (1–50 Hz, default 2). The frontend never simulates — it only
interpolates between received positions to make motion smooth.

## Backend

All simulation code lives in `backend/internal/comms/`.

### World model (`hub.go`, `map.go`, `intersection.go`)

- `Tile{Type, Dir, Bridge}` — `Type` ∈ `road | house | empty | intersection | water`;
  `Dir` is a `RoadDir`; `Bridge` marks road tiles crossing water.
- `RoadDir` — 8 values. Cardinals (`N/S/E/W`) mean "leave this tile in that direction".
  Diagonals (`NE/NW/SE/SW`) are **corner tiles** carrying two flows; the exit is chosen
  from how the car *entered* (arriving heading W on a SW tile → exit S), and targets
  must be lanes running exactly the way the car would move, which structurally prevents
  crossing into opposite-direction lanes — including on multi-lane loops.
- **Lane changes** — purposeful, not random: a blocked car overtakes into the
  adjacent same-direction lane, preferring the driver's **left** (passing lane), and
  unobstructed cars occasionally merge back toward the **right** (keep-right
  discipline). The same-direction requirement means dividers are never crossed.
- **Speeds** — every third car is fast (`Agent.Speed = 2`) and takes two steps per
  tick while on highway tiles, overtaking slower traffic.
- **Ramps** — `Tile.Ramp` marks a fork: cars on that tile sometimes leave their lane
  toward the ramp direction. Each ramp is a diagonal **staircase of corner tiles**
  (the frontend rounds corners, so cars sweep through it like a curved slip road),
  ending in one cardinal tile that merges into the destination lane. Corner tiles
  may chain because target checks use `dirMatches` (a corner counts as carrying
  both of its component flows).
- `Grid{Width, Height, Tiles[][]}` — y is the row index (down), x the column (right).
- Lane convention everywhere: horizontal road pair = top row W / bottom row E;
  vertical pair = left col S / right col N (right-hand traffic).
- `CityMap()` (`map.go`) — the current 200×200 city: a **4-lane one-way ring highway**
  (rings 1–4, clockwise, no lights; one-way because on a concentric two-direction ring
  the outer direction can never reach the city without crossing oncoming lanes),
  **exit/entry ramps** across the gap connecting the highway's inner lane to the city
  perimeter, a **river** (every crossing road becomes a bridge), and internal roads
  every 24 tiles → 36 four-way + 24 T intersections. ~150 agents spread over all
  lanes. `TestGrid()` keeps the old 20×20 loop map.
- **Buildings** — city blocks are filled procedurally (deterministic seed): buildings on
  a coarse lattice with a one-tile sidewalk gap around roads, footprints 1×1 / 2×1 /
  1×2 / 2×2, floors increasing toward the map center (downtown), three facade kinds.
  `Building{X, Y, W, D, Floors, Kind}` occupies `house` tiles and is served once via
  `buildings.init`.

**Intersections** (`intersection.go`) — every road crossing is a 2×2 tile box
(`TileIntersection`). Traffic inside the box circulates counter-clockwise over the ring
SW→SE→NE→NW, so right turns are immediate and left turns cross the box, like real
right-hand traffic. When a car enters on green it picks a random legal exit arm (no
U-turns) and follows the precomputed cell route through the box.

**Traffic lights** — every intersection with ≥3 arms runs a light; phases are a pure
function of the tick counter (`EW green 14 ticks → all-red 3 → NS green 14 → all-red 3`),
staggered per intersection id. A car may enter the box only if its approach axis is green
*and* the box holds fewer than 3 cars (a full 4-tile ring is the only way the circulation
can deadlock, so capping at 3 makes gridlock impossible). Cars already inside the box
always continue regardless of the light.

**Left-turn yield** — straight-through traffic has priority: a left turn (which crosses
the oncoming flow) is only started when no car is at or just before the opposite
approach; otherwise the car waits at the stop line for a gap (and may re-plan a
different exit next tick).

### Simulation (`simulation.go`, `coord_map.go`)

`Simulation` holds grid + agents + intersections behind a mutex, plus an immutable
initial snapshot for `Restart()`. Each `Step()`:

1. Rebuilds the `CoordMap` (per-cell drivable flag + agent occupancy).
2. For each agent, in order:
   - if it has a planned intersection route, advance along it (queueing if the next
     cell is occupied);
   - otherwise follow its tile's `Dir`; if the target cell is an intersection box,
     apply the light/occupancy checks and plan a route; else move only onto an
     unoccupied road tile — cars queue behind each other automatically.
3. Increments the tick counter (which also advances every light phase).

`simulation_test.go` covers the invariants: map shape (4 four-way + 8 T), no
collisions/off-road agents over 2000 ticks, and red-light entry blocking.

### Ticker & protocol (`ticker.go`, `websocket.go`)

A ticker goroutine calls `Step()` at the current rate and broadcasts results through the
hub. Messages are JSON envelopes `{ "type": string, "data": any }`.

| Direction | Type | Payload |
|---|---|---|
| client → server | `grid.request` | — (sent on connect; server replies with the 4 init messages) |
| client → server | `simulation.set_tick_rate` | `{tickRateHz: 1..50}` |
| client → server | `simulation.pause` / `resume` / `restart` | — |
| client → server | `ping` | — |
| server → client | `simulation.init` | `{tickRateHz, paused}` (also re-broadcast after any control change) |
| server → client | `grid.init` | `Grid` |
| server → client | `agents.init` / `agents.update` | `Agent[]` (`{id, x, y}`) |
| server → client | `coordmap.init` | `CoordMap` (not re-broadcast per tick — too large at 200×200 and unused by the frontend; `coordmap.update` only follows a restart) |
| server → client | `lights.init` / `lights.update` | `LightState[]` (`{id, x, y, green: "EW"\|"NS"\|"none", arms}`; `x,y` = box origin) |
| server → client | `buildings.init` | `Building[]` (`{x, y, w, d, floors, kind}`) |
| server → client | `server.tick` | `{tick}` |
| server → client | `simulation.error` | `{message}` |

## Frontend

### State & comms

- `src/comms/CommsProvider.tsx` — owns the WebSocket: connect/reconnect with retry
  counter, sends `grid.request` on open, dispatches incoming envelopes into the store,
  exposes control functions (`setTickRate`, `pauseSimulation`, …) via `useComms()`.
- `src/store/useAppStore.ts` — zustand store with `grid` and `agents`.
- `src/store/grid.ts` — TS mirror of the backend tile types (payloads map 1:1).

### Rendering (`src/components/r3f/`)

Coordinate conventions:

- `mapGeometry.ts` maps grid `(x, y)` → world `(x, z)` centered on the origin; world **y**
  is up; tile tops sit at `y = TILE_HEIGHT`.
- Heading: `rotation.y = 0` faces North (−Z); angles step −π/4 clockwise
  (N=0, E=−π/2, S=π, W=+π/2).

`MapTiles.tsx` — everything is instanced (one draw call per kind):

- Grass in a two-tone checker; asphalt boxes for roads; small wall+roof buildings on
  `house` tiles.
- Road markings are flat planes floating just above the asphalt: **white edge lines** on
  every road/non-road border, a **yellow dashed center divider** on edges between two
  lanes with opposite directions (detected from neighboring tile dirs), and faint
  direction arrows every third tile on straight lanes.

`BuildingsLayer.tsx` — all buildings are merged into a handful of static meshes (one
per facade kind + one for roofs). Facade and roof textures are generated on a canvas
(window grid with some lit windows); box UVs are scaled per building so windows stay
square. Tall buildings get set-back tiers (up to three stacked blocks), each capped
with a roof slab.

`AgentLayer.tsx` — smooth movement over discrete backend ticks. There are four
vehicle kinds — sedan, SUV, pickup, semi truck — chosen per agent id (40/30/20/10%
mix); each kind's parts are `InstancedMesh`es sized to its population, with
per-instance tinting on the painted parts. Clicking any vehicle selects it and locks
the top-down camera on it. Per-frame positions/headings are published to
`agentVisuals` (a plain module-level map) for the follow camera.

Movement uses **timestamped entity interpolation**: each incoming tile position gets a
timestamp exactly one tick after the previous waypoint, and the car renders a fixed
delay (1.35 ticks) behind the newest one, moving at constant speed through the timed
polyline. Tick-rate changes only change that speed — WebSocket jitter never causes
speed oscillation. When a car resumes after being parked (red light, yield, jam), the
stale last timestamp is bumped to the current render time first — otherwise the new
segment would span the whole idle period and the car would visibly jump most of a
tile on pull-away. Path shaping on top of that:

- Each car keeps a **waypoint queue** of received tile-center positions and travels along
  that polyline at `tileSize × tickRate` per second. Speed adapts ±(0.5–2.5×) to the
  amount of queued path, so tick jitter doesn't cause stop-and-go.
- Corners are rounded with a **quadratic bézier** blend (radius 0.45 tiles) around each
  interior waypoint; the car's heading is the curve's **tangent**, so it sweeps through a
  90° turn in one continuous arc instead of snapping in 45° steps.
- A jump of more than 1.25 tiles (restart/teleport) resets the path and snaps the car,
  seeding its heading from the tile direction.
- Cars are low-poly models (body, glass cabin, 4 wheels, head/tail lights) with a color
  assigned per agent id.

`TrafficLightLayer.tsx` — four `InstancedMesh`es (pole, head, red lamp, green lamp);
lamp on/off is per-instance color, so the whole city of lights is four draw calls.

### Camera (`CameraRig.tsx`)

- **Free** — city-builder controls: drag pans, scroll/pinch zooms, WASD/arrows pan,
  Q/E rotate, R/F zoom; focus clamped to the map, never below the horizon.
- **Top** — locked directly above the selected car, looking straight down.
- **Dynamic** — third-person chase camera behind the car's tail.
  Follow modes read `agentVisuals` each frame with exponential smoothing; R/F adjusts
  follow distance; returning to free keeps the view centered on the car.

### Panels

`AgentPanel` (left, always visible) — lists every agent; clicking one (in the list or
in the world) selects it and locks the Top camera on it; the detail view has the
camera mode switch (Free / Top / Dynamic).
`ControlsPanel` (right) — socket status, tick-rate input, pause/resume/restart.

### Performance notes

- The comms layer keeps **no per-message React state and never console.logs
  payloads** — both used to run per tick, which re-rendered the whole app several
  times a tick and leaked memory (Chrome retains logged objects).
- Tiles, cars, traffic lights are instanced; buildings are merged static meshes.
- `coordmap.update` is not broadcast per tick (huge at 200×200, unused by the client).

## Development history

Each incremental change is logged in `backend/extractions/` and `frontend/extractions/`.
Chronological summary:

1. **Setup** — Go module, WebSocket hub, Vite/React/R3F scaffold, first grid render.
2. **Tick system** — fixed-rate simulation loop broadcasting to clients.
3. **Initial agent** — first backend-owned agent rendered on the map.
4. **Coord map layer** — per-cell road/occupancy grids for movement checks.
5. **Agent tick movement** — agents step per tick.
6. **Uniform random path choice** — early random movement (later replaced by tile dirs).
7. **Simulation init + tick rate** — `simulation.init` state message, configurable rate.
8. **Frontend tick-rate control** — UI to set the rate.
9. **Pause / resume / restart** — simulation controls with initial-state snapshot.
10. **20×20 map + tile direction** — direction-carrying tiles; the loop map.
11. **Lane-locked movement** — movement fully driven by tile dirs.
12. **Numeric code map** — map authored as a 0–8 int grid.
13. **Removed agent dir + lane loop fix** — direction lives only on tiles.
14. **Corner patch + turn visibility** — corner handling fixes.
15. **Diagonal corner directions** — NE/NW/SE/SW corner tiles with two-candidate exits.
16. **Inner-loop corner fix + bidirectional agents** — both lanes populated and looping.
17. *(frontend)* **Smooth movement** — client-side interpolation between ticks; later
    superseded by the waypoint-path system with rounded corners described above.
