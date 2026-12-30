# Wide streets test, 29 December 2026

Does the network underrate queues on wide streets? Backend `7b2df64`, seeds 21 to 26, with 1,000, 1,500 and 2,000 cars, 10 minutes each
after 10 to settle. Nothing was trained, and the final test's seeds weren't used.

- `full-choices.csv.gz`: every fifth second, all choices the network made, with what it saw and expected.
- `full-tried.csv`: 1,080 of its choices with at least 3 cars standing at red. Each was made both ways in copies of the city. `soon_*` is the
  cost over the next 40 s the way the network learned it, `local_*` the seconds cars stood at the junction, `city_*` in the whole city.
- `lanes_test.go.txt`: the test. Copy it to `internal/sim/lanes_test.go`, then
  `SEEDS=6 MINUTES=10 SAMPLES=1 OUT=$PWD/full go test ./internal/sim -run TestLanes -timeout 60m` (under a minute on 9 cores).
- Corrected the same evening: the first version warmed the cities up for 10 hours instead of 10 minutes, because a helper counts in minutes.
  These files are the repeat. The answer stayed the same; the first files are in git at `24d3855`.
- `result.txt`: the output of `gunzip -k full-choices.csv.gz && python3 lanes.py full`. ± is the 95% range, with the 18 runs as units.
