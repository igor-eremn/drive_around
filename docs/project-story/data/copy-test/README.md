# Copying max-pressure first, 29 December 2026

- `runs/c40-sN`: 40 rounds of copying max-pressure, then 210 of learning alone. `runs/c0-sN`: no copying. Both practise with
  300 to 2,000 cars. `try0.1` copied for all of its 40 rounds.
- `runs/*.jsonl`: the comparison on training seeds 3 to 6.
- `test-copy.patch`: what the test changed in the backend, on top of `cd16f9f`. `all.sh` ran the trainings.
- `sum.py` prints the results; run it inside `runs`. It also reads the results of the sensor test.
