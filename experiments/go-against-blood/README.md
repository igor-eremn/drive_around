# Go against Blood

[Blood](https://github.com/anomalyco/blood) is a new programming language. Is it faster than Go for simulating traffic? This folder has the same small
simulation in both, and a script that races them. It is an experiment and not part of the app.

```bash
curl -fsSL https://blood-lang.org/install.sh | sh   # read it first; installs into ~/.blood
export PATH="$HOME/.blood/bin:$PATH"
python3 race.py
```

## What is simulated

A grid of streets that grows with the number of cars, so traffic stays equally dense. Taken from the app: the car types, the car-following formula, and slowing down for
turns. New and simpler: one lane per direction, lights on a timer, and turns picked at random. There is no route planning, no overtaking, no parking and no learned lights.
Cars average 14 to 15 km/h, like in the app with 2,000 cars.

**Both programs must end with exactly the same traffic**, down to the last bit of every position and speed. The script stops if they don't.

## Result

30 December 2026, Go 1.25.4 and Blood 0.0.28, Apple M1 Max, on the charger. Time for one step of 0.1 seconds, median of 5 runs, taking turns:

| Cars | Cores | Go | Blood | Blood is | Memory, Go | Memory, Blood |
|---|---|---|---|---|---|---|
| 2,000 | 1 | 0.017 ms | 0.017 ms | 2% faster | 4 MB | 2 MB |
| 10,000 | 1 | 0.101 ms | 0.099 ms | 2% faster | 5 MB | 3 MB |
| 50,000 | 1 | 0.550 ms | 0.517 ms | 6% faster | 7 MB | 5 MB |
| 100,000 | 1 | 1.092 ms | 1.020 ms | 7% faster | 10 MB | 8 MB |
| 500,000 | 1 | 7.667 ms | 6.592 ms | 16% faster | 32 MB | 30 MB |
| 1,000,000 | 1 | 16.156 ms | 14.324 ms | 13% faster | 60 MB | 57 MB |
| 2,000 | 8 | 0.028 ms | 0.027 ms | 4% faster | 11 MB | 2 MB |
| 10,000 | 8 | 0.082 ms | 0.075 ms | 9% faster | 11 MB | 3 MB |
| 50,000 | 8 | 0.268 ms | 0.209 ms | 28% faster | 12 MB | 5 MB |
| 100,000 | 8 | 0.417 ms | 0.350 ms | 19% faster | 14 MB | 8 MB |
| 500,000 | 8 | 1.750 ms | 1.561 ms | 12% faster | 35 MB | 30 MB |
| 1,000,000 | 8 | 3.613 ms | 3.418 ms | 6% faster | 63 MB | 58 MB |

- **Blood is a little faster**, not many times faster. Differences of 2 to 4% may be noise.
- **The first Blood version was 1.7 times slower than Go.** Its `std.f64.min` and `max` use branches, which the processor guessed wrong. Two one-line functions fixed that.
- **Go rounds here like Blood does**, which costs it about 1%.
- **More cores matter far more than the language:** with a million cars, 8 cores are over 4 times faster in both.
- **So does one slow function:** in the real app, `x*x*x*x` instead of `math.Pow(x, 4)` cut a step from 0.44 to 0.28 ms in a trial.
- **Not tested:** the full simulation, building time, and WebAssembly.
