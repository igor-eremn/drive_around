"""The trailer at the top of the README: what is said when, and which shot runs under it.
Times are in beats of half a second, so that cuts, titles and music hit together. shots.mjs films the shots, cut.py puts them together.
Words appear big only while the voice says them; everything else is for the picture to tell.
Numbers: the table "Can the lights learn?" in the main README, and the language city for the last part."""

BEAT = 0.5

# beat, name, spoken text, caption (if it differs; "" if the words fill the picture anyway)
LINES = [
    (3, "exist", "In a city... that doesn't exist.", "In a city that doesn't exist…"),
    (11, "drivers", "Two thousand drivers have somewhere to be.", "2,000 drivers have somewhere to be."),
    (18.3, "twelve", "Twelve ways to get there.", None),
    (22.3, "work", "Some drive to work.", None),
    (25.7, "living", "Some drive for a living.", None),
    (29.7, "save", "Some save lives.", None),
    (32.6, "just", "And some... just drive.", "And some… just drive."),
    (37, "way", "And every one of them has to find a way.", None),
    (45.9, "astar", "A star. Found it.", "A*. Found it."),
    (50, "dijkstra", "Dike-struh. Found it.", "Dijkstra. Found it."),
    (54.5, "bfs", "B, F, S. Found... a detour.", "BFS. Found… a detour."),
    (59.4, "dfs", "And D, F, S?", "And DFS?"),
    (63, "looking", "Still looking.", None),
    (68.5, "still", "Still... looking.", "Still… looking."),
    (78, "lost", "One hour, thirty-five minutes.", ""),
    (85, "lights", "But one hundred thirty-three lights stand in their way.", "But 133 lights stand in their way."),
    (94, "learned", "So the lights... learned to think.", "So the lights… learned to think."),
    (101, "idea", "The idea is simple. Count the cars... then stay, or switch.", "The idea is simple. Count the cars… then stay, or switch."),
    (110.6, "real", "Now the real one. Twenty-five numbers in... one decision out.", "Now the real one. 25 numbers in… one decision out."),
    (122, "trained", "Forty-nine networks trained.", "49 networks trained."),
    (126.6, "job", "One got the job.", None),
    (135, "same", "Same city. Same cars. Smarter lights.", None),
    (142, "less", "Twenty-two percent less waiting.", ""),
    (150, "wrong", "Until something goes wrong.", None),
    (157, "sirens", "Sirens.", None),
    (163, "rain", "Rain.", None),
    (171.6, "closed", "Closed streets.", None),
    (176.3, "night", "Night.", None),
    (178.8, "day", "And day.", None),
    (187, "title", "Drive Around.", ""),
    (198.5, "wait", "Wait...", "Wait…"),
    (202.6, "onemore", "There is one more thing.", None),
    (216.4, "go", "Go.", ""),
    (217.9, "script", "JavaScript.", ""),
    (220.7, "blood", "Blood.", ""),
    (223, "language", "How many cars can each of them drive?", None),
    (232.5, "first", "Go drops out first.", None),
    (236.5, "then", "Blood and JavaScript race on.", None),
    (241.5, "keeps", "But outside the browser... Go catches up with Blood.", "But outside the browser… Go catches up with Blood."),
    (251.5, "ride", "Take it for a drive.", None),
]
END = 265.5
SLOWLY = {"wait", "onemore"}  # spoken with more weight

# The showroom: which car of shots.mjs is seen from which beat on, so that the voice and the pictures say the same.
LINE, EACH = 2, 0.8  # as in shots.mjs: every car has its own piece of the shot
SHOWROOM = [(22, 0), (23, 1), (24, 3), (25, 5), (25.7, 2), (26.9, 7), (28, 8), (29, 4), (29.7, 9), (31.2, 10), (32.6, 6), (33.9, 11)]
CARS = [at for at, _ in SHOWROOM]
def showroom(start, end):
    """Seconds here, seconds in the shot: from one piece to the next it jumps."""
    points = [(0, 0), ((CARS[0] - start) * BEAT, LINE)]
    for (at, car), (until, _) in zip(SHOWROOM, SHOWROOM[1:] + [(end, 0)]):
        piece = LINE + EACH * car
        points += [((at - start) * BEAT, piece), ((until - start) * BEAT, piece + (until - at) * BEAT)]
    return points

# beat, shot, seconds into the shot, pictures per picture (or a list of points: seconds here, seconds in the shot)
CUTS = [
    (0, "river", 0, 1),
    (10, "streaks", 0, 1),
    (18, "cars", 0, showroom(18, 36)),
    (36, "dive", 0, 1.3),
    (44, "search", 0, 1),
    (83, "queue", 0, 1),
    (93, "think", 0, 1),
    (100, "mind", 0, 1),  # one decision in slow motion, then faster and faster
    (134, "compare", 0, 1),
    (148, "crash", 0, 1),
    (156, "rescue", 0, 1.3),
    (162, "rain", 0.7, 1),
    (167, "seat", 0, 1.3),
    (171, "map", 0, 1.3),
    (176, "day", 0.8, 1.3),
    # Glimpses: a few pictures each.
    (183, "dive", 2.2, 1),
    (183.4, "think", 3, 1),
    (183.8, "search", 15.5, 1),
    (184.2, "queue", 2, 1),
    (184.6, "rescue", 2, 1),
    (185, "end", 0, 1),
    (197, None, 0, 1),
    (206, "domains", 0, 1),
    (228, "languages", 0, [(0, 0), (2.6, 5.9), (6.75, 11.4)]),
    (241.5, "outside", 0, 1),  # drawn by cut.py
    (249.5, "ahead", 0, 1),
]

# beat, until, big, small, colour. They slam in, with a hit in the music, and only while they are said.
WHITE, AMBER, BLUE, RED, YELLOW = "#ffffff", "#ffb347", "#45c4ff", "#ff3a4f", "#ffd02e"
CARDS = [
    (11, 14, "2,000 DRIVERS", "", WHITE),
    (78, 83, "{lost}", "", AMBER),
    (85.6, 89, "133 LIGHTS", "", RED),
    (142, 147, "{less}% LESS WAITING", "", AMBER),
    (187, 196, "DRIVEAROUND", "", WHITE),
    (255.5, 263.5, "DRIVEAROUND", "github.com/igor-eremn/drive_around", WHITE),
]
TEAR, EYES, BODY, FACE = 208, 211, 215, 216  # the three languages, as in shots.mjs: torn apart, into the eyes, in their worlds, face to face
METHODS = ["A*", "DIJKSTRA", "BFS"]  # over the three maps; DFS then gets the whole picture
