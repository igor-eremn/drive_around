"""Makes the whole soundtrack from sine waves and noise, so nobody else's rights are involved: music.py VOICE_FOLDER out.wav
The voice folder lies next to the pictures: search/about.json says when the four methods looked at a block and when they arrived.
Drone, taikos, brass hits and risers follow the cues in story.py, and make way for the voice."""
import json, sys
from pathlib import Path

import numpy as np
import soundfile as sf

from story import BEAT, CARDS, CARS, CUTS, END, LINES

RATE = 48000
voices, out = Path(sys.argv[1]), sys.argv[2]
lengths = json.loads((voices / "lengths.json").read_text())
n = int(END * BEAT * RATE)
clock = np.arange(n) / RATE
dry, close = np.zeros((n + RATE * 8, 2)), np.zeros((n + RATE * 8, 2))  # with and without the big room
rng = np.random.default_rng(3)
hz = lambda note: 440 * 2 ** ((note - 69) / 12)
time = lambda seconds: np.arange(int(seconds * RATE)) / RATE


def add(beat, sound, loud=1.0, pan=0.0, to=dry):
    i = int(beat * BEAT * RATE)
    if i < 0:
        sound, i = sound[-i:], 0
    sound = sound[: max(0, len(to) - i)]
    to[i : i + len(sound), 0] += sound * loud * np.cos((pan + 1) * np.pi / 4)
    to[i : i + len(sound), 1] += sound * loud * np.sin((pan + 1) * np.pi / 4)


def band(seconds, low, high):
    """Noise between two pitches."""
    size = int(seconds * RATE)
    spectrum = np.fft.rfft(rng.normal(size=size))
    f = np.fft.rfftfreq(size, 1 / RATE)
    sound = np.fft.irfft(spectrum / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), size)
    return sound / abs(sound).max()


def drop(start, stop, seconds, fall):
    """A drum skin: the pitch falls quickly."""
    t = time(seconds)
    return np.sin(2 * np.pi * (stop * t + (start - stop) / fall * (1 - np.exp(-t * fall)))) * np.clip(t / 0.003, 0, 1)


def taiko(deep=1.0):
    t = time(0.9)
    return drop(150 * deep, 62 * deep, 0.9, 28) * np.exp(-t * 6.5) + 0.22 * band(0.9, 300, 2500) * np.exp(-t * 45)


def boom():
    t = time(3.5)
    return np.tanh(1.8 * drop(110, 32, 3.5, 9) * np.exp(-t * 1.5)) + 0.35 * band(3.5, 60, 1800) * np.exp(-t * 9)


def brass(note, seconds=2.6):
    """The low blast of a trailer: many saws, duller as it dies away."""
    t = time(seconds)
    sound = np.zeros_like(t)
    for shift in (-12, 0, 7, 12):
        for detune in (-0.004, 0, 0.005):
            f = hz(note + shift) * (1 + detune)
            for k in range(1, 15):
                if f * k < 5000:
                    sound += np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k * np.exp(-t * (0.5 + 0.28 * k))
    return np.tanh(sound / abs(sound).max() * 2.2) * np.clip(t / 0.03, 0, 1) * np.clip((seconds - t) / 0.5, 0, 1)


def riser(beats):
    seconds = beats * BEAT
    t = time(seconds)
    k = t / seconds
    return (0.7 * band(seconds, 900, 9000) + 0.3 * np.sin(2 * np.pi * (180 * t + 420 * seconds * k**3 / 3))) * k**2.6


def whoosh():
    t = time(0.5)
    return band(0.5, 500, 5000) * np.exp(-(((t - 0.25) / 0.09) ** 2))


def pad(note, seconds):
    t = time(seconds)
    tone = sum(np.sin(2 * np.pi * hz(note) * (1 + d) * k * t + rng.uniform(0, 6)) / k**1.8 for d in (-0.002, 0, 0.0023) for k in (1, 2, 3, 4, 5))
    return 0.3 * tone * np.clip(t / 1.2, 0, 1) * np.clip((seconds - t) / 1.2, 0, 1)


def pluck(note):
    t = time(0.35)
    return sum(np.sin(2 * np.pi * hz(note) * k * t) / k * np.exp(-t * (9 + 5 * k)) for k in range(1, 7)) * np.clip(t / 0.002, 0, 1)


def hat():
    return band(0.08, 6000, 14000) * np.exp(-time(0.08) * 60)


def engine(pitch, seconds, size=1.0, load=1.0):
    """A big V8: every firing is a blow into an exhaust pipe that rings, and no two cylinders hit equally hard.
    `pitch` is firings a second over time, as (second, hertz). A larger `size` is a longer pipe, `load` is how hard it is driven."""
    n = int(seconds * RATE)
    turns = np.cumsum(np.interp(np.arange(n) / RATE, *zip(*pitch))) / RATE
    fired = np.flatnonzero(np.diff(np.floor(turns))) + 1
    blows = np.zeros(n)
    cylinders = np.array([1, 0.62, 0.88, 0.5, 0.95, 0.7, 0.55, 0.82])
    late = (fired + rng.normal(0, 0.0005, len(fired)) * RATE).astype(int).clip(0, n - 1)
    blows[late] = cylinders[np.arange(len(fired)) % 8] * rng.uniform(0.85, 1.15, len(fired))
    t = time(0.16)
    pipe = sum(a * np.sin(2 * np.pi * f / size * t) * np.exp(-t * d) for f, a, d in ((72, 0.7, 26), (135, 1.0, 34), (260, 1.1, 46), (480, 0.9, 70), (940, 0.6, 110), (1900, 0.35, 190)))
    pipe += 0.9 * band(0.16, 250, 4500) * np.exp(-t * 70)
    sound = np.convolve(blows, pipe)[:n]
    sound = np.tanh(sound / np.percentile(abs(sound), 97) * 2.4 * load)  # overdriven, as in the cinema
    deep = np.fft.rfft(sound)
    f = np.fft.rfftfreq(n, 1 / RATE)
    sound = np.fft.irfft(deep * f**2 / (f**2 + 85**2) / (1 + (f / 5500) ** 4), n)  # the growl, without the mud below it
    sound = sound / np.percentile(abs(sound), 99)
    return (sound + 0.35 * band(seconds, 400, 5000) * abs(sound)) * np.clip(time(seconds) / 0.015, 0, 1)[:n] * np.clip((seconds - time(seconds)) / 0.1, 0, 1)[:n]


def slam():
    """Something very heavy falls shut: a deep drop, a dry crack and struck steel."""
    t = time(1.1)
    steel = sum(a * np.sin(2 * np.pi * f * t + f) * np.exp(-t * d) for f, a, d in ((97, 1, 7), (163, 0.8, 9), (271, 0.6, 12), (419, 0.45, 15), (683, 0.3, 20), (1130, 0.16, 28)))
    return np.tanh(1.3 * drop(150, 42, 1.1, 18) * np.exp(-t * 8) + 0.7 * steel + 1.3 * band(1.1, 300, 7000) * np.exp(-t * 32))


def siren(pitch, seconds):
    turn = 2 * np.pi * np.cumsum(pitch(time(seconds))) / RATE
    return np.tanh(1.6 * (np.sin(turn) + 0.35 * np.sin(2 * turn) + 0.25 * np.sin(3 * turn))) * np.clip(time(seconds) / 0.02, 0, 1) * np.clip((seconds - time(seconds)) / 0.08, 0, 1)


yelp = lambda t: 650 + 750 * (0.5 - 0.5 * np.cos(2 * np.pi * t / 0.3))


def joined(*parts):
    whole = np.zeros(max(int(at * RATE) + len(s) for at, s, _ in parts))
    for at, s, loud in parts:
        whole[int(at * RATE) : int(at * RATE) + len(s)] += s * loud
    return whole


def bell(note):
    t = time(1.6)
    return sum(a * np.sin(2 * np.pi * hz(note) * k * t) * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, 0.5, 5), (5.4, 0.25, 9)))


def tick(high):
    t = time(0.05)
    return np.sin(2 * np.pi * (1500 + 900 * high) * t) * np.exp(-t * 130) + 0.3 * band(0.05, 2000, 9000) * np.exp(-t * 220)


ROOTS = [38, 34, 41, 36]  # D minor, B flat, F, C: a bar of eight beats each
root = lambda beat: ROOTS[int(beat // 8) % 4]
minor = lambda note: [0, 3, 7] if note == 38 else [0, 4, 7]
spot = lambda name: next(at for at, shot, *_ in CUTS if shot == name)
silent, back = next(at for at, shot, *_ in CUTS if shot is None), spot("languages")
music = lambda beat: beat < silent or beat >= back

for bar in [b for b in range(0, END, 8) if music(b)]:
    for k, step in enumerate((0, 12, *(12 + s for s in minor(root(bar))))):
        add(bar, pad(root(bar) + step, 8 * BEAT + 1.0) if bar + 8 <= silent or bar >= back else pad(root(bar) + step, (silent - bar) * BEAT), 0.10 if k < 2 else 0.05, (k - 2) * 0.3)
start, montage, title = spot("search"), spot("rescue"), spot("end")
alone = start + 14  # from here DFS has the picture, and its ticking the sound
after = spot("queue")
# A heartbeat at first, then a ticking pulse, then drums.
for beat in range(2, 18, 4):
    add(beat, taiko(0.6), 0.35, to=close)
    add(beat + 0.5, taiko(0.6), 0.2, to=close)
for beat in np.arange(spot("dive"), silent - 1, 0.5):
    if alone <= beat < after or 148 <= beat < title:
        continue
    note = root(beat) + 24 + [0, *minor(root(beat))[1:], 12][int(beat * 2) % 4]
    add(beat, pluck(note), 0.16 if beat < montage else 0.11, 0.5 if int(beat * 2) % 2 else -0.5)
for beat in np.arange(back, END - 10, 0.5):
    note = root(beat) + 24 + [0, 12, *minor(root(beat))[1:]][int(beat * 2) % 4]
    add(beat, pluck(note), 0.2, 0.5 if int(beat * 2) % 2 else -0.5)
    add(beat, hat(), 0.05 if beat % 1 else 0.09, 0.2, close)
    if beat % 1 == 0:
        add(beat, taiko(0.8), 0.42, to=close)
for beat in np.arange(spot("think"), spot("crash"), 2):
    add(beat, taiko(0.8), 0.35, to=close)
for beat in np.arange(montage, 148, 0.5):  # the drums of the chase
    if beat % 4 in (0, 1, 1.5, 2, 3, 3.5):
        add(beat, taiko(0.8 if beat % 4 == 0 else 1.1), 0.62 if beat % 4 == 0 else 0.42, 0.3 if beat % 1 else -0.2, close)
for k, beat in enumerate(np.arange(148, title, 0.25)):
    add(beat, taiko(1.2), 0.15 + 0.03 * k, 0.4 if k % 2 else -0.4, close)
for k, (at, shot, *_) in enumerate(CUTS):
    if shot and at:
        add(at - 0.5, whoosh(), 0.22 if at < 150 or at >= title else 0.4, 0.6 if k % 2 else -0.6)
for at, _, big, *_ in CARDS:
    strong = big in ("133 LIGHTS", "DRIVEAROUND", "ONE.", "MORE.", "THING.") or "%" in big
    add(at, boom(), 0.75 if strong else 0.4)
    if strong:
        add(at, brass(root(at) if music(at) else 38), 0.42)

# The garage: heavy switches, one after the other, over a motor that wakes up. Then every car lands like a blow, and one
# and the same V8 climbs from car to car: lower for the heavy ones. Everything stops for an instant before the last one roars.
line, hero = spot("cars"), CARS[-1]
switch = slam()[: RATE // 3] * np.exp(-time(1 / 3) * 9)
for k in range(12):
    add(line + (0.15 + k * 0.13) / BEAT, switch, 0.12 + 0.022 * k, -0.6 + k * 0.1)
add(line, engine([(0, 17), (1.2, 21), (2.0, 44)], 2, 1.25) * np.linspace(0.3, 1, 2 * RATE), 0.38, to=close)
WEIGHT = [1.0, 1.05, 1.1, 1.0, 1.0, 1.1, 1.5, 0.66, 0.6, 0.85, 1.25]  # how high each one revs, in the order of shots.mjs
for k, (at, high) in enumerate(zip(CARS, WEIGHT)):
    low, top = (38 + 1.5 * k) * high, (82 + 5 * k) * high
    sound = engine([(0, low), (0.3, top), (0.46, top * 0.8)], 0.43 if k < 10 else 0.34, 1.25 / high**0.5, 1.2)
    add(at, sound, 0.95, 0.25 if k % 2 else -0.25, close)
    add(at, sound, 0.12)
    add(at, slam(), 0.95 if k % 4 == 0 else 0.75, to=close)
    add(at, slam(), 0.2)
    add(at, taiko(0.8), 0.3, to=close)
    for step in (0, 0.25, 0.5, 0.75):  # a motor of its own in the bass
        add(at + step, np.tanh(3 * drop(74, 73.4, 0.11, 40)) * np.exp(-time(0.11) * 14), 0.13 if step else 0.18, to=close)
roar = engine([(0, 58), (0.40, 205), (0.46, 128), (0.86, 250), (0.92, 165), (1.4, 290), (1.9, 120)], 1.9, 1.0, 1.5)
add(hero, roar * np.clip((1.9 - time(1.9)) / 0.7, 0, 1), 0.72, to=close)
add(hero, roar * np.clip((1.9 - time(1.9)) / 0.7, 0, 1), 0.2)
add(hero, boom(), 0.95)
add(hero, slam(), 0.8)
add(hero, brass(38), 0.5)

# The search: a tick for every few blocks, and a bell for each way that is found.
about = json.loads(json.loads((voices.parent / "search/about.json").read_text()))
pace = about["runs"][2]["blocks"] / about["runs"][2]["found"]
for k, run in enumerate(about["runs"][:3]):
    for i in range(0, run["blocks"], 3):
        add(start + i / pace / BEAT, tick(k / 2), 0.16, k - 1, close)
    add(start + run["found"] / BEAT, bell(74 + [0, 3, -4][k]), 0.4, k - 1)
for i, at in enumerate(about["ticks"]):
    u = i / len(about["ticks"])
    add(start + at / BEAT, tick(0.2 + 1.6 * u), 0.55 - 0.25 * u, 0.3 * (-1) ** i, close)
found = start + about["runs"][3]["found"] / BEAT
add(found - 9, riser(9), 0.3)
add(found, bell(62), 0.5)
add(found, boom(), 0.4)

# What you see, you hear.
crash = spot("crash")
add(crash, boom(), 0.9)
add(crash, joined((0, band(1.2, 1800, 12000) * np.exp(-time(1.2) * 5), 0.6), (0.03, band(0.5, 200, 1500) * np.exp(-time(0.5) * 14), 1)), 0.5, to=close)
add(crash - 1.4, siren(lambda t: 1150 - 250 * t + 40 * np.sin(2 * np.pi * 31 * t), 0.7), 0.08)  # tyres
add(montage, siren(yelp, 3.0) * np.linspace(1, 0.5, 3 * RATE), 0.13, -0.3)
wet = band(2.8, 1500, 9000)
add(spot("rain"), wet * np.clip(time(2.8) / 0.1, 0, 1) * np.clip((2.8 - time(2.8)) / 0.4, 0, 1), 0.16, to=close)
add(spot("seat"), engine([(0, 48), (1.3, 105), (2, 118)], 2.0), 0.22, to=close)
add(spot("ahead"), engine([(0, 40), (3, 74), (4, 56), (7, 90)], 7) * np.linspace(1, 0.2, 7 * RATE), 0.12, to=close)
for at, beats in ((montage, 6), (title, 4), (179, 2.5), (back, 2), (221, 6)):
    add(at - beats, riser(beats), 0.3)

# The room: noise that dies away, by convolution.
size = 2 ** int(np.ceil(np.log2(len(dry) + 4 * RATE)))
def room(sound, seconds, fall):
    wet = np.zeros_like(sound)
    for side in (0, 1):
        noise = np.convolve(rng.normal(size=int(seconds * RATE)), np.ones(10) / 10, "same") * np.exp(-time(seconds) * fall)
        wet[:, side] = np.fft.irfft(np.fft.rfft(sound[:, side], size) * np.fft.rfft(noise / np.sqrt((noise**2).sum()), size), size)[: len(sound)]
    return wet
mix = (dry + close + 0.5 * room(dry, 3.5, 1.7) + 0.15 * room(close, 1.5, 4))[:n]

speech, quiet = np.zeros_like(dry), np.ones(n)
for beat, name, *_ in LINES:
    sound, rate = sf.read(voices / f"{name}.wav")
    sound = np.interp(np.arange(int(len(sound) / rate * RATE)) / RATE, np.arange(len(sound)) / rate, sound)
    add(beat, sound / np.sqrt((sound[abs(sound) > 0.02] ** 2).mean()) * 0.12, 1.4, to=speech)
    at, stop = beat * BEAT, beat * BEAT + lengths[name]
    quiet = np.minimum(quiet, 1 - 0.62 * np.clip((clock - at + 0.2) / 0.2, 0, 1) * np.clip((stop + 0.35 - clock) / 0.35, 0, 1))
speech = (speech + 0.22 * room(speech, 2.2, 3))[:n]
mix = np.tanh(mix / np.percentile(abs(mix), 99.7) * 0.9) * 0.55
mix *= (quiet * np.clip(clock / 1.5, 0, 1) * np.clip((n / RATE - clock) / 3, 0, 1))[:, None]
both = mix + speech
sf.write(out, both / max(1, abs(both).max() / 0.95), RATE)
