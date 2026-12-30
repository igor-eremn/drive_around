"""What changed on 30 December 2026: the driving, the look, crashes, comparisons and the new training.
Recordings come from film.mjs (set FILM to its folder). Numbers come from ../../README.md."""
import os
from pathlib import Path

from engine import AMBER, BLUE, GREEN, RED, TEXT, beat, box, dot, footage, line, state, text, title

FILM = Path(os.environ["FILM"])
SOFT, ROAD, BLOCK = "#A3AECB", "#2A3040", "#1D222E"


def screen(name, begin=0.0, rate=1.0):
    return footage(name, FILM / name, at=(960, 495), size=(1712, 963), begin=begin, rate=rate)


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
