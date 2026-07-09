# drive_around — Roadmap

A city traffic simulation for **visualizing pathfinding algorithms**, with progressively
richer traffic behavior on top. No deadlines — stages are ordered by dependency, each one
is playable/demonstrable on its own, and each builds on the previous.

Legend: `[B]` backend (Go), `[F]` frontend (React/Three.js).

---

## Stage 0 — Current state (done)

- 200×200 urban map: an **irregular internal grid with partial roads** (dead-end T
  intersections mid-map), a **river** with **bridges**, and a **riverside expressway**
  through the city (Highway-flagged: cheaper A* edges + fast-car double-step, so long
  trips genuinely take it). Edge districts along the map border are high-rise with
  dense parking. Mini **parks with trees** scattered through the blocks.
- **Parking + real trips**: curbside stall runs on the driver's right of every lane.
  Agents spawn parked; on a randomized dwell timer they pick a new random **free,
  reserved** spot and drive there, then park again. Reservations + a 40-tick blocked
  replan prevent the spot-contention deadlock class entirely (tested: all 150 agents
  complete trips over 4000 ticks).
- **Pathfinding**: A\* search over a static directed graph of the whole road network
  (built once at startup), with highway tiles weighted cheaper so long trips
  genuinely route via the highway when it's faster. See DOCUMENTATION.md for the
  graph construction details (corner-exit resolution, ramp/parking edges).
- **Intersections**: every city crossing is a 2×2 box (36 four-way + 24 three-way);
  cars follow their planned path's exit through the box (no more random exit choice).
  Left turns yield to oncoming straight-through traffic.
- **Traffic lights** on all 3+/4-arm intersections: EW/NS phases with all-red clearance,
  staggered; cars stop at stop lines on red; box entry capped to prevent gridlock.
- **Buildings**: dense procedural blocks (1×1 up to 3×3 footprints, floors increasing
  downtown, three facade kinds), merged meshes with canvas window/roof textures and
  set-back tiers.
- Tick-based simulation (1–50 Hz), pause/resume/restart, WebSocket sync; Go unit tests
  for the graph, map shape, bridges, parking/agent invariants, trip completion,
  red-light blocking, and highway weighting.
- **Timestamped entity interpolation**: cars render a fixed delay behind the newest
  tick at constant speed — tick rate changes speed, never smoothness.
- Instanced rendering (4 vehicle kinds, lights 4 draw calls); no per-tick
  React/console churn.
- **Route visualization**: selecting a car draws a Google-Maps-style line along its
  remaining planned path to its destination, clipped client-side as it drives.
- **Parking progress**: a small filling ring hovers over any car currently dwelling at
  a spot.
- **Agent panel** (left): lists all agents; selecting one (list or click in world)
  locks the Top camera on it; modes Free / Top / Dynamic (chase cam).

---

## Stage 1 — Map foundation (done — folded into Stage 0)

Superseded by the parking/pathfinding work: the map is generated data (not literal
JSON yet, but a single procedural generator with clear seams), intersections already
support multiple legal exits, and buildings/parking are real destinations with access
tiles. Remaining optional items:

- [ ] A JSON/text map format loaded at startup (currently `CityMap()` is the only
  source; useful if we ever want hand-authored or shareable maps).
- [ ] Tiny in-browser map editor (paint tiles, export JSON).

## Stage 2 — Destinations & pathfinding (done — see Stage 0)

The core of this stage shipped: real trip model (park → drive → park), a road graph,
and A* routing. What's left, now that one algorithm exists:

- [B] Algorithm implementations behind one interface: **BFS, DFS, Dijkstra** alongside
  the existing A* (+ "random walk" as a baseline) — currently every agent uses A*.
- [B] Per-agent algorithm field; route recompute on demand.

**Done when:** every car can be assigned a different algorithm and still completes
its trips correctly.

## Stage 3 — Algorithm selection & visualization

The route line and agent panel from Stage 0 are the foundation; what's left is
letting the *algorithm* vary and be inspected.

- [F] Dropdown on the agent panel to change the selected car's algorithm (sent to
  backend, route recomputed live) — depends on Stage 2's multi-algorithm support.
- [F] "Explain mode": visualize the search itself — visited tiles / frontier animated
  step-by-step for the selected car's last route computation.
- [B] Expose per-route metrics: path length, nodes expanded, computation time.
- [F] Side-by-side comparison: same origin/destination run through all algorithms, table of metrics.

**Done when:** you can click any car, switch it BFS → A\*, and *see* both the new route and
how the algorithm explored the map.

## Stage 4 — Traffic rules (mostly done — see Stage 0)

Traffic lights, queuing, and deadlock-proof box occupancy all shipped as part of the
intersection rework. Remaining:

- [B] Stop signs / right-of-way for the map's plain 2-arm corner turns (currently just
  forced turns with no other traffic to yield to, since there's nothing to conflict
  with there).
- [F] Brake lights on waiting/queued cars.

**Done when:** brake lights visibly light up on any car stopped at a red light or
waiting in a queue.

## Stage 5 — Heterogeneous vehicles

- [F] Four vehicle kinds already render (sedan/SUV/pickup/semi truck) and `Agent.Speed`
  already lets fast cars double-step on the highway — done.
- [B] True sub-tile/continuous speed (position becomes float, not integer-tile) so
  speed differences show up on city streets too, not just the highway.
- [B] Bus/taxi behavior: fixed loop routes instead of random parking-to-parking trips.
- [B] **Emergency vehicles**: highest priority — traffic lights preempt to green on their
  approach, other cars yield/pull aside; spawned on demand ("dispatch" button).
- [F] Siren light animation for emergency vehicles.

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
