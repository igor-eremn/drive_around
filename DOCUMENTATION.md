# How DriveAround works

The server owns the world. It builds the city once, moves the cars ten times per simulated second,
and streams positions to every browser. The browser only draws and sends commands.

```
backend                                          frontend
city.Build ──> static city ──── JSON, once ────> scene/*Geometry   one mesh per layer
sim.Advance ─> cars, lights ─── binary frames ─> net/playback      smooth positions
sim.Stats ───> live numbers ─── JSON, 1 per s ─> store ─> ui
sim.Clone ───> second future
sim.Set… <───── commands ────── JSON ─────────── net/connection
```

Units are metres and seconds. In the backend x points east, y south and z up. Three.js uses y for
height, so city (x, y, z) becomes scene (x, z, y).

## City (`backend/internal/city`)

- **Plan** (`plan.go`): twelve north-south and eleven west-east streets on straight lines, minus some
  blocks, which leaves T junctions and larger blocks. `warp` bends the whole grid gently.
- **Road classes:**

  | Class | Lanes each way | Notes |
  |---|---|---|
  | Street | 1 | Curb parking |
  | Avenue | 2 | |
  | Boulevard | 3 | Green median, own left-turn lane |
  | Ring | 2 | Median |
  | Expressway | 2, plus 1 between ramps | 8 m up, no lights |
  | Ramp | 1, one way | |

- **Network** (`network.go`): each road gives one *link* per direction, and each link has *lanes*.
  *Connectors* are short curves that carry a lane across a junction. Every connector knows its signal
  phase, which others it crosses, and which it must yield to.
- **Ramps:** an entry adds an outer lane that ends at the next exit, so ramp traffic never cuts
  across the expressway.
- **Blocks** (`blocks.go`): buildings line the streets, with parks and plazas inside. Building height
  peaks downtown, with smaller centers elsewhere. A few blocks hold a landmark: `landmarkBlocks` says
  which. Longer stretches of avenue and boulevard get a bus stop.

## Traffic (`backend/internal/sim`)

One step is 0.1 s. Each step updates the lights, lets cars decide, computes every acceleration from
the same moment, then moves everyone.

- **Following:** the Intelligent Driver Model, a standard formula that keeps a safe gap to the car
  ahead. Cars also slow in time for turns and slower streets.
- **Lanes:** a car moves over when its route needs another lane, accepting smaller gaps as the turn
  gets closer, or when the next lane is clearly faster.
- **Junctions:** a car must *claim* its connector before entering. It gets the claim only if the light
  allows it, no conflicting connector is claimed, priority traffic isn't arriving, and there is room
  to leave on the far side. So cars never stop inside a junction, which is what used to cause gridlock.
  After 60 s at the line, the car that has waited longest goes first, so steady traffic can't hold
  anyone back forever.
- **Signals** (`signal.go`): two phases, then 3 s yellow and 1.5 s all red. A controller decides when to
  switch; see [Traffic light controllers](#traffic-light-controllers-signalgo).
- **Vehicle kinds** (`car.go`): ten, each with its own length, acceleration, pace, parking time and
  share of the traffic.
- **Trips:** parked cars wait (most of them 8 to 33 s), reserve a free spot (the farther of two random ones), drive
  there and park. A car in the wrong lane for its turn stops for up to 5 s, and drivers who are still rolling make room for it. If nobody can,
  it takes the exit with the quickest remaining way and doesn't plan back over the street it gave up on for 5 minutes. A car
  that can't reach the curb in time goes around again.
- **Buses** (`bus.go`): 2 in 100 vehicles. Six lines loop around the city, half of them each way. A bus
  skips a stop that is taken.
- **Avoiding jams:** the simulation keeps a running travel time for every link. Cars re-plan every
  12 s and switch only if the new way is at least 20% faster. Only drivers with *navigation* do this: 30%
  of them unless changed. The others know the way, but not the traffic. Who has it is part of the seed.

Restarting always gives the same traffic, because the random seed is fixed (`SEED`, normally 1).
Every trip of every car has its own random numbers (`random.go`), so a car's tenth trip wants the
same things however the lights behave. Two runs still differ a little: a parking place can be free
in one and taken in the other. About three in four trips keep the same destination.

Trips finished in 30 simulated minutes, one run each, measured on 29 December 2026, before drivers let each other merge:

| Cars | Everyone avoids jams | 30% do | Nobody does |
|---|---|---|---|
| 500 | 2,832 | 2,786 | 2,622 |
| 1,000 | 4,681 | 4,081 | 3,338 |
| 1,500 | 5,774 | 4,843 | 3,670 |
| 2,000 | 6,007 | 5,146 | 4,036 |

Average over minutes 5 to 25 with 2,000 cars, 4 seeds:

| | Everyone avoids jams | 30% do | Nobody does |
|---|---|---|---|
| Drivers standing still | 43% | 50% | 57% |
| Longest jam | 17 cars | 28 cars | 34 cars |
| Jams of ten or more | 9 | 22 | 33 |

A step takes about 0.2 ms with 1,000 cars and 0.4 ms with 2,000.

### Traffic light controllers (`signal.go`)

A controller answers one question per junction, once a second: switch or not? The simulation enforces
the safety rules for all of them: at least 5 s of green, yellow and all red on every change, and a
forced change after 60 s if someone waits on the other street.

- **Timer** gives both streets the same green, whatever the traffic. The live city uses 12 s, the best one for 2,000 cars.
- **Max-pressure** counts the cars within 80 m of the junction. A car counts for less the fuller the
  street it wants to enter. The street with the higher total gets green.

`go run ./cmd/bench` compares them on the same traffic: 10 seeds, 20 simulated minutes each after 5
to settle, mean ± standard deviation. Measured on 30 December 2026, without random crashes:

| Cars | Tuned timer: average wait | Max-pressure | Learned | Trips finished, timer | Max-pressure | Learned |
|---|---|---|---|---|---|---|
| 300 | 38 ± 1 s | 15 ± 1 s | **14 ± 0 s** | 1,431 ± 11 | 1,754 ± 13 | 1,760 ± 10 |
| 1,000 | 122 ± 4 s | 95 ± 3 s | **80 ± 2 s** | 3,167 ± 61 | 3,539 ± 58 | 3,874 ± 53 |
| 1,500 | 183 ± 5 s | 145 ± 4 s | **134 ± 4 s** | 3,651 ± 62 | 4,118 ± 70 | 4,471 ± 61 |
| 2,000 | 234 ± 5 s | 193 ± 3 s | **182 ± 5 s** | 3,998 ± 78 | 4,518 ± 63 | 4,835 ± 80 |

Max-pressure and the learned lights had a shorter average wait than the timer on every seed. The worst single wait of the learned lights was
shorter with up to 1,000 cars and slightly longer with more: 1,236 s against the timer's 1,183 s with 2,000 cars. Trips still going at the end count towards both waits.

Each controller uses its best setting for each amount of traffic, found with `-tune` on six separate
training seeds: 10 s with 300 cars and 15 s with more for the timer. Limits: the timer gives both streets equal green and
doesn't coordinate junctions, and 30% of the drivers avoid jams in every run.

- **Learned** (`learned.go`) asks a neural network for the expected cost of keeping and of switching, and
  picks the cheaper. If only one street has cars within 80 m, a plain rule gives it green instead. If nobody is that close, the street whose next car
  arrives within 10 s gets it. The network is in `internal/learn`: 25 inputs, 32 cells, 2 outputs, 898 weights. The
  trained one is part of the program (`internal/learn/trained.json`), and the app switches it on with *Smart lights*.

`explain` (`junction.go`) says what a light wants right now and why, without changing anything. It must follow every
new controller and rule; a test compares what it says with what the lights then do.

How it learns is explained in the [backend README](backend/README.md#learning-traffic-lights), and what
comes next in [the plan](docs/learning-lights.md).

### Who started the jam (`jam.go`)

A stopped car waits either for the car ahead or for something at the junction. When a car fails to
claim a junction, it notes why, and which car is in the way if the street ahead is full. `trace`
follows these links until it reaches a car that waits for something other than a queue: a red light,
crossing cars, oncoming traffic, a gap in another lane, a parking car, or a circle of cars that block
each other. If that car already moves, the queue is clearing.

### Crashes and rescuers (`crash.go`)

Now and then a moving car hits the one in front of it, or breaks down if the road ahead is free. The wreck blocks its lane. If no help gets through, it is gone after 7 minutes.

```mermaid
sequenceDiagram
  participant W as Wreck
  participant R as Nearest free rescuer
  participant L as Lights on the way
  W->>R: blocked lane
  R->>L: siren on
  L-->>R: green for its street, after yellow and all red
  R->>W: arrives and helps
  W->>W: drives on, the lane is free
```

One in 200 vehicles is an ambulance and one in 200 a police car; without a crash they drive around like everyone else. Cars behind the
wreck change lanes where there is one.

**Making room (`aside.go`).** Drivers up to 80 m ahead of a siren move 0.65 m over and slow down. With several lanes, those left of the gap go left and the others right; the siren drives between them,
at up to 36 km/h. On a street with one lane each way, oncoming cars move over too, and the siren drives along the centre line. On ramps nobody can make room, so the crew walks the last 150 m at most.
A siren only passes those who have already moved. In the test it was beside another car in 1,122 steps and touched none.

Average over 8 runs of 40 minutes (1,200 and 2,000 cars, 40 crashes per hour, the same seeds):

| | Before | With a rescue lane |
|---|---|---|
| Help is there after, on average | 81 s | 70 s |
| Nine in ten within (average of the runs) | 149 s | 110 s |

The runs differ a lot, because every crash happens somewhere else. Without crashes, traffic is exactly the same as before, so the traffic light tests still hold.
The server causes 8 an hour unless changed, and none while two cities are compared: luck mustn't decide which one looks better.

### Rain (`weather.go`)

In rain the roads get wet within 30 s, and dry again as fast. Every value below changes with that share, so on a dry road nothing differs.

| On a wet road | Share of the dry value | Why |
|---|---|---|
| Hardest braking | 50% | The braking distance doubles, as in the [UK Highway Code, rule 227](https://www.gov.uk/guidance/the-highway-code/driving-in-adverse-weather-conditions-226-to-237) |
| Speed drivers aim for | 88% | Heavy rain takes 6 to 17% on motorways ([US Federal Highway Administration](https://ops.fhwa.dot.gov/weather/roadimpact.htm)) |
| Braking they plan with | 70% | Estimate |
| Time to the car ahead | 145% | Estimate |
| Pulling away | 85% | Estimate |

The estimates are checked by their result: a green light lets 22% fewer cars through a minute. Studies of motorways find 10 to 30% in heavy rain.

`go run ./cmd/bench -rain -lights internal/learn/trained.json`, average over the 10 test seeds ([all numbers](docs/project-story/data/rain-test/)):

| 2,000 cars | Timer, dry | Timer, rain | Learned, dry | Learned, rain |
|---|---|---|---|---|
| Wait per trip | 233 s | 242 s | 181 s | 190 s |
| Trips in 20 minutes | 4,004 | 3,512 | 4,847 | 4,291 |

The wait grows little, because it only counts standing. Most of the lost time is slower driving.

Both futures of a comparison share the weather. Crashes don't become more likely in rain.

### Rush hour (`rush.go`)

Everyone in a car or on a motorbike is a commuter, about 73% of all vehicles. Taxis, vans, trucks and buses carry on as usual.

1. Parked commuters leave within 5 minutes. Those on the road get a new destination at once.
2. They all drive to within 450 m of the centre. Only 385 curb places are there, so every fourth one is the way into a garage, which has room for everyone.
   In the app the car goes down on a lift. Nobody else parks on those places meanwhile.
3. When 95% have arrived, they all drive home, to places outside the centre. Then it starts again, until it is switched off.

`go run ./cmd/bench -rush -lights internal/learn/trained.json`, minutes until 95% have arrived, average over the 10 test seeds ([all numbers](docs/project-story/data/rush-hour-test/rush.md)):

| Cars | Way | Timer | Max-pressure | Learned |
|---|---|---|---|---|
| 1,000 | To work | 12.7 | 10.5 | 9.7 |
| 1,000 | Home | 12.6 | 12.1 | 10.0 |
| 2,000 | To work | 24.0 | 20.7 | 18.8 |
| 2,000 | Home | 25.5 | 26.4 | 20.8 |

The network never practised a rush hour. Without one, traffic is exactly the same as before. Both futures of a comparison get it, and each turns around when its own drivers have arrived.

### Street closures (`closure.go`)

A closure covers one block, or every block of a street that can close, both ways. It goes through
three states:

1. **Planned:** the street is in normal use until the start time.
2. **Clearing:** nobody may enter. Cars inside drive out, parked ones included, and every car whose
   route or parking place is on the street re-plans. Cars already crossing the junction still come in.
3. **Closed:** the last car has left. The street stays empty until its end time, or until it is
   reopened by hand.

Every open street must stay reachable at every moment of the schedule, so a closure that would cut
off part of the city is refused (56 of 482 links, with nothing else closed). When closing a whole
street, such blocks stay open and the rest close. Reopening is refused if the street would still be
walled in by other closures. Times are in city time, so they run faster at 8x. A restart opens
everything.

Measured on 24 December 2026 at 2,000 cars, each of the 26 streets emptied within 1 to 6 simulated minutes, and no car entered in
the 10 minutes after. At the end of those runs 0 to 22 cars had been stuck for over two minutes.

### Two futures (`future.go`)

`Clone` copies the whole simulation, including its random source, so an unchanged copy goes on
identically. The server changes one thing in the copy and runs both in step.

- **Closing a street** works as above, for one block. Real closures and their schedule carry on in
  both futures.
- **Limits:** each future is one run. The two drift apart by chance as well, so a small difference
  proves nothing. For a real comparison, average many runs.
- **Which streets gained:** every link counts the seconds cars stand on it. Both futures share the count up to the split, so the
  difference between them is all from after it. `gains` in `ui/compare.ts` divides it by the time since the split and adds up each
  street. Under 3 cars, or a tenth of the street's usual number, it counts as no clear difference. Closed links are left out.

## Protocol

One WebSocket at `/ws`. JSON messages look like `{"type": ..., "data": ...}`.

From the server:

| Message | When | Content |
|---|---|---|
| `city` | On connecting | Everything that never moves (about 500 KB) |
| `state` | On connecting and after changes | Speed, paused, percent of drivers with navigation, whether the lights are the learned ones, whether it rains, whether it is rush hour, crashes per hour, car count, and `split`: what sets the second future apart, or null |
| *binary frame* | 10 to 20 times a second | Every light and car |
| `stats` | Every second, per future | Live numbers, how freely each link flows (-1 if closed), how many seconds cars have stood on it (`stood`), the longest jam, the number of jams of ten cars or more, finished trips by car (`finished`), every crash and who helps, every closure with its countdown and the cars left inside |
| `car` | Every second, per future, to those following a car | Destination, time left, finished trips, route and how freely it flows (`flow`), the jam it stands in, whether it crashed or has its siren on |
| `junction` | Every second, per future, to those looking at a traffic light | Per street: cars within 80 m, standing, longest wait, room ahead. What the light does, why, and the network's two costs |
| `search` | After the command `search` | For every method: the links it looked at, in order, its way, the driving time and how long the search took |
| `notice` | When a street can't be closed or reopened | Text to show |

`stats`, `car` and `junction` hold `{"future": 0 or 1, "about": ...}`. Future 0 is the city as it is.

Binary frame, little-endian:

| Bytes | Field |
|---|---|
| 4 | Step number |
| 2, 2 | Number of junctions, number of cars |
| 1 | Future |
| 1 per junction | `phase << 2 \| light` (0 red, 1 yellow, 2 green) |
| 13 per car | x, y (float32), height (uint16, mm), heading (uint16, 65536 = full turn), flags (uint8) |

Flags are 1 parked, 2 braking, 4 signalling left, 8 signalling right, 16 standing still, 32 in a jam of ten cars or more, 64 crashed, 128 siren on. With 2,000
cars this is about 260 KB/s per future at normal speed.

Commands from the browser look like `{"type": ..., "value": <integer>}`:

| Type | Value |
|---|---|
| `watch` | Car to follow, or -1 |
| `watchLight` | Junction to look at, or -1 |
| `speed` | 1, 2, 4 or 8 |
| `paused` | 0 or 1 |
| `navigation` | Percent of drivers who avoid jams, 0 to 100 |
| `cars` | New car count; restarts |
| `restart` | Ignored |
| `close` | Link of the street to close. Also takes `whole` (every block), `after` and `lasting` (seconds; 0 lasts until reopened) |
| `reopen` | `id` of the closure to end or cancel |
| `splitClose` | Link of the street to close in the second future |
| `splitLights` | Lights of the second future: 1 learned, 0 timer |
| `splitTraining` | Ignored. The left city gets the network before its training, the right one the trained network |
| `crash` | Car to crash |
| `crashes` | Random crashes per hour, 0 to 60; ends the split |
| `rain` | 1 starts it, 0 ends it, in both futures |
| `search` | Link to start from, and `goal`, the link to find a way to. Only the sender gets the answer, `search`, or a `notice` if there is no way |
| `rush` | 1 starts the rush hour, 0 ends it, in both futures |
| `lights` | Lights of the whole city: 1 learned, 0 timer; ends the split |
| `keep` | Go on with future 0 or 1 only |

Speed, pause, car count, restart and the futures affect everyone connected. Changing the car count or
navigation, or restarting, ends the split. A browser that can't keep up is
disconnected, then reconnects by itself.

## Route search (`internal/route`, `frontend/src/search`)

Cars find their way with A\*. `Planner.Explore` runs the same search by any of four methods and records every step: which link it looked at, and from where it came. The methods only differ in which link comes next:

| Method | Looks next at | Finds |
|---|---|---|
| A\* | The least driving time so far, plus an estimate of the rest | The fastest way |
| Dijkstra | The least driving time so far | The fastest way |
| BFS | The fewest links so far | The way with the fewest links |
| DFS | The newest link | Any way, often an absurd one |

Over the 294 trips of the test, with small made-up delays, A\* looks at 123 links on average, Dijkstra at 237. In jams A\* saves less, because its estimate assumes free roads.

`Sim.Searches` runs all four in the traffic of that moment, without closed streets, and times them (the quickest of 5). It changes nothing in the simulation. The browser replays the steps on canvas, one link per step for every method, so the
pace is fair. Behind it the city goes on, but isn't drawn. "Block" in the app means one direction of a street between two junctions.

## Drawing (`frontend/src/scene`)

- **Few draw calls:** `MeshBuilder` merges each layer (ground, markings, structures, details, buildings) into
  one vertex-coloured mesh. Trees, cars and lamps are instanced. A full frame is about 28 draw calls
  and 1.8 million triangles, or 42 calls and 2.4 million with two futures.
- **Model** (`model.ts`): one material for everything. `palette.ts` holds what the model is made of,
  and every colour of a standing thing snaps to the nearest of those. Wood marks the landmarks and a
  few other buildings. Only cars, lights and overlays use strong colours, and cars keep theirs in
  shadow. Only pure white parts of a vehicle or person take its colour.
- **Soft shading:** `heightMap` draws all buildings from above once. The shader looks up eight spots
  around each point and darkens it where taller buildings close it in.
- **Plan:** looking straight down lowers one shared number, `model.rise`, which flattens every building
  and tree in the shader, drops the light and makes buildings dark. `lettering.ts` draws the names.
- **Two futures** (`Side.tsx`): the screen is two halves with the same camera. What belongs to one future is hidden while the other half
  is drawn. If a car is followed, each half follows its own copy of it.
- **Night** (`model.night`, 1 at night): lamps light the ground through one painted map, every wall has its own lit windows, and water reflects the lamps.
- **Cars** (`carBody.ts`, `carGeometry.ts`): each body is a skin over cross-sections along the car, with cut-out wheel arches; lamps, stripes and door gaps are laid onto it. Every kind exists twice: about 3,000 triangles
  within 100 m of the camera, and about 700 with the same outline farther away. Paint and glass reflect the sky and the street lamps, read from the lamp light map.
- **Surfaces** (`surfaces.ts`, on while `model.rich` is 1): the color of a wall or floor says what it is made of, and the shader draws that material from the position in metres. Each pattern fades before it gets smaller than a pixel, or it would flicker.
  Windows by day sit exactly where the lit ones are at night.
- **Moving parts** (`Cars.tsx`, close cars only): a vertex knows which wheel it belongs to, and the graphics card turns it by the metres the car has driven. The body leans by the difference between a quick and a slow average of its speed.
  Seats and driver are not built: the shader works out what a look through the window would hit. Parked cars have no driver.
- **Mirrors:** paint and glass follow the mirrored look in six steps through the map of building heights, and show a building where it hits one.
- **Keeping up** (`Scene.tsx`): the app measures instead of guessing from the computer's name. It starts with everything and steps down twice when it stays under 40 pictures per second: first surfaces, then glow and extra pixels. After a minute it tries
  more again, twice at most, because the computer may only have been busy. If plain graphics were not faster, they were not the reason, and everything comes back for good: Chrome caps pages at 30 when the battery is low (`quality.ts`). Without the limit of 60, an M1 Max draws 160 to 343 with everything on (2,000 cars, 2880 × 1800 pixels).
- **Light trails** (`Trails.tsx`): a texture holds the last 30 places of every car, one every 0.3 s of city time. One instanced ribbon draws them all.
  Speed sets the colour. Standing cars glow red instead, and streaks fade close to the camera.
- **Light cones** (`lightCones.ts`): each shows its far wall, brighter where the eye looks through more lit air, so edges are soft without tracing rays. Lamps show them up to 420 m away, headlights up to 180 m. Close to the eye they fade, or
  standing in one would fog the view. In a queue the headlight cones shrink, because the next car is in the way.
- **Glow and colors** (`finish.ts`): copies the finished picture from the screen, shrinks its bright parts in five steps, adds them back up as a glow and grades the colors. Working on a copy keeps the drawing before it, and its smooth edges, as they were.
  Without the limit of 60 pictures per second, an M1 Max drew 190 to 265 at night with both (2,000 cars, 2880 × 1800 pixels, two cities being the slowest).
- **Rain** (`model.wet`, 1 on a wet street): the shader darkens the ground and adds what it mirrors: five looks into the lamp light map along the view, and the walls behind. Puddles mirror more, grass hardly anything.
  A mirror image of every car's lamps is smeared toward the camera (`Cars.tsx`). Drops (`Rain.tsx`) fall through a box around the camera that grows with its height, so it rains the same from a roof and from above the city.
- **Garages** (`Cars.tsx`): a car that is parked and braking is in a garage. It sinks out of sight within 1.6 s, and can't be clicked there.
- **Scenery** (`Life.tsx`): the browser moves pedestrians, boats and the Ferris wheel by itself. They
  never meet the traffic, so the server knows nothing about them, and each browser shows its own.
- **Floors** are faint lines drawn in the shader. They fade out far away, so they don't flicker.
- **Shadows** of buildings and trees are rendered once, because they never move. Cars get a soft
  patch underneath instead.
- **Smooth cars:** `net/playback.ts` draws about two frames behind the newest one, along curves between the positions. Its clock follows the
  average arrival of the frames, so a steady car moves at a steady speed. The follow camera is tied to the car itself.
- **Sharpness** drops to one pixel per point if the frame rate stays under 40.

With 2,000 cars it held 60 fps with one city and with two side by side, also at 8x speed (30 December 2026, 1600x900
points, headless Chrome on the development Mac).

## Adding things

- **A signal controller:** implement `Controller` in `sim/signal.go`, then add it to `contenders` in
  `cmd/bench/main.go`.
- **A vehicle kind:** add it to `kinds` in `sim/car.go`, then add its look in `scene/carGeometry.ts`.
  The lengths must match.
- **A street:** edit the tables in `city/plan.go`. The city tests catch dead ends, unreachable
  streets, and buildings on roads.
- **Something to compare:** add a case to `split` in `server/server.go` and a choice in
  `ui/Futures.tsx`, and its words in `ui/compare.ts`.
