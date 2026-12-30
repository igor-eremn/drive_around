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
