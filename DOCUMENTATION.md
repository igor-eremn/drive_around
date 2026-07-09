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
│    ├─ comms.CityMap()               procedural map + parking map.go   │
│    ├─ comms.BuildRoadGraph()        static graph + A*      graph.go   │
│    ├─ comms.NewSimulation(...)      trip/movement state simulation.go │
│    ├─ comms.NewHub()  — client registry + broadcast         hub.go    │
│    ├─ ticker          — fixed-rate sim stepping           ticker.go   │
│    └─ /ws handler     — protocol + control messages     websocket.go  │
└────────────────────────────────┬────────────────────────────────────---┘
                                 │ JSON envelopes over WebSocket
┌────────────────────────────────▼──────────── frontend (React) ─────────┐
│  CommsProvider (src/comms/)  — socket, reconnect, control API          │
│    └─ useAppStore (zustand)  — grid + agents state                     │
│         ├─ MapTiles.tsx      — instanced tiles + road/parking markings │
│         ├─ BuildingsLayer.tsx — merged building meshes                 │
│         ├─ AgentLayer.tsx    — car models + movement interpolation     │
│         ├─ RouteLineLayer.tsx — selected car's planned route line      │
│         ├─ ParkingProgressLayer.tsx — dwell progress ring per car      │
│         └─ panels/           — agent list/detail, tick/pause/restart   │
└─────────────────────────────────────────────────────────────────────---┘
```

The backend is authoritative: it owns the grid and agent positions and steps the world at
a configurable tick rate (1–50 Hz, default 2). The frontend never simulates — it only
interpolates between received positions to make motion smooth.

## Backend

All simulation code lives in `backend/internal/comms/`.

### World model (`hub.go`, `map.go`, `intersection.go`)

- `Tile{Type, Dir, Bridge, Ramp, Highway}` — `Type` ∈
  `road | house | empty | intersection | water | parking`; `Dir` is a `RoadDir`;
  `Bridge` marks road tiles crossing water; `Highway` marks fast ring-road tiles.
- `RoadDir` — 8 values. Cardinals (`N/S/E/W`) mean "leave this tile in that direction".
  Diagonals (`NE/NW/SE/SW`) are **corner tiles** carrying two flows; which one is the
  exit depends on where the corner sits in the map (the same Dir value is reused with
  opposite arrival/exit pairings at different corners — see `graph.go`'s
  `resolveCornerExits`), not on the Dir value alone.
- **Ramps** — `Tile.Ramp` marks a fork: an extra edge alongside the tile's normal flow.
  Each ramp is a diagonal **staircase of corner tiles** (the frontend rounds corners, so
  it reads as a curved slip road) connecting the highway's inner lane to the city
  perimeter.
- **Parking** — `TileParking` tiles carry a single `Dir` pointing to the adjacent road
  tile that accesses them (their only edge in the road graph). Spots are **curbside
  runs on the driver's right of every normal lane** (grouped 4–6 with gaps, like
  painted stalls), denser in the edge districts near the map border; expressway lanes
  and tiles near intersections get none.
- **Parks** — `TilePark` tiles are decorative grass (not drivable), scattered as small
  rectangles through the blocks; the frontend grows mini trees on them.
- `Grid{Width, Height, Tiles[][]}` — y is the row index (down), x the column (right).
- Lane convention everywhere: horizontal road pair = top row W / bottom row E;
  vertical pair = left col S / right col N (right-hand traffic).
- `CityMap()` (`map.go`) — the current 200×200 city: a 2-lane perimeter loop, an
  **irregularly spaced internal grid including partial roads** that dead-end into T
  intersections mid-map (so the layout isn't a uniform checkerboard), a **river**
  (rows 95–100, every crossing road becomes a bridge), and a **riverside expressway**
  along the river's north bank (rows 92/93) — the through-city highway. Expressway
  tiles are `Highway`-flagged: cheaper A* edges and fast-car double-stepping, so long
  east-west trips genuinely prefer it. Roads are described as `roadSeg` entries
  (position + span); intersection boxes are computed from actual span overlaps, so a
  partial road automatically ends in a T. 150 agents spawn parked at spread-out spots.
  The old ring-highway/ramp design is gone (the ring made the outer direction
  topologically unable to reach the city; the through-expressway replaces it).
- **Buildings** — procedural (deterministic seed), footprints 2×2 up to 4×3, three
  facade kinds, with strongly varied heights: high-rise **downtown** AND high-rise
  **edge districts** along the map border ("tall houses instead of highway"), lower
  in the mid-ring. `Building{X, Y, W, D, Floors, Kind}` occupies `house` tiles, served
  once via `buildings.init`.

**Intersections** (`intersection.go`) — every road crossing is a 2×2 tile box
(`TileIntersection`). Traffic inside the box circulates counter-clockwise over the ring
SW→SE→NE→NW, so right turns are immediate and left turns cross the box, like real
right-hand traffic. Which exit a car takes is no longer random — it's whatever the
agent's A*-planned path says (see Pathfinding below); the ring geometry (`ring()`,
`entryRingIndex`, `exitRingIndex`) is now shared graph-construction machinery rather
than a per-tick random choice.

**Traffic lights** — every intersection with ≥3 arms runs a light; phases are a pure
function of the tick counter (`EW green 14 ticks → all-red 3 → NS green 14 → all-red 3`),
staggered per intersection id. A car may enter the box only if its approach axis is green
*and* the box holds fewer than 3 cars (a full 4-tile ring is the only way the circulation
can deadlock, so capping at 3 makes gridlock impossible). Cars already inside the box
always continue regardless of the light.

**Left-turn yield** — straight-through traffic has priority: a left turn (which crosses
the oncoming flow — detected by counting consecutive `TileIntersection` cells at the
front of the agent's path) is only started when no car is at or just before the
opposite approach; otherwise the car waits at the stop line for a gap.

### Pathfinding (`graph.go`)

Cars have real destinations now, not an endless loop. Routing uses **A\* search over a
static directed graph of the road network**, built once at `NewSimulation` startup and
reused for every trip for the life of the process (the road layout never changes).

- **Nodes** — every road, intersection-ring, and parking-spot tile.
- **Edges** — the physically legal one-tile moves: straight/corner flow (corner exits
  resolved by `resolveCornerExits`, a fixed-point pass that also treats ramp-fork edges
  as valid predecessors so ramp staircases resolve correctly), ramp forks, intersection
  ring circulation + arm exits, and parking spot entry/exit.
- **Weights** — highway tiles cost `0.4`, everything else costs `1.0`, so A* naturally
  prefers the highway on trips where the detour is actually faster (verified by
  `TestAStarPrefersHighwayForLongTrips`) while still finding the direct route when
  that's cheaper.
- **Heuristic** — Manhattan distance × `0.4` (the cheapest possible edge weight), which
  keeps the search admissible (never overestimates) so A* returns the true shortest
  weighted path, not just *a* path.

Traffic lights and box occupancy are **not** encoded in the graph — those are dynamic
per-tick constraints applied during movement (see below), exactly like before.

### Simulation (`simulation.go`, `coord_map.go`)

Every agent is either **parked** (dwelling at a spot, picking its next trip) or
**driving** (following a precomputed `Path []cell` from A*). `Simulation` holds grid +
agents + intersections + the parking spot list + the road graph behind a mutex, plus an
immutable initial snapshot for `Restart()`. Each `Step()`:

1. For parked agents: count down `ParkTicksLeft`, updating `ParkProgress`. At zero,
   pick a random **free and unreserved** parking spot, reserve it, run A*, and switch
   to driving. Reservations are essential: without them, a car waiting to pull into an
   occupied spot blocks the road tile that is the occupant's only way out — a permanent
   deadlock whose queues radiate across the whole city. A driving car blocked for 40
   consecutive ticks abandons its trip and replans to a different destination (the
   escape valve for pathological jams).
2. For driving agents: advance to `Path[0]` if it's free. Entering an intersection box
   applies light/occupancy/left-turn-yield checks first. Fast cars (`Speed >= 2`) take
   a second step per tick while on highway tiles. Arriving at the final path cell (the
   destination spot) switches the agent to parked with a randomized dwell timer
   (`parkDwellMin..+Span` ticks — "a couple of seconds" at the default 2 Hz, scales
   with tick rate like everything else).
3. Increments the tick counter (which also advances every light phase).

Because the path already encodes every legal cell (including ring cells and ramp
staircases), movement no longer needs separate random-exit or lane-change logic — it's
just "try the next path cell, wait if blocked." The old per-tick `CoordMap` rebuild was
already removed; occupancy is maintained incrementally by every move.

`simulation_test.go` / `graph_test.go` cover: corner-exit resolution correctness,
A* path validity, map shape, parking spot/agent spawn invariants, no
collisions/off-road agents over 4000 ticks, agents actually completing park→drive→park
trips, red-light entry blocking, and highway edge weighting.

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
| server → client | `agents.init` / `agents.update` | `Agent[]` (`{id, x, y, speed?, state?: "driving"\|"parking", parkProgress?}`) |
| server → client | `coordmap.init` | `CoordMap` (not re-broadcast per tick — too large at 200×200 and unused by the frontend; `coordmap.update` only follows a restart) |
| server → client | `lights.init` / `lights.update` | `LightState[]` (`{id, x, y, green: "EW"\|"NS"\|"none", arms}`; `x,y` = box origin) |
| server → client | `buildings.init` | `Building[]` (`{x, y, w, d, floors, kind}`) |
| server → client | `agent.route.init` | `RouteUpdate[]` — full path for every currently-driving agent, sent once on connect |
| server → client | `agent.route.update` | `RouteUpdate[]` — only agents that started a new trip *this tick* (sparse; most ticks send nothing) |
| server → client | `server.tick` | `{tick}` |
| server → client | `simulation.error` | `{message}` |

`RouteUpdate` is `{id: string, cells: {x, y}[]}` — the agent's full remaining path from
its current cell to its destination spot.

## Frontend

### State & comms

- `src/comms/CommsProvider.tsx` — owns the WebSocket: connect/reconnect with retry
  counter, sends `grid.request` on open, dispatches incoming envelopes into the store,
  exposes control functions (`setTickRate`, `pauseSimulation`, …) via `useComms()`.
- `src/store/useAppStore.ts` — zustand store with `grid` and `agents`.
- `src/store/grid.ts` — TS mirror of the backend tile types (payloads map 1:1).
- `agentVisuals.ts` / `agentRoutes.ts` — plain module-level maps (not zustand) for
  data that changes every frame or is read every frame: interpolated car
  position/heading, and each agent's latest known route. Keeping these out of React
  state means the follow camera and route line never trigger re-renders.

### Rendering (`src/components/r3f/`)

Coordinate conventions:

- `mapGeometry.ts` maps grid `(x, y)` → world `(x, z)` centered on the origin; world **y**
  is up; tile tops sit at `y = TILE_HEIGHT`.
- Heading: `rotation.y = 0` faces North (−Z); angles step −π/4 clockwise
  (N=0, E=−π/2, S=π, W=+π/2).

`MapTiles.tsx` — everything is instanced (one draw call per kind):

- Sidewalk/pavement checker for non-drivable ground, asphalt boxes for roads, a
  lighter-toned asphalt for **parking tiles** with painted stall boxes (back edge +
  side separators, shared edges drawn once), grass for **park tiles** with instanced
  mini **trees** (trunk + foliage; presence, offset, rotation and size all derived
  from a coordinate hash — deterministic with no stored state), water, and bridge
  railings.
- Road markings are flat planes floating just above the asphalt: **white edge lines** on
  every road/non-road border, a **yellow dashed center divider** on edges between two
  lanes with opposite directions (detected from neighboring tile dirs), white dashes
  between same-direction lanes, and faint direction arrows every third tile on
  straight lanes.
- All tile-decal Y offsets are `TILE_HEIGHT + small_offset` — tiles are boxes spanning
  `Y=0..TILE_HEIGHT`, so anything meant to sit *on* the road must be offset from the
  tile top, not from world origin (a bug that briefly made the route line and parking
  progress ring render inside the ground — see below).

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
- A jump of more than 2.6 tiles (restart/teleport, or a fast car's two-tile highway
  step) resets the path and snaps the car, seeding its heading from the tile direction.
- Cars are low-poly models (body, glass cabin, 4 wheels, head/tail lights) with a color
  assigned per agent id.

`TrafficLightLayer.tsx` — four `InstancedMesh`es (pole, head, red lamp, green lamp);
lamp on/off is per-instance color, so the whole city of lights is four draw calls.

`ParkingProgressLayer.tsx` — a small radial ring hovering over every currently-parking
car, filling up as `parkProgress` rises (no percentage text, just a fill, like a charge
indicator). Only ever a small, dynamic subset of the 150 agents are parked at once, so
these are plain per-agent meshes, not instanced; the fill arc's `RingGeometry` is
cached per coarse progress step (1/32) rather than rebuilt every tick.

`RouteLineLayer.tsx` — a Google-Maps-style line tracing the **selected** car's planned
route from its current position to its parking destination, plus a red dot at the
destination. The backend only sends a route when a trip starts (see the sparse
`agent.route.update` above), so the already-driven prefix is clipped **client-side,
every frame**: find the route cell nearest the car's current interpolated position
(read from `agentVisuals`) and draw only from there onward. Built from a single
`InstancedMesh` of thin boxes (one per remaining segment, oriented and scaled to span
each pair of points) rather than a fat-line library — same instancing pattern as every
other layer, and avoids a real bug hit during development where `@react-three/drei`'s
`<Line>` rendered but its `LineMaterial` resolution/depth handling made it invisible
in this scene.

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
- The road graph (`graph.go`) is built once at simulation startup, not per trip or per
  tick — A* reuses it for the life of the process.
- Route lines and parking progress rings read from plain module-level maps
  (`agentVisuals`, `agentRoutes`), not zustand, so they update every frame without
  triggering React re-renders.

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
