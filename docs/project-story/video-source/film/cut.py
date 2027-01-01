"""Puts the film together: cut.py FOLDER out.mp4 [--check]. The folder holds the pictures of every shot, voice/ and music.wav.
Shots change in the pauses of the narration. The captions stand in the black bar below the picture."""
import json, subprocess, sys
from pathlib import Path

import skia
sys.path.insert(0, str(Path.home() / ".claude/skills/explainer-video/scripts"))
from story import CAPTIONS

folder, out, check = Path(sys.argv[1]), sys.argv[2], "--check" in sys.argv
FPS, W, H, TOP, HIGH, DISSOLVE = 30, 1920, 1080, 110, 804, 0.3
T = json.loads((folder / "voice/t.json").read_text())["T"]
END = T[-1][0] + T[-1][1] + 4.2
start = lambda line: T[line][0] - 0.3
CUTS = [("river", 0), ("streaks", start(1)), ("dive", start(2)), ("ahead", start(3)), ("along", T[3][0] + 2.9), ("queue", start(4)), ("think", start(5)),
        ("compare", start(6)), ("crash", start(8)), ("rescue", start(9)), ("seat", start(10)), ("map", T[10][0] + 2.72), ("day", start(11)), ("end", start(12))]
# Words on the picture: from, to, x, y, align, big, small
SAID = lambda line, share: T[line][0] + T[line][1] * share
WORDS = [(SAID(4, 0.5), start(5), 1790, 290, 1, "133 traffic lights", "for 2,000 cars"),
         (SAID(7, 0.45), start(8), 960, 470, 0, "22% less waiting", "234 s per trip with the timer, 182 s with the lights that learned")]

names = {name: sorted((folder / name).glob("*.jpg")) for name, _ in CUTS}
for (name, at), (_, until) in zip(CUTS, CUTS[1:] + [("", END)]):
    need = round((until - at + (DISSOLVE if until < END else 0)) * FPS)
    assert check or len(names[name]) >= need, f"{name} has {len(names[name])} pictures, needs {need}"

face = lambda weight: skia.Typeface("Avenir Next", skia.FontStyle(weight, skia.FontStyle.kNormal_Width, skia.FontStyle.kUpright_Slant))
REGULAR, BOLD = face(500), face(700)


def text(canvas, words, x, y, size, typeface=REGULAR, align=0, alpha=1.0, color=(1, 1, 1), shadow=False):
    font = skia.Font(typeface, size)
    x -= font.measureText(words) * (align + 1) / 2
    if shadow:
        canvas.drawString(words, x, y, font, skia.Paint(AntiAlias=True, Color4f=skia.Color4f(0.01, 0.02, 0.07, 0.9 * alpha), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, size / 5)))
    canvas.drawString(words, x, y, font, skia.Paint(AntiAlias=True, Color4f=skia.Color4f(*color, alpha)))


def picture(name, t):
    files = names[name]
    return skia.Image.open(str(files[min(len(files) - 1, max(0, int(t * FPS + 0.5)))]))


ramp = lambda t, a, b: min(1.0, max(0.0, (t - a) / (b - a)))
surface = skia.Surface(W, H)


def draw(t):
    canvas = surface.getCanvas()
    canvas.clear(skia.ColorBLACK)
    i = max(k for k, (_, at) in enumerate(CUTS) if at <= t)
    name, at = CUTS[i]
    light = ramp(t, 0, 1.6) * (1 - ramp(t, END - 1.6, END - 0.3))
    if i and t - at < DISSOLVE:
        before, began = CUTS[i - 1]
        canvas.drawImage(picture(before, t - began), 0, TOP, skia.SamplingOptions(), skia.Paint(Alphaf=1.0))
        light *= ramp(t, at, at + DISSOLVE)
    canvas.drawImage(picture(name, t - at), 0, TOP, skia.SamplingOptions(), skia.Paint(Alphaf=light))
    for begin, until, x, y, align, big, small in WORDS:
        seen = ramp(t, begin, begin + 0.5) * (1 - ramp(t, until - 0.3, until))
        if seen:
            if align == 0:
                canvas.drawRect(skia.Rect.MakeXYWH(0, TOP, W, HIGH), skia.Paint(Color4f=skia.Color4f(0.02, 0.03, 0.09, 0.62 * seen)))
            text(canvas, big, x, y, 74 if align else 120, BOLD, align, seen, shadow=True)
            text(canvas, small, x, y + (50 if align else 68), 34 if align else 38, REGULAR, align, seen, shadow=True)
    seen = ramp(t, T[-1][0], T[-1][0] + 1.0) * (1 - ramp(t, END - 1.4, END - 0.3))
    if seen:
        canvas.drawRect(skia.Rect.MakeXYWH(0, TOP, W, HIGH), skia.Paint(Color4f=skia.Color4f(0.02, 0.03, 0.09, 0.45 * seen)))
        text(canvas, "DriveAround", W / 2, 530, 150, BOLD, 0, seen, shadow=True)
        text(canvas, "github.com/igor-eremn/drive_around", W / 2, 610, 40, REGULAR, 0, seen, shadow=True)
    for (begin, spoken), words in zip(T, CAPTIONS):
        seen = ramp(t, begin - 0.15, begin + 0.1) * (1 - ramp(t, begin + spoken + 0.25, begin + spoken + 0.45))
        if seen:
            half = min((abs(len(words[:k]) - len(words[k:])), k) for k, c in enumerate(words) if c == " ")[1] if len(words) > 74 else None
            lines = [words[:half], words[half + 1:]] if half else [words]
            for k, line in enumerate(lines):
                text(canvas, line, W / 2, (979 if half else 1003) + k * 50, 38, REGULAR, 0, seen, (0.93, 0.94, 0.97))
    return surface.makeImageSnapshot()


if check:  # one picture from the middle of every shot and every caption
    moments = sorted({round((at + until) / 2, 2) for (_, at), (_, until) in zip(CUTS, CUTS[1:] + [("", END)])} | {round(a + b * 0.85, 2) for a, b in T})
    sheet = skia.Surface(4 * 640, -(-len(moments) // 4) * 360)
    for k, t in enumerate(moments):
        sheet.getCanvas().drawImageRect(draw(t), skia.Rect.MakeXYWH(k % 4 * 640, k // 4 * 360, 640, 360), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear))
    sheet.makeImageSnapshot().save(out, skia.kJPEG)
    sys.exit()

encode = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", folder / "voice/v.wav", "-i", folder / "music.wav",
    "-filter_complex", f"[1]aresample=48000,loudnorm=I=-17:TP=-2,aresample=48000,pan=stereo|c0=c0|c1=c0,apad[v];[2]volume=-5dB[m];[v][m]amix=inputs=2:duration=longest:normalize=0,volume=-2.5dB,alimiter=limit=0.7:level=disabled[a]",
    "-map", "0:v", "-map", "[a]", "-t", f"{END:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
for n in range(round(END * FPS)):
    encode.stdin.write(draw(n / FPS).toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
encode.stdin.close()
sys.exit(encode.wait())
