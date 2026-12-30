"""What changed on 30 December 2026: the driving, the look, crashes, comparisons and the new training.
Recordings come from film.mjs (set FILM to its folder). Numbers come from ../../README.md."""
import os
from pathlib import Path

from engine import AMBER, BLUE, GREEN, RED, TEXT, beat, box, dot, footage, line, state, text, title

FILM = Path(os.environ["FILM"])
SOFT, ROAD, BLOCK = "#A3AECB", "#2A3040", "#1D222E"


def screen(name, begin=0.0, rate=1.0):
    return footage(name, FILM / name, at=(960, 519), size=(1456, 819), begin=begin, rate=rate)


# ─── A block, seen from above ────────────────────────────────────────────────
CX, CY, SX, SY = 1180, 500, 460, 330


def block():
    parts = [box("top", (CX, CY - SY), (1300, 90), ROAD, round=0, layer=0), box("bottom", (CX, CY + SY), (1300, 90), ROAD, round=0, layer=0),
             box("west", (CX - SX, CY), (90, 860), ROAD, round=0, layer=0), box("east", (CX + SX, CY), (90, 860), ROAD, round=0, layer=0),
             box("houses", (CX, CY), (640, 420), BLOCK, round=12, layer=0),
             dot("goal", (CX + 610, CY - SY), 20, GREEN), text("goal", (CX + 610, CY - SY - 62), "goal", 28, GREEN)]
    return state(*parts)


def driver(x, y, turned=False, color=AMBER):
    return box("driver", (x, y), (40, 74) if turned else (74, 40), color, round=10, layer=4)


def loop(points, shown):
    return line("way", points, RED, 6, shown, layer=2)


ROUND = [(CX - SX, CY + SY), (CX - SX, CY - SY), (CX + SX, CY - SY), (CX + SX, CY + SY), (CX - SX, CY + SY)]


# ─── Bars ────────────────────────────────────────────────────────────────────
def bars(rows, scale, x=640, y=300, step=150, unit=" s"):
    parts = []
    for i, (name, value, color) in enumerate(rows):
        width = max(4, value * scale)
        parts += [text(f"name {i}", (x - 30, y + i * step + 12), name, 34, TEXT, 1), box(f"bar {i}", (x + width / 2, y + i * step), (width, 76), color, round=6),
                  text(f"value {i}", (x + width + 24, y + i * step + 13), f"{value:g}{unit}", 38, color, -1, 700)]
    return state(*parts)


FINAL = {"timer": 234, "smart": 182, "more": "twenty one percent", "timer300": 38, "smart300": 14}

T1, T2, T3, T4, T5 = title("The city at night"), title("Drivers no longer circle"), title("Riding along"), title("Crashes and rescuers"), title("Two cities, side by side")
T6, T7 = title("Could the lights learn more?"), title("The final test")
note_ = lambda words, y=760, color=TEXT, name="note": text(name, (110, y), words, 34, color, -1)

GOOD = [(CX - 640, CY + SY), (CX - SX, CY + SY), (CX - SX, CY - SY), (CX + 560, CY - SY)]

BEATS = [
    beat("This is the city now: a night photograph with the shutter left open. Every streak of light is a car on its way.", (0, state(T1, screen("night")))),
    beat("Long and white means fast. Red means standing still. So a glance is enough to see where the city works and where it doesn't.",
         (0, state(T1, screen("night")))),
    beat("The white model is still there. One button switches between night and day.", (0, state(T1, screen("day"))), gap=0.6),

    beat("Before the looks, the driving. Some drivers circled around a block, although their goal was somewhere else.",
         (0, state(T2, block(), driver(CX - 640, CY + SY))), (0.3, state(T2, block(), driver(CX - SX, CY + SY, True)), 1.2)),
    beat("Here is why. This driver has to turn right at the top, but is in the wrong lane.",
         (0, state(T2, block(), driver(CX - SX, CY - SY + 120, True), note_("wrong lane for", 480, RED), note_("the turn", 525, RED, "note 2"))),),
    beat("So the driver took any exit, went once around the block, and stood in the same wrong lane again.",
         (0, state(T2, block(), driver(CX - SX, CY - SY + 120, True), loop(ROUND, 0.171))),
         (0.10, state(T2, block(), driver(CX - SX, CY - SY), loop(ROUND, 0.209)), 0.4),
         (0.19, state(T2, block(), driver(CX + SX, CY - SY), loop(ROUND, 0.5)), 1.1),
         (0.41, state(T2, block(), driver(CX + SX, CY + SY), loop(ROUND, 0.709)), 0.9),
         (0.59, state(T2, block(), driver(CX - SX, CY + SY), loop(ROUND, 1.0)), 1.1),
         (0.81, state(T2, block(), driver(CX - SX, CY - SY + 120, True), loop(ROUND, 1.0)), 0.9)),
    beat("Now the driver waits a moment, others who are still rolling leave a gap, and the turn works.",
         (0, state(T2, block(), driver(CX - SX, CY - SY + 120, True), note_("waits up to 5 seconds", 480, GREEN))),
         (0.45, state(T2, block(), driver(CX - SX, CY - SY), line("way ok", GOOD, GREEN, 6, 0.452, layer=2)), 0.6),
         (0.56, state(T2, block(), driver(CX + 520, CY - SY), line("way ok", GOOD, GREEN, 6, 1.0, layer=2)), 1.6)),
    beat("With two thousand cars, trips that repeat a block fell from about four in a hundred to three in a thousand.",
         (0, state(T2, bars([("before", 4.2, RED)], 230, unit=" %"))), (0.5, state(T2, bars([("before", 4.2, RED), ("now", 0.3, GREEN)], 230, unit=" %"))), gap=0.6),

    beat("The car you follow no longer shakes. The camera is tied to it, and you can look around while it drives.", (0, state(T3, screen("ride", 6)))),
    beat("There is also a view from the driver's seat. The card predicts the arrival, and says when the traffic changes it.", (0, state(T3, screen("ride", 14.5))), gap=0.6),

    beat("Now and then two cars crash, and the wreck blocks its lane. An ambulance or a police car drives there with its siren on.", (0, state(T4, screen("rescue")))),
    beat("Every traffic light on its way turns green for it. There is a button to cause a crash yourself, too.", (0, state(T4, screen("rescue"))), gap=0.6),

    beat("The slider between two futures is gone. Compare now shows both cities next to each other, from the same moment on.", (0, state(T5, screen("compare", 1.5)))),
    beat("The timer runs the left city, the smart lights run the right one. Everything else is the same.", (0, state(T5, screen("compare", 12, 2.0)))),
    beat("Why was the improvement so hard to see? Because a driver who arrives sets off again. The streets stay full either way.", (0, state(T5, screen("compare", 34, 3.0)))),
    beat("What differs is how many people arrive. So the chart now counts finished trips, and that gap keeps growing.", (0, state(T5, screen("compare", 62, 5.0))), gap=0.6),

    beat("Better drivers make different traffic. So the lights had to prove themselves again.", (0, state(T6, screen("compare", 108, 0.0)))),
    beat("First: is it the training at all? Before its lessons, the network waits as long as the timer. After them, almost a quarter less.",
         (0, state(T6, text("what", (640, 215), "average wait with 2,000 cars", 30, SOFT, -1), bars([("timer", 233.7, RED), ("before training", 236.5, SOFT)], 3.4))),
         (0.6, state(T6, text("what", (640, 215), "average wait with 2,000 cars", 30, SOFT, -1), bars([("timer", 233.7, RED), ("before training", 236.5, SOFT), ("in the app", 180.1, GREEN)], 3.4)))),
    beat("One idea was to tell every light what its neighbours are about to send. Six new trainings, three with neighbours and three without.",
         (0, state(T6, dot("a", (560, 480), 54, BLUE), dot("b", (960, 480), 54, AMBER), dot("c", (1360, 480), 54, BLUE), line("ab", [(560, 480), (960, 480)], SOFT, 6, 1, 2), line("bc", [(1360, 480), (960, 480)], SOFT, 6, 1, 2),
                   text("a", (560, 600), "4 cars coming", 32, SOFT), text("b", (960, 600), "this light", 32, AMBER), text("c", (1360, 600), "7 held back", 32, SOFT)))),
    beat("It didn't help. Waits were slightly longer, so the idea stayed out, and the network from before stayed in.",
         (0, state(T6, bars([("in the app", 180.1, GREEN), ("trained again", 182.4, SOFT), ("with neighbours", 183.7, RED)], 4.4), text("what", (640, 215), "average wait with 2,000 cars", 30, SOFT, -1)))),
    beat(f"Then the final test, on ten cities no light had ever seen. With two thousand cars, the wait falls from {FINAL['timer']} seconds to {FINAL['smart']}.",
         (0, state(T7, text("what", (640, 215), "average wait per trip, 2,000 cars", 30, SOFT, -1), bars([("timer", FINAL["timer"], RED)], 3.8))),
         (0.6, state(T7, text("what", (640, 215), "average wait per trip, 2,000 cars", 30, SOFT, -1), bars([("timer", FINAL["timer"], RED), ("smart lights", FINAL["smart"], GREEN)], 3.8)))),
    beat(f"That is {FINAL['more']} more finished trips. With three hundred cars, the wait even falls from {FINAL['timer300']} to {FINAL['smart300']} seconds.",
         (0, state(T7, text("what", (640, 215), "average wait per trip, 300 cars", 30, SOFT, -1), bars([("timer", FINAL["timer300"], RED), ("smart lights", FINAL["smart300"], GREEN)], 20))), gap=0.6),
    beat("So: drivers who find their way, crashes with real consequences, and a city where you can see at a glance what good lights do.", (0, state(T1, screen("night", 3)))),
]
