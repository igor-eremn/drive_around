"""How the traffic lights learned: the whole project, up to the final test of 29 December 2026.
Numbers come from ../../README.md and ../../data. Curves are drawn from the logs. Junctions are examples, not to scale."""
import json, math, random, re
from pathlib import Path

from engine import AMBER, BLUE, GREEN, GREY, PANEL, RED, TEXT, YELLOW, box, dot, line, state, text, title
from engine import beat as plain_beat

DATA = Path(__file__).parents[2] / "data"
ROAD, MARK, SOFT = "#2A3040", "#4A5266", "#8A93A6"

SPOKEN = {"2,000": "two thousand", "1,000": "one thousand", "12,000": "twelve thousand", "133": "a hundred and thirty three", "425": "four hundred and twenty five",
          "132": "a hundred and thirty two", "117": "a hundred and seventeen", "500": "five hundred", "300": "three hundred", "85": "eighty five",
          "76": "seventy six", "46": "forty six", "21": "twenty one", "18": "eighteen", "12": "twelve", "10": "ten"}


def beat(caption, *states, gap=0.35):
    say = re.sub(r"\d[\d,]*\d|\d", lambda m: SPOKEN[m[0]], caption).replace("ax-pressure", "ax pressure")
    return plain_beat(caption, *states, say=say, gap=gap)


# ─── A junction: one street from the left, one from below ────────────────────

CX, Y = 1260, 440
STOP_X, STOP_Y = CX - 68, Y + 68


def junction(main, *cars, sensor=0.0):
    """main: the light of the street from the left. The other one shows the opposite."""
    other = GREEN if main == RED else RED
    parts = [box("street", (960, Y), (2000, 120), ROAD, layer=0, round=0), box("crossing", (CX, 440), (120, 940), ROAD, layer=0, round=0),
             box("stop a", (STOP_X, Y + 30), (6, 56), TEXT, layer=1, round=0), box("stop b", (CX + 30, STOP_Y), (56, 6), TEXT, layer=1, round=0),
             box("sensor", (STOP_X - max(1, sensor) / 2, Y + 30), (max(1, sensor), 50), YELLOW, 0.28 if sensor else 0, layer=1, round=4),
             dot("light a", (STOP_X - 4, Y + 94), 18, main), dot("light b", (CX + 94, STOP_Y + 4), 18, other)]
    parts += [box(f"dash a{i}", (60 + i * 90, Y), (42, 4), MARK, layer=1, round=0) for i in range(22) if abs(60 + i * 90 - CX) > 90]
    parts += [box(f"dash b{i}", (CX, 20 + i * 80), (4, 38), MARK, layer=1, round=0) for i in range(11) if abs(20 + i * 80 - Y) > 90]
    return state(*parts, *cars)


def left(i, x, color=BLUE):
    return box(f"left {i}", (x, Y + 30), (74, 36), color, layer=3, round=10)


def below(i, y, color=AMBER):
    return box(f"below {i}", (CX + 30, y), (36, 74), color, layer=3, round=10)


def queue_left(n, shift=0, first=0):
    return [left(i, STOP_X - 50 - (i - first) * 92 + shift) for i in range(first, first + n)]


def queue_below(n, shift=0, first=0):
    return [below(i, STOP_Y + 50 + (i - first) * 92 - shift) for i in range(first, first + n)]


GONE = 1000


def words(*rows, x=90, y=640, size=36):
    """Up to four rows in the free corner at the bottom left. A row is (words, color)."""
    return state(*[text("row " + w, (x, y + i * 62), w, size, c, align=-1, weight=600) for i, (w, c) in enumerate(rows)])


# ─── The early city ──────────────────────────────────────────────────────────

TILE = 92


def tiles(*cars):
    parts = []
    for i in range(14):
        for j in range(8):
            street = j == 3 or i == 6
            parts.append(box(f"tile {i} {j}", (362 + i * TILE, 190 + j * TILE), (TILE - 6, TILE - 6), "#39415A" if street else PANEL, layer=0, round=6))
    for n, (i, j, c) in enumerate(cars):
        parts.append(box(f"tile car {n}", (362 + i * TILE, 190 + j * TILE), (56, 40), c, layer=3, round=8))
    return state(*parts)


def hops(steps=6):
    out = []
    for s in range(steps):
        out.append((round(0.42 + s * 0.09, 3), state(title(T1), tiles((1 + s, 3, BLUE), (6, 7 - s, AMBER), (12 - s, 3, GREEN))), 0.16))
    return out


ROADS = [((0, 330), (640, 330), (1000, 560), (1920, 560)), ((0, 760), (760, 760), (1140, 380), (1920, 300)), ((800, -80), (640, 520), (1000, 880), (1920, 850))]


def curve(p, u):
    a, b, c, d = p
    at = [(1 - u) ** 3 * a[k] + 3 * (1 - u) ** 2 * u * b[k] + 3 * (1 - u) * u * u * c[k] + u ** 3 * d[k] for k in (0, 1)]
    way = [3 * (1 - u) ** 2 * (b[k] - a[k]) + 6 * (1 - u) * u * (c[k] - b[k]) + 3 * u * u * (d[k] - c[k]) for k in (0, 1)]
    return at, math.degrees(math.atan2(way[1], way[0]))


def lanes(count, moved):
    parts = []
    for r, p in enumerate(ROADS):
        parts.append(line(f"road {r}", [tuple(curve(p, k / 60)[0]) for k in range(61)], ROAD, 100, layer=0))
        parts.append(line(f"middle {r}", [tuple(curve(p, k / 60)[0]) for k in range(61)], MARK, 3, layer=1))
        for side in (-1, 1):
            for n in range(17):
                shown = (n * 7 + r * 5 + side) % 17 < count
                u = 0.02 + n * 0.055 + moved * (0.03 if side > 0 else -0.03)
                (x, y), turn = curve(p, max(0, min(1, u)))
                x, y = x - side * 26 * math.sin(math.radians(turn)), y + side * 26 * math.cos(math.radians(turn))
                parts.append(box(f"lane car {r} {side} {n}", (x, y), (50, 26), (BLUE, AMBER, GREEN, GREY)[(n + r) % 4], 1 if shown else 0, turn=turn, layer=3, round=8))
    return state(*parts)


# ─── Locked runs, the network, the training loop ─────────────────────────────


def locked(shown, opened=0):
    parts = []
    for i in range(10):
        x, y = 480 + i % 5 * 240, 370 + i // 5 * 260
        on, free = i < shown, i < opened
        c = GREEN if free else YELLOW
        parts += [box(f"run {i}", (x, y), (190, 200), PANEL, 1 if on else 0, layer=0, round=16),
                  line(f"shackle {i}", ((x - 26, y - 14), (x - 26, y - 48), (x + 26, y - 48), (x + 26, y - 14)) if not free else
                       ((x - 26, y - 14), (x - 26, y - 70), (x + 26, y - 70), (x + 26, y - 50)), c, 9 if on else 0.1, layer=1),
                  box(f"lock {i}", (x, y + 16), (80, 62), c, 1 if on else 0, layer=2, round=10)]
        if on:
            parts.append(text(f"run {i}", (x, y + 84), f"Run {i + 1}", 26, SOFT))
    return state(*parts)


random.seed(4)
IN = [(560, 170 + i * 34 + i // 5 * 8) for i in range(21)]
HID = [(980 + i // 16 * 90, 185 + i % 16 * 43 + i // 16 * 14) for i in range(32)]
OUT = [(1440, 400), (1440, 640)]
WIRES = [(IN[i], HID[h]) for i in range(21) for h in random.sample(range(16), 3)]
WIRES2 = [(HID[h], o) for h in range(32) for o in OUT if random.random() < 0.6]


def network(flow=0.0, flow2=0.0, answer=False):
    parts = [line(f"w{i}", w, "#2C3446", 2, layer=0) for i, w in enumerate(WIRES + WIRES2)]
    parts += [line(f"f{i}", w, BLUE, 2, shown=flow, layer=1) for i, w in enumerate(WIRES)]
    parts += [line(f"g{i}", w, BLUE, 2, shown=flow2, layer=1) for i, w in enumerate(WIRES2)]
    parts += [dot(f"in {i}", p, 12, YELLOW if i == 20 else (BLUE, BLUE, AMBER, AMBER)[i // 5]) for i, p in enumerate(IN)]
    parts += [dot(f"hid {i}", p, 14, GREY if flow < 0.5 else TEXT) for i, p in enumerate(HID)]
    names = ["The two green streets", "The two red streets", "How long it has been green"]
    parts += [text("n0", (500, 330), names[0], 30, BLUE, align=1), text("n1", (500, 690), names[1], 30, AMBER, align=1), text("n2", (500, 888), names[2], 30, YELLOW, align=1)]
    parts += [text("c0", (560, 146), "21 numbers", 28, SOFT), text("c1", (1025, 146), "32 cells", 28, SOFT), text("c2", (1440, 300), "2 answers", 28, SOFT)]
    parts += [dot("keep", OUT[0], 34, MARK if answer else GREY), dot("switch", OUT[1], 42 if answer else 34, GREEN if answer else GREY),
              text("keep", (1500, 414), "Keep the green", 38, SOFT if answer else TEXT, align=-1, weight=600), text("switch", (1500, 654), "Switch", 38, GREEN if answer else TEXT, align=-1, weight=600)]
    return state(*parts)


LOOP = [((560, 320), "1  Look", "at all the streets"), ((1360, 320), "2  Choose", "keep or switch"), ((1360, 740), "3  Count the cost", "waiting and slow cars"), ((560, 740), "4  Adjust", "the network a little")]


def loop(at):
    parts = [line("loop", [LOOP[0][0], LOOP[1][0], LOOP[2][0], LOOP[3][0], LOOP[0][0]], MARK, 6, layer=0)]
    for i, (p, head, under) in enumerate(LOOP):
        parts += [box(f"loop {i}", p, (470, 190), "#33405E" if i == at % 4 else PANEL, layer=1, round=18), text(f"loop {i}", (p[0], p[1] - 4), head, 42, TEXT, weight=600), text(f"under {i}", (p[0], p[1] + 48), under, 30, SOFT)]
    (x, y) = LOOP[at % 4][0]
    parts.append(dot("token", (x, y - 95), 17, YELLOW, layer=4))
    return state(*parts)


def cities(moved, lessons=0.0):
    parts = [text("minute", (960, 170), "One minute of traffic, in several cities at once", 34, SOFT)]
    for n in range(8):
        x, y = 330 + n % 4 * 420, 330 + n // 4 * 270
        parts.append(box(f"city {n}", (x, y), (360, 220), PANEL, layer=0, round=14))
        for k in (-1, 1):
            parts += [box(f"h{n}{k}", (x, y + k * 45), (360, 20), "#39415A", layer=1, round=0), box(f"v{n}{k}", (x + k * 80, y), (20, 220), "#39415A", layer=1, round=0)]
        for c in range(6):
            at = -160 + (c * 38 + n * 23) % 210 + moved * (60 + c * 11)
            parts.append(dot(f"cc{n}{c}", (x + min(165, at), y + (-45 if c % 2 else 45)), 8, (BLUE, AMBER, GREEN)[c % 3]))
    if lessons:
        parts += [box("lessons back", (960, 850), (1200, 34), PANEL, layer=1), box("lessons", (360 + 600 * lessons, 850), (1200 * lessons, 34), GREEN, layer=2),
                  text("lessons", (960, 806), "Then 500 lessons from what happened", 34, GREEN, weight=600)]
    return state(*parts)


LOG = (DATA / "rule-test/runs/F-s1.log").read_text()
CHANCE = [(int(a), int(b)) for a, b in re.findall(r"round (\d+) of.*?random (\d+)%", LOG)]


def chance(shown):
    parts = [text("what", (960, 170), "How many choices are random, in one training of 250 rounds", 34, SOFT), line("base", ((200, 850), (1720, 850)), MARK, 4, layer=4)]
    for i, (r, v) in enumerate(CHANCE):
        x, on = 275 + i * 152, i < shown
        h = v * 6.6 if on else 1
        parts.append(box(f"chance {i}", (x, 850 - h / 2), (104, h), AMBER, 1 if on else 0, round=5))
        parts.append(text(f"round {i}", (x, 895), r, 28, SOFT))
        if on:
            parts.append(text(f"chance {i}", (x, 850 - h - 16), f"{v}%", 30, TEXT, weight=600))
    parts.append(text("rounds", (110, 895), "Round", 28, SOFT))
    return state(*parts)


# ─── Curves from the logs ────────────────────────────────────────────────────

RUNS = json.loads((DATA / "training-curves.json").read_text())["runs"]
SHORT = next(v for k, v in RUNS.items() if "short run" in k)
LONG = next(v for k, v in RUNS.items() if "long A" in k)


def graph(name, data, low, high, ticks, shown, color=BLUE, *extra):
    """extra: (index, words, color, dx, dy)"""
    last = data[-1][0]
    at = lambda r, w: (260 + r / last * 1480, 850 - (w - low) / (high - low) * 620)
    parts = [text("what", (260, 170), "Average wait on training traffic, in seconds", 32, SOFT, align=-1), text("rounds", (1740, 910), f"{last} rounds of training", 30, SOFT, align=1)]
    if low:
        parts.append(text("cut", (260, 910), f"The scale starts at {low}", 28, SOFT, align=-1))
    for v in ticks:
        y = at(0, v)[1]
        parts += [line(f"{name} tick {v}", ((260, y), (1740, y)), "#2C3446", 2, layer=0), text(f"{name} tick {v}", (235, y + 10), v, 28, SOFT, align=1)]
    pts = [at(r, w) for r, w in data]
    parts.append(line(name, pts, color, 7, shown=shown))
    for i, w, c, dx, dy in extra:
        x, y = pts[i]
        parts += [dot(f"{name} mark {i}", (x, y), 14, c, layer=4), text(f"{name} mark {i}", (x + dx, y + dy), w, 36, c, weight=600)]
    return state(*parts)


# ─── Lists and bars ──────────────────────────────────────────────────────────

SUSPECTS = [("Corrections too big", RED), ("It only sees 80 meters", RED), ("The next choice judged too kindly", RED), ("Too little chance", RED), ("It looks too far ahead", YELLOW)]


def suspects(done, final=False):
    parts = []
    for i, (w, c) in enumerate(SUSPECTS):
        y, on = 260 + i * 132, i < done
        c = RED if final else c
        parts += [box(f"sus {i}", (960, y), (1240, 104), PANEL, layer=0, round=14), text(f"sus {i}", (400, y + 14), w, 40, TEXT, align=-1), dot(f"sus {i}", (1500, y), 24, c if on else MARK)]
        if on:
            verdict = "No" if c == RED else "Maybe"
            parts.append(text(f"verdict {i}", (1455, y + 14), verdict, 36, c, align=1, weight=600))
    return state(*parts)


def trainings(done, wrong=False):
    """The first 12 are round one. Its second row had the sensor, the row that was compared wrongly."""
    parts = [text("what", (960, 210), "Round one: 12 trainings, the second row with the sensor" if done < 18 else "18 trainings, with and without the sensor", 36, SOFT)]
    for i in range(18):
        x, y = 435 + i % 6 * 210, 360 + i // 6 * 190
        c = (RED if wrong and i > 5 else BLUE) if i < done else MARK
        parts.append(dot(f"tr {i}", (x, y), 56, c, 1 if i < done else 0.5))
    return state(*parts)


def bars(rows, unit=" s", top=250, scale=None, note=None, step=112, x0=720):
    """rows: (words, value, color)"""
    scale = scale or 900 / max(v for _, v, _ in rows)
    parts = [text("what", (960, 170), note, 34, SOFT)] if note else []
    for i, (w, v, c) in enumerate(rows):
        y = top + i * step
        width = max(1, v * scale)
        parts += [text("bar " + w, (x0 - 30, y + 13), w, 36, TEXT, align=1), box("bar " + w, (x0 + width / 2, y), (width, 66), c, round=6)]
        if v:
            shown = f"{v:,}" if isinstance(v, int) else f"{v:.1f}"
            parts.append(text("val " + w, (x0 + width + 24, y + 13), shown + unit, 36, c if c != MARK else SOFT, align=-1, weight=600))
    return state(*parts)


HAND = [("Network alone", 17.3), ("Max-pressure when nobody is near", 21.9), ("Max-pressure when cars are on both streets", 17.0),
        ("Max-pressure when cars are only at red", 16.6), ("Max-pressure when cars are only at green", 16.1)]


def handover(shown, lit=False):
    return bars([(w, v if i < shown else 0, GREEN if lit and i > 2 else BLUE if i == 0 else MARK) for i, (w, v) in enumerate(HAND)],
                note="Average wait with 300 cars: who decides?", top=280, step=125, x0=960, scale=32)


AVG = [("300 cars", [38, 14, 13]), ("1,000 cars", [117, 90, 76]), ("1,500 cars", [174, 146, 131]), ("2,000 cars", [228, 192, 188])]
WORST = [("300 cars", [172, 145, 120]), ("1,000 cars", [751, 810, 615]), ("1,500 cars", [1041, 1075, 968]), ("2,000 cars", [1127, 1141, 1148])]


def groups(table, name, scale, shown, focus=None):
    base = 850
    parts = [text("what " + name, (60, 180), name, 34, SOFT, align=-1), line("base", ((120, base), (1800, base)), MARK, 4, layer=1)]
    for label, color, x in (("Timer", GREY, 1150), ("Max-pressure", AMBER, 1330), ("Learned", BLUE, 1625)):
        parts += [box("key " + label, (x, 169), (30, 30), color, round=6), text("key " + label, (x + 28, 180), label, 32, TEXT, align=-1)]
    for g, (label, values) in enumerate(table):
        x, on = 330 + g * 420, g < shown
        dim = focus is not None and g not in focus
        if on:
            parts.append(text("g " + label, (x, base + 50), label, 34, SOFT if dim else TEXT, weight=600))
        for j, v in enumerate(values):
            h = v * scale if on else 1
            parts.append(box(f"b{g}{j}", (x + (j - 1) * 115, base - h / 2), (98, h), (GREY, AMBER, BLUE)[j], (0.3 if dim else 1) if on else 0, round=4))
            if on:
                parts.append(text(f"b{name[:3]}{g}{j}", (x + (j - 1) * 115, base - h - 16), f"{v:,}", 32, SOFT if dim else TEXT, weight=600))
    return state(*parts)


def hour(shown):
    rows = [("Timer", 2850, GREY), ("Max-pressure", 2913, AMBER), ("Learned", 2651, BLUE)]
    return bars([(w, v if i < shown else 0, c) for i, (w, v, c) in enumerate(rows)], note="Worst wait in one hour with 2,000 cars, an extra measurement", top=340, step=170, x0=560, scale=0.33)


def trip(stop):
    """One car through a jammed city, red light after red light."""
    parts = [box("long street", (960, 480), (2000, 130), ROAD, layer=0, round=0), text("stops", (960, 800), "About 21 stops in one trip", 44, YELLOW, weight=600)]
    for i in range(7):
        x = 300 + i * 240
        parts += [box(f"cross {i}", (x, 480), (70, 420), ROAD, layer=0, round=0), dot(f"trip {i}", (x - 52, 385), 17, GREEN if i < stop else RED)]
        parts += [box(f"jam {i} {k}", (x - 80 - k * 62, 510), (50, 28), GREY, 0.75, layer=2, round=8) for k in range(2) if i != stop]
    x = 300 + stop * 240 - 80
    parts.append(box("unlucky", (x, 510), (56, 32), YELLOW, layer=4, round=8))
    return state(*parts)


def lessons(n):
    rows = [("Measure, don't guess", "Convincing explanations were wrong more than once"), ("Simple rules for simple cases", "Learning is for the hard choices"),
            ("Repeat every test", "One good run can be luck")]
    parts = []
    for i, (a, b) in enumerate(rows[:n]):
        y = 290 + i * 220
        parts += [box(f"les {i}", (960, y), (1300, 180), PANEL, layer=0, round=18), dot(f"les {i}", (400, y), 40, BLUE), text(f"les n{i}", (400, y + 15), i + 1, 42, "#141720", weight=700),
                  text(f"les a{i}", (490, y - 6), a, 44, TEXT, align=-1, weight=600), text(f"les b{i}", (490, y + 50), b, 32, SOFT, align=-1)]
    return state(*parts)


def total(n):
    parts = []
    for i in range(46):
        parts.append(dot(f"all {i}", (330 + i % 12 * 115, 300 + i // 12 * 115), 38, BLUE if i < n else MARK, 1 if i < n else 0.4))
    parts.append(text("total", (960, 820), "46 trainings, 12,000 rounds", 50, TEXT, weight=600))
    return state(*parts)


T1, T2, T3, T4, T5 = "Can traffic lights learn?", "First, a fair test", "One small network for every light", "How the training works", "The first training"
T6, T7, T8, T9 = "Longer training made it worse", "Seeing cars before they arrive", "The weak spot: quiet streets", "A rule for the obvious cases"
T10, T11, T12 = "The unluckiest driver", "The final test", "What the training taught"


def j(name, *a, extra=None, **k):
    return state(title(name), junction(*a, **k), extra or {})


BEATS = [
    beat("Everyone knows this moment. The light is red, a queue is waiting, and nobody is crossing.",
         (0, j(T1, GREEN, *queue_below(4))), (0.55, j(T1, GREEN, *queue_below(4), extra=words(("Nobody is coming", SOFT))))),
    beat("Can traffic lights learn to do better, all by themselves?",
         (0, j(T1, GREEN, *queue_below(4))), (0.3, j(T1, RED, *queue_below(4))), (0.45, j(T1, RED, *queue_below(4, GONE)), 2.2), gap=0.6),
    beat("The project began with a small city made of tiles. Cars hopped from square to square.",
         (0, state(title(T1), tiles((0, 3, BLUE), (6, 7, AMBER), (13, 3, GREEN)))), *hops()),
    beat("Then the city was rebuilt, with real lanes, curves, and 2,000 cars. Now it had real traffic jams.",
         (0, state(title(T1), lanes(4, 0))), (0.12, state(title(T1), lanes(4, 1)), 2), (0.5, state(title(T1), lanes(17, 1.4)), 2.2), gap=0.6),
    beat("Before any learning came a fair test, with two strong opponents. The first is a well-tuned timer.",
         (0, j(T2, RED, *queue_left(3), *queue_below(2))), (0.35, j(T2, GREEN, *queue_left(3), *queue_below(2), extra=words(("Timer: always the same rhythm", GREY)))),
         (0.6, j(T2, GREEN, *queue_left(3, GONE), *queue_below(2), extra=words(("Timer: always the same rhythm", GREY))), 2)),
    beat("The second is called max-pressure. It gives green to the street with the most cars that have room to go.",
         (0, j(T2, GREEN, left(9, STOP_X - 50), *queue_below(4, first=10), extra=words(("Max-pressure: count the cars", AMBER)))),
         (0.4, j(T2, RED, left(9, STOP_X - 50), *queue_below(4, first=10), extra=words(("Max-pressure: count the cars", AMBER), ("4 against 1", TEXT)))),
         (0.6, j(T2, RED, left(9, STOP_X - 50), *queue_below(4, GONE, first=10), extra=words(("Max-pressure: count the cars", AMBER), ("4 against 1", TEXT))), 2.2)),
    beat("And 10 traffic runs were locked away, for one final test at the very end.",
         (0, state(title(T2), locked(0))), (0.12, state(title(T2), locked(5))), (0.35, state(title(T2), locked(10))), gap=0.6),
    beat("All 133 lights share one small network. It gets 21 numbers, such as how many cars are near, and how long they have waited.",
         (0, state(title(T3), network())), (0.5, state(title(T3), network(1)), 1.6)),
    beat("From those, it answers one question. Keep the green, or switch?",
         (0, state(title(T3), network(1))), (0.25, state(title(T3), network(1, 1)), 1.2), (0.7, state(title(T3), network(1, 1, True))), gap=0.6),
    beat("Nobody tells it the right answer. It looks, it chooses, and then it counts the cost.",
         (0, state(title(T4), loop(0))), (0.45, state(title(T4), loop(1))), (0.72, state(title(T4), loop(2)))),
    beat("Every waiting or slow car costs points. So the network adjusts a little, and tries again.",
         (0, state(title(T4), loop(2))), (0.45, state(title(T4), loop(3))), (0.8, state(title(T4), loop(4)))),
    beat("One round is a minute of traffic, in several cities at once. Then come 500 lessons from what happened.",
         (0, state(title(T4), cities(0))), (0.1, state(title(T4), cities(1)), 3), (0.6, state(title(T4), cities(1, 0.02))), (0.68, state(title(T4), cities(1, 1)), 2)),
    beat("At first, nearly every choice is random. Round by round, its own judgment takes over.",
         (0, state(title(T4), chance(0))), *[(0.12 + i * 0.07, state(title(T4), chance(i + 1)), 0.4) for i in range(len(CHANCE))], gap=0.6),
    beat("The first training took 85 seconds. The average wait fell from 425 seconds to 132.",
         (0, state(title(T5), graph("short", SHORT, 0, 450, (0, 100, 200, 300, 400), 0))), (0.15, state(title(T5), graph("short", SHORT, 0, 450, (0, 100, 200, 300, 400), 1)), 3),
         (0.75, state(title(T5), graph("short", SHORT, 0, 450, (0, 100, 200, 300, 400), 1, BLUE, (0, "425 s", RED, 80, 10), (7, "132 s", GREEN, 0, 60))))),
    beat("The network had found out something useful. If the green street is empty, switch.",
         (0, j(T5, GREEN, *queue_below(3))), (0.55, j(T5, RED, *queue_below(3))), (0.68, j(T5, RED, *queue_below(3, GONE)), 2)),
    beat("But if cars are still coming on green, let them pass first.",
         (0, j(T5, GREEN, left(20, 420), left(21, 300), *queue_below(2, first=30))), (0.15, j(T5, GREEN, left(20, 2100), left(21, 1980), *queue_below(2, first=30)), 2.2),
         (0.8, j(T5, RED, left(20, 2100), left(21, 1980), *queue_below(2, first=30))), gap=0.6),
    beat("So the next trainings were 12 times longer. And the lights got worse again.",
         (0, state(title(T6), graph("long", LONG[1:], 120, 180, (120, 140, 160, 180), 0))),
         (0.12, state(title(T6), graph("long", LONG[1:], 120, 180, (120, 140, 160, 180), 1)), 3.2),
         (0.82, state(title(T6), graph("long", LONG[1:], 120, 180, (120, 140, 160, 180), 1, BLUE, (3, "135 s", GREEN, 0, 60), (23, "156 s", RED, -20, 66))))),
    beat("Five suspects were tested, one at a time. Four didn't explain it. The last one, looking too far ahead, seemed to.",
         (0, state(title(T6), suspects(0))), *[(0.3 + i * 0.08, state(title(T6), suspects(i + 1)), 0.3) for i in range(4)], (0.78, state(title(T6), suspects(5)))),
    beat("Three more trainings said no. The cause is still open, so the best moment of every training is saved.",
         (0, state(title(T6), suspects(5))), (0.12, state(title(T6), suspects(5, True))),
         (0.55, state(title(T6), graph("long", LONG[1:], 120, 180, (120, 140, 160, 180), 1, BLUE, (3, "Saved", GREEN, 0, 60)))), gap=0.6),
    beat("Then came a new idea. A sensor in the road sees a car early, and the light turns green before it brakes.",
         (0, j(T7, RED, left(40, 160))), (0.25, j(T7, RED, left(40, 160), sensor=1130)), (0.6, j(T7, GREEN, left(40, 420), sensor=1130)), (0.7, j(T7, GREEN, left(40, 2050), sensor=1130), 2.4)),
    beat("The first comparison was worthless. The sensor had been left switched off, so those networks were measured again.",
         (0, state(title(T7), trainings(0))), (0.08, state(title(T7), trainings(12))), (0.35, state(title(T7), trainings(12, True))), (0.8, state(title(T7), trainings(12)))),
    beat("After 18 trainings, the answer was sobering. As extra numbers for the network, the sensor brought no reliable gain.",
         (0, state(title(T7), trainings(12))), (0.08, state(title(T7), trainings(18))), (0.5, state(title(T7), trainings(18), text("sober", (960, 890), "No reliable gain", 46, YELLOW, weight=600))), gap=0.6),
    beat("One weak spot remained. With only 300 cars, max-pressure was still better.",
         (0, state(title(T8), bars([("Max-pressure", 0, AMBER), ("Learned", 0, BLUE)], scale=48, note="Average wait with 300 cars", top=400, step=180, x0=600))),
         (0.35, state(title(T8), bars([("Max-pressure", 14.8, AMBER), ("Learned", 17.3, BLUE)], scale=48, note="Average wait with 300 cars", top=400, step=180, x0=600)))),
    beat("Copying max-pressure first gave a faster start, but the same end. A yes or no signal, is anyone there? That gave nothing.",
         (0, state(title(T8), words(("Copy max-pressure first", TEXT), x=420, y=370, size=46))),
         (0.35, state(title(T8), words(("Copy max-pressure first", TEXT), x=420, y=370, size=46), text("a", (460, 440), "Faster start, same end", 38, YELLOW, align=-1))),
         (0.55, state(title(T8), words(("Copy max-pressure first", TEXT), x=420, y=370, size=46), text("a", (460, 440), "Faster start, same end", 38, YELLOW, align=-1),
                      words(("A signal: is anyone there?", TEXT), x=420, y=610, size=46))),
         (0.82, state(title(T8), words(("Copy max-pressure first", TEXT), x=420, y=370, size=46), text("a", (460, 440), "Faster start, same end", 38, YELLOW, align=-1),
                      words(("A signal: is anyone there?", TEXT), x=420, y=610, size=46), text("b", (460, 680), "No gain", 38, RED, align=-1)))),
    beat("So guessing stopped, and measuring began. Max-pressure took over in one kind of situation at a time.",
         (0, state(title(T8), handover(1))), (0.45, state(title(T8), handover(3))), (0.7, state(title(T8), handover(5)))),
    beat("The loss was in the obvious cases, when only one street has cars. Now and then, the network turned away from it.",
         (0, state(title(T8), handover(5, True))), (0.42, j(T8, GREEN, left(50, 500), left(51, 390))),
         (0.62, j(T8, RED, left(50, STOP_X - 50), left(51, STOP_X - 142), extra=words(("Red, but nobody is crossing", RED))), 1.4), gap=0.6),
    beat("The answer was a plain rule. If only one street has cars, it gets the green. The network decides all the rest.",
         (0, j(T9, RED, *queue_left(2, first=60))), (0.4, j(T9, GREEN, *queue_left(2, first=60), extra=words(("Cars on one street: the rule", GREEN)))),
         (0.5, j(T9, GREEN, *queue_left(2, GONE, first=60), extra=words(("Cars on one street: the rule", GREEN))), 1.6),
         (0.74, j(T9, GREEN, *queue_left(2, first=62), *queue_below(3, first=62), extra=words(("Cars on one street: the rule", GREEN), ("Cars on both: the network", BLUE))))),
    beat("And inside that rule, the road sensor finally worked. Nobody near? Then the next car to arrive gets the green.",
         (0, j(T9, RED, left(70, 160))), (0.25, j(T9, RED, left(70, 160), sensor=1130, extra=words(("Nobody near", SOFT)))),
         (0.62, j(T9, GREEN, left(70, 420), sensor=1130, extra=words(("Nobody near", SOFT), ("Next car within 10 seconds: green", YELLOW)))),
         (0.72, j(T9, GREEN, left(70, 2050), sensor=1130, extra=words(("Nobody near", SOFT), ("Next car within 10 seconds: green", YELLOW))), 2.2)),
    beat("Trained with it, the lights now beat max-pressure on quiet streets too.",
         (0, state(title(T9), bars([("Max-pressure", 14.4, AMBER), ("Learned, with the rule", 0, BLUE), ("Learned, rule and sensor", 0, GREEN)], scale=58, note="Average wait with 300 cars, 12 runs", top=340, step=170, x0=700))),
         (0.2, state(title(T9), bars([("Max-pressure", 14.4, AMBER), ("Learned, with the rule", 14.7, BLUE), ("Learned, rule and sensor", 0, GREEN)], scale=58, note="Average wait with 300 cars, 12 runs", top=340, step=170, x0=700))),
         (0.5, state(title(T9), bars([("Max-pressure", 14.4, AMBER), ("Learned, with the rule", 14.7, BLUE), ("Learned, rule and sensor", 13.8, GREEN)], scale=58, note="Average wait with 300 cars, 12 runs", top=340, step=170, x0=700))), gap=0.6),
    beat("One problem was left: the longest wait in a jammed city. Those drivers aren't forgotten at one light. They stop again and again.",
         (0, state(title(T10), trip(0))), *[(0.4 + i * 0.09, state(title(T10), trip(i + 1)), 0.45) for i in range(6)]),
    beat("Making long waits cost more barely helped, and the average got worse. So that change was dropped.",
         (0, state(title(T10), bars([("Timer", 1115, GREY), ("Learned", 1148, BLUE), ("Learned, long waits cost more", 0, MARK)], scale=0.7, note="Worst wait with 2,000 cars, 12 runs", top=340, step=170, x0=760))),
         (0.15, state(title(T10), bars([("Timer", 1115, GREY), ("Learned", 1148, BLUE), ("Learned, long waits cost more", 1135, RED)], scale=0.7, note="Worst wait with 2,000 cars, 12 runs", top=340, step=170, x0=760))), gap=0.6),
    beat("Then everything was frozen, and the 10 locked runs were opened. Only once.",
         (0, state(title(T11), locked(10))), (0.45, state(title(T11), locked(10, 5))), (0.6, state(title(T11), locked(10, 10)))),
    beat("The learned lights had the shortest average wait, at every amount of traffic.",
         (0, state(title(T11), groups(AVG, "Average wait per trip, in seconds", 2.6, 0))), *[(0.1 + i * 0.17, state(title(T11), groups(AVG, "Average wait per trip, in seconds", 2.6, i + 1))) for i in range(4)]),
    beat("With 1,000 cars, 76 seconds instead of 117. With 2,000, the lead over max-pressure is small.",
         (0, state(title(T11), groups(AVG, "Average wait per trip, in seconds", 2.6, 4, (1,)))), (0.52, state(title(T11), groups(AVG, "Average wait per trip, in seconds", 2.6, 4, (3,))))),
    beat("One goal was missed. With 2,000 cars, the worst wait stayed 21 seconds above the timer.",
         (0, state(title(T11), groups(WORST, "Worst wait, in seconds", 0.5, 4))), (0.25, state(title(T11), groups(WORST, "Worst wait, in seconds", 0.5, 4, (3,))))),
    beat("Over a whole hour, though, the learned lights had the lowest worst wait as well.",
         (0, state(title(T11), hour(0))), (0.2, state(title(T11), hour(3))), gap=0.6),
    beat("Behind this result are 46 trainings, and 12,000 rounds.",
         (0, state(title(T12), total(0))), (0.15, state(title(T12), total(16))), (0.35, state(title(T12), total(32))), (0.55, state(title(T12), total(46)))),
    beat("They taught three things. Measure, don't guess. Use simple rules for simple cases, and learning for the hard ones. And repeat every test.",
         (0, state(title(T12), lessons(0))), (0.22, state(title(T12), lessons(1))), (0.42, state(title(T12), lessons(2))), (0.82, state(title(T12), lessons(3))), gap=0.6),
    beat("So yes, traffic lights can learn. The next step is to let them run the city.",
         (0, state(title(T1), lanes(8, 0))), (0.1, state(title(T1), lanes(8, 2)), 4)),
]
