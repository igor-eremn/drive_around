# How the first three videos were made

Kept so that scenes can be reused. To render one: put its `page.html` and `script.mjs` in one folder with the shared
files next to this README, make the folders `audio` and `frames`, and run:

```bash
node script.mjs && python3 sound.py && afconvert -f m4af -d aac -b 96000 voice.wav voice.m4a
node record.mjs
swiftc -O encode.swift -o encode && ./encode
```

It needs a Mac, Node and Chrome. The `road-sensors` and `how-the-lights-learned` videos were made with the
`explainer-video` skill on Igor's Mac instead: `render.sh story.py all`.

`new-look` also uses the skill, with recordings of the running app. Start both servers, then:

```bash
for scene in city ride rescue compare; do node film.mjs /tmp/film $scene; done
FILM=/tmp/film bash SKILL/scripts/render.sh story.py all
```
