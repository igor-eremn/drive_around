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
    (35.2, "way", "And every one of them has to find a way.", None),
    (44.9, "astar", "A star. Found it.", "A*. Found it."),
    (49, "dijkstra", "Dike-struh. Found it.", "Dijkstra. Found it."),
    (53.5, "bfs", "B, F, S. Found... a detour.", "BFS. Found… a detour."),
    (58.4, "dfs", "And D, F, S?", "And DFS?"),
    (62, "looking", "Still looking.", None),
    (67.5, "still", "Still... looking.", "Still… looking."),
    (77, "lost", "One hour, thirty-five minutes.", ""),
    (84, "lights", "But one hundred thirty-three lights stand in their way.", "But 133 lights stand in their way."),
    (93, "learned", "So the lights... learned to think.", "So the lights… learned to think."),
    (102, "same", "Same city. Same cars. Smarter lights.", None),
    (109, "less", "Twenty-two percent less waiting.", ""),
    (117, "wrong", "Until something goes wrong.", None),
    (124, "sirens", "Sirens.", None),
    (130, "rain", "Rain.", None),
    (138.6, "closed", "Closed streets.", None),
    (143.3, "night", "Night.", None),
    (145.8, "day", "And day.", None),
    (154, "title", "Drive Around.", ""),
    (166, "notit", "Wait. That's not it.", None),
    (173, "one", "One.", ""),
    (176, "more", "More.", ""),
    (179, "thing", "Thing.", ""),
    (183, "language", "How many cars can a programming language drive?", None),
    (190, "go", "Go.", ""),
    (192, "blood", "Blood.", ""),
    (194, "script", "JavaScript.", ""),
    (198, "first", "Go drops out first.", None),
    (202, "then", "Blood and JavaScript race on.", None),
    (207, "keeps", "But outside the browser... Go catches up with Blood.", "But outside the browser… Go catches up with Blood."),
    (217, "ride", "Take it for a drive.", None),
]
END = 231

# beat, shot, seconds into the shot, pictures per picture (or a list of points: seconds here, seconds in the shot)
CUTS = [
    (0, "river", 0, 1),
    (10, "streaks", 0, 1),
    (18, "cars", 0, 1),
    (35, "dive", 0, 1.3),
    (43, "search", 0, 1),
    (82, "queue", 0, 1),
    (92, "think", 0, 1),
    (101, "compare", 0, 1),
    (115, "crash", 0, 1),
    (123, "rescue", 0, 1.3),
    (129, "rain", 0.7, 1),
    (134, "seat", 0, 1.3),
    (138, "map", 0, 1.3),
    (143, "day", 0.8, 1.3),
    # Glimpses: a few pictures each.
    (150, "dive", 2.2, 1),
    (150.4, "think", 3, 1),
    (150.8, "search", 15.5, 1),
    (151.2, "queue", 2, 1),
    (151.6, "rescue", 2, 1),
    (152, "end", 0, 1),
    (164, None, 0, 1),
    (182, "languages", 0, [(0, 0), (7.9, 5.9), (12.5, 11.4)]),
    (207, "outside", 0, 1),  # drawn by cut.py
    (215, "ahead", 0, 1),
]
CARS = [22 + k for k in range(12)]  # when each car has the picture to itself, in the order of shots.mjs

# beat, until, big, small, colour. They slam in, with a hit in the music, and only while they are said.
WHITE, AMBER, BLUE, RED, YELLOW = "#ffffff", "#ffb347", "#45c4ff", "#ff3a4f", "#ffd02e"
CARDS = [
    (11, 14, "2,000 DRIVERS", "", WHITE),
    (77, 82, "{lost}", "", AMBER),
    (84.6, 88, "133 LIGHTS", "", RED),
    (109, 114, "{less}% LESS WAITING", "", AMBER),
    (154, 163, "DRIVEAROUND", "", WHITE),
    (173, 175, "ONE.", "", WHITE),
    (176, 178, "MORE.", "", WHITE),
    (179, 182, "THING.", "", AMBER),
    (190, 191.9, "GO", "", BLUE),
    (192, 193.9, "BLOOD", "", RED),
    (194, 196.5, "JAVASCRIPT", "", YELLOW),
    (221, 229, "DRIVEAROUND", "github.com/igor-eremn/drive_around", WHITE),
]
METHODS = ["A*", "DIJKSTRA", "BFS"]  # over the three maps; DFS then gets the whole picture
