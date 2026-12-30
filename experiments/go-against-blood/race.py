#!/usr/bin/env python3
"""Builds both programs and races them. They take turns; the table shows the median run.

usage: race.py [RUNS]    needs go and blood on the PATH
"""
import os, re, statistics, subprocess, sys, tempfile, time
from pathlib import Path

HERE, OUT = Path(__file__).parent, Path(tempfile.mkdtemp())
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 5
CARS = [2_000, 10_000, 50_000, 100_000, 500_000, 1_000_000]
CORES = [1, 8]
subprocess.run(["go", "build", "-o", OUT / "go", "."], cwd=HERE / "go", check=True)
subprocess.run(["blood", "build", "--release", "-o", OUT / "blood"], cwd=HERE / "blood", check=True, capture_output=True)


def run(name, cars, cores):
    steps = max(20, 20_000_000 // cars)  # as much work at every size
    done = subprocess.run(["/usr/bin/time", "-l", OUT / name, str(cars), str(steps), str(cores)],
                          env=os.environ | {"BLOOD_THREADS": str(cores)}, check=True, capture_output=True, text=True)
    took, *traffic = done.stdout.split()
    return int(took) / 1e6, int(re.search(r"(\d+)\s+maximum resident", done.stderr)[1]) / 2**20, traffic


print("| Cars | Cores | Go | Blood | Blood is | Memory, Go | Memory, Blood |\n|---|---|---|---|---|---|---|")
for cores in CORES:
    for cars in CARS:
        runs = {"go": [], "blood": []}
        for i in range(RUNS):
            for name in sorted(runs, reverse=i % 2):
                runs[name].append(run(name, cars, cores))
        assert len({tuple(r[2]) for rs in runs.values() for r in rs}) == 1, "the traffic differs"
        go, blood = (statistics.median(r[0] for r in runs[n]) for n in ("go", "blood"))
        mem = [f"{statistics.median(r[1] for r in runs[n]):.0f} MB" for n in ("go", "blood")]
        gap = f"{(go / blood - 1) * 100:.0f}% faster" if blood < go else f"{(blood / go - 1) * 100:.0f}% slower"
        print(f"| {cars:,} | {cores} | {go:.3f} ms | {blood:.3f} ms | {gap} | {' | '.join(mem)} |", flush=True)
