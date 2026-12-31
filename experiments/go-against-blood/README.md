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

## Result as normal programs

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

- **Blood is a little faster** here, not many times faster. With 2,000 cars it is practically a tie. Single runs vary by 10% and more, so use at least 5.
- **The first Blood version was 1.7 times slower than Go.** Its `std.f64.min` and `max` use branches, which the processor guessed wrong. Two one-line functions fixed that.
- **Go rounds here like Blood does**, which costs it about 1%.
- **More cores matter far more than the language:** with a million cars, 8 cores are over 4 times faster in both.
- **So does one slow function:** in the real app, `x*x*x*x` instead of `math.Pow(x, 4)` cut a step from 0.44 to 0.28 ms in a trial.
- **After a small edit**, checking takes Blood 40 ms and Go 90 ms. Building takes Blood 420 ms and Go 140 ms.
- **The program file** is 0.4 MB in Blood and 2.4 MB in Go.

## Result in the browser

The same two programs compiled to WebAssembly, the format web pages run. One core, same computer and day, in a Chromium browser, median of 5 runs taking turns:

| Cars | Go | Blood | Blood is |
|---|---|---|---|
| 2,000 | 0.139 ms | 0.016 ms | 8.6 times as fast |
| 10,000 | 0.700 ms | 0.097 ms | 7.2 times as fast |
| 50,000 | 3.597 ms | 0.499 ms | 7.2 times as fast |
| 100,000 | 7.276 ms | 0.981 ms | 7.4 times as fast |

- **Blood loses nothing in the browser; Go becomes about 7 times slower.** So this says as much about Go's WebAssembly as about Blood.
- **The file to download** is 13 KB in Blood (6 KB compressed) and 1.7 MB in Go (0.5 MB compressed).
- Node gives the same picture: 7.1 to 8.4 times as fast.
- Blood may use the processor's vector instructions here, as it does by default.

```bash
brew install lld        # the linker Blood needs for this; brings LLVM, 1.6 GB
sh web/build.sh
node web/node.mjs       # or: python3 -m http.server 8099 -d web, then open localhost:8099
```

## One city, three languages

In the app, `http://localhost:5173/#languages` shows a city that Go, Blood and JavaScript share. The city moves the cars; each language only decides how hard its own cars brake
or accelerate. A test checks that all three decide exactly the same for the same cars.

![Go blue, Blood red, JavaScript yellow](../../docs/images/language-city.jpg)

**The speed test.** All three get equally many cars, more and more. A language is at its limit when it needs more than 1 ms to decide for all its cars, 40 steps in a row. Three runs in Chrome:

| | Go | Blood | JavaScript |
|---|---|---|---|
| Cars at the limit | 17,255 to 17,857 | 61,291 to 77,482 | 67,340 to 81,944 |
| Compared with Go | 1 | 3.4 to 4.5 times | 3.8 to 4.7 times |

- **Plain JavaScript is as fast as Blood here.** So the browser result is mostly about Go being slow in WebAssembly, not about Blood being special.
- The JavaScript version works on typed arrays, like the other two. Ordinary objects would be slower.
- The gap is smaller than in the race above, because only deciding is timed here, not moving the cars.
- **Two things made earlier runs unfair to Go.** The browser first runs every program in a slow form, so there is now a warm-up. And with few cars the processor idled and slowed down, just when Go
  reached its limit: it stopped at 9,000 to 10,000 cars, so Blood looked 6.5 times as fast. The test now keeps the processor busy.

**What if it's too slow?** Each drives 40,000 cars with only 0.15 ms per step. Go then decides for each car about every 4 seconds, the others every 0.5. After about eight seconds, Go's cars had bumped
40,575 times, the others not at all. This says nothing about Go in normal use, where it has far more time.

`sh web/build.sh` compiles both programs and copies them into the app.

## Not tested

The full simulation, other languages such as Rust or C, TinyGo, and other browsers or computers.
