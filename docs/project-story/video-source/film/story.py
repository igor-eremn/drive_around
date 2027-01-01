"""The trailer at the top of the README: what is said when, and which shot runs under it.
Times are in beats of half a second, so that cuts, titles and music hit together. shots.mjs films the shots, cut.py puts them together.
Numbers: the table "Can the lights learn?" in the main README, and the language city for the last part."""

BEAT = 0.5

# beat, name, spoken text, caption (if it differs)
LINES = [
    (3, "exist", "In a city... that doesn't exist.", "In a city that doesn't exist…"),
    (11, "drivers", "Two thousand drivers have somewhere to be.", "2,000 drivers have somewhere to be."),
    (20, "way", "And every one of them has to find a way.", None),
    (34, "goal", "One method heads for the goal.", None),
    (41, "lost", "Another one... takes the scenic route.", "Another one… takes the scenic route."),
    (52, "stands", "But something stands in their way.", None),
    (64, "learned", "So the lights... learned to think.", "So the lights… learned to think."),
    (76, "same", "Same city. Same cars. Smarter lights.", None),
    (94, "wrong", "Until something goes wrong.", None),
    (130, "title", "Drive Around.", "DriveAround."),
    (142, "notit", "Wait. That's not it.", None),
    (149, "one", "One.", None),
    (152, "more", "More.", None),
    (155, "thing", "Thing.", None),
    (160, "language", "How many cars can a programming language drive?", None),
    (172, "race", "In the browser, Blood and JavaScript race away from Go.", None),
    (182, "catch", "Outside of it, Go catches up with Blood.", None),
    (194, "ride", "Take it for a drive.", None),
]
END = 208

# beat, shot, seconds into the shot, pictures per picture (or a list of points: seconds here, seconds in the shot)
CUTS = [
    (0, "river", 0, 1),
    (10, "streaks", 0, 1),
    (18, "dive", 0, 1.1),
    (28, "search", 0, [(0, 0), (3.6, 3.6), (6.8, 12.4), (11, 16.9)]),
    (50, "queue", 0, 1),
    (62, "think", 0, 1),
    (74, "compare", 0, 1),
    (92, "crash", 0, 1),
    (100, "rescue", 0, 1.3),
    (107, "rain", 0, 1.3),
    (112, "seat", 0, 1.3),
    (116, "map", 0, 1.3),
    (121, "day", 0.8, 1.3),
    (128, "end", 0, 1),
    (140, None, 0, 1),
    (158, "languages", 0, "fit"),
    (192, "ahead", 0, 1),
]

# beat, until, big, small, colour. They slam in, with a hit in the music. "low" ones leave the picture free.
WHITE, AMBER, BLUE, RED, YELLOW = "#ffffff", "#ffb347", "#45c4ff", "#ff3a4f", "#ffd02e"
CARDS = [
    (16, 18, "2,000 DRIVERS", "", WHITE),
    (57, 61, "133 LIGHTS", "", RED),
    (84, 91, "{less}% LESS WAITING", "{learned} s per trip with the lights that learned, {timer} s with a well-tuned timer", AMBER),
    (102, 106, "SIRENS", "low", BLUE),
    (108, 111, "RAIN", "low", WHITE),
    (113, 115, "RIDE ALONG", "low", AMBER),
    (117, 120, "CLOSED STREETS", "low", RED),
    (123, 127, "NIGHT AND DAY", "low", WHITE),
    (130, 139, "DRIVEAROUND", "", WHITE),
    (149, 151, "ONE.", "", WHITE),
    (152, 154, "MORE.", "", WHITE),
    (155, 158, "THING.", "", AMBER),
    (166, 168, "GO", "", BLUE),
    (168, 170, "BLOOD", "", RED),
    (170, 172, "JAVASCRIPT", "", YELLOW),
    (198, 206, "DRIVEAROUND", "github.com/igor-eremn/drive_around", WHITE),
]
METHODS = [(29, "A*"), (30, "DIJKSTRA"), (31, "BFS"), (32, "DFS")]  # over the four maps
