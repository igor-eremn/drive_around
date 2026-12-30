# DriveAround

A living city, built like an architect's model. A Go server simulates every car, and a React and Three.js app draws
it in the browser in white plaster, card and wood. Only the traffic has strong colour.

![The model city from above](docs/images/city.jpg)

## Five things to try

**Flatten it.** Look straight down, or press Flat map, and the model turns into an architect's plan:
dark buildings, light streets, and street names. Tilt, and the city rises again.

![The same city as a flat plan](docs/images/map.jpg)

**See where it is slow.** Queues of ten cars or more glow red. Press Show traffic to colour every street,
from green for free to red for jammed. Under Traffic settings you choose the number of cars, and how many
drivers know where the jams are: 30% at first.

![Streets coloured from green to red, with the traffic settings open](docs/images/traffic.jpg)

**Ask who started the jam.** Click a stuck car. A red thread runs through every car it waits for, to
the one where the jam starts, and the card says what holds that one.

![A red thread along a queue of cars, pinned at the front](docs/images/jam.jpg)

**Ask a traffic light why.** Click a junction with lights. The card shows what the light sees on each street, what it
does now, and why: the timer, a plain rule, or the neural network. The road it watches turns blue.

![A traffic light's card: cars and waits on both streets, and the network's reason](docs/images/junction.jpg)

**Switch on the smart lights.** One button hands every traffic light to a neural network that learned its job in this city.

**Compare two futures.** Press Compare, then choose the smart lights against the timer, or a street open and closed. The city
carries on twice from the same moment, with a line you can drag between the two, and one sentence says which does better.

![Grand Boulevard, open left of the line and closed right of it](docs/images/futures.jpg)

**See which streets gained.** After five city minutes, press *Which streets gained?* in the comparison. Streets where fewer cars stand
turn green, streets where more do turn red, and the ones with no clear difference stay grey.

![The whole city from above: with smart lights the big through roads are green and many side streets red](docs/images/gains.jpg)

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
- **2,000 cars** at once, at up to 8 times normal speed.
- **Three ways to follow a car:** freely, from behind, or from above. Pick one by clicking it, by number, or
  let Surprise me choose.
- **A fair test for traffic lights:** a benchmark runs the same traffic under different lights.
- **A city worth looking at:** pedestrians, river boats, a stadium, churches, a pond and a Ferris
  wheel.

## Can the lights learn?

Yes. A small neural network, trained in this simulation, decides when the lights switch. A simple rule handles the
obvious cases, when only one street has cars. The opponents are a well-tuned timer and *max-pressure*, which gives green to
the street with the most cars that have room to go. Average wait per trip, on 10 traffic runs that were never used for training:

| Cars | Tuned timer | Max-pressure | Learned |
|---|---|---|---|
| 300 | 38 s | **14 s** | **14 s** |
| 1,000 | 119 s | 92 s | **76 s** |
| 1,500 | 176 s | 146 s | **128 s** |
| 2,000 | 229 s | 191 s | **173 s** |

In light traffic they tie with max-pressure. With 1,500 and 2,000 cars the unluckiest driver waits slightly longer than with
the timer (1,167 s against 1,109 s with 2,000). The city starts with a timer; the app calls the learned lights
**Smart lights**. To see both side by side, press **Compare**. Not every street gains: the lights take green from side streets to free the
big ones, so with 2,000 cars [13 of 25 streets improve and 10 get worse](docs/project-story/data/street-test/). The averages above are the proof; one run on screen is only an example.

![The city split in two: the timer on the left, smart lights on the right, with their numbers](docs/images/learned.jpg)

How it works, and how we got there:

- **[Watch the whole story](docs/how-the-lights-learned.mp4)** (4 minutes, with sound), up to the first final test
- [Watch the video](docs/learning-lights.mp4) (3 minutes, with sound)
- [Watch the first training run](docs/first-training.mp4) (2 minutes, with sound)
- [Watch what went wrong with longer training](docs/training-progress.mp4)
- [Watch the road sensor test](docs/road-sensors.mp4) (97 seconds, with sound)
- [Read the explanation](https://github.com/igor-eremn/drive_around_backend#learning-traffic-lights)
- [See the full plan](docs/learning-lights.md)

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
| [docs/learning-lights.md](docs/learning-lights.md) | The plan for traffic lights that learn |
| [docs/project-story/](docs/project-story/README.md) | Every decision so far, why, and what came of it |
| [docs/superpowers/specs/](docs/superpowers/specs) | Earlier design notes |

`backend` and `frontend` are separate repositories. This one records which versions belong together:
after `git pull`, run `git submodule update --init`.
