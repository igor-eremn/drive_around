"""Puts the trailer together: cut.py FOLDER sound.wav out.mp4 [--check]. The folder holds the pictures of every shot,
the voice made by speak.py in am_onyx/, and numbers.json with the results of the final test: {"less": 22, "learned": 185, "timer": 237}.
What happens when is in story.py. Captions stand in the black bar below the picture."""
import json, math, random, subprocess, sys
from pathlib import Path

import skia

from story import BEAT, CARDS, CUTS, END, LINES, METHODS

folder, sound, out, check = Path(sys.argv[1]), sys.argv[2], sys.argv[3], "--check" in sys.argv
NUMBERS = json.loads((folder / "numbers.json").read_text())  # of the final test: less, learned, timer
FPS, W, H, TOP, HIGH = 30, 1920, 1080, 110, 804
VIEW = skia.Rect.MakeXYWH(0, TOP, W, HIGH)
MID = (W / 2, TOP + HIGH / 2)

spoken = json.loads((folder / "am_onyx/lengths.json").read_text())
names = {shot: sorted((folder / shot).glob("*.jpg")) for _, shot, *_ in CUTS if shot}
shots = [(at * BEAT, until * BEAT, shot, begin, pace) for (at, shot, begin, pace), (until, *_) in zip(CUTS, CUTS[1:] + [(END,)])]
cards = [(at * BEAT, until * BEAT, big.format(**NUMBERS), small.format(**NUMBERS), skia.Color4f(skia.Color(*bytes.fromhex(colour[1:])))) for at, until, big, small, colour in CARDS]
found = json.loads(json.loads((folder / "search/about.json").read_text()))  # what the four methods found
HITS = [at for at, _, big, small, _ in cards if small != "low" and shots[max(i for i, s in enumerate(shots) if s[0] <= at)][2] != "languages"] + [at for at, _, shot, *_ in shots if shot == "crash"]

clamp = lambda x: min(1.0, max(0.0, x))
ramp = lambda t, a, b: clamp((t - a) / (b - a))
white = lambda alpha: skia.Paint(AntiAlias=True, Color4f=skia.Color4f(1, 1, 1, alpha))
family = lambda name, weight, slant: skia.Typeface(name, skia.FontStyle(weight, skia.FontStyle.kNormal_Width, slant))
HEAVY = family("Avenir Next Condensed", 800, skia.FontStyle.kItalic_Slant)
PLAIN = family("Avenir Next", 500, skia.FontStyle.kUpright_Slant)


def source(at, until, shot, begin, pace, t):
    """Which second of the shot is seen at this moment."""
    u = t - at
    if pace == "fit":
        return u / (until - at) * (len(names[shot]) - 1) / FPS
    if isinstance(pace, list):
        for (a, x), (b, y) in zip(pace, pace[1:]):
            if u <= b:
                return x + (y - x) * (u - a) / (b - a)
        return pace[-1][1]
    return begin + u * pace


for at, until, shot, begin, pace in shots:
    if shot and not check:
        need = round(source(at, until, shot, begin, pace, until - 1 / FPS) * FPS) + 1
        assert len(names[shot]) >= need, f"{shot} has {len(names[shot])} pictures, needs {need}"


def write(canvas, words, x, y, size, face, color=skia.Color4f(1, 1, 1, 1), alpha=1.0, glow=True):
    font = skia.Font(face, size)
    x -= font.measureText(words) / 2
    if glow:
        dark = skia.Paint(AntiAlias=True, Color4f=skia.Color4f(0.01, 0.02, 0.07, 0.85 * alpha), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, max(4, size / 7)))
        canvas.drawString(words, x, y, font, dark)
    canvas.drawString(words, x, y, font, skia.Paint(AntiAlias=True, Color4f=skia.Color4f(color.fR, color.fG, color.fB, alpha)))


def speed_lines(canvas, t, strength):
    """Lines that rush toward the middle, drawn anew twelve times a second, as by hand."""
    draw = random.Random(int(t * 12))
    for _ in range(70):
        angle, width = draw.uniform(0, 2 * math.pi), draw.uniform(0.003, 0.014)
        inner, outer = draw.uniform(520, 900), 1300
        path = skia.Path()
        path.moveTo(MID[0] + math.cos(angle) * inner * 1.25, MID[1] + math.sin(angle) * inner * 0.62)
        for side in (-width, width):
            path.lineTo(MID[0] + math.cos(angle + side) * outer * 1.25, MID[1] + math.sin(angle + side) * outer)
        path.close()
        canvas.drawPath(path, white(0.55 * strength))


def card(canvas, t, at, until, big, small, color):
    """Slams in from large, creeps on, and is thrown out to the left."""
    u, left, low = t - at, until - t, small == "low"
    size = next(s for s in range(150 if low else 330, 60, -5) if skia.Font(HEAVY, s).measureText(big) < 1560)
    slam = 1 + 1.5 * (1 - clamp(u / 0.13)) ** 2 + 0.018 * u
    gone = (1 - clamp(left / 0.12)) ** 2 if until < END * BEAT - 2 else 0
    y = TOP + HIGH - 70 if low else MID[1] + size * 0.34 - (30 if small else 0)
    canvas.save()
    canvas.translate(MID[0] - gone * 1800, y - size * 0.34)
    canvas.scale(slam, slam)
    alpha = clamp(u / 0.07)
    spread = 16 * math.exp(-u * 9) + 2.5
    for shift, tint in ((-spread, skia.Color4f(0.1, 0.75, 1, 1)), (spread, skia.Color4f(1, 0.15, 0.3, 1))):
        write(canvas, big, shift, size * 0.34, size, HEAVY, tint, 0.75 * alpha, glow=False)
    write(canvas, big, 0, size * 0.34, size, HEAVY, color, alpha)
    if small and not low:
        write(canvas, small, 0, size * 0.34 + 84, 40, PLAIN, alpha=alpha * ramp(u, 0.35, 0.6))
    canvas.restore()


def clock(seconds):
    return f"{seconds // 3600:.0f} h {seconds % 3600 // 60:.0f} min" if seconds >= 3600 else f"{seconds / 60:.0f} min"


def labels(canvas, t, shown):
    """The names of the four methods over their maps, and how long their way takes once they have it."""
    for k, ((beat, name), run) in enumerate(zip(METHODS, found)):
        u = t - beat * BEAT
        if u < 0:
            continue
        arrived = shown - run["blocks"] / 32  # it looks at 32 blocks a second
        x, slam = 12 + (k + 0.5) * (W - 24) / 4, 1 + 1.3 * (1 - clamp(u / 0.13)) ** 2
        canvas.save()
        canvas.translate(x, TOP + 82)
        canvas.scale(slam, slam)
        write(canvas, name, 0, 0, 84, HEAVY, skia.Color4f(1, 0.7, 0.28, 1) if arrived > 0 else skia.Color4f(1, 1, 1, 1), clamp(u / 0.07))
        canvas.restore()
        if arrived > 0:
            write(canvas, f"{clock(run['seconds'])} to drive", x, TOP + HIGH - 110, 52, PLAIN, alpha=clamp(arrived / 0.3))


surface = skia.Surface(W, H)
SPLIT = [skia.ColorFilters.Matrix([float(i == k and i == j) for i in range(4) for j in range(5)][:15] + [0, 0, 0, 1, 0]) for k in range(3)]


def draw(t):
    canvas = surface.getCanvas()
    canvas.clear(skia.ColorBLACK)
    k = max(i for i, (at, *_) in enumerate(shots) if at <= t)
    at, until, shot, begin, pace = shots[k]
    u = t - at
    since = min([t - h for h in HITS if h <= t] or [9])
    canvas.save()
    canvas.clipRect(VIEW)
    if shot:
        files, shown = names[shot], source(at, until, shot, begin, pace, t)
        picture = skia.Image.open(str(files[min(len(files) - 1, int(shown * FPS + 0.5))]))
        flat = shot in ("search", "languages", "compare")  # things to read: hold them still
        zoom = 1.0 if flat else 1 + 0.10 * math.exp(-u * 7) + 0.03 * u / (until - at)
        force = (5 if flat else 20) * math.exp(-since * 8)
        zoom += force / 400
        canvas.save()
        canvas.translate(MID[0] + force * math.sin(t * 91), MID[1] + force * math.sin(t * 73 + 1))
        canvas.scale(zoom, zoom)
        where = skia.Rect.MakeXYWH(-W / 2, -HIGH / 2, W, HIGH)
        smooth = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
        apart = 0 if flat else 14 * math.exp(-since * 11)
        if apart > 1:  # the colours come apart for a moment
            for filter, shift in zip(SPLIT, (-apart, 0, apart)):
                canvas.drawImageRect(picture, where.makeOffset(shift, 0), smooth, skia.Paint(ColorFilter=filter, BlendMode=skia.BlendMode.kPlus))
        else:
            canvas.drawImageRect(picture, where, smooth)
        canvas.restore()
        if k and u < 0.13 and until - at < 4.5:  # a slanted edge sweeps across in the fast part
            x = W * 1.25 * (1 - u / 0.13) - 200
            path = skia.Path()
            path.addPoly([skia.Point(x, TOP + HIGH), skia.Point(x + 260, TOP), skia.Point(x + 520, TOP), skia.Point(x + 260, TOP + HIGH)], True)
            canvas.drawPath(path, white(0.9))
    for a, b, big, *_ in cards:
        if a <= t < b and ("%" in big or big == "DRIVEAROUND"):
            canvas.drawRect(VIEW, skia.Paint(Color4f=skia.Color4f(0.01, 0.02, 0.07, 0.6 * ramp(t, a, a + 0.15))))
        elif a <= t < b and shot == "languages":
            canvas.drawRect(VIEW, skia.Paint(Color4f=skia.Color4f(0.01, 0.02, 0.07, 0.72)))
    if since < 0.55:
        speed_lines(canvas, t, 1 - since / 0.55)
    if shot == "search":
        labels(canvas, t, shown)
    for a, b, *what in cards:
        if a <= t < b:
            card(canvas, t, a, b, *what)
    if since < 0.3:
        canvas.drawRect(VIEW, white(0.75 * math.exp(-since * 16)))
    black = max(1 - ramp(t, 0, 2), ramp(t, END * BEAT - 1.4, END * BEAT - 0.2))
    first_black = next(a for a, _, s, *_ in shots if s is None)
    black = max(black, ramp(t, first_black - 1.2, first_black) if t < first_black else 0)
    if black:
        canvas.drawRect(VIEW, skia.Paint(Color4f=skia.Color4f(0, 0, 0, black)))
    canvas.restore()
    for beat, name, say, caption in LINES:
        begin, end = beat * BEAT, beat * BEAT + spoken[name]
        seen = ramp(t, begin - 0.1, begin + 0.1) * (1 - ramp(t, end + 0.3, end + 0.5))
        if seen and name not in ("one", "more", "thing"):  # those fill the screen
            write(canvas, caption or say, W / 2, 1005, 42, PLAIN, skia.Color4f(0.93, 0.94, 0.97, 1), seen, glow=False)
    return surface.makeImageSnapshot()


if check:  # one picture from every shot, card and spoken line
    moments = sorted({round(a + (b - a) * 0.6, 2) for a, b, *_ in shots} | {round(a + 0.06, 2) for a, *_ in cards} | {round(a + 0.5, 2) for a, *_ in cards} | {round(b * BEAT + spoken[name] * 0.8, 2) for b, name, *_ in LINES})
    sheet = skia.Surface(5 * 560, -(-len(moments) // 5) * 315)
    for k, t in enumerate(moments):
        sheet.getCanvas().drawImageRect(draw(t), skia.Rect.MakeXYWH(k % 5 * 560, k // 5 * 315, 560, 315), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear))
    sheet.makeImageSnapshot().save(out, skia.kJPEG)
    sys.exit()

total, last = round(END * BEAT * FPS), ["-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p"]
if "--part" in sys.argv:
    first, stop = map(int, sys.argv[-2:])
    encode = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *last, "-threads", "2", out], stdin=subprocess.PIPE)
    for n in range(first, stop):
        encode.stdin.write(draw(n / FPS).toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
    encode.stdin.close()
    sys.exit(encode.wait())

# Six parts at the same time, then joined.
PARTS = 6
files = [folder / f"part{i}.mp4" for i in range(PARTS)]
running = [subprocess.Popen([sys.executable, __file__, str(folder), sound, str(file), "--part", str(total * i // PARTS), str(total * (i + 1) // PARTS)]) for i, file in enumerate(files)]
assert not any([p.wait() for p in running]), "a part failed"
(folder / "parts.txt").write_text("".join(f"file '{file.name}'\n" for file in files))
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-i", str(folder / "parts.txt"), "-i", sound, "-map", "0:v", "-map", "1:a", "-af", "loudnorm=I=-15:TP=-1.5,aresample=48000",
    "-t", f"{END * BEAT:.3f}", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
for file in files:
    file.unlink()
