# Learning traffic lights: the plan

Status on 29 December 2026: **the groundwork is done, training has not started.** It is paused until
Igor says so, because training keeps every processor core busy and drains a laptop battery fast.
Start it plugged in.

This is the current plan. The [first design](superpowers/specs/2026-12-23-learning-traffic-lights-design.md)
is kept as a record; it was written for the old tile city, and this page wins where they differ.

New to this? Start with the [video](learning-lights.mp4) (3 minutes, with sound), then the
[explanation in the backend README](https://github.com/igor-eremn/drive_around_backend#learning-traffic-lights-planned).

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
| 4. Learned lights | Next, not started |
| 5. Show them in the app as a "What if…" choice | Not started |
| 6. Put it online, and write up the results | Not started; hosting is undecided |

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

## Step 4: how the lights will learn

Decided by Igor: a small neural network, trained in Go. Everything else in this section is a proposal,
and nothing here has been tried yet.

**One network for all lights.** The city has 133 traffic lights. They share one network, so every light
learns from all the others, and it also works at junctions it has seen little of.

**What a light sees.** Only its own junction: at most two streets coming in per green, so four in all.
For each of them:

- whether it exists
- cars within 80 m, per lane
- how many of those stand still
- how long the first one has waited
- how full the streets are that its cars want to enter

It also sees how long the current green has lasted. The streets that have green always come first in
the list, so the network doesn't have to learn the same thing twice for both directions.

**What it decides.** The same as every controller: once a second, keep or switch. The simulation still
enforces the shortest and longest green, yellow and all red, so a badly trained network can be slow,
but never unsafe.

**What counts as good.** Every second costs points for each car standing still at the junction, plus
an extra cost that grows with the longest wait, so that a side street isn't forgotten.

**The network.** About 21 numbers in, one hidden layer of about 32, and two numbers out: how good it
expects keeping and switching to be.

**The learning method.** Q-learning: the network predicts the future cost of each choice, sees what
really happened, and corrects itself. Two standard additions keep it stable: it learns from a random
mix of past moments, and compares itself with a copy that changes slowly. After a switch the next
choice comes 9.5 seconds later, and the costs in between are added up.

**Training.** A separate command, `cmd/train`. It uses seeds 1 to 6 plus others outside the test list,
with 800 to 2,000 cars picked at random, so the network doesn't learn a single amount of traffic. It
saves the network to a JSON file that is built into the server. The server itself never trains.

**In the code:**

| Where | What |
|---|---|
| `backend/internal/sim/signal.go` | A third `Controller`, next to `Timer` and `MaxPressure` |
| `backend/internal/learn` (new) | The network, its learning step, and the memory of past moments |
| `backend/cmd/train` (new) | Runs many cities at once and saves the result |
| `backend/cmd/bench/main.go` | Adds the learned lights to `contenders` |

**Checks before trusting a result:**

- The learning step matches a numerical check of its gradients.
- It can learn a tiny made-up problem with a known answer.
- The safety test that covers the other controllers also passes for this one.
- The test seeds are used once, at the end. All choices are made on training seeds.

**Power and time.** Simulating 25 minutes of traffic takes about 7 seconds of one core. A few hundred
such runs are therefore several minutes on all cores, before the learning itself. My guess is 10 to 30
minutes per attempt, and it will take several attempts. A short run comes first, to measure that.

## Steps 5 and 6: showing it

- "What if… the lights learn" starts a second future with learned lights. The side-by-side view and
  its numbers already exist.
- One run is not proof, so the averages from the benchmark appear next to it.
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
2. Check that the numbers above still hold: `cd backend && go run ./cmd/bench` (about a minute).
3. Build the network and its checks. That needs little power.
4. Do a short training run to measure the time, then the long one.
