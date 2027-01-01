# Learning traffic lights: the plan

Status on 31 December 2026: **five final tests are done. The learned lights have a shorter average wait than both opponents,
from 300 to 2,000 cars. The worst wait goal is missed with 2,000 cars.** Training keeps every processor core busy and drains a laptop battery fast.
Start it plugged in.

This is the current plan. The [first design](superpowers/specs/2026-12-23-learning-traffic-lights-design.md)
is kept as a record; it was written for the old tile city, and this page wins where they differ.

New to this? Start with the [video](learning-lights.mp4) (3 minutes, with sound), then the
[explanation in the backend README](https://github.com/igor-eremn/drive_around_backend#learning-traffic-lights).

## The question

Can lights that learn beat good conventional control, and when do they fail? The answer should be
measured, open for anyone to try, and simple enough that Igor can explain every part.

## Where we are

| Step | State |
|---|---|
| 1. Fair traffic: random numbers per trip, and a seed setting | Done |
| 2. Swappable controllers: timer and max-pressure, under shared safety rules | Done |
| 3. Benchmark over unseen seeds | Done |
| Harder traffic: 30% of drivers avoid jams, and jams are visible | Done |
| 4a. The network, the training program and their checks | Done |
| 4b. First short training run | Done |
| 4c. Longer runs, and the road sensor test | Done |
| 4d. Do better in light traffic | Done, with a rule for the obvious cases |
| The road sensor inside that rule | Done, helps at every amount of traffic |
| Worst wait with 2,000 cars | Tried, still 1,148 s against 1,115 s for the timer in the 20-minute benchmark |
| 4e. The final test, once | Done |
| 5. Show them in the app | Done: a Smart lights switch, and Compare |
| The number of lanes for the network | Done, passed a second final test |
| Fewer cars waiting on side streets | [Trained](project-story/data/side-streets/), and [passed a third final test](project-story/data/final-test-side/), and in the app |
| 6. Write up the results | In the README and the story. The code is public; hosting is not planned |

[DOCUMENTATION.md](../DOCUMENTATION.md#traffic-light-controllers-signalgo) explains how steps 1 to 3 work.

## Numbers to beat

Average wait per trip, over the 10 test seeds:

| Cars | Tuned timer | Max-pressure |
|---|---|---|
| 1,000 | 117 s | 90 s |
| 1,500 | 174 s | 146 s |
| 2,000 | 228 s | 192 s |

These are higher than on 28 December, because only 30% of the drivers now avoid jams.

- **Success:** a shorter average wait than the tuned timer at all three car counts, with a worst wait
  that is no higher on average.
- **Stretch:** the same against max-pressure. That is a hard opponent, so losing to it is a real
  possibility. If that happens, the result gets published with an explanation.

## The final test

On 29 December 2026, once, over the 10 test seeds:

| Cars | | Tuned timer | Max-pressure | Learned |
|---|---|---|---|---|
| 300 | Average wait | 38 s | 14 s | **13 s** |
| | Worst wait | 172 s | 145 s | **120 s** |
| 1,000 | Average wait | 117 s | 90 s | **76 s** |
| | Worst wait | 751 s | 810 s | **615 s** |
| 1,500 | Average wait | 174 s | 146 s | **131 s** |
| | Worst wait | 1,041 s | 1,075 s | **968 s** |
| 2,000 | Average wait | 228 s | 192 s | **188 s** |
| | Worst wait | **1,127 s** | 1,141 s | 1,148 s |

The goal is met except for the worst wait with 2,000 cars, 21 s above the timer. Runs differ by 40 to 50 s there. Over a whole
hour, an extra announced beforehand, the learned lights also have the lowest worst wait at every amount of traffic.
[All results](project-story/data/final-test/).

## The second final test

The first network underrated queues on wide streets, because it saw only how full a street is per lane. So it was trained again with the
number of lanes. On 29 December 2026, once, over 10 new test seeds (201 to 210), the average wait was:

| Cars | Tuned timer | Max-pressure | First network | With lanes |
|---|---|---|---|---|
| 300 | 38.1 s | 14.0 s | **13.3 s** | 13.8 s |
| 1,000 | 119.0 s | 92.1 s | 76.3 s | **76.1 s** |
| 1,500 | 175.9 s | 146.1 s | 132.5 s | **128.5 s** |
| 2,000 | 228.8 s | 190.7 s | 186.7 s | **173.3 s** |

The worst wait stays the weak spot: 1,055 s with 1,500 cars and 1,167 s with 2,000, against 1,040 and 1,109 s for the timer.
[All results](project-story/data/final-test-lanes/), and [why](project-story/README.md).

## The fifth final test

On 31 December 2026 cars stopped driving into each other while changing lanes. They now take up their real space, so every kind of light gets a little
slower, and everything was measured again, on cities 501 to 510. The network stayed the same.

| Cars | Tuned timer | Max-pressure | Learned |
|---|---|---|---|
| 300 | 39 s | 15 s | **15 s** |
| 1,000 | 127 s | 99 s | **86 s** |
| 1,500 | 188 s | 153 s | **140 s** |
| 2,000 | 237 s | 200 s | **185 s** |

The worst wait stays the weak spot: 1,246 s with 2,000 cars, against 1,167 s for the timer. [The rule and all results](project-story/data/final-test-overlaps/result.md).

## The fourth final test

On 30 December 2026 the drivers got better: they no longer circle around a block after missing a lane. That is new traffic, so everything was measured again,
on cities 401 to 410. The network stayed the same, because three new trainings gave nothing better.

| Cars | Tuned timer | Max-pressure | Learned |
|---|---|---|---|
| 300 | 38 s | 15 s | **14 s** |
| 1,000 | 122 s | 95 s | **80 s** |
| 1,500 | 183 s | 145 s | **134 s** |
| 2,000 | 234 s | 193 s | **182 s** |

Three more trainings gave every light eight extra numbers: how many cars the lights around it are sending its way, and how many they hold back. The waits
were 0.7 to 7.5% longer, so [that idea](project-story/data/neighbours-test/) stayed out.

## The third final test

That network left many cars standing on side streets. So it was trained again, with every car counting more the longer it stands. On 30 December
2026, once, over 10 new test seeds (301 to 310), the average wait was:

| Cars | Tuned timer | Max-pressure | With lanes | Patient, now in the app |
|---|---|---|---|---|
| 300 | 37.7 s | 14.1 s | **13.6 s** | 13.7 s |
| 1,000 | 117.3 s | 91.7 s | 76.3 s | **75.0 s** |
| 1,500 | 174.5 s | 144.0 s | 127.8 s | **126.7 s** |
| 2,000 | 227.3 s | 191.3 s | **173.7 s** | 175.6 s |

With 2,000 cars, ten side streets have 338 cars standing, not 386, and the other streets 482, not 416. The worst wait is 1,133 s, against 1,169 s before and
1,122 s for the timer. [All results](project-story/data/final-test-side/).

## First short run

50 rounds, 85 seconds on 8 cores, on 29 December 2026. [Watch what happened](first-training.mp4) (2 minutes,
with sound). Average wait at each check, on training traffic (seeds 1 and 2, mean of 1,000, 1,500 and 2,000
cars):

| Start | Round 5 | 10 | 15 | 20 | 25 | 30 | **35** | 40 | 45 | 50 |
|---|---|---|---|---|---|---|---|---|---|---|
| 425 s | 181 | 146 | 142 | 139 | 133 | 136 | **132** | 134 | 135 | 156 |

The network from round 35 was kept. On training seeds 3 to 6, which it neither practised on nor was chosen by:

| Cars | Tuned timer | Max-pressure | Learned, short run |
|---|---|---|---|
| 1,000 | 120 s | 95 s | **80 s** |
| 1,500 | 175 s | 144 s | **131 s** |
| 2,000 | 228 s | 194 s | **182 s** |

It also finished 7 to 9% more trips than max-pressure over seeds 1 to 6. This is promising, not final: the
test seeds have not been used. The jump back at round 50 shows that learning is not steady yet.

## Longer runs, and road sensors

**Longer runs** (600 rounds) were best early and then got worse, from about 135 to 156 and 167 s. One test
suggested that the network looked too far ahead, so a cost one second later now counts 0.90 instead of 0.98: half
its weight after 7 seconds instead of 34. Three later trainings with only that change still got worse, by 10 to 13 s, so
it is not the whole answer. The best network of a run is always the one kept.

**Road sensors** were Igor's idea: see cars coming, and turn green before they brake.
[Watch the test](road-sensors.mp4) (97 seconds, with sound). Two changes, tested separately, with three trainings each:

1. **Sensor:** for each street, how many moving cars arrive within 10 seconds, however far away they are on it.
2. **Slow driving costs:** a slowed car costs points too, not only a standing one.

Average wait per trip on training seeds 3 to 6. Learned lights are the mean of three trainings:

| Cars | Best timer | Max-pressure | No change | Sensor | **Slow driving costs** | Both |
|---|---|---|---|---|---|---|
| 300 | 38 s | **15 s** | 21 s | 19 s | 19 s | 19 s |
| 1,000 | 120 s | 95 s | 81 s | 80 s | **79 s** | 79 s |
| 1,500 | 175 s | 144 s | 134 s | 133 s | **132 s** | 132 s |
| 2,000 | 228 s | 194 s | 188 s | 189 s | **186 s** | 186 s |

- **Slow driving costs: kept.** About 2 s better at every amount of traffic, and those trainings ended steadier.
- **Sensor: not added.** Together with the slow driving cost it first saved 1 to 3 s of lost time per trip. In a second round,
  with practice from 300 to 2,000 cars, that changed to between -1.5 and +1.1 s. Max-pressure gained nothing
  from the same sensor.
- **Why:** with 2,000 cars, only 5% of the time lost at red is lost while nobody is near on the other street. With
  300 cars it is 51%, so the idea aims at a real loss that these networks don't avoid yet. Measured in one run each.
- **Practice with light traffic: not added.** It helped by 2 s at 300 cars and cost up to 3 s with more.

The [data and the test code](project-story/data/sensor-test/) are kept.

## Copying max-pressure first

The network copied max-pressure for 40 rounds and then went on alone. It learned the basics much faster but ended
in the same place: 18 s with 300 cars, with and without copying, against 15 s for max-pressure. So it was not adopted.

[Data](project-story/data/copy-test/).

## Light traffic: where the time is lost

A yes/no input, "is anyone there?", didn't help either (18.0 s with it, 17.3 s without). So max-pressure took over in one
kind of situation at a time, which showed that the networks lose time in the obvious cases, when only one street has cars.
With a plain rule for those (that street gets green) and the same networks for the rest, 300 cars wait 15.8 s
instead of 17.3, against 14.8 for max-pressure, and heavier traffic doesn't change.

**Trained with the rule built in**, the lights wait 14.8 s with 300 cars, 79 with 1,000, 132 with 1,500 and 187 with
2,000 (mean of three trainings, training seeds 3 to 6). That is now in the program. Details are in the
[project story](project-story/README.md), and here is the data [before](project-story/data/anyone-test/) and
[after](project-story/data/rule-test/) training with it.

**The road sensor inside that rule** helps on quiet streets: when nobody is within 80 m, the street whose next car arrives within
10 s gets green. With 300 cars, trips lose 0.9 to 3.4 s less. Added without training, it made one network 2 s
slower with 2,000 cars. **Trained with it**, all three networks got better at every amount of traffic: 13.8 s with 300 cars
(max-pressure 14.4), 76 with 1,000, 131 with 1,500 and 184 with 2,000. So it is in the program.

## Step 4: how the lights learn

Decided by Igor: a small neural network, trained in Go. The rest was proposed
and is now built, and the short run shows that it learns.

**One network for all lights.** The city has 133 traffic lights. They share one network, so every light
learns from all the others, and it also works at junctions it has seen little of.

**What a light sees.** Only its own junction: at most two streets coming in per green, so four in all.
For each of them:

- whether it exists
- cars within 80 m, per lane
- how many of those stand still
- how long the longest one has waited
- how full the streets are that its cars want to enter
- how many lanes it has

It also sees how long the current green has lasted. The streets that have green always come first in
the list, so the network doesn't have to learn the same thing twice for both directions.

**What it decides.** The same as every controller: once a second, keep or switch. One case is a rule written by hand: if
only one street has cars within 80 m, it gets green. If nobody is that close, the street whose next car arrives within 10 s does. The network decides all the rest, and learns only from that. The simulation still
enforces the shortest and longest green, yellow and all red, so a badly trained network can be slow,
but never unsafe.

**What counts as good.** Every second costs points for each car within 80 m, by how much slower than usual it
drives: nothing at full speed, a full point when it stands, two after standing for a minute, three after two. On top comes
an extra cost that grows with the longest wait, so that a side street isn't forgotten.

**The network.** 25 numbers in, one hidden layer of 32, and two numbers out: how good it
expects keeping and switching to be.

**The learning method.** Q-learning: the network predicts the future cost of each choice, sees what
really happened, and corrects itself. Two standard additions keep it stable: it learns from a random
mix of past moments, and compares itself with a copy that changes slowly. After a switch the next
choice comes at least 10 seconds later, and the costs in between are added up.

**Training.** A separate command, `cmd/train`. It practises on seeds from 1,000 up and is checked on seeds 1 and 2,
never on the test seeds. Cities get 300 to 2,000 cars at random, so the network doesn't learn a single amount of traffic. It
saves the best network to a JSON file, which step 5 will build into the server. The server itself never trains.

**In the code:**

| Where | What |
|---|---|
| `backend/internal/sim/learned.go` | A third `Controller`, next to `Timer` and `MaxPressure` |
| `backend/internal/learn` | The network, its learning step, and the memory of past moments |
| `backend/cmd/train` | Runs many cities at once and saves the result |
| `backend/cmd/bench/main.go` | `-lights file.json` adds the learned lights to the comparison |

**Checks before trusting a result:**

- The learning step matches a numerical check of its gradients.
- It can learn a tiny made-up problem with a known answer.
- The safety test that covers the other controllers also passes for this one.
- The test seeds are used once, at the end. All choices are made on training seeds.

The first three pass and run with the other tests.

**Power and time.** The short run took about 0.3 s per round plus 6 to 7 s per check, so 250 rounds with 10 checks
take about 2.5 minutes with nearly every core busy. It will probably take several attempts with different settings.

## Steps 5 and 6: showing it

- Done: the *Smart lights* button switches them on for the whole city. *Compare* shows them next to the timer, with the result in one sentence.
- One run is not proof, so the averages from the final test appear below its numbers.
- Worth trying: close a street and see which lights cope best. Closures are not part of the training, so it
  is a fair surprise.
- A public version is shared by all its visitors, so its controls need to be read-only.

## Known limits

- **Same demand, not identical trips.** About three in four trips keep the same destination under
  different lights.
- **The timer is good, not perfect.** Both streets get equal green, and junctions don't coordinate. A
  smarter timer might narrow the gap.
- **Worst wait is noisy.** It differs by around 100 seconds between seeds, so only the average over all seeds
  means anything.
- **Lights don't talk to each other.** Each one looks at its own junction only.

## To pick it up again

1. Plug in the laptop.
2. The next step is step 6: put it online. The app uses a copy of
   [best-network.json](project-story/data/best-network.json), in `backend/internal/learn/trained.json`.
3. Train with `cd backend && go run ./cmd/train`, at least three times per idea, and choose on training seeds only.
4. The test seeds 101 to 110, 201 to 210 and 301 to 310 are used up. A new network needs new test seeds.
