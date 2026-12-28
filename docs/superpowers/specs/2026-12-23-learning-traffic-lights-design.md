# Learning traffic lights: design

Date: 2026-12-23. Status: **replaced by [the current plan](../../learning-lights.md)**, and kept as
a record of the first design.

Source: the artifact "DriveAround: learning traffic lights"
(https://claude.ai/artifact/7Z6x9mfu76GuahemicoiKh). Items marked *(my call)* were not in the
artifact or decided in chat; they are proposals to accept or change.

> **Update, December 23:** the city overhaul replaced the simulation this plan was measured on. Its
> goals, controllers and learning method still stand, but these parts are out of date:
>
> - **Done already:** facing left-turners no longer block each other, car count is adjustable (up to
>   1,200), and client messages are capped at 4 KB.
> - **Code:** signals now live in `backend/internal/sim/signal.go`. One simulation step is 0.1 s.
> - **Numbers:** the trip table below describes the old engine, and gridlock at 400 cars no longer
>   happens. Measure again before choosing test car counts; 600, 900 and 1,200 are a good start.
> - **Safety rules in ticks** need new values in seconds. Today: 18 s green, 3 s yellow, 1.5 s all red.
> - **Fairness:** turn jam avoidance off, or keep it the same on both sides.

> **Update, December 28:** steps 1 to 3 are built for the new city. Where this differs from the text
> below, this wins:
>
> - **Test car counts:** 1,000, 1,500 and 2,000. **Seeds:** 1 to 6 for training, 101 to 110 for tests.
> - **Safety rules:** at least 5 s green, 3 s yellow, 1.5 s all red, a forced switch after 60 s.
> - **Numbers to beat** (average wait per trip): tuned timer 90, 136 and 183 s; max-pressure 68, 112
>   and 154 s.
> - **Worst wait** varies a lot between seeds (standard deviation around 100 s), so "no higher" has to
>   be judged on the mean over all seeds.
> - **Training** should use random car counts from about 800 to 2,000.
> - Junctions could lock for good when a car stopped with its tail in one. That is fixed, and every
>   number above was measured after the fix.
> - The benchmark reports cars stuck for two minutes, because cars no longer abandon trips.

## Why

A* gets every car to its destination, but it doesn't manage traffic. The project should answer one
question with measurements: **can lights that learn beat good conventional control, and when do
they fail?** The result should be something people can open, and something Igor can explain part by
part in an interview.

## Goals

- Timer lights and learned lights running side by side in the same city, with live numbers.
- A repeatable benchmark, reported over several random seeds the model never trained on.
- Steps 1 to 5 below deployed by about January 3, 2027.

## Not in this version

Emergency vehicles, traffic-aware routing, lights that coordinate with neighbours, traffic
prediction, road closures, and fixing the gridlock at 400+ cars.

## What would make this a failure

- Comparing against a careless timer, or reporting only the best run.
- The two sides quietly getting different traffic.
- Learning code Igor can't explain.

## What we know today

- Cars already stop at red and queue. All 59 lights follow a fixed timer: `lightPhase` in
  `backend/internal/comms/intersection.go` depends only on the tick number.
- Bug: in `simulation.go`, `oncomingApproaching` yields to any car opposite. Two facing
  left-turners wait for each other until one gives up after 40 ticks.
- All cars share one random stream, so two runs with the same seed drift apart as soon as their
  lights differ.

Trips finished in 3,000 ticks in a throwaway copy with the left-turn bug fixed (mean of 2 runs, so
treat these as rough):

| Cars | Current timer | Longer queue gets green | No lights |
|---|---|---|---|
| 150 | 1,780 | 2,144 | 2,229 |
| 300 | 968 | 3,455 | 4,369 |
| 400 | 921 | 1,114 | 1,089 |

The timer here is the current, untuned one. 300 cars is the main test point.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Small neural network trained in Go (chosen by Igor)** | Direct access to the simulator, easy to run in parallel, one program to deploy. We write the learning code ourselves. |
| PyTorch in Python against the Go simulator | Standard ML tools and a Python signal on the resume. Needs a bridge and a way to load the model back into Go, which is risky in about nine days. |
| LLM as the controller | Too slow and costly for 59 lights every tick. |

## Design

### 1. Fair traffic

- Fix the left-turn standoff: a left-turner doesn't yield to an opposite car that is also turning left.
- Give each car its own random stream, derived from the seed and its car number, for destinations
  and parking time. If a spot is taken, the car tries the next one in its own stream.
- Make car count and seed settings. Today they are fixed at 150 and 1.
- Known limit: both sides get the same demand, not identical trips. A spot can be free on one side
  and taken on the other. The write-up will say so.

### 2. Light controllers

Each light keeps its own state: current green, ticks since the last change, and all-red countdown.
A controller answers one question per light: **keep or switch?** The simulation enforces the safety
rules for every controller *(my call on the numbers)*:

- at least 4 ticks of green
- 3 ticks of all-red between greens, as today
- a forced switch after 60 ticks if a car is waiting on the other side

Three controllers:

1. **Timer:** one green length, chosen by trying a range on the training seeds.
2. **Max-pressure:** gives green to the direction with the most cars waiting, minus the cars
   already filling the roads they want to enter.
3. **Learned:** the model below.

### 3. Benchmark

A command that runs without graphics and prints one table per car count (150, 300, 400), giving the
mean and spread over at least 10 test seeds:

- average wait per trip, where waiting means a driving car didn't move that tick
- worst wait on any trip
- trips finished per 1,000 ticks (the live view shows cars per minute)
- trips abandoned after 40 blocked ticks

Unfinished trips count towards both waits, so a jammed city can't look good by hiding stuck cars.
Seeds run in parallel. Training seeds and test seeds are separate fixed lists.

### 4. Learned lights

- **Sees:** for each approach, the number of queued cars (up to 8 tiles back) and how long the first
  car has waited; also which direction is green, for how long, and which roads exist. Own
  intersection only.
- **Decides:** keep or switch, whenever the safety rules allow a choice.
- **Goal:** fewest cars waiting, plus a penalty that grows with long waits so a side street isn't
  left stuck.
- **Model:** one small network shared by all 59 lights, with one hidden layer.
- **Learning method** *(my call)*: Q-learning with a replay buffer and a slowly updated target copy,
  written with the Go standard library only.
- **Training:** a separate command, using random car counts from 100 to 350 so it doesn't learn just
  one traffic level. It saves the weights to a JSON file that is built into the server. The server
  never trains.

**Success:** at 300 cars on test seeds, a lower average wait than the tuned timer, with a worst wait
no higher. Beating max-pressure is the stretch result. If the model loses, we publish that and
explain why.

### 5. Side-by-side view and deployment

- The server runs two simulations with the same seed and car count, stepped by the same ticker.
  Pause, speed and restart apply to both.
- A connection picks its side with `?side=a` or `?side=b`. Existing messages stay the same, and one
  new message carries both sides' live numbers.
- The compare page shows the existing app in two frames, one per side, with the numbers under each
  *(my call)*. The app keeps its state in one global store, so two scenes on one page would need a
  large refactor. Limits: the two cameras don't move together, and the browser draws the city twice.
- Each side has a controller menu: timer, max-pressure or learned. Both start on timer. Changing one
  restarts both sides, so the comparison starts even.
- One container serves the built frontend and the WebSocket. The port comes from an environment
  variable.
- The public demo is shared by all visitors, so its controls are read-only *(my call)*, with timer on
  one side and learned on the other.
- Before going public, cap incoming message size. `readFrame` currently accepts up to 2 GB.

### Checks

- Two facing left-turners both get through.
- The same seed and controller give the same result twice.
- No controller can break the minimum green or all-red rules.
- The network's learning step matches a numerical gradient check.
- The existing tests still pass, including no collisions over 4,000 ticks.

## Schedule

| Days | Work |
|---|---|
| Dec 26–27 | Fair traffic, controllers, tuned timer, max-pressure |
| Dec 28 | Benchmark, first real table |
| Dec 29–31 | Learned lights |
| Jan 1–2 | Side-by-side view |
| Jan 3 | Deploy, write up results |

If the model isn't working by the end of December 31, deploy timer against max-pressure and keep
training afterwards. The comparison is useful either way.

## Roadmap change

Add this to `ROADMAP.md` as **Stage 4.5: Adaptive signals**, before the algorithm picker in Stages 2
and 3. It takes over trip stats and car-count control from Stage 6, and the headless benchmark from
Stage 8. Emergency vehicles (Stage 5) and traffic-aware routing (Stage 6) follow it.

## Left to the builder

File layout, network size and training settings, exact message names, and how the numbers look.

## Still open

Where to host it. This doesn't block anything until January 3.
