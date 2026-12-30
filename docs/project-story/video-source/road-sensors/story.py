"""Can the lights see cars coming? The road sensor test of 29 December 2026.
Every number is from ../../data/sensor-test (training traffic, seeds 3 to 6). Drawings aren't to scale."""
from engine import AMBER, BLUE, GREEN, GREY, RED, TEXT, YELLOW, beat, box, dot, line, state, text, title

ROAD, MARK, SOFT = "#2A3040", "#4A5266", "#8A93A6"
Y, CROSS, STOP = 470, 1330, 1262  # middle of the street, of the crossing one, and the stop line


def junction(light, sensor=0, *cars):
    """The street we watch runs left to right. sensor is how far it reaches back, in pixels."""
    side = GREEN if light == RED else RED
    parts = [
        box("street", (960, Y), (1800, 120), ROAD, layer=0, round=0),
        box("crossing", (CROSS, 500), (120, 760), ROAD, layer=0, round=0),
        box("stop", (STOP, Y + 30), (6, 56), TEXT, layer=1, round=0),
        box("sensor", (STOP - sensor / 2, Y + 30), (max(1, sensor), 50), YELLOW, 0.28 if sensor else 0, layer=1, round=4),
        dot("light", (STOP - 4, Y + 92), 17, light),
        dot("side light", (CROSS + 92, Y - 84), 17, side),
    ]
    parts += [box(f"dash {i}", (90 + i * 88, Y), (40, 4), MARK, layer=1, round=0) for i in range(13)]
    return state(*parts, *cars)


def car(x, name="blue", color=BLUE):
    return box("car " + name, (x, Y + 30), (74, 36), color, layer=3, round=10)


def ruler(meters, y, color, label):
    left = STOP - meters * 7
    return state(
        line(f"ruler {meters}", ((STOP, y), (left, y)), color, 5),
        line(f"end {meters}", ((left, y - 14), (left, y + 14)), color, 5),
        text(f"ruler {meters}", (left - 18, y + 11), label, 32, color, align=1, weight=600),
    )


T1, T2, T3, T4, T5, T6 = ("Can the lights see cars coming?", "How early is early enough?", "Two changes, tested apart",
                          "Does the sensor help?", "Why it didn't help much", "Where we are now")

NAMES = ["No change", "Sensor", "Slow driving costs", "Both"]


def versions(done, crossed=()):
    out = []
    for i, name in enumerate(NAMES):
        y = 270 + i * 150
        out.append(state(text(f"v{i}", (820, y + 12), name, 38, TEXT, align=1)))
        for j in range(3):
            n = i + j * 4
            out.append(dot(f"{i}{j}", (960 + j * 150, y), 40, (RED if i in crossed else GREEN) if n < done else MARK, 1 if n < done else 0.5))
    return state(title(T3), *out)


def signed(v):
    return ("+" if v > 0 else "−") + f"{abs(v):.1f} s"


CARS = ["300", "1,000", "1,500", "2,000"]
ROUND = {1: [-2.5, -1.2, -1.8, -1.6], 2: [-1.5, 1.0, 1.1, -0.4]}


def change(rounds, name=T4):
    """Time lost per trip with the sensor, minus without it."""
    zero = 520
    parts = [title(name), text("what", (960, 180), "Time lost per trip, with the sensor compared to without", 34, SOFT),
             line("zero", ((180, zero), (1740, zero)), MARK, 4, layer=4),
             text("less", (1740, 880), "below the line: less time lost", 28, GREEN, align=1),
             text("more", (1740, 262), "above the line: more", 28, RED, align=1)]
    for r in (1, 2):
        left = 300 if r == 1 else 1120
        on = r in rounds
        if on:
            parts.append(text(f"round {r}", (left + 240, 330), f"Round {r}" + (", with light traffic practice" if r == 2 else ""), 32, TEXT, weight=600))
        for i, v in enumerate(ROUND[r]):
            x, h = left + i * 160, abs(v) * 90 if on else 1
            down = v < 0
            parts.append(box(f"r{r} {i}", (x, zero + (h / 2 if down else -h / 2)), (84, h), GREEN if down else RED, 1 if on else 0, round=4))
            if on:
                parts.append(text(f"r{r}v{i}", (x, zero + (h + 40 if down else -h - 18)), signed(v), 28, TEXT, weight=600))
                parts.append(text(f"r{r}c{i}", (x, zero - 16 if down else zero + 38), CARS[i], 26, SOFT))
    if 1 in rounds or 2 in rounds:
        parts.append(text("cars", (180, 880), "Numbers at the line: cars in the city", 28, SOFT, align=-1))
    return state(*parts)


def share(heavy, light):
    parts = [title(T5), text("what", (960, 200), "Time lost at a red light, measured in one run each", 36, SOFT)]
    for y, name, part, on in ((370, "2,000 cars", 0.05, heavy), (640, "300 cars", 0.51, light)):
        if not on:
            continue
        w = 1300
        parts += [
            text("n " + name, (360, y + 14), name, 40, TEXT, align=1, weight=600),
            box("all " + name, (420 + w / 2, y), (w, 100), "#46506A", round=6),
            box("part " + name, (420 + w * part / 2, y), (w * part, 100), YELLOW, round=6),
            text("p " + name, (420, y + 106), f"{round(part * 100)}% nobody near on the other street", 34, YELLOW, align=-1, weight=600),
        ]
    return state(*parts)


WAIT = [("300 cars", [38, 15, 19]), ("1,000 cars", [120, 95, 79]), ("1,500 cars", [175, 144, 132]), ("2,000 cars", [228, 194, 186])]


def result(groups, name=T6):
    base = 850
    parts = [title(name), text("what", (60, 180), "Average wait per trip in seconds, on training traffic", 34, SOFT, align=-1)]
    for label, color, x in (("Timer", GREY, 1150), ("Max-pressure", AMBER, 1330), ("Learned", BLUE, 1625)):
        parts += [box("key " + label, (x, 169), (30, 30), color, round=6), text("key " + label, (x + 28, 180), label, 32, TEXT, align=-1)]
    parts.append(line("base", ((120, base), (1800, base)), MARK, 4, layer=1))
    for g, (label, values) in enumerate(WAIT):
        on = g in groups
        x = 330 + g * 420
        if on:
            parts.append(text("g " + label, (x, base + 50), label, 34, TEXT, weight=600))
        for j, v in enumerate(values):
            h = v * 2.6 if on else 1
            parts.append(box(f"b{g}{j}", (x + (j - 1) * 110, base - h / 2), (92, h), (GREY, AMBER, BLUE)[j], 1 if on else 0, round=4))
            if on:
                parts.append(text(f"b{g}{j}", (x + (j - 1) * 110, base - h - 16), v, 34, TEXT, weight=600))
    return state(*parts)


def last(n):
    rows = [("Kept", GREEN, "Driving slowly now costs points"), ("Not yet", YELLOW, "The sensor, until the lights learn to use it"),
            ("Next", BLUE, "Quiet streets: that is where time is left to win")]
    parts = [title(T6)]
    for i, (word, color, words) in enumerate(rows[:n]):
        parts += [text("w" + word, (470, 330 + i * 170), word, 46, color, align=1, weight=600), text("x" + word, (530, 330 + i * 170), words, 42, TEXT, align=-1)]
    return state(*parts)


BEATS = [
    beat("A quiet junction. One car is coming, and nobody is crossing. But the light is red, so it has to stop.",
         (0, state(title(T1), junction(RED, 0, car(160)))), (0.12, state(title(T1), junction(RED, 0, car(STOP - 50))), 4.2)),
    beat("Igor's idea: put a sensor in the road. See the car early, and turn green before it brakes.",
         (0, state(title(T1), junction(RED, 0, car(160)))), (0.25, state(title(T1), junction(RED, 1100, car(160)))),
         (0.5, state(title(T1), junction(GREEN, 1100, car(420)))), (0.62, state(title(T1), junction(GREEN, 1100, car(1780))), 2.2), gap=0.6,
         say="Eegor's idea: put a sensor in the road. See the car early, and turn green before it brakes."),
    beat("The lights could already see 80 meters. But changing takes four and a half seconds, and drivers brake early.",
         (0, state(title(T2), junction(RED, 560), ruler(80, 660, YELLOW, "80 m: what the lights saw"))),
         say="The lights could already see eighty meters. But changing takes four and a half seconds, and drivers brake early."),
    beat("At 50 kilometers an hour, they would need about 135. That's the whole street.",
         (0, state(title(T2), junction(RED, 560), ruler(80, 660, YELLOW, "80 m: what the lights saw"))),
         (0.3, state(title(T2), junction(RED, 945), ruler(80, 660, YELLOW, "80 m: what the lights saw"), ruler(135, 760, GREEN, "135 m"))), gap=0.6,
         say="At fifty kilometers an hour, they would need about a hundred and thirty five. That's the whole street."),
    beat("So we tried two changes. The sensor, and a new rule: driving slowly costs points, not only standing still.",
         (0, versions(0))),
    beat("Four versions, and three trainings for each, because one good run can be luck.",
         (0, versions(0)), (0.3, versions(4)), (0.5, versions(8)), (0.7, versions(12)), gap=0.5),
    beat("Then a mistake. The first comparison ran with the sensor switched off. We threw those results out, and measured again.",
         (0, versions(12, (1, 3))), (0.72, versions(12)), gap=0.6),
    beat("In round one, the sensor looked good. Cars lost one to three seconds less on every trip.",
         (0, change(())), (0.12, change((1,)))),
    beat("For round two, the lights also practised in light traffic. And the advantage was mostly gone.",
         (0, change((1,))), (0.55, change((1, 2)))),
    beat("So we can't say that the sensor helps. Not yet.", (0, change((1, 2))), gap=0.6),
    beat("Here is why. With 2,000 cars, someone is almost always coming from the other side. Seeing further can't avoid that stop.",
         (0, share(0, 0)), (0.15, share(1, 0)),
         say="Here is why. With two thousand cars, someone is almost always coming from the other side. Seeing further can't avoid that stop."),
    beat("With 300 cars, half of the time lost at red is Igor's case: a red light, and nobody near on the other street.",
         (0, share(1, 0)), (0.12, share(1, 1)), gap=0.6,
         say="With three hundred cars, half of the time lost at red is Eegor's case: a red light, and nobody near on the other street."),
    beat("The other change helped a little, so we kept it. In normal and heavy traffic, the learned lights now lead.",
         (0, result(())), (0.35, result((1, 2, 3)))),
    beat("But in light traffic, max-pressure still wins. 15 seconds, against 19.",
         (0, result((1, 2, 3))), (0.08, result((0, 1, 2, 3))), gap=0.6,
         say="But in light traffic, max pressure still wins. Fifteen seconds, against nineteen."),
    beat("So the idea points at something real. The next step is teaching the lights to use it, on quiet streets.",
         (0, last(1)), (0.3, last(2)), (0.5, last(3))),
]
