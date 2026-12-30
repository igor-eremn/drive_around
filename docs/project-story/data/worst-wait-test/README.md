# Worst wait test, 29 December 2026

- `runs/W-sN`: trained like `F-sN` in the rule test, but with a long wait costing three times as much (`waitCosts` 10, not 30).
- `runs/W12.jsonl`: the comparison on 12 training seeds. `runs/*long.jsonl`: one hour instead of 20 minutes, 2,000 cars, 4 seeds.
- `worst_test.go.txt`: where the 10 longest waits of a run come from. `wsum.py` prints the results; first copy `rules12.jsonl`
  and `F12.jsonl` from the rule test into `runs`.
- `test-copy.patch` leads from backend `149753b` to the test copy.
