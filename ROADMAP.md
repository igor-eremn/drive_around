# drive_around — Roadmap

A city traffic simulation for **visualizing pathfinding algorithms**, with progressively
richer traffic behavior on top. No deadlines — stages are ordered by dependency, each one
is playable/demonstrable on its own, and each builds on the previous.

Legend: `[B]` backend (Go), `[F]` frontend (React/Three.js).

---

## What comes next (proposed 30 December 2026)

One website that anyone can open, with three things to see. The stages below stay as the record and the list of leftovers.

1. **The city that learned**: today's 3D city.
2. **Which language fills the city?** Cars driven by Go, Blood and JavaScript in one huge city.
3. **Watch a car think**: the route search spreads through the streets like light.

| Step | What | Done when |
|---|---|---|
| 1. No server | [B] Replace the slow power function. [B][F] Run the Go simulation inside the page. | The whole app works without a server and holds 60 fps; the traffic is the same as before |
| 2. Languages, plain test | One city, cars of Go and Blood mixed. Each language gets the same thinking time and adds cars until it is used up. | We know whether the difference is still clearly visible when cars and city exchange data. **If not, stop here** |
| 3. Languages, for real | A huge city from above, one colour per language, JavaScript added, then Rust. A second mode for fun: a slow language reacts late. | A screenshot explains the result without text |
| 4. More life | [B] Cars pull aside for ambulances. [B][F] Rain: longer braking, wet reflections. [B][F] Rush hour. [B][F] The visible route search, A\* against Dijkstra. | Each one can be seen within 10 seconds |
| 5. Show it | Start page with the three things, a 30-second tour, a public link, a short video, posts. | A stranger understands it without help |

Steps 1 and 2 can swap places. Step 5 can also come right after step 1 or 3: every step leaves something worth showing.

**Not planned:** the full simulation in other languages, because every feature would have to be built once per language. **Parked:** city editor, scenario files,
one-way streets and roundabouts, zoning, pedestrians on crosswalks, sound, and more training of the lights.

---

## Stage 0 — Current state (rebuilt December 2026)

- **Lane-based city** in place of the old tile grid: curved streets, two-lane avenues, a three-lane
  boulevard, a ring road, river bridges, and a raised expressway with ramps.
- **Continuous traffic**: safe following distances, lane changes, turn signals, brake lights, curb
  parking, and junctions that can't be blocked. 2,000 cars.
- **A\* routing**. A share of the drivers knows where the jams are and avoids them: 30% unless changed.
- **Visible jams**: queues of ten cars or more glow red.
- **A city at night** drawn in streaks of light, or an architect's model by day. Both turn into a plan from above.
- **Jam tracing**: click a stuck car to see who the queue starts with, and why.
- **Junction view**: click a traffic light to see what it sees, what it does, and why.
- **Two futures**: change one thing and watch both cities side by side, with a chart of finished trips.
- **Crashes**: a wreck blocks its lane until an ambulance or a police car has been there, on a green wave.
- **Street control**: close a block or a street, now or on a schedule, and reopen it.
- **Fair comparison of traffic lights**: a timer and max-pressure on the same traffic, over unseen seeds.
- **Interface**: live numbers, speed and car count, traffic colours on the roads, car search, and
  free, chase and top cameras.
- **Compact binary protocol** and tests in both repositories.

[DOCUMENTATION.md](DOCUMENTATION.md) explains how it works.

---

## Stage 1 — Map foundation (done)

Optional leftovers:

- [ ] Load the city plan from a file instead of the tables in `city/plan.go`.
- [ ] A small in-browser city editor.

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
- [F] "Explain mode": visualize the search itself — visited links / frontier animated
  step-by-step for the selected car's last route computation.
- [B] Expose per-route metrics: path length, nodes expanded, computation time.
- [F] Side-by-side comparison: same origin/destination run through all algorithms, table of metrics.

**Done when:** you can click any car, switch it BFS → A\*, and *see* both the new route and
how the algorithm explored the map.

## Stage 4 — Traffic rules (done)

Traffic lights, yielding on left turns, turn signals and brake lights all work.

## Stage 4.5 — Adaptive signals (in progress)

Question: can lights that learn beat good conventional control, and when do they fail?
Full plan: [learning traffic lights](docs/learning-lights.md). Training needs a
charger.
Comes before the algorithm picker in Stages 2 and 3.

- [x] [B] Left turns that don't block each other, and an adjustable car count.
- [x] [B] Fair traffic: random numbers per trip and a seed setting.
- [x] [B] Swappable light controllers: tuned timer and max-pressure.
- [x] [B] Headless benchmark over unseen seeds (taken from Stages 6 and 8). Max-pressure cuts the
  average wait by 16 to 23% against a tuned timer.
- [x] [B][F] Harder traffic: only some drivers avoid jams, and big jams are visible. A stadium event was
  tried too, but it made no measurable difference, so it was left out.
- [x] [B] One small shared network, its learning step and a training program, in Go.
- [x] [B] First short training run: it learns, and beats both opponents on training traffic.
- [x] [B] Longer runs, and a test of road sensors that see cars earlier. Counting slow driving as a cost helped a
  little and stayed; as an input for the network, the sensors gave no reliable gain.
- [x] [B] Do better in light traffic: a rule for the obvious cases, with a road sensor that sees
  cars coming, and the network for the rest.
- [x] [B] Final test on the unseen seeds: a shorter average wait than both opponents at every amount of traffic. The worst
  wait is slightly higher than the timer's with 2,000 cars.
- [x] [B][F] Side-by-side view with live numbers (two futures).
- [x] [B] Tell the network how many lanes a street has: 13 s less wait with 2,000 cars, in a second final test.
- [x] [B] Fairer to side streets: waiting costs more the longer a car stands. 37% fewer extra cars on ten side streets, in a third final test.
- [x] [B] Tested: telling lights what their neighbours send. No gain in six trainings, so it stays out. A fourth final test, in the new traffic, passed.
- [x] [B][F] Learned lights in the app: a Smart lights switch, and Compare to see them next to the timer.
- [x] [B][F] A map of which streets gained and lost in a comparison.
- [ ] [B][F] A public deployment.

**Done when:** on unseen seeds, learned lights are measured against a tuned timer
and max-pressure, and anyone can open the comparison.

## Stage 5 — Heterogeneous vehicles

- [x] Ten vehicle kinds with their own size, acceleration and pace.
- [x] Buses run fixed lines between stops. Taxis only make shorter stops so far.
- [x] [B][F] **Emergency vehicles**: ambulances and police cars with flashing lights drive to crashes, and every traffic light on their way turns green.
- [ ] [B] Other cars pull aside for them.

**Done when:** an ambulance dispatched across the city visibly outruns traffic and other
cars yield to it.

## Stage 6 — Traffic & congestion

- [x] Travel time per link, jam-avoiding routes, and mid-trip re-planning.
- [B] Demand patterns: rush hour schedules, popular destinations, spawn-rate control.
- [x] Traffic colours on the roads and live city numbers.
- [F] Compare how the algorithm mix affects city-wide traffic.

**Done when:** blocking a road (or rush hour) visibly reroutes traffic-aware cars while
BFS cars sit in the jam.

## Stage 7 — Bigger city (mostly done)

- [x] Multi-lane roads, lane changing, and hundreds of cars at 60 fps.
- [ ] [B] One-way streets and roundabouts.
- [ ] [B] Zoning (homes, offices), so trips have a reason.

## Stage 8 — Extras (grab-bag, any order)

- [x] Night, with headlights and street lamps.
- Pedestrians that use the crosswalks (today they only walk around their block).
- [x] Accidents. Weather (speed modifier) is open.
- Scenario save/load and shareable replays.
- Headless benchmark mode: run N trips per algorithm without rendering, output a comparison report.
- Sound (engine hum, sirens).

---

## Ongoing / infrastructure track

Not a stage — applies continuously:

- Tests: Go unit tests for movement/pathfinding rules; a deterministic seed mode for reproducibility.
- Versioned WebSocket protocol + map schema (things will change every stage).
- CI for both submodules (build + lint + test).
- Keep `DOCUMENTATION.md` and the three READMEs current as stages land.
