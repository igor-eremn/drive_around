# "Is anyone there?" test, 29 December 2026

- `runs/A-sN`: trained with a yes/no input per street: is a car near that will cross? Compare with `L01-sN` in the
  sensor test, which had the same starting weights and practice. `runs/A.jsonl` is the comparison on training seeds 3 to 6.
- `hybrid_test.go.txt`: max-pressure takes over in one kind of situation at a time (300 cars, networks `L01-s1` to `s3`).
- `ruled_test.go.txt`: the same networks, with a plain rule for the obvious situations.
- `test-copy.patch`: what the test changed in the backend, on top of `cd16f9f`. `anyone.sh` ran the trainings.
