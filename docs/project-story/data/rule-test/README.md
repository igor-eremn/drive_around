# The rule for obvious cases, 29 December 2026

`runs/R-sN`: trained with the rule built in, and practice from 300 to 2,000 cars. Compare with `L01-sN` in the sensor
test: same starting weights and practice, without the rule. `runs/R.jsonl` is the comparison on training seeds 3 to 6, and
`rule.sh` ran the trainings.

`runs/F-sN`: the same, trained with the road sensor in the rule (`far.sh`). `F12`, `R12` and `rules12` compare on 12 training
seeds, 3 to 6 and 11 to 18; `fsum.py` prints them, inside `runs`. The final code is in the backend itself
(`internal/sim/learned.go`); `test-copy.patch` leads from there to the test copy.

These networks have 25 inputs. `../final-test/network.json` is `F-s1` without the four unused ones.

`far_test.go.txt` tested the road sensor inside the rule, without new training. It belongs in `internal/sim` of the sensor test's
copy of the backend. "Quiet 10 s" is the version described in the project story.
