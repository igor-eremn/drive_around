# DriveAround

A living city, built like an architect's model. A Go server simulates every car, and a React and Three.js app draws
it in the browser in white plaster, card and wood. Only the traffic has strong colour.

![The model city from above](docs/images/city.jpg)

## Four things to try

**Flatten it.** Look straight down, or press Flat map, and the model turns into an architect's plan:
dark buildings, light streets, and street names. Tilt, and the city rises again.

![The same city as a flat plan](docs/images/map.jpg)

**Ask who started the jam.** Click a stuck car. A red thread runs through every car it waits for, to
the one where the jam starts, and the card says what holds that one.

![A red thread along a queue of cars, pinned at the front](docs/images/jam.jpg)

**Split the future.** Press What if…, then close a street or change how drivers behave. The city
carries on twice from the same moment, with a line you can drag between the two.

![The boulevard bridge, open left of the line and closed right of it](docs/images/futures.jpg)

**Close a street.** Press Streets, choose when it closes and for how long, then click it on the map.
When the time comes nobody may enter, the cars inside leave, and everyone else finds another way.
Stripes, barriers and no-entry signs mark it until it reopens.

![A closed street with stripes, barriers and no-entry signs](docs/images/closed.jpg)

## What is in it


- **Real roads:** streets, avenues, a boulevard, a ring road, river bridges and a raised expressway
  with ramps. Cars keep their distance, change lanes, signal, brake and obey traffic lights.
- **Real trips:** every car parks, picks a new destination, finds the fastest way with A\*, and
  changes its mind when streets jam up.
- **Ten kinds of vehicle:** from motorbikes to trucks, plus taxis with short stops and buses that run
  six lines between their own stops.
- **2,000 cars** at once.
- **A city worth looking at:** pedestrians, river boats, a stadium, churches, a pond and a Ferris
  wheel.

## Run it

You need Go 1.25+ and Node 24+ (Node 22.18+ also works).

```bash
git clone --recurse-submodules https://github.com/igor-eremn/drive_around
cd drive_around
```

Start the server in one terminal:

```bash
cd backend && go run .
```

Start the app in another, then open http://localhost:5173:

```bash
cd frontend && npm install && npm run dev
```

## Where things are

| Path | What it is |
|---|---|
| [backend/](backend) | City generator, traffic simulation, WebSocket server (submodule) |
| [frontend/](frontend) | 3D view and controls (submodule) |
| [DOCUMENTATION.md](DOCUMENTATION.md) | How it all works, and the protocol between the two |
| [ROADMAP.md](ROADMAP.md) | What is done and what comes next |
| [docs/superpowers/specs/](docs/superpowers/specs) | Design notes |

`backend` and `frontend` are separate repositories. This one records which versions belong together:
after `git pull`, run `git submodule update --init`.
