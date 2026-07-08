# drive_around — Roadmap

A city traffic simulation for **visualizing pathfinding algorithms**, with progressively
richer traffic behavior on top. No deadlines — stages are ordered by dependency, each one
is playable/demonstrable on its own, and each builds on the previous.

Legend: `[B]` backend (Go), `[F]` frontend (React/Three.js).

---

## Stage 0 — Current state (done)

- 200×200 urban map: **6-lane ring highway** (3 per direction, no lights), a **river**
  crossing the map with **bridges** wherever roads cross it, a 2-lane city perimeter,
  internal roads every 24 tiles, sidewalks along every road, pavement elsewhere.
- Tiles carry a direction (`N/S/E/W` + diagonal corner tiles); agents follow tile
  directions, one agent per tile; ~150 agents. **Lane changes** on multi-lane roads:
  blocked cars overtake into same-direction lanes, plus occasional voluntary drifts;
  corner exits are arrival-aware so multi-lane loops stay lane-correct.
- **Intersections**: every city crossing is a 2×2 box (36 four-way + 24 three-way);
  cars pick a random exit arm and follow a micro-route through the box.
- **Traffic lights** on all 3+/4-arm intersections: EW/NS phases with all-red clearance,
  staggered; cars stop at stop lines on red; box entry capped to prevent gridlock.
- **Buildings**: dense procedural blocks (1×1 up to 2×2 footprints, up to ~19 floors
  downtown, three facade kinds), merged meshes with canvas window/roof textures and
  set-back tiers.
- Tick-based simulation (1–50 Hz), pause/resume/restart, WebSocket sync; Go unit tests
  for map shape, bridges, collision/off-road invariants, and red-light blocking.
- **Timestamped entity interpolation**: cars render a fixed delay behind the newest
  tick at constant speed — tick rate changes speed, never smoothness.
- Instanced rendering (cars 5 draw calls, lights 4); no per-tick React/console churn.
- **Agent panel** (left): lists all agents; selecting one (list or click in world)
  locks the Top camera on it; modes Free / Top / Dynamic (chase cam).
  (Stage 3 grows this panel into the algorithm inspector.)

---

## Stage 1 — Map foundation

The current map is hard-coded in Go. Everything later (destinations, intersections,
generation) needs a real map model first.

- [B] Map as data: JSON/text map format (tile type, direction(s), metadata), loaded at startup.
- [B] **Intersection tiles**: tiles where multiple exit directions are legal
  (`dirs: []RoadDir` instead of a single `dir`) — pre-requisite for any route *choice*.
- [B] Buildings/houses on the map with an "entrance" road tile (spawn/despawn points).
- [F] Render intersections distinctly (no divider/arrows inside the crossing box).
- [ ] Optional: tiny in-browser map editor (paint tiles, export JSON).

**Done when:** a map with at least one 4-way intersection and several houses loads from a
file and cars can legally take different exits.

## Stage 2 — Destinations & pathfinding

Cars stop driving in circles: each car has an origin and a destination.

- [B] Road graph built from tiles (nodes = tiles/intersections, edges = legal moves).
- [B] Trip model: agent spawns at a building, computes a route, drives it, despawns
  (or picks a new destination) on arrival.
- [B] Algorithm implementations behind one interface: **BFS, DFS, Dijkstra, A\***
  (+ "random walk" as a baseline).
- [B] Per-agent algorithm field; route recompute on demand.
- [F] Show each car's destination (e.g. marker/flag when the car is selected).

**Done when:** every car drives building → building using its assigned algorithm.

## Stage 3 — Car selection & algorithm visualization

The core "algorithm visualization" payoff.

- [F] Click a car → inspector panel: id, speed, algorithm, current destination, trip stats.
- [F] Dropdown to change the car's algorithm (sent to backend, route recomputed live).
- [F] Highlight the selected car's planned route on the road.
- [F] "Explain mode": visualize the search itself — visited tiles / frontier animated
  step-by-step for the selected car's last route computation.
- [B] Expose per-route metrics: path length, nodes expanded, computation time.
- [F] Side-by-side comparison: same origin/destination run through all algorithms, table of metrics.

**Done when:** you can click any car, switch it BFS → A\*, and *see* both the new route and
how the algorithm explored the map.

## Stage 4 — Traffic rules

Make the world obey rules so algorithm differences matter in traffic, not just geometry.

- [B] **Traffic lights** at intersections: phase cycles (green/yellow/red per approach),
  configurable timing; cars queue at red.
- [B] Stop signs / right-of-way for minor intersections.
- [B] Proper queuing: cars wait behind each other (already partially true via occupancy),
  no deadlocks — detect and break gridlock.
- [F] Render lights (small poles with emissive lamps) and brake lights on waiting cars.

**Done when:** an intersection with lights runs indefinitely without collisions or deadlock.

## Stage 5 — Heterogeneous vehicles

- [B] Sub-tile movement / variable speed: agents advance a fraction of a tile per tick
  (position becomes float or fixed-point) so different max speeds are possible.
- [B] Vehicle types: car, taxi, bus (fixed loop routes), truck (slow).
- [B] **Emergency vehicles**: highest priority — traffic lights preempt to green on their
  approach, other cars yield/pull aside; spawned on demand ("dispatch" button).
- [F] Distinct models/colors per type; siren light animation for emergency vehicles.

**Done when:** an ambulance dispatched across the city visibly outruns traffic and other
cars yield to it.

## Stage 6 — Traffic & congestion

- [B] Congestion metrics per road segment (occupancy / average speed, rolling window).
- [B] **Traffic-aware routing**: edge weights include live congestion → weighted Dijkstra/A\*
  really differ from BFS now; optional periodic mid-trip rerouting.
- [B] Demand patterns: rush hour schedules, popular destinations, spawn-rate control.
- [F] Congestion heatmap overlay (toggle); simulation-wide stats panel (avg trip time,
  throughput) — compare how the algorithm mix affects city-wide traffic.

**Done when:** blocking a road (or rush hour) visibly reroutes traffic-aware cars while
BFS cars sit in the jam.

## Stage 7 — Bigger city

- [B] Procedural city generation: blocks, arterials vs side streets, zoning
  (residential/commercial → trip origins/destinations).
- [B] Multi-lane roads, one-way streets, roundabouts; lane changing.
- [B] Performance pass: target a few hundred agents (instanced car rendering [F],
  spatial indexing, delta updates over WebSocket instead of full agent lists).

**Done when:** a generated ~100×100 city runs smoothly with 200+ cars.

## Stage 8 — Extras (grab-bag, any order)

- Day/night cycle with headlights mattering.
- Pedestrians + crosswalks.
- Random events: accidents, road closures, weather (speed modifier).
- Scenario save/load and shareable replays.
- Headless benchmark mode: run N trips per algorithm without rendering, output a comparison report.
- Sound (engine hum, sirens), camera follow-mode for a selected car.

---

## Ongoing / infrastructure track

Not a stage — applies continuously:

- Tests: Go unit tests for movement/pathfinding rules; a deterministic seed mode for reproducibility.
- Versioned WebSocket protocol + map schema (things will change every stage).
- CI for both submodules (build + lint + test).
- Keep `DOCUMENTATION.md` and `extractions/` logs updated as stages land.
