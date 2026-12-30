# Training with the number of lanes, 29 December 2026

`runs/N-sN`: trained like `F-sN` in the [rule test](../rule-test/), with the same starting weights and practice traffic. The only difference
is one more number per street, its lanes divided by 3 (`LANES=1`). It takes the place of an input that was always 0.

- `runs/*12.jsonl` compare on training seeds 3 to 6 and 11 to 18, `runs/*12fresh.jsonl` on 31 to 42, never used before.
- `wide.sh` ran everything. `lanes.patch` leads from the rule test's copy of the backend to this one.
- `result.txt`: the output of `python3 nsum.py`. ± is two standard errors, over cities.

The final test's seeds weren't used.
