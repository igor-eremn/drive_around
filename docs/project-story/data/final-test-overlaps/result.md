# The fifth final test: cars that take up their real space, 31 December 2026

A car that changed lanes counted as being in the new lane at once, while it was still half in the old one. The driver behind no longer saw it, and cars
drove into each other: about three pairs overlapped at any moment with 2,000 cars. Now a car counts in both lanes until it is across. That changes the
traffic, so the published numbers had to be measured again.

## The rule, written before the test

The network in the app, unchanged, on cities 501 to 510 that nothing has seen. The timer and max-pressure were tuned again on the training cities
(`tuning.txt`): a timer of 10 s with 300 and 1,500 cars and 15 s with 1,000 and 2,000, and max-pressure with no margin. The network stays in the app if its
average wait is shorter than the timer's in at least 9 of 10 cities at every amount of traffic. The test runs once.

## Result: passed, in 10 of 10 cities at every amount of traffic

| Cars | Tuned timer | Max-pressure | Smart lights | Trips against the timer | Worst wait, timer and smart |
|---|---|---|---|---|---|
| 300 | 39 s | 15 s | 15 s | +23% | 196 s, 113 s |
| 1,000 | 127 s | 99 s | 86 s | +21% | 896 s, 768 s |
| 1,500 | 188 s | 153 s | 140 s | +23% | 1,115 s, 1,124 s |
| 2,000 | 237 s | 200 s | 185 s | +20% | 1,167 s, 1,246 s |

In rain, with 2,000 cars: 197 s against 243 s for the timer. In the rush hour, everyone is at work after 20.1 minutes instead of 25.4.

Everything is in `results.txt`, `rain.txt` and `rush-hour.txt`, printed by `go run ./cmd/bench -lights internal/learn/trained.json`, with `-rain` and `-rush`.
