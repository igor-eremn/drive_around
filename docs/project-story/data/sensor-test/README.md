# Road sensor test, 29 December 2026

- `runs/vXY-sN`: version, then training seed. X = 1 has the sensor, Y = 1 has the cost for slow driving. `L` means practice
  from 300 to 2,000 cars instead of 800 to 2,000. `.log` is the training, `.json` the network.
- `runs/*.jsonl`: the comparison on training seeds 3 to 6. `rules.jsonl` is the timer and max-pressure (`far` is
  max-pressure with the sensor).
- `runs/blind/`: **invalid**, measured with the sensor switched off by mistake.
- `test-copy.patch`: what the test changed in the backend, on top of `dccacc0` and the shrinking lesson steps. `all.sh` and `light.sh` ran the trainings.
- `sum.py` and `pair.py` print the results; run them inside `runs`. `where_test.go.txt` measured where time is lost.

These networks have 25 inputs. `../best-network.json` is `v01-s3` without the four unused ones.
