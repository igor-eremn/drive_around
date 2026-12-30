# The rule for obvious cases, 29 December 2026

`runs/R-sN`: trained with the rule built in, and practice from 300 to 2,000 cars. Compare with `L01-sN` in the sensor
test: same starting weights and practice, without the rule. `runs/R.jsonl` is the comparison on training seeds 3 to 6, and
`rule.sh` ran the trainings. The code is in the backend itself (`internal/sim/learned.go`).

These networks have 25 inputs. `../best-network.json` is `R-s1` without the four unused ones. It was picked by the check on
training seeds 1 and 2.

`far_test.go.txt` tested the road sensor inside the rule, without new training. It belongs in `internal/sim` of the sensor test's
copy of the backend. "Quiet 10 s" is the version described in the project story.
