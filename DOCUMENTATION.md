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

- `Tile{Type, Dir}` — `Type` ∈ `road | house | empty | intersection`; `Dir` is a `RoadDir`.
- `RoadDir` — 8 values. Cardinals (`N/S/E/W`) mean "leave this tile in that direction".
  Diagonals (`NE/NW/SE/SW`) are **corner tiles**: two candidate exits are tried in a fixed
  order (e.g. `NE` = try East, else North); the order is chosen so cars never cross into
  the adjacent opposite lane.
- `Grid{Width, Height, Tiles[][]}` — y is the row index (down), x the column (right).
- Lane convention everywhere: horizontal road pair = top row W / bottom row E;
  vertical pair = left col S / right col N (right-hand traffic).
- `CityMap()` (`map.go`) — the current 60×60 map: a perimeter loop (diagonal corner
  tiles at the four map corners) plus two internal vertical and two internal horizontal
  roads, producing 4 four-way and 8 three-way (T) intersections. ~28 agents are spread
  evenly over straight lanes. `TestGrid()` keeps the old 20×20 loop map for reference.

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
| server → client | `coordmap.init` / `coordmap.update` | `CoordMap` |
| server → client | `lights.init` / `lights.update` | `LightState[]` (`{id, x, y, green: "EW"\|"NS"\|"none", arms}`; `x,y` = box origin) |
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

`AgentLayer.tsx` — smooth movement over discrete backend ticks:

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

### Panels

`ClickTogglePanel` — connection status, last read/write, agent coordinates, activity log.
`ControlsPanel` — tick-rate input, pause/resume/restart.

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
