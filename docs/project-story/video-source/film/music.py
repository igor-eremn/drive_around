"""Quiet music made from sine waves, so nobody else's rights are involved. music.py t.json out.wav seconds
Four slow chords, a soft bell line, and a low pulse from the experiment on. It ducks under the voice."""
import json, sys
import numpy as np
import soundfile as sf

RATE = 48000
times, out, seconds = json.load(open(sys.argv[1]))["T"], sys.argv[2], float(sys.argv[3])
n = int(seconds * RATE)
clock = np.arange(n) / RATE
dry = np.zeros((n + RATE * 6, 2))
rng = np.random.default_rng(3)
hz = lambda note: 440 * 2 ** ((note - 69) / 12)


def add(at, sound, pan=0.0, loud=1.0):
    i = int(at * RATE)
    sound = sound[: max(0, len(dry) - i)]
    dry[i : i + len(sound), 0] += sound * loud * np.cos((pan + 1) * np.pi / 4)
    dry[i : i + len(sound), 1] += sound * loud * np.sin((pan + 1) * np.pi / 4)


def pad(note, length):
    t = np.arange(int(length * RATE)) / RATE
    tone = sum(np.sin(2 * np.pi * hz(note) * (1 + d) * k * t + rng.uniform(0, 6)) / k**2.2 for d in (-0.0016, 0, 0.0019) for k in (1, 2, 3, 4))
    return tone * np.clip(t / 2.6, 0, 1) ** 1.5 * np.clip((length - t) / 2.8, 0, 1) ** 1.5 * (1 + 0.12 * np.sin(2 * np.pi * 0.13 * t))


def bell(note):
    t = np.arange(int(4.5 * RATE)) / RATE
    return sum(a * np.sin(2 * np.pi * hz(note) * k * t) * np.exp(-t * d) for k, a, d in ((1, 1, 1.1), (2, 0.35, 2), (3.01, 0.12, 3.4))) * np.clip(t / 0.008, 0, 1)


BAR = 6.0
chords = [(38, 57, 62, 65, 69), (34, 58, 62, 65, 72), (41, 57, 60, 65, 69), (36, 55, 60, 64, 67)]  # D minor, B flat, F, C
for bar in range(int(seconds / BAR) + 1):
    at, chord = bar * BAR, chords[bar % 4]
    for i, note in enumerate(chord):
        add(at, pad(note, BAR + 2.6), (i - 2) * 0.3, 0.10 if i == 0 else 0.045)
    for k in range(4):  # one bell for every 1.5 seconds, going round the chord
        if bar and (bar + k) % 3:
            add(at + k * 1.5, bell(chord[1 + (k * 2 + bar) % 4] + 12), 0.5 if k % 2 else -0.5, 0.055)
begin, stop = times[6][0] - 0.3, times[10][0]
t = np.arange(int(0.5 * RATE)) / RATE
thump = np.sin(2 * np.pi * (46 * t + 5 * (1 - np.exp(-t * 30)))) * np.exp(-t * 9) * np.clip(t / 0.004, 0, 1)
for beat in np.arange(begin, stop, 0.75):
    add(beat, thump, 0, 0.16)

# A room: noise that dies away, by convolution.
length = int(3.2 * RATE)
size = 2 ** int(np.ceil(np.log2(len(dry) + length)))
wet = np.zeros_like(dry)
for side in (0, 1):
    noise = np.convolve(rng.normal(size=length), np.ones(12) / 12, "same") * np.exp(-np.arange(length) / RATE * 1.9)
    wet[:, side] = np.fft.irfft(np.fft.rfft(dry[:, side], size) * np.fft.rfft(noise / np.sqrt((noise**2).sum()), size), size)[: len(dry)]
mix = (dry + 0.55 * wet)[:n]

quiet = np.ones(n)
for at, spoken in times:
    quiet = np.minimum(quiet, 1 - 0.55 * np.clip((clock - at + 0.35) / 0.35, 0, 1) * np.clip((at + spoken + 0.7 - clock) / 0.7, 0, 1))
mix *= (quiet * np.clip(clock / 1.5, 0, 1) * np.clip((seconds - clock) / 3, 0, 1))[:, None]
sf.write(out, mix / abs(mix).max() * 0.5, RATE)
