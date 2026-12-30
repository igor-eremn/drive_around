# Training for the side streets, 29 December 2026

With 2,000 cars, smart lights leave more cars standing than the timer on ten streets (see the [street check](../street-test/)). Can training fix that?

Three ideas, trained three times each (seeds 1 to 3), otherwise like the network in the app:

- `pick`: the usual training, but its best network is picked by average wait plus a tenth of the cars standing on the ten streets.
- `P60`: picked the same way, and a car counts double after standing 60 s, triple after 120 s, and so on.
- `P20`: the same with 20 s.

## The rule, written before the training

Compared with the three networks `N-s1` to `N-s3` ([lanes training](../lanes-training/); `N-s2` is in the app) in 12 cities never used before
(seeds 51 to 62), as the mean of three trainings, an idea passes if:

1. with 2,000 cars, the cars the ten streets have standing beyond the timer's fall by at least a quarter;
2. the average wait is at most 2% longer at every amount of traffic (300, 1,000, 1,500 and 2,000);
3. the worst wait with 2,000 cars isn't longer.

An idea that passes still needs a final test on new test seeds before it goes into the app.

## Result

`P60` passes all three conditions, `P20` fails on the average wait, `pick` on the side streets and the worst wait. 624 runs, mean of three trainings:

| 2,000 cars | Timer | As now | `pick` | `P60` | `P20` |
|---|---|---|---|---|---|
| Cars standing on the ten streets | 256 | 379 | 370 | **342** | 330 |
| Beyond the timer's | | 123 | 113 (-7%) | **85 (-30%)** | 73 (-40%) |
| Cars standing on the other streets | 669 | 432 | 444 | 467 | 496 |
| Average wait | 230.1 s | 175.6 s | 176.3 s | **175.2 s** | 180.5 s |
| Worst wait | 1,133 s | 1,152 s | 1,154 s | **1,119 s** | 1,102 s |
| Trips finished | 3,869 | 4,812 | 4,800 | 4,789 | 4,703 |

The waiting is shared out differently, it doesn't disappear: `P60` takes 37 standing cars off the ten streets and adds 35 elsewhere.
Against the network in the app (`N-s2`, which has the shortest average wait of the old three), `P60-s2` takes away 37% of the extra cars and
`P60-s1` 25%, for an average wait that is 2.0% and 1.0% longer with 2,000 cars.

- `result.txt`: the output of `python3 ssum.py`, run next to `runs` and the three old networks. `side.sh` ran everything.
- Picking differently turned out not to matter for `P60-s2`: the program in the backend, which picks by average wait alone, makes exactly the same
  network (`go run ./cmd/train -seed 2`).
- `test-copy.patch` leads from backend `648284b` to the test copy.
