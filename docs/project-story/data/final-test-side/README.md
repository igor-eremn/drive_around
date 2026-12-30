# The third final test: side streets, 30 December 2026

The candidate is `network.json` (`P60-s2` from the [side streets training](../side-streets/)). The one in the app is `in-the-app.json` (`N-s2`).
Ten new cities, seeds 301 to 310, with 300, 1,000, 1,500 and 2,000 cars: 5 minutes to settle, 20 to measure. The tuned timer and max-pressure
run along. The test runs once, and nothing is changed after it.

## The rule, written before the test

The candidate goes into the app only if, against the network there now and on average over the ten cities:

1. with 2,000 cars, the cars standing on the ten side streets beyond the timer's fall by at least a quarter;
2. the average wait is at most 2% longer at every amount of traffic;
3. the worst wait with 2,000 cars isn't longer.

On the 12 cities used to choose it, it had 37% fewer extra cars, up to 2.0% more average wait, and a worst wait 21 s shorter.

## Result: passed

| | Cars | Timer | Max-pressure | In the app | Candidate |
|---|---|---|---|---|---|
| Average wait | 300 | 37.7 s | 14.1 s | 13.6 s | 13.7 s |
| | 1,000 | 117.3 s | 91.7 s | 76.3 s | 75.0 s |
| | 1,500 | 174.5 s | 144.0 s | 127.8 s | 126.7 s |
| | 2,000 | 227.3 s | 191.3 s | 173.7 s | 175.6 s |
| Worst wait | 2,000 | 1,122 s | 1,131 s | 1,169 s | 1,133 s |
| Trips finished | 2,000 | 3,907 | 4,427 | 4,821 | 4,843 |
| Cars standing on the ten side streets | 2,000 | 255 | 369 | 386 | 338 |
| Cars standing on the other streets | 2,000 | 665 | 467 | 416 | 482 |

1. Extra cars on the side streets: 131.7 to 83.1, 37% fewer. Passed; lower in all ten cities at every amount of traffic.
2. Average wait: at most 1.1% longer. Passed.
3. Worst wait with 2,000 cars: 36 s (±38) shorter. Passed, but it is still 12 s above the timer's.

With 2,000 cars, 49 fewer stand on the side streets and 66 more on the others. `python3 sum.py` prints everything (`result.txt`). The test
program is `final.go.txt`, for the test copy of the side streets training. Seeds 301 to 310 are now used up.
