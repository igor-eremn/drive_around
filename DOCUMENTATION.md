# How DriveAround works

The server owns the world. It builds the city once, moves the cars ten times per simulated second,
and streams positions to every browser. The browser only draws and sends commands.

```
backend                                          frontend
city.Build ──> static city ──── JSON, once ────> scene/*Geometry   one mesh per layer
sim.Advance ─> cars, lights ─── binary frames ─> net/playback      smooth positions
sim.Stats ───> live numbers ─── JSON, 1 per s ─> store ─> ui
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
- **Signals** (`signal.go`): two phases, 18 s green, 3 s yellow, 1.5 s all red, staggered by junction.
- **Vehicle kinds** (`car.go`): ten, each with its own length, acceleration, pace, parking time and
  share of the traffic.
- **Trips:** parked cars wait (most of them 8 to 33 s), reserve a free spot (the farther of two random ones), drive
  there and park. A car stuck in the wrong lane takes another exit and re-plans, and one
  that can't reach the curb in time goes around again.
- **Buses** (`bus.go`): 2 in 100 vehicles. Six lines loop around the city, half of them each way. A bus
  skips a stop that is taken.
- **Avoiding jams:** the simulation keeps a running travel time for every link. Cars re-plan every
  12 s and switch only if the new way is at least 20% faster. This can be switched off.

Restarting always gives the same traffic, because the random seed is fixed.

Trips finished in 30 simulated minutes, one run each, measured on 24 December 2026:

| Cars | Avoiding jams | Not avoiding jams |
|---|---|---|
| 500 | 2,849 | 2,780 |
| 1,000 | 4,821 | 3,951 |
| 1,500 | 5,925 | 3,979 |
| 2,000 | 6,355 | 4,499 |

A step takes about 0.3 ms with 1,000 cars and 0.6 ms with 2,000. With 2,000 cars avoiding jams, 14
had been stuck for over two minutes when the run ended.

## Protocol

One WebSocket at `/ws`. JSON messages look like `{"type": ..., "data": ...}`.

From the server:

| Message | When | Content |
|---|---|---|
| `city` | On connecting | Everything that never moves (about 500 KB) |
| `state` | On connecting and after changes | Speed, paused, jam avoidance, car count |
| *binary frame* | 10 to 20 times a second | Every light and car |
| `stats` | Every second | Live numbers and how freely each link flows |
| `car` | Every second, to those following a car | Destination, time left, route |

Binary frame, little-endian:

| Bytes | Field |
|---|---|
| 4 | Step number |
| 2, 2 | Number of junctions, number of cars |
| 1 per junction | `phase << 2 \| light` (0 red, 1 yellow, 2 green) |
| 8 per car | x, y (int16, 4 cm units), height (uint8, 5 cm), heading (uint16, 65536 = full turn), flags |

Flags are 1 parked, 2 braking, 4 signalling left, 8 signalling right, 16 standing still. With 1,000
cars this is about 85 KB/s at normal speed.

Commands from the browser look like `{"type": ..., "value": <integer>}`:

| Type | Value |
|---|---|
| `watch` | Car to follow, or -1 |
| `speed` | 1, 2, 4 or 8 |
| `paused`, `trafficAware` | 0 or 1 |
| `cars` | New car count; restarts |
| `restart` | Ignored |

Speed, pause, car count and restart affect everyone connected. A browser that can't keep up is
disconnected, then reconnects by itself.

## Drawing (`frontend/src/scene`)

- **Few draw calls:** `MeshBuilder` merges each layer (ground, markings, structures, details, buildings) into
  one vertex-coloured mesh. Trees, cars and lamps are instanced. A full frame is about 27 draw calls
  and up to 1.9 million triangles.
- **Paint** (`paintMaterial.ts`): only pure white parts of a vehicle or person take its colour.
- **Scenery** (`Life.tsx`): the browser moves pedestrians, boats and the Ferris wheel by itself. They
  never meet the traffic, so the server knows nothing about them, and each browser shows its own.
- **Windows** are drawn in the building shader and fade to an average colour far away, so they don't
  flicker.
- **Shadows** of buildings and trees are rendered once, because they never move. Cars get a soft
  patch underneath instead.
- **Smooth cars:** `net/playback.ts` draws about two frames behind the newest one and glides between
  positions, nudging its clock when frames arrive early or late.
- **Sharpness** drops to one pixel per point if the frame rate stays under 40.

It held 60 fps with 2,000 cars at 8x speed and 2880x1800 pixels, in headless Chrome on the
development Mac.

## Adding things

- **A signal controller:** `signal.step` decides when to switch. It is the only place that does.
- **A vehicle kind:** add it to `kinds` in `sim/car.go`, then add its shape in `scene/carGeometry.ts`.
  The lengths must match.
- **A street:** edit the tables in `city/plan.go`. The city tests catch dead ends, unreachable
  streets, and buildings on roads.
