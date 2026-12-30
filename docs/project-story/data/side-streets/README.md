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
