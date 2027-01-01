"""The film at the top of the README. Every line is one shot or two; shots.mjs films them, cut.py puts them together.
Numbers: ../../README.md and the table "Can the lights learn?" in the main README."""
from engine import beat, state

LINES = [
    ("This city doesn't exist. But every car in it is on its way somewhere.", 0.9),
    ("Long and white means moving. Red means standing still.", 0.8),
    ("Move closer, and each of the two thousand drivers has a destination, and a plan to get there.", 0.5),
    ("They keep their distance, change lanes, let others in, and look for another way when a street jams up.", 0.9),
    ("What holds them up are the traffic lights. One hundred and thirty three of them.", 0.5),
    ("So a small neural network took over. It learned when to switch by practising here, on simulated traffic.", 0.9),
    ("Did it work? Here is the same city twice. On the left, a well tuned timer. On the right, the lights that learned.", 0.6),
    ("In the final test with two thousand cars, drivers waited twenty two percent less.", 1.2),
    ("Then, something goes wrong. A crash blocks a lane.", 0.6),
    ("Help sets off. Lights turn green for it, and drivers move aside to let it through.", 1.1),
    ("You can ride along with any car, close a street, or cause the crash yourself, and watch how the city copes.", 0.7),
    ("One program moves every car. Your browser draws them, by night, and by day.", 0.9),
    ("Drive Around. All the code is here. Take it for a drive.", 0),
]
CAPTIONS = [line.replace("Drive Around.", "DriveAround.").replace("One hundred and thirty three", "133").replace("two thousand", "2,000")
            .replace("twenty two percent", "22%").replace("well tuned", "well-tuned") for line, _ in LINES]
BEATS = [beat(line, (0, state()), gap=gap) for line, gap in LINES]
