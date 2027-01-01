# DriveAround

A city at night, photographed with the shutter left open. Every car draws its way in light: long white streaks where traffic flows,
a red glow where it stands. A Go server simulates up to 2,000 cars, and 133 traffic lights that taught themselves when to switch.
A React and Three.js app draws it in the browser.

[![Cars in a showroom, four methods searching for a way, 49 trained networks with the chosen one lit up, and Go, JavaScript and Blood as three cars with glaring eyes in slanted anime strips](docs/images/film.gif)](https://github.com/igor-eremn/drive_around/raw/main/docs/drive-around.mp4)

**[Get the trailer](https://github.com/igor-eremn/drive_around/raw/main/docs/drive-around.mp4)** (2 minutes 13, with sound and captions, 10 MB; it has bright flashes): what the project is, in one go. The city, the cars and the searches are the app's own; the showroom, the flight through the neural networks and the three strips of the programming languages were made for the trailer.

![The city at night: streaks of light along the streets, red queues at the lights](docs/images/night.jpg)

![How to read it: white streaks are fast cars, gold is normal speed, red glow is standing still](docs/images/drawing-streaks.svg)

## Things to try

**Compare two cities.** Press *Compare*. The city splits into two that share the same past and differ in one thing: smart lights and the
timer, the lights before and after their training, or a street open and closed. The chart shows the trips finished in each, and the card below
says how much standing around was saved and how many drivers are further along.

![Two cities side by side: the timer on the left, smart lights on the right, and a chart of finished trips](docs/images/compare.jpg)

**See which streets gained.** After five city minutes, press *Which streets gained?* Green streets have fewer cars standing, red ones
more, grey ones no clear difference.

![The city from above, with streets coloured by who gained](docs/images/gains.jpg)

**Ride along.** Click a car, or press *Surprise me*. Watch it from behind, from above, or from the driver's seat, and drag to look around.
The blue line is its way, orange and red where it is slow. The card predicts when it arrives, and says when that changes.

![A car followed from behind, with its route on the road and its arrival time](docs/images/ride.jpg)

**Cause a crash.** *Make it crash* wrecks the car you follow and blocks its lane, until an ambulance or a police car has been there. Every
light on its way turns green for it, and drivers move aside so it can pass through the queue. A few crashes an hour also happen by themselves; you choose how many under *Traffic settings*.

![A police car drives through the gap that a van and a car leave for it](docs/images/rescue-lane.jpg)

**Switch to day.** Press *Night* to turn it off. Houses are brick, plaster and concrete, streets have cracks, and you can see who sits in the cars. A slower computer
gets plain surfaces by itself.

![Riding behind a car by day: its wheels turn, and brick houses and their windows pass by](docs/images/day.gif)

**Let it rain.** Press *Rain*. Streets shine, and a car needs twice the distance to stop, so drivers go slower and keep more room. About 12% fewer
trips get done. The smart lights never practised in rain, and still bring 7% more drivers home than the timer does on a dry day (2,000 cars).

![Riding behind a car through the rain: headlights and tail lights smear over the wet street](docs/images/rain.gif)

**Start the rush hour.** Press *Rush hour*. About 1,460 of the 2,000 drivers set off for work downtown, park in garages, and then all drive home again. The card counts
how many have arrived. Use *Compare* to let both kinds of lights face it: with the smart lights everyone is at work after 20 minutes instead of 25 (average of 10 runs).

![Two cities in the same rush hour: with the timer 1,244 of 1,460 drivers are at work, with smart lights the way home has already begun](docs/images/rush-hour.jpg)

**Watch how a route is found.** Press *Find a way*. Four methods look for the same way on flat maps, side by side and about 200,000 times slower than in reality: A\*, which the cars use, Dijkstra, BFS and DFS.
Blue is where each has looked, amber is the way it found. Click any two streets to choose your own trip.

![Four flat maps of the city fill up as four methods search. A* and Dijkstra find the same way, and A* looks at fewer streets. DFS finds a tour of more than an hour](docs/images/route-search.gif)

**Ask who started the jam.** Click a stuck car. A red thread runs through every car it waits for, to
the one where the jam starts, and the card says what holds that one.

**Ask a traffic light why.** Click a junction with lights. The card shows what the light sees on each street, what it
does now, and why: the timer, a plain rule, an ambulance, or the neural network.

![A traffic light's card: cars and waits on both streets, and the network's reason](docs/images/junction.jpg)

**Close a street.** Press *Streets*, choose when it closes and for how long, then click it on the map. Nobody may enter,
the cars inside leave, and everyone else finds another way.

**How many cars can a programming language drive?** Open `http://localhost:5173/#languages`, even without the server. Programs in Go, Blood and JavaScript each drive their own cars.
All get more and more cars until a program needs more than a millisecond to decide for all of them. A graph shows it live. Blood and JavaScript drive about four times as many cars as Go.

![The graph and results, next to the city: Go reached its limit at 17,857 cars, Blood at 61,291 and JavaScript at 67,340](docs/images/language-city.jpg)

All cars follow the same rules, checked to the last bit. The programs run in the browser, where Go is much slower than usual. As normal programs, Go and Blood are
[almost equally fast](experiments/go-against-blood/). Press *What if it's too slow?* to see cars that brake too late.

**Flatten it, or turn on the day.** *Flat map* turns the city into a plan with street names, and *Show traffic* colours every street
from green to red. *Night* switches between night and day.

| Traffic map | By day |
|---|---|
| ![Streets coloured from green to red](docs/images/map.jpg) | ![Houses with red and slate roofs by the river](docs/images/day.jpg) |

## How it fits together

```mermaid
flowchart LR
  subgraph server["Server, in Go"]
    city["City<br/>roads, lanes, junctions"] --> sim["Simulation<br/>10 steps a second"]
    route["Routes<br/>A*"] --> sim
    net["Trained network<br/>decides the lights"] --> sim
    sim -- "copy, change one thing" --> twin["Second city"]
  end
  subgraph browser["Browser, React and Three.js"]
    play["Smooth playback"] --> scene["Streets, cars, light trails"]
    store["Numbers and charts"] --> cards["Cards"]
  end
  sim -- "every car, 10 to 20 times a second" --> play
  twin --> play
  sim -- "numbers, once a second" --> store
  cards -- "commands" --> sim
```

## What is in it

- **Real roads:** streets, avenues, a boulevard, a ring road, river bridges and a raised expressway
  with ramps. Cars keep their distance, change lanes, let others merge, signal, brake and obey traffic lights.
- **Real trips:** every car parks, picks a new destination, finds the fastest way with A\*, and
  changes its mind when streets jam up.
- **Twelve kinds of vehicle:** from motorbikes to trucks, taxis, buses that run six lines between their own stops, ambulances and police cars. Close up they have doors, rims, mirrors and
  lamps, and their paint reflects the street lights.

  ![A hatchback, a pickup, a taxi, a sedan, a van and trucks wait in a queue, with drivers inside](docs/images/cars.jpg)

- **2,000 cars** at once, at up to 8 times normal speed.
- **A fair test for traffic lights:** a benchmark runs the same traffic under different lights.
- **Life around it:** pedestrians, river boats, a stadium, churches, a pond and a Ferris wheel.

## Can the lights learn?

Yes. A small neural network, trained in this simulation, decides when the lights switch. A simple rule handles the
obvious cases, when only one street has cars. The opponents are a well-tuned timer and *max-pressure*, which gives green to
the street with the most cars that have room to go. Average wait per trip, on 10 traffic runs that were never used for training:

| Cars | Tuned timer | Max-pressure | Learned |
|---|---|---|---|
| 300 | 39 s | 15 s | **15 s** |
| 1,000 | 127 s | 99 s | **86 s** |
| 1,500 | 188 s | 153 s | **140 s** |
| 2,000 | 237 s | 200 s | **185 s** |

They also let 20 to 23% more trips finish than the timer. In light traffic they are about as good as max-pressure. With 1,500 cars or more the unluckiest
driver waits slightly longer than with the timer (1,246 s against 1,167 s with 2,000). Not every street gains: the lights take green from side streets to free
the big ones. In an [earlier test](docs/project-story/data/street-test/) 14 of 25 streets improved and 8 got worse. The averages above are the proof; one run on screen is only an example.

Is that the training, or just the plain rule? Both. On quiet streets the rule does most of the work. With 2,000 cars, trips wait a little longer than with the timer *before* the
training (245 s against 237 s), and 185 s after it. *Compare* → *before and after training* shows it live.

![A junction with waiting cars, the 25 numbers the light sees, the network, and the cheaper of two choices](docs/images/drawing-light.svg)

**Why the city still looks busy with smart lights:** a driver who arrives soon sets off again, so the streets stay full either way. What changes is how many
people arrive. That is what the chart in *Compare* shows.

How it works, and how we got there. GitHub doesn't play videos from a repository: press *View raw* to download one.

- **[Watch what is new](docs/new-look.mp4)** (with sound): the night, the driving, crashes, and the lights' final test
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
node start.mjs
```

The last line installs what the app needs, starts the server and the app, and opens the city in your browser. Ctrl+C stops both. For fewer cars, set `CARS`, for example `CARS=500 node start.mjs`.

To work on one of them, start them in two terminals: `cd backend && go run .` and `cd frontend && npm install && npm run dev`.

## Where things are

| Path | What it is |
|---|---|
| [backend/](backend) | City generator, traffic simulation, WebSocket server (submodule) |
| [frontend/](frontend) | 3D view and controls (submodule) |
| [start.mjs](start.mjs) | Starts both |
| [DOCUMENTATION.md](DOCUMENTATION.md) | How it all works, and the protocol between the two |
| [ROADMAP.md](ROADMAP.md) | What is done and what comes next |
| [docs/learning-lights.md](docs/learning-lights.md) | The plan for traffic lights that learn |
| [docs/project-story/](docs/project-story/README.md) | Every decision so far, why, and what came of it |
| [experiments/go-against-blood/](experiments/go-against-blood/README.md) | The language race: source, method and numbers |
| [docs/superpowers/specs/](docs/superpowers/specs) | Earlier design notes |

`backend` and `frontend` are separate repositories. This one records which versions belong together:
after `git pull`, run `git submodule update --init`.
