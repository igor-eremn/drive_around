"""Speaks every line of story.py into its own file: speak.py OUT [voice]. A little lower and slower than life, as in a trailer."""
import json, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

from story import BEAT, LINES, SLOWLY

out, voice = Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "am_onyx"
out.mkdir(parents=True, exist_ok=True)
cache = Path.home() / ".cache/explainer-video"
model = Kokoro(str(cache / "kokoro-v1.0.onnx"), str(cache / "voices-v1.0.bin"))
DEEPER = 0.93  # played slower, so also lower

lengths = {}
for k, (beat, name, say, _) in enumerate(LINES):
    sound, rate = model.create(say, voice=voice, speed=0.86 if name in SLOWLY else 0.98, lang="en-us")
    loud = np.where(abs(sound) > 0.01)[0]
    sound = sound[max(0, loud[0] - 400) : loud[-1] + 2400]
    sf.write(out / f"{name}.wav", sound, int(rate * DEEPER))
    lengths[name] = len(sound) / (rate * DEEPER)
    until = (LINES[k + 1][0] - beat) * BEAT if k + 1 < len(LINES) else 9
    print(f"{beat * BEAT:6.1f} s  {name:9} {lengths[name]:.2f} s{'  TOO LONG' if lengths[name] > until - 0.1 else ''}")
(out / "lengths.json").write_text(json.dumps(lengths))
