"""Puts the trailer together: cut.py FOLDER sound.wav out.mp4 [--check]. The folder holds the pictures of every shot,
the voice made by speak.py in am_onyx/, and numbers.json with the results of the final test: {"less": 22}.
What happens when is in story.py. Captions stand in the black bar below the picture."""
import json, math, random, subprocess, sys
from pathlib import Path

import skia

from story import BEAT, CARDS, CARS, CUTS, END, EYES, FACE, LINES, METHODS

folder, sound, out, check = Path(sys.argv[1]), sys.argv[2], sys.argv[3], "--check" in sys.argv
NUMBERS = json.loads((folder / "numbers.json").read_text())  # of the final test: how much less waiting, in percent
FPS, W, H, TOP, HIGH = 30, 1920, 1080, 110, 804
VIEW = skia.Rect.MakeXYWH(0, TOP, W, HIGH)
MID = (W / 2, TOP + HIGH / 2)

spoken = json.loads((folder / "am_onyx/lengths.json").read_text())
names = {shot: sorted((folder / shot).glob("*.jpg")) for _, shot, *_ in CUTS if shot and shot != "outside"}
shots = [(at * BEAT, until * BEAT, shot, begin, pace) for (at, shot, begin, pace), (until, *_) in zip(CUTS, CUTS[1:] + [(END,)])]
search = json.loads(json.loads((folder / "search/about.json").read_text()))  # what the four methods found, and when


def clock(seconds):
    minutes = round(seconds / 60)
    return f"{minutes // 60} H {minutes % 60} MIN" if minutes >= 60 else f"{minutes} MIN"


NUMBERS["lost"] = clock(search["runs"][3]["seconds"])
assert NUMBERS["lost"] == "1 H 35 MIN", f"the voice has to say {NUMBERS['lost']}"
cards = [(at * BEAT, until * BEAT, big.format(**NUMBERS), small, skia.Color4f(skia.Color(*bytes.fromhex(colour[1:])))) for at, until, big, small, colour in CARDS]
HITS = [at for at, *_ in cards ] + [EYES * BEAT, FACE * BEAT] + [at for at, _, shot, *_ in shots if shot == "crash"]
SHOWN = [beat * BEAT for beat in CARS]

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
    if shot in names and not check:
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
    u, left = t - at, until - t
    size = next(s for s in range(330, 60, -5) if skia.Font(HEAVY, s).measureText(big) < 1560)
    slam = 1 + 1.5 * (1 - clamp(u / 0.13)) ** 2 + 0.018 * u
    gone = (1 - clamp(left / 0.12)) ** 2 if until < END * BEAT - 2 else 0
    canvas.save()
    canvas.translate(MID[0] - gone * 1800, MID[1] - (30 if small else 0))
    canvas.scale(slam, slam)
    alpha = clamp(u / 0.07)
    spread = 16 * math.exp(-u * 9) + 2.5
    for shift, tint in ((-spread, skia.Color4f(0.1, 0.75, 1, 1)), (spread, skia.Color4f(1, 0.15, 0.3, 1))):
        write(canvas, big, shift, size * 0.34, size, HEAVY, tint, 0.75 * alpha, glow=False)
    write(canvas, big, 0, size * 0.34, size, HEAVY, color, alpha)
    if small:
        write(canvas, small, 0, size * 0.34 + 84, 40, PLAIN, alpha=alpha * ramp(u, 0.35, 0.6))
    canvas.restore()


def labels(canvas, shown):
    """The name over each map. Once a method has found a way: how long the drive takes."""
    gold = skia.Color4f(1, 0.7, 0.28, 1)
    if shown < search["first"]:
        for k, (name, run) in enumerate(zip(METHODS, search["runs"])):
            x, since = 20 + 305 + k * 635, shown - run["found"]
            slam = 1 + 1.0 * math.exp(-max(0, since) * 14) if since > 0 else 1
            write(canvas, name, x, TOP + 118, 84, HEAVY, gold if since > 0 else skia.Color4f(1, 1, 1, 1))
            if since > 0:
                canvas.save()
                canvas.translate(x, TOP + 730)
                canvas.scale(slam, slam)
                write(canvas, clock(run["seconds"]), 0, 0, 92, HEAVY, gold)
                canvas.restore()
        return
    # How much faster than at first it is being shown: fast forward.
    ticks = search["ticks"]
    near = [x for x in ticks if shown - 0.25 < x <= shown + 0.25]
    faster = len(near) / 0.5 / 8
    if faster > 1.6 and shown < ticks[-1]:
        for k in (0, 1):
            path = skia.Path()
            path.addPoly([skia.Point(1560 + k * 42, TOP + 60), skia.Point(1600 + k * 42, TOP + 88), skia.Point(1560 + k * 42, TOP + 116)], True)
            canvas.drawPath(path, white(0.55 + 0.45 * ((int(shown * 6) + k) % 2)))
        write(canvas, f"×{faster:.0f}", 1740, TOP + 116, 78, HEAVY)


def outside(canvas, u):
    """Outside the browser Go and Blood are equally fast: a crowd of cars for each, and the blue one catches up."""
    grown = 1 - (1 - ramp(u, 1.3, 2.7)) ** 3
    for x, radius, (name, color) in ((610, 145 + 155 * grown, ("Go", (0.27, 0.77, 1))), (1310, 300, ("Blood", (1, 0.23, 0.31)))):
        dots = []
        for row in range(-34, 35):
            drift = (u * 46 * (1 if row % 2 else -1)) % 13
            for column in range(-25, 26):
                dx, dy = column * 13 + drift, row * 9
                if dx * dx + dy * dy < radius * radius:
                    dots.append(skia.Rect.MakeXYWH(x + dx - 4, MID[1] + dy - 2, 8, 4))
        paint = skia.Paint(Color4f=skia.Color4f(*color, 1))
        for dot in dots:
            canvas.drawRect(dot, paint)
        write(canvas, name, x, MID[1] + 26, 76, HEAVY)


surface = skia.Surface(W, H)
# The two tones of an impact frame: only the brightest parts stay, then the other way round.
INK = [skia.ColorFilters.Matrix([s * v for v in (1.6, 4.2, 0.6)] + [0, off] + [s * v for v in (1.6, 4.2, 0.6)] + [0, off] + [s * v for v in (1.6, 4.2, 0.6)] + [0, off] + [0, 0, 0, 1, 0]) for s, off in ((1, -0.45), (-1, 1.15))]
SPLIT = [skia.ColorFilters.Matrix([float(i == k and i == j) for i in range(4) for j in range(5)][:15] + [0, 0, 0, 1, 0]) for k in range(3)]


def draw(t):
    canvas = surface.getCanvas()
    canvas.clear(skia.ColorBLACK)
    k = max(i for i, (at, *_) in enumerate(shots) if at <= t)
    at, until, shot, begin, pace = shots[k]
    u = t - at
    since = min([t - h for h in HITS if h <= t] or [9])
    flash = min([t - h for h in SHOWN if h <= t] or [9])
    glimpse = until - at < 0.3
    canvas.save()
    canvas.clipRect(VIEW)
    if shot == "outside":
        outside(canvas, u)
    elif shot:
        files, shown = names[shot], source(at, until, shot, begin, pace, t)
        still = shot == "domains" and since * FPS < 3.99  # an impact frame stands still, or the falling light would flicker
        if still:
            shown += 3 / FPS - since
        picture = skia.Image.open(str(files[min(len(files) - 1, int(shown * FPS + 0.5))]))
        flat = shot in ("search", "languages", "mind")  # things to follow: hold them still
        zoom = 1.0 if flat else 1 + 0.10 * math.exp(-min(u, flash) * 7) + (0 if shot == "cars" else 0.03 * u / (until - at))
        force = (0 if still else 5 if flat else 20) * math.exp(-since * 8)
        zoom += force / 400
        canvas.save()
        canvas.translate(MID[0] + force * math.sin(t * 91), MID[1] + force * math.sin(t * 73 + 1))
        canvas.scale(zoom, zoom)
        where = skia.Rect.MakeXYWH(-W / 2, -HIGH / 2, W, HIGH)
        smooth = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
        apart = 0 if flat else 14 * math.exp(-since * 11) + 12 * math.exp(-flash * 14) + (9 if glimpse else 0)
        frame = int(since * FPS + 0.01)
        whip = 1 - u / 0.14 if k and not glimpse and not flat and u < 0.14 and since > 0.2 else 0
        if frame < 4 and not flat:  # impact frames, as in anime: two pictures in ink, two inverted (not in the strips, they are bright enough)
            canvas.drawImageRect(picture, where, smooth, skia.Paint(ColorFilter=INK[0 if shot == "domains" else frame // 2]))
        elif whip > 0:  # the camera is thrown over from the shot before
            blur = skia.ImageFilters.Blur(90 * whip, 0.01, skia.TileMode.kClamp)
            canvas.drawImageRect(picture, where.makeOffset((-1 if k % 2 else 1) * 500 * whip**2, 0).makeOutset(520 * whip, 0), smooth, skia.Paint(ImageFilter=blur))
        elif apart > 1:  # the colours come apart for a moment
            for filter, shift in zip(SPLIT, (-apart, 0, apart)):
                canvas.drawImageRect(picture, where.makeOffset(shift, 0), smooth, skia.Paint(ColorFilter=filter, BlendMode=skia.BlendMode.kPlus))
        else:
            canvas.drawImageRect(picture, where, smooth)
        canvas.restore()
    for a, b, big, *_ in cards:
        if a <= t < b and ("%" in big or "MIN" in big or big == "DRIVEAROUND"):
            canvas.drawRect(VIEW, skia.Paint(Color4f=skia.Color4f(0.01, 0.02, 0.07, 0.6 * ramp(t, a, a + 0.15))))
    if since < 0.55 and shot != "domains":
        speed_lines(canvas, t, 1 - since / 0.55)
    if shot == "search":
        labels(canvas, shown)
    for a, b, *what in cards:
        if a <= t < b:
            card(canvas, t, a, b, *what)
    if since < 0.3:
        canvas.drawRect(VIEW, white((0.4 if since * FPS >= 4 and shot != "domains" else 0) * math.exp(-since * 16)))
    black = max(1 - ramp(t, 0, 2), ramp(t, END * BEAT - 1.4, END * BEAT - 0.2))
    first_black = next(a for a, _, s, *_ in shots if s is None)
    black = max(black, ramp(t, first_black - 1.2, first_black) if t < first_black else 0)
    if black:
        canvas.drawRect(VIEW, skia.Paint(Color4f=skia.Color4f(0, 0, 0, black)))
    canvas.restore()
    for (beat, name, say, caption), (after, *_) in zip(LINES, LINES[1:] + [(END,)]):
        begin, end = beat * BEAT, min(beat * BEAT + spoken[name], after * BEAT - 0.65)
        seen = ramp(t, begin - 0.1, begin + 0.1) * (1 - ramp(t, end + 0.3, end + 0.5))
        if seen and caption != "":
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
