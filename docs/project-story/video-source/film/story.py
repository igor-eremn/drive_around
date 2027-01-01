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
    (32.2, "way", "And every one of them has to find a way.", None),
    (41.9, "astar", "A star. Found it.", "A*. Found it."),
    (46, "dijkstra", "Dike-struh. Found it.", "Dijkstra. Found it."),
    (50.5, "bfs", "B, F, S. Found... a detour.", "BFS. Found… a detour."),
    (55.4, "dfs", "And D, F, S?", "And DFS?"),
    (59, "looking", "Still looking.", None),
    (64.5, "still", "Still... looking.", "Still… looking."),
    (74, "lost", "One hour, thirty-five minutes.", ""),
    (81, "lights", "But one hundred thirty-three lights stand in their way.", "But 133 lights stand in their way."),
    (90, "learned", "So the lights... learned to think.", "So the lights… learned to think."),
    (113, "same", "Same city. Same cars. Smarter lights.", None),
    (120, "less", "Twenty-two percent less waiting.", ""),
    (128, "wrong", "Until something goes wrong.", None),
    (135, "sirens", "Sirens.", None),
    (141, "rain", "Rain.", None),
    (149.6, "closed", "Closed streets.", None),
    (154.3, "night", "Night.", None),
    (156.8, "day", "And day.", None),
    (165, "title", "Drive Around.", ""),
    (176.3, "notit", "Wait. That's not it.", None),
    (181.5, "triple", "Triple... domain expansion.", "Triple domain expansion."),
    (186.3, "go", "Go.", ""),
    (190.3, "script", "JavaScript.", ""),
    (194.3, "blood", "Blood.", ""),
    (199, "language", "How many cars can each of them drive?", None),
    (210.5, "first", "Go drops out first.", None),
    (214.5, "then", "Blood and JavaScript race on.", None),
    (219.5, "keeps", "But outside the browser... Go catches up with Blood.", "But outside the browser… Go catches up with Blood."),
    (229.5, "ride", "Take it for a drive.", None),
]
END = 243.5

# When each car has the picture to itself, in the order of shots.mjs: shorter and shorter, and the last one gets time again.
CARS = [22, 23, 24, 25, 25.75, 26.5, 27.25, 28, 28.5, 29, 29.5, 30]
FILMED = [2 + 0.5 * k for k in range(len(CARS))]  # the same moments in the shot, in seconds

# beat, shot, seconds into the shot, pictures per picture (or a list of points: seconds here, seconds in the shot)
CUTS = [
    (0, "river", 0, 1),
    (10, "streaks", 0, 1),
    (18, "cars", 0, [(0, 0), *(((at - 18) * BEAT, shot) for at, shot in zip(CARS, FILMED)), (7, 8.5)]),
    (32, "dive", 0, 1.3),
    (40, "search", 0, 1),
    (79, "queue", 0, 1),
    (89, "think", 0, 1),
    (96, "mind", 0, 1),  # one decision in slow motion, then faster and faster
    (112, "compare", 0, 1),
    (126, "crash", 0, 1),
    (134, "rescue", 0, 1.3),
    (140, "rain", 0.7, 1),
    (145, "seat", 0, 1.3),
    (149, "map", 0, 1.3),
    (154, "day", 0.8, 1.3),
    # Glimpses: a few pictures each.
    (161, "dive", 2.2, 1),
    (161.4, "think", 3, 1),
    (161.8, "search", 15.5, 1),
    (162.2, "queue", 2, 1),
    (162.6, "rescue", 2, 1),
    (163, "end", 0, 1),
    (175, None, 0, 1),
    (182, "domains", 0, 1),
    (206, "languages", 0, [(0, 0), (2.6, 5.9), (6.75, 11.4)]),
    (219.5, "outside", 0, 1),  # drawn by cut.py
    (227.5, "ahead", 0, 1),
]

# beat, until, big, small, colour. They slam in, with a hit in the music, and only while they are said.
WHITE, AMBER, BLUE, RED, YELLOW = "#ffffff", "#ffb347", "#45c4ff", "#ff3a4f", "#ffd02e"
CARDS = [
    (11, 14, "2,000 DRIVERS", "", WHITE),
    (74, 79, "{lost}", "", AMBER),
    (81.6, 85, "133 LIGHTS", "", RED),
    (120, 125, "{less}% LESS WAITING", "", AMBER),
    (165, 174, "DRIVEAROUND", "", WHITE),
    (186.3, 188.3, "GO", "", WHITE),
    (190.3, 192.3, "JAVASCRIPT", "", WHITE),
    (194.3, 196.3, "BLOOD", "", WHITE),
    (233.5, 241.5, "DRIVEAROUND", "github.com/igor-eremn/drive_around", WHITE),
]
COLLIDE = 198  # when the three worlds meet
METHODS = ["A*", "DIJKSTRA", "BFS"]  # over the three maps; DFS then gets the whole picture
